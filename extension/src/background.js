import { fingerprint, pageKey } from "../../src/lib/page";
import { conversations } from "../../src/lib/threads";

// Only extension pages and the isolated content script talk to this worker.
// The app's HttpOnly NextAuth cookie stays in Chrome's cookie jar.
async function call(name, input, write, reader) {
  const body = JSON.stringify({ json: input });
  const url = new URL("/api/trpc/" + name, API_BASE_URL);
  if (!write && input !== undefined) url.searchParams.set("input", body);
  const response = await fetch(url, {
    method: write ? "POST" : "GET",
    body: write ? body : undefined,
    headers: {
      "Content-Type": "application/json",
      ...(reader && { "x-reader": reader }),
    },
    credentials: "include",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(16000),
  });
  const data = await response.json();
  if (response.status === 401) throw new Error("login");
  if (response.status === 404) throw new Error("changed");
  if (response.status === 409) throw new Error("duplicate");
  if (response.status === 412) throw new Error("switched");
  if (!response.ok || !data.result) throw new Error("request");
  return data.result.data.json;
}

// Fingerprints of the pages this reader can open, and whose list it is. Pages
// are compared here, so the app never hears about the others. Only extension
// pages may read the list, not the processes that run web pages.
const store = chrome.storage.local;
void store.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
const SYNC_MINUTES = 15;
let session = 0;
const added = new Set();
let writes = Promise.resolve();
const exclusive = (task) => (writes = writes.then(task, task));

async function announce(switched = false) {
  const message = { type: "synced", switched };
  for (const { id } of await chrome.tabs.query({}))
    chrome.tabs.sendMessage(id, message).catch(() => {});
}

// The only place that changes whose list this is. Work started for an earlier
// reader is dropped, and open tabs close what they showed to them. An answer
// from before the last change is refused here, where nothing can slip between.
async function become(started, reader, pages) {
  const previous = await exclusive(async () => {
    if (session !== started) return undefined;
    const { reader: previous = null } = await store.get("reader");
    if (previous !== reader) {
      session++;
      added.clear();
    }
    await store.set({ reader, pages: [...new Set([...pages, ...added])] });
    return previous;
  });
  if (previous === undefined) return false;
  if (reader || previous) await announce(!!previous && previous !== reader);
  return true;
}

async function refresh() {
  const started = session;
  added.clear();
  try {
    const { reader, pages } = await call("links.fingerprints");
    // If the account changed while this was on its way, ask again.
    if (!(await become(started, reader, pages))) return refresh();
  } catch (error) {
    if (error.message === "login") await become(started, null, []);
    throw error;
  }
}
// One sync runs at a time and at most one waits, so an older answer can't
// replace a newer one.
let syncing = Promise.resolve();
let waiting;
function sync() {
  waiting ??= syncing
    .catch(() => {})
    .then(() => {
      waiting = undefined;
      return (syncing = refresh());
    });
  return waiting;
}
// A failed sync keeps the last list. The next alarm tries again.
const syncQuietly = () => sync().catch(() => {});

// Bind one operation to the reader it starts with. The server refuses it once
// someone else is signed in, and a late answer is never used.
// With a page, connect only if it is on that same reader's list, so an address
// matched for one account is never sent for another.
async function connect(page) {
  const key = page && (await fingerprint(page));
  const read = () =>
    exclusive(async () => {
      const { reader, pages = [] } = await store.get(["reader", "pages"]);
      return { started: session, reader, known: !key || pages.includes(key) };
    });
  let state = await read();
  if (state.known && !state.reader) {
    await sync();
    state = await read();
  }
  const { started, reader, known } = state;
  if (!known) return;
  if (!reader) throw new Error("login");
  const check = () => {
    if (session !== started) throw new Error("changed");
  };
  async function rpc(name, input, write = false) {
    check();
    try {
      const data = await call(name, input, write, reader);
      check();
      return data;
    } catch (error) {
      check();
      if (error.message === "login") await become(started, null, []);
      if (error.message === "switched") {
        // Forget the previous reader now. The next list may not arrive.
        await become(started, null, []);
        await syncQuietly();
        throw new Error("changed");
      }
      throw error;
    }
  }
  return {
    rpc,
    check,
    lookup: (url, options) =>
      rpc("links.forPage", { url, variants: true, ...options }),
    remember: (url) => remember(url, started),
    forget: (url) => forget(url, started),
  };
}

async function remember(url, started) {
  const key = await fingerprint(url);
  const isNew = await exclusive(async () => {
    if (session !== started) return false;
    added.add(key);
    const { pages = [] } = await store.get("pages");
    if (pages.includes(key)) return false;
    await store.set({ pages: [...pages, key] });
    return true;
  });
  if (isNew) await announce();
}
async function forget(url, started) {
  const key = await fingerprint(url);
  await exclusive(async () => {
    if (session !== started) return;
    added.delete(key);
    const { pages = [] } = await store.get("pages");
    await store.set({ pages: pages.filter((page) => page !== key) });
  });
}

// Where the page marker sits and where it is hidden. This stays in the browser.
async function markerSettings(url, { place, hide } = {}) {
  const site = new URL(url).hostname;
  const settings = await exclusive(async () => {
    const { marker = {} } = await store.get("marker");
    const sites = new Set(marker.sites);
    if (hide?.site !== undefined) sites[hide.site ? "add" : "delete"](site);
    const next = {
      place: place
        ? {
            right: !!place.right,
            top: Math.min(1, Math.max(0, Number(place.top) || 0)),
          }
        : marker.place,
      everywhere: hide?.everywhere ?? !!marker.everywhere,
      sites: [...sites],
    };
    if (place || hide) await store.set({ marker: next });
    return next;
  });
  if (hide) await announce();
  return {
    place: settings.place,
    everywhere: settings.everywhere,
    site: settings.sites.includes(site),
  };
}

const shared = (collection) =>
  collection.visibility === "SHARED" || collection._count.invitations > 0;

const asChoice = (collection) => ({
  id: collection.id,
  name: collection.name,
  shared: shared(collection),
  audience: shared(collection) ? "Shared with " + collection.name : "Only you",
});

const unreadIn = (item) => item.unread.filter((c) => c.counts);
const notesIn = ({ root, replies }) => [root, ...replies];
const written = (group) => notesIn(group).filter((n) => n.text);
const within = (group, unread) => {
  const ids = notesIn(group).map((n) => n.id);
  return unread.map((c) => c.id).filter((id) => ids.includes(id));
};

async function handle(message, sender) {
  const { type, url, title, collectionId } = message;
  const popup = sender.url === chrome.runtime.getURL("popup.html");
  const app =
    ["original", "sync"].includes(type) &&
    new URL(sender.url).origin === API_BASE_URL;
  // Chrome reports the address the tab loaded, even after a single-page app
  // has moved on. An app can't leave its origin that way.
  const address = new URL(url);
  if (
    sender.id !== chrome.runtime.id ||
    (!popup &&
      (sender.frameId !== 0 ||
        (!app && new URL(sender.url).origin !== address.origin)))
  )
    throw new Error("source");
  if (
    !["http:", "https:"].includes(address.protocol) ||
    address.username ||
    address.password
  )
    throw new Error("invalid");
  if (app) return type === "sync" ? syncQuietly() : remember(url, session);
  if (type === "marker") return markerSettings(url, message);
  if (type === "restore" && !popup) {
    const connection = await connect(url);
    if (!connection) return null;
    const { lookup, forget } = connection;
    // Leave out tracking values: the app only needs to know the page.
    const items = await lookup(pageKey(url), { highlights: true });
    if (!items.length) {
      await forget(url);
      return null;
    }
    return {
      links: items.map((item) => item.id),
      comments: items.reduce((sum, item) => sum + item.commentCount, 0),
      unread: items.reduce((sum, item) => sum + unreadIn(item).length, 0),
      settings: await markerSettings(url),
      marks: items.flatMap((item) =>
        item.highlights.map((mark) => ({
          ...mark,
          linkId: item.id,
          owner: item.owned ? null : item.owner,
        })),
      ),
    };
  }
  if (type === "prepare") {
    const { rpc, lookup, remember } = await connect();
    const items = await lookup(url);
    const personal = items.find((item) => item.owned);
    if (items.length) await remember(url);
    const choices = personal ? [] : await rpc("collections.getAll");
    return {
      personal,
      discussions: items.filter((item) => !item.owned),
      comments: items.reduce((sum, item) => sum + item.commentCount, 0),
      choices: choices.map(asChoice),
    };
  }
  if (type === "save" && popup) {
    const { rpc, remember } = await connect();
    const link = await rpc("links.save", { url, title, collectionId }, true);
    await remember(url);
    return { id: link.id, archived: !!link.archivedAt };
  }
  if (!popup && ["discussions", "thread", "reply", "read"].includes(type)) {
    // The page may have left the list since its panel opened.
    const connection = await connect(url);
    if (!connection) throw new Error("changed");
    const { rpc, lookup } = connection;
    if (type === "read")
      return rpc(
        "notifications.markDiscussionRead",
        { commentIds: message.commentIds.slice(0, 500) },
        true,
      );
    if (type === "discussions") {
      const items = await lookup(pageKey(url));
      const lists = await Promise.all(
        items.map(async (item) => {
          const notes = await rpc("comment.getByLinkId", { linkId: item.id });
          return conversations(notes).map((group) => {
            const { root } = group;
            return {
              id: root.id,
              linkId: item.id,
              quote: root.quote,
              text: root.text,
              note: !root.quote && !root.rangeSelector,
              author: { name: root.author.name },
              owner: item.owned ? null : item.owner,
              comments: written(group).length,
              unread: within(group, unreadIn(item)).length,
            };
          });
        }),
      );
      return lists.flat();
    }
    const { linkId, focus, text } = message;
    // Comments first: one that arrives in between then counts as unread next
    // time, instead of being shown without its Inbox message being cleared.
    const notes = await rpc("comment.getByLinkId", { linkId });
    const [item] = await lookup(pageKey(url), { linkId });
    if (!item) throw new Error("changed");
    const group = conversations(notes).find((g) => g.root.id === focus);
    if (!group) throw new Error("changed");
    if (type === "reply") {
      if (!item.canComment || item.audience !== message.audience)
        throw new Error("changed");
      const parentId = message.parentId ?? focus;
      if (parentId !== focus && !group.replies.some((n) => n.id === parentId))
        throw new Error("changed");
      const reply = await rpc(
        "comment.create",
        { linkId, parentId, text, privateOnly: !message.shared },
        true,
      );
      return { id: linkId, focus: reply.id };
    }
    return {
      comments: written(group).map((n) => ({
        id: n.id,
        text: n.text,
        name: n.author.name,
        parentId: n.parentId,
      })),
      // Every comment here with an Inbox message to clear.
      unread: within(group, item.unread),
      canComment: item.canComment,
      audience: item.audience,
      shared: item.shared,
    };
  }
  // A new discussion, about the page or a passage on it.
  if (type === "comment" && !popup) {
    const { quote, text, range, linkId, invitee } = message;
    const { rpc, check, lookup, remember } = await connect();
    const privateOnly = !message.shared;
    let link;
    if (linkId) {
      [link] = await lookup(url, { linkId });
      if (!link?.canComment || link.audience !== message.audience)
        throw new Error("changed");
    } else {
      if (collectionId && message.shared) {
        const choices = (await rpc("collections.getAll")).map(asChoice);
        const choice = choices.find((c) => c.id === collectionId);
        if (choice?.audience !== message.audience) throw new Error("changed");
      }
      // A draft without a collection can join a copy saved in the meantime:
      // privateOnly refuses it below if others can read that copy. Otherwise
      // create refuses an existing copy, which may not be in the collection.
      link = await rpc(
        collectionId ? "links.create" : "links.save",
        {
          url,
          title,
          collectionId,
          privateOnly,
          variants: true,
        },
        true,
      );
    }
    const note = await rpc(
      "comment.create",
      {
        linkId: link.id,
        privateOnly,
        text,
        ...(range && {
          quote,
          rangeStart: range.startOffset,
          rangeEnd: range.endOffset,
          rangeSelector: JSON.stringify(range),
        }),
      },
      true,
    );
    await remember(url);
    // The comment stands whatever happens to the invitation. A lost answer
    // doesn't tell whether it was sent.
    const invited =
      !!invitee &&
      (await rpc(
        "sharing.invite",
        { linkId: link.id, email: invitee, role: "COMMENT", focusId: note.id },
        true,
      ).then(
        () => true,
        () => false,
      ));
    // Nothing of this reader's may come back after someone else signed in.
    check();
    return { id: link.id, focus: note.id, author: note.author, invited };
  }
  throw new Error("action");
}
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  handle(message, sender).then(
    (data) => respond({ data }),
    (error) => respond({ error: error.message }),
  );
  return true;
});

// Sync on a clock, never because of a page visit: the time of a request would
// otherwise reveal when the reader opens unrelated pages.
chrome.alarms.onAlarm.addListener(({ name }) => {
  if (name === "sync") return syncQuietly();
});
void chrome.alarms.get("sync").then((alarm) => {
  if (alarm?.periodInMinutes !== SYNC_MINUTES)
    return chrome.alarms.create("sync", { periodInMinutes: SYNC_MINUTES });
});
chrome.runtime.onStartup.addListener(() => void syncQuietly());
chrome.runtime.onInstalled.addListener(async () => {
  // Versions before 0.4 stored one key for each page.
  const old = Object.keys(await store.get(null));
  await store.remove(old.filter((key) => key.startsWith("clip:")));
  await syncQuietly();
});
