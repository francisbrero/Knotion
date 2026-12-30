import { article, library, fillChoices, request } from "./src/client";

const $ = (id) => document.querySelector(id);
const status = $("#status");
const form = $("form");
const action = $("#open");
const save = $("button");

$("#library").href = library;
function show(text, label, url) {
  status.hidden = false;
  status.className = "";
  status.textContent = text;
  form.hidden = true;
  if (url) {
    action.href = url;
    action.hidden = false;
    action.textContent = label;
  }
}
function success(item, saved) {
  show(
    item.archived
      ? "In your archive"
      : saved
        ? "Saved to Library"
        : "Already in your library",
    "View in Knotion ↗",
    article(item),
  );
}
function ready(result) {
  if (result.login)
    show(
      "Sign in to save pages and highlights.",
      "Sign in to Knotion ↗",
      library,
    );
  else if (result.error) {
    status.hidden = false;
    status.className = "error";
    status.textContent = result.error;
  } else return true;
  return false;
}
async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url || !/^https?:\/\//.test(tab.url)) {
    show("Open a web page to save it.");
    return;
  }
  const url = tab.url;
  const title = tab.title;
  $("#title").textContent = title || url;
  $("#host").textContent = new URL(url).hostname;
  const result = await request({ type: "prepare", url });
  if (!ready(result)) return;
  if (result.data.id) {
    success(result.data, false);
    return;
  }
  status.hidden = true;
  const select = $("select");
  fillChoices(select, result.data.choices, $("#audience"));
  form.hidden = false;
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (save.disabled) return;
    save.disabled = select.disabled = true;
    save.textContent = "Saving…";
    const result = await request({
      type: "save",
      url,
      title,
      collectionId: select.value || null,
    });
    if (ready(result)) success(result.data, true);
    save.disabled = select.disabled = false;
    save.textContent = "Save link";
  };
}
void init();
