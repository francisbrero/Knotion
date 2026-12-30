import { article, fillChoices, library, request } from "./client";
import { restore, serialize } from "./range";
import styles from "./clipper.css";

const box = document.createElement("div");
const root = box.attachShadow({ mode: "closed" });
const sheet = new CSSStyleSheet();
sheet.replaceSync(styles);
root.adoptedStyleSheets = [sheet];
box.style.setProperty("all", "initial", "important");
box.style.setProperty("display", "contents", "important");
const marks = new Map<Range, string>();
let url = location.href;
let tool: HTMLElement | undefined;
let panel: HTMLElement | undefined;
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
  ]) {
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
  if (href) link(notice, "View in Knotion ↗", href);
  setTimeout(() => notice.remove(), 5000);
}

function paint() {
  if ("highlights" in CSS)
    CSS.highlights.set("knotion-passages", new Highlight(...marks.keys()));
}
function dismiss() {
  change = undefined;
  panel?.remove();
  panel = undefined;
  tool?.remove();
  tool = undefined;
  hint?.remove();
  if ("highlights" in CSS) CSS.highlights.delete("knotion-selection");
}

async function openEditor(initial: Range) {
  dismiss();
  mount();
  let range = initial;
  const source = url;
  const container = element("aside", root, "", "panel");
  panel = container;
  container.setAttribute("role", "dialog");
  container.setAttribute("aria-label", "Save a highlight to Knotion");
  const head = element("header", container);
  const brand = element("div", head, "", "brand");
  const icon = element("img", brand);
  icon.alt = "";
  icon.src = chrome.runtime.getURL("icons/icon48.png");
  brand.append("Knotion");
  const close = element("button", head, "×", "close");
  close.setAttribute("aria-label", "Close");
  close.onclick = dismiss;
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
  let itemId: string | undefined;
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
  itemId = info.data.id;
  if (itemId) {
    const shared = info.data.shared;
    audience.textContent = shared.length
      ? "Shared with " + shared.join(", ")
      : "Only you";
    void restorePage(source);
  } else {
    label.hidden = false;
    fillChoices(select, info.data.choices, audience);
  }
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
    busy = note.disabled = select.disabled = save.disabled = true;
    error.hidden = true;
    save.textContent = "Saving…";
    const text = note.value.trim();
    const result = await request({
      type: "highlight",
      url: source,
      title: document.title,
      quote: quote.textContent,
      text,
      range: serialize(range),
      collectionId: select.value || null,
      linkId: itemId,
    });
    busy = note.disabled = select.disabled = save.disabled = false;
    save.textContent = "Save highlight";
    if (result.login) return signedOut();
    if (result.error) return showError(result.error);
    if (panel === container) dismiss();
    if (location.href === source) {
      marks.set(range, text);
      paint();
      toast("Highlight saved", article(result.data));
    }
  };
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

async function restorePage(page: string) {
  const result = await request({ type: "restore", url: page });
  if (location.href !== page || !result.data) return;
  for (const mark of result.data) {
    const range = restore(mark.rangeSelector, mark.quote);
    if (
      range &&
      !Array.from(marks.keys()).some(
        (saved) =>
          saved.startContainer === range.startContainer &&
          saved.startOffset === range.startOffset &&
          saved.endContainer === range.endContainer &&
          saved.endOffset === range.endOffset,
      )
    )
      marks.set(range, mark.text);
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

if (location.origin !== API_BASE_URL) {
  document.addEventListener("mouseup", (e) => {
    pageChanged();
    selection(e);
  });
  // Allow shift+arrow to adjust the selection before focusing the action.
  document.addEventListener("keyup", (e) => {
    if (e.key === "Escape") dismiss();
    if (e.key === "Shift" && !panel) selection(e);
  });
  root.addEventListener("keydown", (e) => {
    if ((e as KeyboardEvent).key === "Escape") dismiss();
    e.stopPropagation();
  });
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
  document.addEventListener("mousemove", (event) => {
    if (!marks.size || panel) return;
    for (const [range, text] of marks) {
      if (!text) continue;
      if (
        Array.from(range.getClientRects()).some(
          (r) =>
            event.clientX >= r.left &&
            event.clientX <= r.right &&
            event.clientY >= r.top &&
            event.clientY <= r.bottom,
        )
      ) {
        if (hovered === range && hint?.isConnected) return;
        hovered = range;
        hint?.remove();
        mount();
        hint = element("div", root, text, "tooltip");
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
