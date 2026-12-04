import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// The daily post is made by hand-off to Claude in Chrome: posts.json text + the s/NN.html link.
const posts = JSON.parse(readFileSync(new URL("../tools/x-poster/posts.json", import.meta.url), "utf8"));
const SITE = "https://lockspace-app.github.io/s/01.html?v=en2";

// X counts every URL as 23 and CJK characters as 2.
function weightedLength(text) {
  let n = 0;
  const withoutUrls = text.replace(/https?:\/\/\S+/g, () => { n += 23; return ""; });
  for (const ch of withoutUrls) {
    const c = ch.codePointAt(0);
    const light = c <= 0x10ff || (c >= 0x2000 && c <= 0x200d) || (c >= 0x2010 && c <= 0x201f) || (c >= 0x2032 && c <= 0x2037);
    n += light ? 1 : 2;
  }
  return n;
}

test("every post fits X's 280 limit, even with the share link", () => {
  assert.ok(posts.length >= 30);
  for (const [i, p] of posts.entries()) {
    const len = weightedLength(`${p}\n\n${SITE}`);
    assert.ok(len <= 280, `post ${i} is ${len}/280`);
  }
});

test("posts are unique so X does not reject duplicates", () => {
  assert.equal(new Set(posts).size, posts.length);
});

test("weighted length counts CJK as 2 and URLs as 23", () => {
  assert.equal(weightedLength("abc"), 3);
  assert.equal(weightedLength("鎖"), 2);
  assert.equal(weightedLength("https://lockspace-app.github.io/"), 23);
});
