import assert from "node:assert/strict";
import { test } from "node:test";
import { fingerprint, pageKey } from "~/lib/page";

const page = "https://example.com/story?id=7&page=2";

void test("tracking parameters and section anchors don't change the page", async () => {
  for (const same of [
    "https://example.com/story?utm_source=news&id=7&page=2",
    "https://example.com/story?id=7&UTM_Campaign=x&page=2&fbclid=abc",
    "https://example.com/story?id=7&page=2&srsltid=abc&gclid=",
    "https://example.com/story?id=7&page=2#comments",
    "https://EXAMPLE.com:443/story?id=7&page=2&",
  ])
    assert.equal(await fingerprint(same), await fingerprint(page), same);
  assert.equal(pageKey("https://example.com?utm_id=1"), "https://example.com/");
  // Browsers normalize a full-width dot in a pasted address.
  assert.equal(pageKey("https://example。com/a"), "https://example.com/a");
});

void test("parameters, paths and app routes that select content do", async () => {
  const base = await fingerprint(page);
  for (const other of [
    "https://example.com/story?id=8&page=2",
    "https://example.com/story?id=7",
    "https://example.com/story?id=7&page=2&ref=b",
    "https://example.com/story?id=7&page=2&source=b",
    "https://example.com/Story?id=7&page=2",
    "https://example.com/story/?id=7&page=2",
    "https://www.example.com/story?id=7&page=2",
    "https://example.com/story?id=7&page=2#/inbox",
    "https://example.com/story?id=7&page=2#!/inbox",
    "https://example.com/story?id=7&page=2#inbox/123",
    "https://example.com/story?id=7&page=2#viewer?file=/docs/a",
  ])
    assert.notEqual(await fingerprint(other), base, other);
  assert.notEqual(
    pageKey("https://a.test/#in/1"),
    pageKey("https://a.test/#in/2"),
  );
  assert.notEqual(
    pageKey("https://a.test/#viewer?file=/docs/a"),
    pageKey("https://a.test/#viewer?file=/docs/b"),
  );
  assert.equal(pageKey("https://a.test/#top?utm_source=x"), "https://a.test/");
  const route = "https://a.test/#in/1";
  assert.equal(pageKey(route + "?utm_source=mail"), pageKey(route));
  assert.equal(pageKey(route + "?utm_source=mail&id=2"), route + "?id=2");
  assert.equal(
    pageKey("https://example.com/a?q=%20b+c&x"),
    "https://example.com/a?q=%20b+c&x",
  );
});
