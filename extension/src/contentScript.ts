import { productName } from "../../src/lib/brand";
import { pageKey } from "../../src/lib/page";
import { article, fillChoices, library, plural, request } from "./client";
import { createMarker, type Place } from "./marker";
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
  note?: boolean;
};
type Discussion = SavedMark & { comments: number; unread: number };
type Restored = {
  links: string[];
  comments: number;
  unread: number;
  settings: { place?: Place; everywhere: boolean; site: boolean };
  marks: (SavedMark & Parameters<ReturnType<typeof rangeFinder>>[0])[];
};
type Destination = {
  id: string;
  owned: boolean;
  owner: string | null;
  audience: string;
  canComment: boolean;
  shared: boolean;
};
type Choice = { id: string; name: string; shared: boolean; audience: string };
const marks = new Map<Range, SavedMark>();
// Panels and marks belong to a page, whatever section the reader jumps to.
const currentPage = () => pageKey(location.href);
let url = currentPage();
// Set while a list or thread is open, but not the highlight editor: brings the
// panel in line with the links the reader can still open.
let updatePanel: ((links: string[]) => void) | undefined;
let fromMarker = false;
// Whether the open panel holds something the reader hasn't sent.
let unsent: (() => boolean) | undefined;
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
const marker = createMarker(box, root, {
  mount,
  open: () => {
    if (!drafting()) void openList();
  },
  move: (place) => void request({ type: "marker", url: location.href, place }),
});

// Opening something else would throw an unsent draft away.
function drafting() {
  const found = !!unsent?.();
  if (found) toast("Send your draft or close it first.");
  return found;
}

function dismiss() {
  window.clearInterval(refreshTimer);
  change = undefined;
  updatePanel = undefined;
  unsent = undefined;
  fromMarker = false;
  panel?.remove();
  panel = undefined;
  tool?.remove();
  tool = undefined;
  hint?.remove();
  if ("highlights" in CSS) CSS.highlights.delete("knotion-selection");
}

// Closing by hand returns the focus to where the panel was opened from.
function close() {
  const focus = fromMarker;
  dismiss();
  if (focus) marker.focus();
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
  const button = element("button", head, "×", "close");
  button.setAttribute("aria-label", "Close");
  button.onclick = close;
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

// Asks again when the readers of a draft are not those it was written for.
function confirmation(parent: HTMLFormElement) {
  const review = element("label", parent, "", "review");
  const consent = element("input", review);
  consent.type = "checkbox";
  review.append(
    " Who can read this changed. Send it to the readers shown below.",
  );
  review.hidden = true;
  return { review, consent };
}

// Starts a discussion about the passage, or about the whole page without one.
async function openEditor(initial?: Range) {
  let range = initial;
  const source = url;
  const copy = initial
    ? {
        title: `Save a highlight to ${productName}`,
        heading: "Highlight",
        label: "Add a note",
        placeholder: "What stood out?",
        passage: "highlight",
        send: "Save highlight",
        sending: "Saving…",
        sent: "Highlight saved",
        moved: "This page changed. Select the passage again.",
      }
    : {
        title: "Discuss this page",
        heading: "Discuss this page",
        label: "Comment",
        placeholder: "What do you think of this page?",
        passage: "passage",
        send: "Send comment",
        sending: "Sending…",
        sent: "Comment sent",
        moved: "This page changed. Reopen this panel.",
      };
  const container = openPanel(copy.title);
  const form = element("form", container);
  element("h2", form, copy.heading);
  const quote = element("blockquote", form);
  const hint = element("p", form);
  const detach = element("button", form, "Remove passage", "quiet");
  detach.type = "button";
  const noteLabel = element("label", form, copy.label);
  const note = element("textarea", noteLabel);
  note.maxLength = 10000;
  note.rows = 2;
  note.placeholder = copy.placeholder;
  const destination = element("fieldset", form);
  const legend = element("legend", destination, "Save to");
  destination.hidden = true;
  const label = element("label", form, "Collection");
  const select = element("select", label);
  label.hidden = true;
  const invitation = element("label", form, "Invite someone by email");
  const invitee = element("input", invitation);
  invitee.type = "email";
  invitee.maxLength = 254;
  invitee.placeholder = "Optional";
  element(
    "small",
    invitation,
    "Once they accept, they can read and comment on everything here.",
  );
  invitation.hidden = true;
  const error = element("p", form);
  error.setAttribute("role", "alert");
  error.hidden = true;
  const { review, consent } = confirmation(form);
  const footer = element("footer", form);
  const audience = element("small", footer, "Checking your library…");
  const save = element("button", footer, copy.send);
  let busy = false;
  let item: Destination | undefined;
  let choices: Choice[] | undefined;
  const showError = (message: string) => {
    error.hidden = false;
    error.textContent = message;
  };
  const update = () => {
    quote.hidden = !range;
    detach.hidden = !range || !!initial;
    hint.textContent = range
      ? `Select a different phrase on the page to change the ${copy.passage}.`
      : "To discuss one passage, select it on the page.";
    note.disabled =
      detach.disabled =
      select.disabled =
      destination.disabled =
      consent.disabled =
        busy;
    // A hidden field must not hold the form back with an unfinished address.
    invitee.disabled = busy || invitation.hidden;
    save.textContent = busy ? copy.sending : copy.send;
    save.disabled =
      busy ||
      !choices ||
      (!range && !note.value.trim()) ||
      (!review.hidden && !consent.checked);
  };
  const pick = (next?: Range) => {
    if (busy) return;
    range = next;
    quote.textContent = next?.toString().trim() ?? "";
    if (next) {
      const rect = next.getBoundingClientRect();
      container.classList.toggle(
        "left",
        rect.left + rect.width / 2 > window.innerWidth * 0.58,
      );
    }
    if ("highlights" in CSS) {
      if (next) CSS.highlights.set("knotion-selection", new Highlight(next));
      else CSS.highlights.delete("knotion-selection");
    }
    update();
  };
  change = pick;
  unsent = () =>
    !!note.value.trim() || !!invitee.value.trim() || (!initial && !!range);
  pick(range);
  detach.onclick = () => {
    pick();
    note.focus({ preventScroll: true });
  };
  note.oninput = consent.onchange = update;
  window.getSelection()?.removeAllRanges();
  note.focus({ preventScroll: true });

  function signedOut() {
    audience.textContent = "Sign in, then reopen this panel.";
    save.hidden = true;
    link(footer, "Sign in ↗", library, "action");
  }
  // Agreeing to one audience says nothing about another.
  const reset = () => {
    consent.checked = false;
    update();
  };
  select.addEventListener("change", reset);
  const choose = (next?: Destination) => {
    item = next;
    label.hidden = !!item;
    invitation.hidden = !!item && !item.owned;
    if (item) audience.textContent = item.audience;
    else select.dispatchEvent(new Event("change"));
    reset();
  };
  // Shows where the draft can go. After a change it stays where it was going,
  // if that is still possible.
  async function load() {
    const info = await request({ type: "prepare", url: location.href });
    if (panel !== container) return;
    if (info.login) return signedOut();
    if (info.error) {
      if (!choices) audience.textContent = "";
      return showError(info.error);
    }
    const personal: Destination | undefined = info.data.personal;
    const discussions: Destination[] = info.data.discussions;
    const folder = select.value;
    choices = info.data.choices as Choice[];
    if (personal || discussions.length) void restorePage();
    fillChoices(select, choices, audience);
    if (choices.some((c) => c.id === folder)) select.value = folder;
    const kept = discussions.find((d) => d.id === item?.id && d.canComment);
    if (item && !item.owned && !kept)
      showError(
        "You can’t comment on that reader’s copy anymore. This draft will go to your library.",
      );
    destination.hidden = !discussions.length;
    destination.replaceChildren(legend);
    choice(destination, "My library", !kept, () => choose(personal));
    for (const shared of discussions) {
      const option = choice(
        destination,
        "Shared by " +
          (shared.owner ?? "a reader") +
          (shared.canComment ? "" : " · View only"),
        shared === kept,
        () => choose(shared),
      );
      option.disabled = !shared.canComment;
    }
    choose(kept ?? personal);
  }
  await load();
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    if (
      currentPage() !== source ||
      (range && range.toString().trim() !== quote.textContent)
    ) {
      showError(copy.moved);
      return;
    }
    busy = true;
    error.hidden = true;
    update();
    const text = note.value.trim();
    const folder = item
      ? undefined
      : choices?.find((c) => c.id === select.value);
    const guest = invitation.hidden ? "" : invitee.value.trim();
    const result = await request({
      type: "comment",
      url: location.href,
      title: document.title,
      ...(range && { quote: quote.textContent, range: serialize(range) }),
      text,
      collectionId: folder?.id,
      linkId: item?.id,
      shared: !!(item ?? folder)?.shared,
      audience: (item ?? folder)?.audience,
      invitee: guest,
    });
    if (result.changed) {
      // An app may have moved on to a page that is none of our business.
      if (panel !== container || currentPage() !== source) return;
      await load();
      review.hidden = false;
      footer.scrollIntoView({ block: "nearest" });
    }
    busy = false;
    update();
    if (result.login) return signedOut();
    if (result.changed) return;
    if (result.error) return showError(result.error);
    if (panel === container) dismiss();
    if (currentPage() === source) {
      if (range)
        marks.set(range, {
          text,
          quote: quote.textContent,
          id: result.data.focus,
          linkId: result.data.id,
          author: result.data.author,
          owner: item && !item.owned ? (item.owner ?? "a reader") : null,
        });
      paint();
      toast(
        !guest
          ? copy.sent
          : result.data.invited
            ? `${copy.sent} and ${guest} invited`
            : `${copy.sent}. Check in ${productName} who is invited.`,
        article(result.data),
      );
      void restorePage();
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
  unread: string[];
};
// Once the audience shown with a draft has changed, it needs confirmation, also
// if it changes back: the reader may have added something in between.
type Draft = {
  text: string;
  audience: string;
  moved?: boolean;
  parentId?: string;
};

async function openList() {
  const source = url;
  const container = openPanel("Discussions on this page");
  fromMarker = true;
  const body = element("div", container, "", "discussions");
  const heading = element("h2", body, "Discussions on this page");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  element("button", body, "Discuss this page", "start").onclick = () => {
    void openEditor();
    fromMarker = true;
  };
  const status = element("p", body, "Loading discussions…", "thread-status");
  status.setAttribute("role", "status");
  const list = element("div", body);
  const footer = element("footer", body, "", "hide-marker");
  // The list pushes these down. Show them once it is in place, so that a click
  // doesn't land on something else.
  footer.hidden = true;
  for (const [label, hide] of [
    ["Hide on this site", { site: true }],
    ["Hide on all sites", { everywhere: true }],
  ] as const) {
    element("button", footer, label, "quiet").onclick = async () => {
      const hidden = await request({
        type: "marker",
        url: location.href,
        hide,
      });
      if (hidden.error) return toast(hidden.error);
      marker.remove();
      if (panel === container) dismiss();
      toast("Marker hidden. Use the toolbar button to show it again.");
    };
  }

  let shown: string | undefined;
  let linkIds: string[] = [];
  let latest = 0;
  const refresh = async (links: string[]) => {
    const turn = ++latest;
    // Take revoked discussions away now, even if the next request fails.
    if (linkIds.some((id) => !links.includes(id))) {
      linkIds = [];
      shown = undefined;
      list.replaceChildren();
      status.hidden = false;
      status.textContent = "Loading discussions…";
    }
    const result = await request({ type: "discussions", url: location.href });
    if (panel !== container || source !== currentPage() || turn !== latest)
      return;
    footer.hidden = false;
    if (result.login || result.error) {
      // Keep a list that is already there. Lost access closes it elsewhere.
      if (shown === undefined)
        status.textContent =
          result.error ?? `Sign in to ${productName} to view discussions.`;
      return;
    }
    const answer = JSON.stringify(result.data);
    if (answer === shown) return;
    shown = answer;
    const threads: Discussion[] = result.data;
    linkIds = threads.map((thread) => thread.linkId);
    status.hidden = threads.length > 0;
    status.textContent =
      "No discussions yet. Start one about the page, or select a passage.";
    const focused = list.contains(root.activeElement);
    list.replaceChildren();
    for (const thread of threads) {
      const item = element("button", list, "", "thread-item");
      const name = thread.author.name ?? "Reader";
      if (thread.note) element("span", item, thread.text || "Page note");
      else element("q", item, thread.quote ?? "Saved selection");
      element(
        "small",
        item,
        [
          thread.note ? "Page note by " + name : name,
          thread.owner && "Shared by " + thread.owner,
          plural(thread.comments, "comment"),
        ]
          .filter(Boolean)
          .join(" · "),
      );
      if (thread.unread) element("b", item, thread.unread + " unread");
      item.onclick = () => {
        void openDiscussion([thread]);
        fromMarker = true;
      };
    }
    if (focused) heading.focus({ preventScroll: true });
  };
  updatePanel = (links) => void refresh(links);
  await refresh([]);
}

async function openDiscussion(
  matches: SavedMark[],
  index = 0,
  drafts = new Map<string, Draft>(),
) {
  const mark = matches[index];
  if (!mark) return;
  const source = url;
  const subject = mark.note ? "page note" : "highlight";
  const title = mark.note ? "Page note" : "Highlight discussion";
  const container = openPanel(title);
  const rows = new Map<SavedMark, Element | null>();
  // Losing one of several overlapping highlights keeps the others, with what the
  // reader is writing or sending there.
  const keep = (left: SavedMark[]) => {
    for (const m of matches.filter((m) => !left.includes(m))) {
      drafts.delete(m.id);
      rows.get(m)?.remove();
    }
    matches = left;
    if (!left.length) dismiss();
    else if (!left.includes(mark)) void openDiscussion(left, 0, drafts);
    else if (left.length === 1) picker.remove();
    else legend.textContent = overlapping();
  };
  updatePanel = (links) =>
    keep(matches.filter((m) => links.includes(m.linkId)));
  // Includes replies to overlapping highlights.
  unsent = () => drafts.size > 0;
  const form = element("form", container);
  const thread = { linkId: mark.linkId, focus: mark.id };
  const seen = new Set<string>();
  element("h2", form, title);
  const overlapping = () => "Overlapping highlights (" + matches.length + ")";
  const picker = element("fieldset", form);
  const legend = element("legend", picker, overlapping());
  for (const m of matches) {
    const input = choice(
      picker,
      (m.owner ? "Shared by " + m.owner : "My library") +
        " · " +
        (m.text || m.quote || "Highlight").slice(0, 60),
      m === mark,
      () => void openDiscussion(matches, matches.indexOf(m), drafts),
    );
    rows.set(m, input.parentElement);
  }
  if (matches.length === 1) picker.remove();
  if (!mark.note) element("blockquote", form, mark.quote ?? "Saved selection");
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
  cancel.setAttribute("aria-label", "Reply to the " + subject + " instead");
  const label = element("label", form);
  const caption = element("span", label, "Reply to this " + subject);
  const reply = element("textarea", label);
  reply.maxLength = 10000;
  reply.rows = 2;
  reply.placeholder = "Write a reply…";
  reply.value = drafts.get(mark.id)?.text ?? "";
  const { review, consent } = confirmation(form);
  const footer = element("footer", form);
  const audience = element("small", footer);
  const send = element("button", footer, "Send reply");
  send.disabled = label.hidden = footer.hidden = true;
  let current: Thread | undefined;
  let parentId = drafts.get(mark.id)?.parentId;
  let sending = false;
  const update = () => {
    if (!current) return;
    const draft = drafts.get(mark.id);
    if (draft && draft.audience !== current.audience) {
      draft.audience = current.audience;
      draft.moved = true;
      consent.checked = false;
    }
    const check = !!draft?.moved;
    if (!check) consent.checked = false;
    review.hidden = !check || !current.canComment;
    label.hidden = footer.hidden = !current.canComment && !reply.value;
    send.disabled =
      sending ||
      !current.canComment ||
      !reply.value.trim() ||
      (check && !consent.checked);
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
        audience: drafts.get(mark.id)?.audience ?? current.audience,
        moved: drafts.get(mark.id)?.moved,
      });
    } else drafts.delete(mark.id);
    update();
  };
  reply.oninput = remember;
  function showTarget() {
    const parent = current?.comments.find((n) => n.id === parentId);
    target.hidden = !parent;
    caption.textContent = parent ? "Your reply" : "Reply to this " + subject;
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
    if (fetching || sending || source !== currentPage()) return;
    fetching = true;
    const result = await request({
      type: "thread",
      url: location.href,
      ...thread,
    });
    fetching = false;
    if (panel !== container || source !== currentPage() || sending) return;
    if (result.login || result.changed) {
      toast(
        result.error ?? `Sign in to ${productName} to view this discussion.`,
        library,
      );
      // Only this discussion is known to be gone. The others check themselves.
      keep(result.login ? [] : matches.filter((m) => m !== mark));
      void restorePage();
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
    void acknowledge(next);
  }
  // Clear the Inbox messages for what is on screen. Only comments that are new
  // in this panel count, so later refreshes don't undo "Mark unread".
  async function acknowledge(shown: Thread) {
    if (document.visibilityState !== "visible") return;
    const commentIds = shown.unread.filter((id) => !seen.has(id));
    for (const id of [thread.focus, ...shown.comments.map((n) => n.id)])
      seen.add(id);
    if (!commentIds.length) return;
    const result = await request({
      type: "read",
      url: location.href,
      commentIds,
    });
    if (result.data) void restorePage();
    else for (const id of commentIds) seen.delete(id);
  }
  refreshTimer = window.setInterval(() => {
    if (document.visibilityState === "visible") void refresh();
  }, 15000);
  await refresh();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (send.disabled || !current || source !== currentPage()) return;
    sending = send.disabled = reply.disabled = true;
    picker.disabled = true;
    send.textContent = "Sending…";
    const response = await request({
      type: "reply",
      text: reply.value.trim(),
      parentId,
      shared: current.shared,
      audience: current.audience,
      url: location.href,
      ...thread,
    });
    if (panel !== container || source !== currentPage()) return;
    if (response.login || response.error) {
      status.hidden = false;
      status.textContent =
        response.error ?? `Sign in to ${productName} to reply.`;
      sending = reply.disabled = false;
      picker.disabled = false;
      send.textContent = "Send reply";
      update();
      if (response.changed) void refresh();
      return;
    }
    dismiss();
    toast("Reply sent", article(response.data));
    void restorePage();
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
function clearPage() {
  generation++;
  marks.clear();
  paint();
  hint?.remove();
  marker.remove();
}
// Nothing shown to the previous reader may stay, drafts included.
function forget() {
  dismiss();
  clearPage();
  root.querySelector(".toast")?.remove();
}
async function restorePage() {
  const requestId = ++generation;
  const source = url;
  const result = await request({ type: "restore", url: location.href });
  if (currentPage() !== source || requestId !== generation) return;
  // Keep what is shown if the app can't be reached. Having no data is an answer.
  if (result.error) return;
  const found: Restored | null | undefined = result.data;
  if (!found) {
    clearPage();
    if (updatePanel) dismiss();
    return;
  }
  marks.clear();
  hint?.remove();
  const restore = rangeFinder();
  for (const mark of found.marks) {
    const range = restore(mark);
    if (range) marks.set(range, { ...mark, quote: range.toString().trim() });
  }
  paint();
  if (found.settings.everywhere || found.settings.site) marker.remove();
  else {
    mount();
    marker.show(found, found.settings.place);
  }
  updatePanel?.(found.links);
}
function pageChanged() {
  if (currentPage() === url) return;
  url = currentPage();
  dismiss();
  clearPage();
  void restorePage();
}

if (location.origin === API_BASE_URL) {
  // Signing in or out always loads a page of the app, and invitations are
  // accepted here. Refresh the list of pages now instead of on the next alarm.
  const sync = () => void request({ type: "sync", url: location.href });
  sync();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") sync();
  });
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
    if (sender.id !== chrome.runtime.id) return;
    if (message.type === "discuss") {
      // The reader chose this in the toolbar popup.
      pageChanged();
      if (!drafting()) void (message.list ? openList() : openEditor());
      return;
    }
    if (message.type !== "synced") return;
    if (message.switched) {
      const open = !!panel;
      forget();
      if (open) toast(`Your ${productName} account changed.`);
    }
    pageChanged();
    void restorePage();
  });
  // A page kept for the Back button hears nothing about account changes.
  window.addEventListener("pagehide", forget);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) void restorePage();
  });
  // This stays in the browser unless the page is on the synced list.
  window.addEventListener("focus", () => {
    if (!panel) void restorePage();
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
      if (type === "keydown" && (e as KeyboardEvent).key === "Escape") close();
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
  // Links, back and forward, and the history API all change the entry.
  window.navigation.addEventListener("currententrychange", pageChanged);
  void restorePage();
}
