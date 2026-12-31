import assert from "node:assert/strict";
import { test } from "node:test";
import { conversations } from "~/lib/threads";

function note(id: string, parentId: string | null = null, linkId = "article") {
  return { id, parentId, linkId };
}

void test("Each reply stays on its own passage, even when a child sorts first", () => {
  const first = note("first");
  const second = note("second");
  const one = note("one", first.id);
  const two = note("two", one.id);
  const three = note("three", second.id);
  const four = note("four", two.id);

  assert.deepEqual(
    conversations([
      second,
      first,
      two,
      one,
      three,
      four,
      note("other article", first.id, "elsewhere"),
      note("other page", "missing"),
      note("cycle", "cycle"),
    ]),
    [
      { root: second, replies: [three] },
      { root: first, replies: [two, one, four] },
    ],
  );
});

void test("Deep reply chains need no recursion", () => {
  const root = note("0");
  const replies = Array.from({ length: 10000 }, (_, i) =>
    note(String(i + 1), String(i)),
  ).reverse();
  assert.deepEqual(conversations([root, ...replies]), [{ root, replies }]);
});
