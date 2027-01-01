// Parameters that only record how a reader arrived. Ambiguous names such as
// "ref", "source" or "id" can select content, so they stay part of the page.
const tracking = new Set(
  (
    "fbclid gclid gclsrc dclid gbraid wbraid gad_source gad_campaignid " +
    "srsltid msclkid yclid ysclid twclid ttclid li_fat_id igshid igsh " +
    "mc_cid mc_eid _hsenc _hsmi __hstc __hssc __hsfp hsctatracking " +
    "mkt_tok vero_id oly_anon_id oly_enc_id _ga _gl wickedid s_cid"
  ).split(" "),
);

function isTracking(parameter: string) {
  const name = (parameter.split("=")[0] ?? "").toLowerCase();
  return name.startsWith("utm_") || tracking.has(name);
}

const withoutTracking = (query: string) =>
  query
    .split("&")
    .filter((parameter) => parameter && !isTracking(parameter))
    .join("&");

// The address that identifies a page. Section anchors are ignored, but some
// apps keep their route in the fragment (#/inbox, #!inbox, #inbox/123, #doc?id=1).
export function pageKey(value: string) {
  const url = new URL(value);
  url.search = withoutTracking(url.search.slice(1));
  const [route = "", ...query] = url.hash.split("?");
  const kept = withoutTracking(query.join("?"));
  const isRoute = /^#!|\//.test(route) || kept;
  url.hash = isRoute ? route + (kept && "?" + kept) : "";
  return url.href;
}

// The server and the extension must agree on this value. 96 bits keep the
// synced list small without making a false match plausible.
export async function fingerprint(value: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(pageKey(value)),
  );
  return btoa(String.fromCharCode(...new Uint8Array(hash, 0, 12)));
}
