import { productName } from "../../src/lib/brand";

export async function request(message) {
  try {
    const result = await chrome.runtime.sendMessage(message);
    if (result.error === "login") return { login: true };
    if (["changed", "duplicate"].includes(result.error))
      return {
        changed: true,
        error: `This link changed. Reopen ${productName} to check who can see it.`,
      };
    if (result.error === "invalid")
      return { error: "Open a web page to save it." };
    if (!result.error) return result;
  } catch {
    // The extension may have been reloaded since the tab opened.
  }
  return {
    error: `Couldn’t reach ${productName}. Check your connection and try again.`,
  };
}
export const plural = (count, noun) =>
  count + " " + noun + (count === 1 ? "" : "s");
export const library = API_BASE_URL + "/dashboard";
export function article({ id, focus }) {
  return (
    library +
    "/" +
    encodeURIComponent(id) +
    (focus ? "?focus=" + encodeURIComponent(focus) : "")
  );
}

export function fillChoices(select, choices, audience) {
  select.replaceChildren(new Option("No collection", ""));
  for (const item of choices) {
    const label = item.name + (item.shared ? " · Shared" : " · Private");
    select.add(new Option(label, item.id));
  }
  select.onchange = () => {
    const item = choices.find((c) => c.id === select.value);
    audience.textContent = item?.shared
      ? "Shared with " + item.name
      : "Only you";
  };
  select.onchange();
}
