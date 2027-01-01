import { plural } from "./client";

export type Place = { right: boolean; top: number };
type Counts = { comments: number; unread: number };

const EDGE = 8;
const GAP = 4;
const STEP = 8;
const CONTROLS = [
  "a[href]",
  "button",
  "input:not([type=hidden])",
  "select",
  "textarea",
  "summary",
  "label",
  "iframe",
  "embed",
  "object",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable=false])",
  "[tabindex]:not([tabindex='-1'])",
  ...(
    "button link checkbox radio switch slider tab menuitem option combobox " +
    "textbox searchbox spinbutton scrollbar"
  )
    .split(" ")
    .map((role) => "[role=" + role + "]"),
].join();

// Their own controls can be anywhere inside, and the page can't see them.
const EMBEDS = "iframe,embed,object,video";
// A wrapper as large as the page is not a control someone aims at.
const isPageSized = (r: DOMRect) =>
  r.width > innerWidth / 2 && r.height > innerHeight / 2;

function parentOf(el: Element) {
  const root = el.getRootNode();
  return el.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
}
// Scripts also turn plain elements into buttons, and the cursor shows it. The
// cursor is inherited, so look for the element that sets it: a whole page that
// takes clicks isn't a control.
function isScripted(el: Element) {
  const { cursor, pointerEvents } = getComputedStyle(el);
  if (cursor !== "pointer" || pointerEvents === "none") return false;
  let origin = el;
  for (
    let parent = parentOf(el);
    parent && getComputedStyle(parent).cursor === "pointer";
    parent = parentOf(parent)
  )
    origin = parent;
  return (
    !origin.contains(document.body) &&
    !isPageSized(origin.getBoundingClientRect())
  );
}

// On-screen controls within "reach" of the left or right edge, also inside
// widgets that hide their contents from the page in a closed shadow root.
function controls(
  scope: Document | ShadowRoot,
  reach: number,
  host: HTMLElement,
  found: DOMRect[] = [],
) {
  for (const el of scope.querySelectorAll("*")) {
    if (el === host) continue;
    const inside =
      el instanceof HTMLElement && chrome.dom.openOrClosedShadowRoot(el);
    if (inside) controls(inside, reach, host, found);
    const embed = el.matches(EMBEDS);
    const near = [...el.getClientRects()].filter(
      (r) =>
        r.width > 0 &&
        r.height > 0 &&
        r.bottom > 0 &&
        r.top < innerHeight &&
        (r.left < reach ||
          r.right > document.documentElement.clientWidth - reach) &&
        (embed || !isPageSized(r)),
    );
    if (!near.length || !(el.matches(CONTROLS) || isScripted(el))) continue;
    // An overlay that lets clicks through has nothing to cover.
    if (embed && getComputedStyle(el).pointerEvents === "none") continue;
    if (el.checkVisibility({ checkVisibilityCSS: true })) found.push(...near);
  }
  return found;
}

// A small button at the edge of the page that steps aside for page controls.
export function createMarker(
  host: HTMLElement,
  root: ShadowRoot,
  actions: {
    mount: () => void;
    open: () => void;
    move: (place: Place) => void;
  },
) {
  const button = document.createElement("button");
  const icon = document.createElement("img");
  icon.alt = "";
  const count = document.createElement("span");
  const badge = document.createElement("b");
  button.append(icon, count, badge);
  button.className = "marker";
  button.type = "button";
  button.title = "Drag or use the arrow keys to move";
  let place: Place = { right: true, top: 0.5 };
  let spot: { right: boolean; y: number } | undefined;
  let drag: { x: number; y: number } | undefined;
  // Set by a drag until the click that ends it.
  let moved = false;

  const range = () => Math.max(1, innerHeight - button.offsetHeight - 2 * EDGE);
  const left = (right: boolean) =>
    right
      ? document.documentElement.clientWidth - button.offsetWidth - EDGE
      : EDGE;

  function finder() {
    const width = button.offsetWidth;
    const height = button.offsetHeight;
    const taken = controls(document, EDGE + width + GAP, host);
    const isFree = (right: boolean, y: number) => {
      const x = left(right);
      return !taken.some(
        (r) =>
          r.left < x + width + GAP &&
          r.right > x - GAP &&
          r.top < y + height + GAP &&
          r.bottom > y - GAP,
      );
    };
    // The closest free spot on one edge, optionally in one direction only.
    return (right: boolean, from: number, directions = [1, -1]) => {
      for (let offset = 0; offset <= innerHeight; offset += STEP) {
        for (const direction of directions) {
          const y = from + direction * offset;
          if (y >= EDGE && y <= EDGE + range() && isFree(right, y))
            return { right, y };
        }
      }
    };
  }

  function put(next: typeof spot) {
    spot = next;
    // With no free spot, wait for the page to scroll or change.
    button.style.visibility = next ? "visible" : "hidden";
    if (!next) return;
    // Hold on to the edge itself: the width changes with the count and font.
    button.style.left = next.right ? "auto" : EDGE + "px";
    button.style.right = next.right ? EDGE + "px" : "auto";
    button.style.top = next.y + "px";
  }
  function settle(keep = true) {
    // Some apps replace the whole document body, or everything beside it.
    if (button.parentNode) actions.mount();
    if (!button.isConnected || (drag && moved)) return;
    const find = finder();
    const current = keep && spot && find(spot.right, spot.y, [0]);
    const from = EDGE + place.top * range();
    put(current || find(place.right, from) || find(!place.right, from));
  }
  function choose(next: NonNullable<typeof spot>) {
    place = { right: next.right, top: (next.y - EDGE) / range() };
    actions.move(place);
  }

  // Scrolling and page changes come in bursts. Look again at most this often.
  let timer: number | undefined;
  const later = (ms: number) => () => {
    timer ??= window.setTimeout(() => {
      timer = undefined;
      if (document.visibilityState === "visible") settle();
    }, ms);
  };
  const moving = later(150);
  const observer = new MutationObserver(later(1000));
  let interval: number | undefined;
  function watch() {
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "open"],
    });
    // Nothing reports a change inside a shadow root, or a new one.
    interval = window.setInterval(moving, 2500);
    window.addEventListener("scroll", moving, { capture: true, passive: true });
    window.addEventListener("resize", moving);
  }
  function remove() {
    observer.disconnect();
    window.removeEventListener("scroll", moving, { capture: true });
    window.removeEventListener("resize", moving);
    window.clearInterval(interval);
    window.clearTimeout(timer);
    timer = undefined;
    drag = undefined;
    spot = undefined;
    button.remove();
  }

  button.onpointerdown = (e) => {
    if (e.button !== 0) return;
    moved = false;
    drag = { x: e.clientX, y: e.clientY };
    button.setPointerCapture(e.pointerId);
  };
  button.onpointermove = (e) => {
    if (!drag) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) moved = true;
    if (!moved) return;
    button.style.right = "auto";
    button.style.left = e.clientX - button.offsetWidth / 2 + "px";
    button.style.top = e.clientY - button.offsetHeight / 2 + "px";
  };
  button.onpointerup = (e) => {
    drag = undefined;
    if (!moved) return;
    const y = e.clientY - button.offsetHeight / 2;
    choose({
      right: e.clientX > innerWidth / 2,
      y: Math.min(EDGE + range(), Math.max(EDGE, y)),
    });
    settle(false);
  };
  button.onpointercancel = () => {
    drag = undefined;
    moved = false;
    settle(false);
  };
  button.onclick = () => {
    // Releasing a drag also clicks.
    if (moved) moved = false;
    else actions.open();
  };
  button.onkeydown = (e) => {
    moved = false;
    if (!spot || !e.key.startsWith("Arrow")) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const find = finder();
    let next: typeof spot;
    if (e.key === "ArrowUp") next = find(spot.right, spot.y - 24, [-1]);
    else if (e.key === "ArrowDown") next = find(spot.right, spot.y + 24, [1]);
    else if (e.key === "ArrowLeft") next = find(false, spot.y);
    else next = find(true, spot.y);
    e.preventDefault();
    if (!next) return;
    put(next);
    choose(next);
  };

  return {
    remove,
    focus: () => button.focus({ preventScroll: true }),
    show({ comments, unread }: Counts, saved?: Place) {
      const keep =
        !saved || (saved.right === place.right && saved.top === place.top);
      if (saved) place = saved;
      count.textContent = String(comments);
      badge.textContent = unread > 99 ? "99+" : String(unread);
      badge.hidden = !unread;
      button.setAttribute(
        "aria-label",
        plural(comments, "comment") +
          (unread ? `, ${unread} unread` : "") +
          ". Open discussions on this page",
      );
      if (!button.isConnected) {
        icon.src = chrome.runtime.getURL("icons/icon48.png");
        // First in the root, so panels open above it.
        root.prepend(button);
        watch();
      }
      settle(keep);
    },
  };
}
