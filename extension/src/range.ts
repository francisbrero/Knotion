function path(node: Node): string {
  const steps = [];
  for (
    let current: Node | null = node;
    current && current !== document;
    current = current.parentNode
  ) {
    let index = 1;
    for (
      let sibling = current.previousSibling;
      sibling;
      sibling = sibling.previousSibling
    ) {
      if (sibling.nodeName === current.nodeName) index++;
    }
    const name =
      current.nodeType === Node.TEXT_NODE
        ? "text()"
        : current.nodeName.toLowerCase();
    steps.unshift(name + "[" + index + "]");
  }
  return "/" + steps.join("/");
}

export function serialize(range: Range) {
  return {
    startContainer: path(range.startContainer),
    startOffset: range.startOffset,
    endContainer: path(range.endContainer),
    endOffset: range.endOffset,
  };
}

function find(value: string) {
  const xpath = value.replace(/^\/+/, "/").replaceAll("/#text[", "/text()[");
  if (!/^(?:\/(?:[\w-]+|text\(\))\[\d+\])+$/.test(xpath)) return null;
  return document.evaluate(
    xpath,
    document,
    null,
    XPathResult.FIRST_ORDERED_NODE_TYPE,
    null,
  ).singleNodeValue;
}

export function restore(json: string, quote: string | null) {
  try {
    const data: ReturnType<typeof serialize> = JSON.parse(json);
    const from = find(data.startContainer);
    const to = find(data.endContainer);
    if (from && to) {
      const range = document.createRange();
      range.setStart(from, data.startOffset);
      range.setEnd(to, data.endOffset);
      if (!range.collapsed && (!quote || range.toString().trim() === quote))
        return range;
    }
  } catch {
    // Old or changed markup may no longer resolve.
  }
  // Reattach an exact phrase in a single text node only if it is unambiguous.
  if (!quote || !document.body) return;
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let found: Range | undefined;
  while (walk.nextNode()) {
    const node = walk.currentNode;
    if (node.parentElement?.closest("script,style,textarea,[contenteditable]"))
      continue;
    const text = node.nodeValue ?? "";
    const offset = text.indexOf(quote);
    if (offset < 0) continue;
    if (found || text.lastIndexOf(quote) !== offset) return;
    found = document.createRange();
    found.setStart(node, offset);
    found.setEnd(node, offset + quote.length);
  }
  return found;
}
