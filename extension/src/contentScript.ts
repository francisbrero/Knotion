import { productName } from "../../src/lib/brand";
import { article, fillChoices, library, request } from "./client";
import { rangeFinder, serialize } from "./range";
import styles from "./clipper.css";

const box = document.createElement("div");
const root = box.attachShadow({ mode: "closed" });
const sheet = new CSSStyleSheet();
sheet.replaceSync(styles);
root.adoptedStyleSheets = [sheet];
box.style.setProperty("all", "initial", "important");
box.style.setProperty("display", "contents", "important");
type SavedMark = {
  id: string;
  linkId: string;
  text: string;
  quote: string | null;
  author: { name: string | null };
  owner: string | null;
};
type Destination = {
  id: string;
  owner: string | null;
  audience: string;
  canComment: boolean;
  shared: boolean;
};
const marks = new Map<Range, SavedMark>();
let url = location.href;
let tool: HTMLElement | undefined;
let panel: HTMLElement | undefined;
let refreshTimer: number | undefined;
let change: ((range: Range) => void) | undefined;
let hint: HTMLElement | undefined;
let fontsAdded = false;
function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  parent: Node,
  text?: string,
  name?: string,
) {
  const el = document.createElement(tag);
  if (name) el.className = name;
  if (text) el.textContent = text;
  parent.appendChild(el);
  return el;
}
function mount() {
  if (!box.isConnected) document.documentElement.appendChild(box);
  if (fontsAdded) return;
  fontsAdded = true;
  for (const [name, file] of [
    ["KnotionSans", "dm-sans"],
    ["KnotionSerif", "newsreader"],
  ] as const) {
    const src = chrome.runtime.getURL("fonts/" + file + ".woff2");
    const font = new FontFace(name, "url(" + src + ")", { weight: "200 800" });
    document.fonts.add(font);
    void font.load().catch(() => {});
  }
}
function link(parent: Node, label: string, href: string, className?: string) {
  const a = element("a", parent, label, className);
  a.href = href;
  a.target = "_blank";
  a.rel = "noreferrer noopener";
  return a;
}
function toast(label: string, href?: string) {
  mount();
  root.querySelector(".toast")?.remove();
  const notice = element("div", root, label, "toast");
  notice.setAttribute("role", "status");
  if (href) link(notice, `View in ${productName} ↗`, href);
  setTimeout(() => notice.remove(), 5000);
}

function paint() {
  if ("highlights" in CSS)
    CSS.highlights.set("knotion-passages", new Highlight(...marks.keys()));
}
function dismiss() {
  window.clearInterval(refreshTimer);
  change = undefined;
  panel?.remove();
  panel = undefined;
  tool?.remove();
  tool = undefined;
  hint?.remove();
  if ("highlights" in CSS) CSS.highlights.delete("knotion-selection");
}

function openPanel(title: string) {
  dismiss();
  mount();
  const container = element("aside", root, "", "panel");
  panel = container;
  container.setAttribute("role", "dialog");
  container.setAttribute("aria-label", title);
  const head = element("header", container);
  const brand = element("div", head, "", "brand");
  const icon = element("img", brand);
  icon.alt = "";
  icon.src = chrome.runtime.getURL("icons/icon48.png");
  brand.append(productName);
  const close = element("button", head, "×", "close");
  close.setAttribute("aria-label", "Close");
  close.onclick = dismiss;
  return container;
}

function choice(
  parent: HTMLFieldSetElement,
  text: string,
  selected: boolean,
  action: () => void,
) {
  const row = element("label", parent);
  const input = element("input", row);
  input.name = "destination";
  input.type = "radio";
  input.checked = selected;
  input.onchange = () => {
    if (input.checked) action();
  };
  element("span", row, text);
  return input;
}

async function openEditor(initial: Range) {
  let range = initial;
  const source = url;
  const container = openPanel(`Save a highlight to ${productName}`);
  const form = element("form", container);
  element("h2", form, "Highlight");
  const quote = element("blockquote", form);
  element(
    "p",
    form,
    "Select a different phrase on the page to change the highlight.",
  );
  const noteLabel = element("label", form, "Add a note");
  const note = element("textarea", noteLabel);
  note.maxLength = 10000;
  note.rows = 2;
  note.placeholder = "What stood out?";
  const destination = element("fieldset", form);
  element("legend", destination, "Save to");
  destination.hidden = true;
  const label = element("label", form, "Collection");
  const select = element("select", label);
  label.hidden = true;
  const error = element("p", form);
  error.setAttribute("role", "alert");
  error.hidden = true;
  const footer = element("footer", form);
  const audience = element("small", footer, "Checking your library…");
  const save = element("button", footer, "Save highlight");
  save.disabled = true;
  let busy = false;
  let item: Destination | undefined;
  const showError = (message: string) => {
    error.hidden = false;
    error.textContent = message;
  };
  change = (next) => {
    if (busy) return;
    range = next;
    quote.textContent = next.toString().trim();
    const rect = next.getBoundingClientRect();
    container.classList.toggle(
      "left",
      rect.left + rect.width / 2 > window.innerWidth * 0.58,
    );
    if ("highlights" in CSS)
      CSS.highlights.set("knotion-selection", new Highlight(next));
  };
  change(range);
  window.getSelection()?.removeAllRanges();
  note.focus({ preventScroll: true });

  function signedOut() {
    audience.textContent = "Sign in, then reopen the highlight.";
    save.hidden = true;
    link(footer, "Sign in ↗", library, "action");
  }
  const info = await request({ type: "prepare", url: source });
  if (panel !== container) return;
  if (info.login) return signedOut();
  if (info.error) {
    audience.textContent = "";
    showError(info.error);
    return;
  }
  const { personal, discussions, choices } = info.data;
  if (personal || discussions.length) void restorePage(source);
  if (!personal) fillChoices(select, choices, audience);
  const choose = (next?: Destination) => {
    item = next;
    label.hidden = !!item;
    if (item) audience.textContent = item.audience;
    else select.dispatchEvent(new Event("change"));
  };
  if (discussions.length) {
    destination.hidden = false;
    choice(destination, "My library", true, () => choose(personal));
    for (const shared of discussions) {
      const option = choice(
        destination,
        "Shared by " +
          (shared.owner ?? "a reader") +
          (shared.canComment ? "" : " · View only"),
        false,
        () => choose(shared),
      );
      option.disabled = !shared.canComment;
    }
  }
  choose(personal);
  save.disabled = false;
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (
      location.href !== source ||
      range.toString().trim() !== quote.textContent
    ) {
      showError("This page changed. Select the passage again.");
      return;
    }
    busy =
      note.disabled =
      select.disabled =
      destination.disabled =
      save.disabled =
        true;
    error.hidden = true;
    save.textContent = "Saving…";
    const text = note.value.trim();
    const anchor = serialize(range);
    const result = await request({
      type: "highlight",
      url: source,
      title: document.title,
      quote: quote.textContent,
      text,
      range: anchor,
      collectionId: !item && select.value ? select.value : null,
      linkId: item?.id,
      shared:
        item?.shared ??
        !!choices.find(
          (c: Pick<Destination, "id" | "shared">) => c.id === select.value,
        )?.shared,
    });
    busy =
      note.disabled =
      select.disabled =
      destination.disabled =
      save.disabled =
        false;
    save.textContent = "Save highlight";
    if (result.login) return signedOut();
    if (result.error) return showError(result.error);
    if (panel === container) dismiss();
    if (location.href === source) {
      marks.set(range, {
        text,
        quote: quote.textContent,
        id: result.data.focus,
        linkId: result.data.id,
        author: result.data.author,
        owner: item && item !== personal ? (item.owner ?? "a reader") : null,
      });
      paint();
      toast("Highlight saved", article(result.data));
    }
  };
}

type Message = {
  id: string;
  name: string | null;
  text: string;
  parentId: string | null;
};
type Thread = {
  comments: Message[];
  canComment: boolean;
  shared: boolean;
  audience: string;
};
type Draft = { text: string; startedPrivate: boolean; parentId?: string };

async function openDiscussion(
  matches: SavedMark[],
  index = 0,
  drafts = new Map<string, Draft>(),
) {
  const mark = matches[index];
  if (!mark) return;
  const source = url;
  const container = openPanel("Highlight discussion");
  const form = element("form", container);
  const thread = { linkId: mark.linkId, focus: mark.id, url: source };
  element("h2", form, "Highlight discussion");
  if (matches.length > 1) {
    const picker = element("fieldset", form);
    element(
      "legend",
      picker,
      "Overlapping highlights (" + matches.length + ")",
    );
    matches.forEach((m, i) =>
      choice(
        picker,
        (m.owner ? "Shared by " + m.owner : "My library") +
          " · " +
          (m.text || m.quote || "Highlight").slice(0, 60),
        i === index,
        () => void openDiscussion(matches, i, drafts),
      ),
    );
  }
  element("blockquote", form, mark.quote ?? "Saved selection");
  const open = link(
    form,
    `Open discussion in ${productName} ↗`,
    article({ id: mark.linkId, focus: mark.id }),
  );
  const selected = form.querySelector<HTMLInputElement>("input:checked");
  if (selected) selected.focus();
  else open.focus({ preventScroll: true });
  const status = element("p", form, "Loading discussion…", "thread-status");
  status.setAttribute("role", "status");
  const messages = element("div", form, "", "thread");
  messages.setAttribute("role", "log");
  const target = element("div", form, "", "reply-target");
  target.hidden = true;
  const reference = element("span", target);
  const cancel = element("button", target, "×", "close");
  cancel.type = "button";
  cancel.setAttribute("aria-label", "Reply to the highlight instead");
  const label = element("label", form);
  const caption = element("span", label, "Reply to this highlight");
  const reply = element("textarea", label);
  reply.maxLength = 10000;
  reply.rows = 2;
  reply.placeholder = "Write a reply…";
  reply.value = drafts.get(mark.id)?.text ?? "";
  const review = element("label", form, "", "review");
  const consent = element("input", review);
  consent.type = "checkbox";
  review.append(
    " This article is now shared. Allow invited readers to see this draft.",
  );
  const footer = element("footer", form);
  const audience = element("small", footer);
  const send = element("button", footer, "Send reply");
  send.disabled = label.hidden = footer.hidden = review.hidden = true;
  let current: Thread | undefined;
  let parentId = drafts.get(mark.id)?.parentId;
  let sending = false;
  const update = () => {
    if (!current) return;
    const check = current.shared && drafts.get(mark.id)?.startedPrivate;
    if (!check) consent.checked = false;
    review.hidden = !check || !current.canComment;
    label.hidden = footer.hidden = !current.canComment && !reply.value;
    send.disabled =
      sending ||
      !current.canComment ||
      !reply.value.trim() ||
      (!!check && !consent.checked);
    audience.textContent = current.canComment
      ? current.audience
      : "You have view-only access.";
  };
  consent.onchange = update;
  const remember = () => {
    if (!current) return;
    if (reply.value) {
      drafts.set(mark.id, {
        text: reply.value,
        parentId,
        startedPrivate:
          !current.shared || !!drafts.get(mark.id)?.startedPrivate,
      });
    } else drafts.delete(mark.id);
    update();
  };
  reply.oninput = remember;
  function showTarget() {
    const parent = current?.comments.find((n) => n.id === parentId);
    target.hidden = !parent;
    caption.textContent = parent ? "Your reply" : "Reply to this highlight";
    reference.textContent = parent
      ? "Replying to " + (parent.name ?? "Reader") + " · " + parent.text
      : "";
  }
  function chooseParent(id?: string) {
    if (sending) return;
    parentId = id;
    showTarget();
    remember();
    reply.focus();
  }
  cancel.onclick = () => chooseParent();
  reply.onkeydown = (e) => {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      form.requestSubmit();
    }
  };

  // Refresh only the open panel on a visible tab. Keep the reader's place
  // and draft intact while new messages arrive or permissions change.
  let fetching = false;
  async function refresh() {
    if (fetching || sending || source !== location.href) return;
    fetching = true;
    const result = await request({ type: "thread", ...thread });
    fetching = false;
    if (panel !== container || source !== location.href || sending) return;
    if (result.login || result.changed) {
      dismiss();
      toast(
        result.error ?? `Sign in to ${productName} to view this discussion.`,
        library,
      );
      void restorePage(source);
      return;
    }
    if (result.error) {
      status.hidden = false;
      status.textContent = result.error;
      return;
    }
    const next: Thread = result.data;
    messages.classList.toggle("can-reply", next.canComment && next.shared);
    const previous = current?.comments ?? [];
    const append = previous.every((n, i) => n.id === next.comments[i]?.id);
    if (!append || previous.length !== next.comments.length) {
      const follow =
        !current ||
        messages.scrollHeight - messages.clientHeight - messages.scrollTop < 12;
      if (!append) messages.replaceChildren();
      const index = new Map(next.comments.map((n) => [n.id, n]));
      for (const message of next.comments.slice(append ? previous.length : 0)) {
        const byline = element("div", messages, "", "byline");
        const name = message.name ?? "Reader";
        const author = link(
          byline,
          name + " ↗",
          article({ id: thread.linkId, focus: message.id }),
        );
        author.title = `Open this comment in ${productName}`;
        const parent =
          message.parentId &&
          message.parentId !== thread.focus &&
          index.get(message.parentId);
        if (parent) element("span", byline, "to " + (parent.name ?? "Reader"));
        const respond = element("button", byline, "Reply");
        respond.type = "button";
        respond.setAttribute("aria-label", "Reply to " + name);
        respond.onclick = () => chooseParent(message.id);
        element("p", messages, message.text);
      }
      if (follow) messages.scrollTop = messages.scrollHeight;
    }
    current = next;
    showTarget();
    status.hidden = next.canComment || !!reply.value;
    status.textContent = "You have view-only access.";
    update();
  }
  refreshTimer = window.setInterval(() => {
    if (document.visibilityState === "visible") void refresh();
  }, 15000);
  await refresh();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (send.disabled || !current || source !== location.href) return;
    sending = send.disabled = reply.disabled = true;
    const picker = form.querySelector("fieldset");
    if (picker) picker.disabled = true;
    send.textContent = "Sending…";
    const response = await request({
      type: "reply",
      text: reply.value.trim(),
      parentId,
      shared: current.shared,
      ...thread,
    });
    if (panel !== container || source !== location.href) return;
    if (response.login || response.error) {
      status.hidden = false;
      status.textContent =
        response.error ?? `Sign in to ${productName} to reply.`;
      sending = reply.disabled = false;
      if (picker) picker.disabled = false;
      send.textContent = "Send reply";
      update();
      if (response.changed) void refresh();
      return;
    }
    dismiss();
    toast("Reply sent", article(response.data));
  };
}

function hit(range: Range, event: MouseEvent) {
  return Array.from(range.getClientRects()).some(
    (r) =>
      event.clientX >= r.left &&
      event.clientX <= r.right &&
      event.clientY >= r.top &&
      event.clientY <= r.bottom,
  );
}

function position(el: HTMLElement, x: number, y: number) {
  const top = Math.min(y, innerHeight - el.offsetHeight - 8);
  el.style.left =
    Math.max(8, Math.min(x, innerWidth - el.offsetWidth - 8)) + "px";
  el.style.top = Math.max(8, top) + "px";
}
function selection(event: MouseEvent | KeyboardEvent) {
  if (!event.isTrusted || event.target === box) return;
  tool?.remove();
  const selected = window.getSelection();
  if (!selected?.rangeCount || selected.isCollapsed) return;
  if (
    document.activeElement?.matches("textarea,input,select,[contenteditable]")
  )
    return;
  const range = selected.getRangeAt(0).cloneRange();
  if (
    range.commonAncestorContainer.getRootNode() !== document ||
    range.startContainer.parentElement?.closest(
      "textarea,input,select,[contenteditable]",
    ) ||
    !range.toString().trim()
  )
    return;
  if (range.toString().length > 20000) {
    toast("Choose a passage shorter than 20,000 characters.");
    return;
  }
  if (change) return change(range);
  const r = range.getBoundingClientRect();
  mount();
  const button = element("button", root, "Highlight", "tool");
  tool = button;
  const x = event instanceof MouseEvent ? event.clientX : r.left;
  position(
    button,
    x - button.offsetWidth / 2,
    r.top > 54 ? r.top - 48 : r.bottom + 8,
  );
  button.onmousedown = (e) => e.preventDefault();
  button.onclick = () => void openEditor(range);
  if (event instanceof KeyboardEvent) button.focus({ preventScroll: true });
}

let generation = 0;
async function restorePage(page: string) {
  const requestId = ++generation;
  const result = await request({ type: "restore", url: page });
  if (location.href !== page || requestId !== generation) return;
  if (!result.data && !result.login) return;
  marks.clear();
  hint?.remove();
  const restore = rangeFinder();
  for (const mark of result.data ?? []) {
    const range = restore(mark);
    if (range) marks.set(range, { ...mark, quote: range.toString().trim() });
  }
  paint();
}
function pageChanged() {
  if (location.href === url) return;
  url = location.href;
  dismiss();
  marks.clear();
  paint();
  void restorePage(url);
}

if (location.origin === API_BASE_URL) {
  // A reader opening the original from the app has already chosen the page.
  // Record its fingerprint locally so a first visit can show shared marks.
  const rememberOriginal = (event: MouseEvent) => {
    if (
      !event.isTrusted ||
      event.button > 1 ||
      !(event.target instanceof Element)
    )
      return;
    const anchor = event.target.closest<HTMLAnchorElement>(
      "a[data-knotion-original]",
    );
    if (anchor) void request({ type: "original", url: anchor.href });
  };
  document.addEventListener("click", rememberOriginal, true);
  document.addEventListener("auxclick", rememberOriginal, true);
} else {
  chrome.runtime.onMessage.addListener((message, sender) => {
    if (
      sender.id === chrome.runtime.id &&
      message.type === "show-highlights" &&
      message.url === location.href
    ) {
      pageChanged();
      void restorePage(url);
    }
  });
  window.addEventListener("focus", () => {
    if (marks.size && !panel) void restorePage(location.href);
  });
  document.addEventListener("mouseup", (e) => {
    pageChanged();
    selection(e);
  });
  // Allow shift+arrow to adjust the selection before focusing the action.
  document.addEventListener("keyup", (e) => {
    if (e.key === "Escape") dismiss();
    if (e.key === "Shift" && !panel) selection(e);
  });
  // Keep typing inside the clipper from triggering the article's shortcuts.
  for (const type of ["keydown", "keyup", "keypress", "beforeinput", "input"]) {
    root.addEventListener(type, (e) => {
      if (type === "keydown" && (e as KeyboardEvent).key === "Escape")
        dismiss();
      e.stopPropagation();
    });
  }
  document.addEventListener("mousedown", (e) => {
    if (e.target !== box) tool?.remove();
  });
  window.addEventListener(
    "scroll",
    () => {
      tool?.remove();
      hint?.remove();
    },
    true,
  );
  let hovered: Range | undefined;
  document.addEventListener("click", (event) => {
    if (
      !event.isTrusted ||
      !marks.size ||
      panel ||
      event.target === box ||
      !window.getSelection()?.isCollapsed ||
      event.defaultPrevented ||
      (event.target instanceof Element &&
        event.target.closest(
          "a,button,input,textarea,select,[contenteditable],[role=button]",
        ))
    )
      return;
    const matches = [...marks]
      .filter(([range]) => hit(range, event))
      .map(([, mark]) => mark);
    if (matches.length) void openDiscussion(matches);
  });
  document.addEventListener("mousemove", (event) => {
    if (!marks.size || panel) return;
    for (const [range, mark] of marks) {
      if (hit(range, event)) {
        if (hovered === range && hint?.isConnected) return;
        hovered = range;
        hint?.remove();
        mount();
        hint = element("div", root, undefined, "tooltip");
        const byline = (mark.author.name ?? "Reader") + " · Click to discuss";
        element("strong", hint, byline);
        if (mark.text) element("p", hint, mark.text);
        position(hint, event.clientX + 10, event.clientY + 18);
        return;
      }
    }
    hint?.remove();
  });
  window.addEventListener("popstate", pageChanged);
  window.addEventListener("hashchange", pageChanged);
  window.navigation?.addEventListener("navigatesuccess", pageChanged);
  void restorePage(url);
}
