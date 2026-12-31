import { conversations } from "../../src/lib/threads";

// Only extension pages and the isolated content script talk to this worker.
// The app's HttpOnly NextAuth cookie stays in Chrome's cookie jar.
async function rpc(name, input, write = false) {
  const body = JSON.stringify({ json: input });
  const url = new URL("/api/trpc/" + name, API_BASE_URL);
  if (!write && input !== undefined) url.searchParams.set("input", body);
  const response = await fetch(url, {
    method: write ? "POST" : "GET",
    body: write ? body : undefined,
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(16000),
  });
  const data = await response.json();
  if (response.status === 401) throw new Error("login");
  if (response.status === 404) throw new Error("changed");
  if (response.status === 409) throw new Error("duplicate");
  if (!response.ok || !data.result) throw new Error("request");
  return data.result.data.json;
}

// Remember only a fingerprint on this browser. Don't send every page a user
// visits to the app just to discover whether it has highlights.
async function marker(url) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(url),
  );
  return "clip:" + btoa(String.fromCharCode(...new Uint8Array(hash)));
}
async function remember(url) {
  const key = await marker(url);
  await chrome.storage.local.set({ [key]: true }).catch(() => {});
}
const lookup = (url, highlights = false) =>
  rpc("links.forPage", { url, highlights });
const shared = (collection) =>
  collection.visibility === "SHARED" || collection._count.invitations > 0;

async function handle(message, sender) {
  const { type, url, title, collectionId } = message;
  const popup = sender.url === chrome.runtime.getURL("popup.html");
  const original =
    type === "original" && new URL(sender.url).origin === API_BASE_URL;
  if (
    sender.id !== chrome.runtime.id ||
    (!popup && (sender.frameId !== 0 || (!original && sender.url !== url)))
  )
    throw new Error("source");
  const address = new URL(url);
  if (
    !["http:", "https:"].includes(address.protocol) ||
    address.username ||
    address.password
  )
    throw new Error("invalid");
  if (original) return remember(url);
  if (type === "restore" && !popup) {
    const key = await marker(url);
    if (!(await chrome.storage.local.get(key))[key]) return [];
    const items = await lookup(url, true);
    return items.flatMap((item) =>
      item.highlights.map((mark) => ({
        ...mark,
        linkId: item.id,
        owner: item.owned ? null : item.owner,
      })),
    );
  }
  if (type === "prepare") {
    const items = await lookup(url);
    const personal = items.find((item) => item.owned);
    if (items.length) await remember(url);
    const choices = personal ? [] : await rpc("collections.getAll");
    return {
      personal,
      discussions: items.filter((item) => !item.owned),
      choices: choices.map((c) => ({
        id: c.id,
        name: c.name,
        shared: shared(c),
      })),
    };
  }
  if (type === "save" && popup) {
    const link = await rpc("links.save", { url, title, collectionId }, true);
    return { id: link.id, archived: !!link.archivedAt };
  }
  if (!popup && (type === "thread" || type === "reply")) {
    const { linkId, focus, text } = message;
    const item = (await lookup(url)).find((item) => item.id === linkId);
    if (!item) throw new Error("changed");
    const notes = await rpc("comment.getByLinkId", { linkId });
    const group = conversations(notes).find((g) => g.root.id === focus);
    if (!group || !(group.root.quote || group.root.rangeSelector))
      throw new Error("changed");
    if (type === "reply") {
      if (!item.canComment || item.shared !== message.shared)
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
    const comments = [group.root, ...group.replies]
      .filter((n) => n.text)
      .map((n) => ({
        id: n.id,
        text: n.text,
        name: n.author.name,
        parentId: n.parentId,
      }));
    return {
      comments,
      canComment: item.canComment,
      audience: item.audience,
      shared: item.shared,
    };
  }
  if (type === "highlight" && !popup) {
    const { quote, text, range, linkId } = message;
    // New pages use create so a concurrent save to a shared collection
    // cannot silently change the audience of a private draft.
    let link;
    if (linkId) {
      link = (await lookup(url)).find((item) => item.id === linkId);
      if (!link?.canComment || link.shared !== message.shared)
        throw new Error("changed");
    } else {
      link = await rpc("links.create", { url, title, collectionId }, true);
    }
    const note = await rpc(
      "comment.create",
      {
        linkId: link.id,
        privateOnly: !message.shared,
        quote,
        text,
        rangeStart: range.startOffset,
        rangeEnd: range.endOffset,
        rangeSelector: JSON.stringify(range),
      },
      true,
    );
    await remember(url);
    return { id: link.id, focus: note.id, author: note.author };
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
