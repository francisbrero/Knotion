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
  if (response.status === 409) throw new Error("duplicate");
  if (!response.ok || !data.result) throw new Error("request");
  return data.result.data.json;
}

// Remember only a fingerprint on this browser. Don't send every page a user
// visits to Knotion just to discover whether it has highlights.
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
const lookup = (url) => rpc("links.getByUrl", { url, optional: true });
const shared = (collection) =>
  collection.visibility === "SHARED" || collection._count.invitations > 0;

async function handle(message, sender) {
  const { type, url, title, collectionId } = message;
  const popup = sender.url === chrome.runtime.getURL("popup.html");
  if (
    sender.id !== chrome.runtime.id ||
    (!popup && (sender.frameId !== 0 || sender.url !== url))
  )
    throw new Error("source");
  const address = new URL(url);
  if (
    !["http:", "https:"].includes(address.protocol) ||
    address.username ||
    address.password
  )
    throw new Error("invalid");
  if (type === "restore" && !popup) {
    const key = await marker(url);
    if (!(await chrome.storage.local.get(key))[key]) return [];
    const item = await lookup(url);
    if (!item) return [];
    const notes = await rpc("comment.getByLinkId", { linkId: item.id });
    return notes
      .filter((n) => n.rangeSelector)
      .map(({ rangeSelector, quote, text }) => ({
        rangeSelector,
        quote,
        text,
      }));
  }
  if (type === "prepare") {
    const item = await lookup(url);
    if (item) {
      await remember(url);
      return {
        id: item.id,
        archived: !!item.archivedAt,
        shared: item.collections
          .map((row) => row.collection)
          .filter(shared)
          .map((c) => c.name),
      };
    }
    const choices = await rpc("collections.getAll");
    return {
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
  if (type === "highlight" && !popup) {
    const { quote, text, range, linkId } = message;
    // New pages use create so a concurrent save to a shared collection
    // cannot silently change the audience of a private draft.
    const link = linkId
      ? await lookup(url)
      : await rpc("links.create", { url, title, collectionId }, true);
    if (!link || (linkId && link.id !== linkId)) throw new Error("changed");
    const note = await rpc(
      "comment.create",
      {
        linkId: link.id,
        quote,
        text,
        rangeStart: range.startOffset,
        rangeEnd: range.endOffset,
        rangeSelector: JSON.stringify(range),
      },
      true,
    );
    await remember(url);
    return { id: link.id, focus: note.id };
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
