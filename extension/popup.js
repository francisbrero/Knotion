import { article, library, fillChoices, plural, request } from "./src/client";
import { productName } from "../src/lib/brand";

const $ = (id) => document.querySelector(id);
const status = $("#status");
const form = $("form");
const action = $("#open");
const save = $("button");

$("#library").href = library;
$("#privacy").href = API_BASE_URL + "/privacy";
$("#support").href = API_BASE_URL + "/support";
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
    `View in ${productName} ↗`,
    article(item),
  );
}
function ready(result) {
  if (result.login)
    show(
      "Sign in to save pages and highlights.",
      `Sign in to ${productName} ↗`,
      library,
    );
  else if (result.error) {
    status.hidden = false;
    status.className = "error";
    status.textContent = result.error;
  } else return true;
  return false;
}
async function showMarkerSettings(url) {
  const site = $("#marker-site");
  const everywhere = $("#marker-everywhere");
  $("#marker span").textContent = "Show on " + new URL(url).hostname;
  async function update(hide) {
    const { data } = await request({ type: "marker", url, hide });
    if (!data) return;
    site.checked = !data.site;
    everywhere.checked = !data.everywhere;
    site.disabled = data.everywhere;
    $("#marker").hidden = false;
  }
  site.onchange = () => update({ site: !site.checked });
  everywhere.onchange = () => update({ everywhere: !everywhere.checked });
  await update();
}
function showDiscuss(tab, list) {
  const discuss = $("#discuss");
  // The app's own pages have no panel.
  discuss.hidden = new URL(tab.url).origin === API_BASE_URL;
  discuss.onclick = async () => {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "discuss", list });
      window.close();
    } catch {
      // The tab was open before the extension was installed or updated.
      status.hidden = false;
      status.className = "error";
      status.textContent = "Refresh this page, then try again.";
    }
  };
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
  void showMarkerSettings(url);
  const result = await request({ type: "prepare", url });
  if (!ready(result)) return;
  const { personal, discussions, comments } = result.data;
  showDiscuss(tab, comments > 0);
  const section = $("#discussions");
  for (const item of discussions) {
    const open = document.createElement("a");
    open.href = article(item);
    open.target = "_blank";
    open.rel = "noreferrer";
    open.textContent = (item.owner ?? "A reader") + " ↗";
    const info = document.createElement("small");
    info.textContent =
      (item.canComment ? "Can comment" : "View only") +
      " · " +
      plural(item.commentCount, "comment");
    open.append(info);
    section.append(open);
    section.hidden = false;
  }
  if (personal) {
    success(personal, false);
    return;
  }
  if (discussions.length) save.textContent = "Save my copy";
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
