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

function fromSelector(json: string, quote: string | null) {
  try {
    const data: ReturnType<typeof serialize> = JSON.parse(json);
    const from = find(data.startContainer);
    const to = find(data.endContainer);
    if (!from || !to) return;
    const range = document.createRange();
    range.setStart(from, data.startOffset);
    range.setEnd(to, data.endOffset);
    if (!range.collapsed && (!quote || range.toString().trim() === quote))
      return range;
  } catch {
    // Old or changed markup may no longer resolve.
  }
}

// Build once per restore, and only if a selector is missing or stale.
// A quoted phrase can cross inline elements such as emphasis or links.
function indexText() {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: { node: Node; offset: number }[] = [];
  let text = "";
  while (walk.nextNode()) {
    const node = walk.currentNode;
    if (
      node.parentElement?.closest(
        "script,style,noscript,textarea,[contenteditable],[hidden]",
      )
    ) {
      text += "\0";
      continue;
    }
    if (!node.nodeValue) continue;
    nodes.push({ node, offset: text.length });
    text += node.nodeValue;
  }
  return { text, nodes };
}

type Anchor = {
  rangeSelector: string | null;
  quote: string | null;
  rangeStart: number | null;
  rangeEnd: number | null;
};

export function rangeFinder() {
  let page: ReturnType<typeof indexText> | undefined;
  return ({
    rangeSelector,
    quote,
    rangeStart: start,
    rangeEnd: end,
  }: Anchor) => {
    if (rangeSelector) {
      const saved = fromSelector(rangeSelector, quote);
      if (saved) return saved;
    }
    if (!quote || !document.body) return;
    page ??= indexText();
    const { text, nodes } = page;
    const offset = text.indexOf(quote);
    // Never put a discussion on an ambiguous occurrence of a phrase.
    if (offset < 0 || text.lastIndexOf(quote) !== offset) return;
    // Only pasted passages store offsets relative to the entire excerpt.
    const limited =
      !rangeSelector &&
      start != null &&
      end != null &&
      start >= 0 &&
      start < end &&
      end <= quote.length;
    const a = offset + (limited ? start : 0);
    const b = offset + (limited ? end : quote.length);
    const from = nodes.findLast((n) => n.offset <= a);
    const to = nodes.findLast((n) => n.offset < b);
    if (!from || !to) return;
    const range = document.createRange();
    range.setStart(from.node, a - from.offset);
    range.setEnd(to.node, b - to.offset);
    return range;
  };
}
