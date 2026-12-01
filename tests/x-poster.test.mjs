import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { taipeiNow, pickPost, weightedLength, composePost, oauthHeader } from "../tools/x-poster/post.mjs";

const posts = JSON.parse(readFileSync(new URL("../tools/x-poster/posts.json", import.meta.url), "utf8"));

test("every post fits X's 280 limit, even with the site link", () => {
  assert.ok(posts.length >= 30);
  for (const [i, p] of posts.entries()) {
    const len = weightedLength(composePost([p], "2026-12-01", true));
    assert.ok(len <= 280, `post ${i} is ${len}/280`);
  }
});

test("posts are unique so X does not reject duplicates", () => {
  assert.equal(new Set(posts).size, posts.length);
});

test("Taipei date rolls over at 16:00 UTC", () => {
  assert.deepEqual(taipeiNow(new Date("2026-12-01T11:00:00Z")), { date: "2026-12-01", hour: 19 });
  assert.deepEqual(taipeiNow(new Date("2026-12-01T16:30:00Z")), { date: "2026-12-02", hour: 0 });
});

test("consecutive days get different posts and the cycle repeats", () => {
  assert.notEqual(pickPost(posts, "2026-12-01"), pickPost(posts, "2026-12-02"));
  const later = new Date(Date.parse("2026-12-01") + posts.length * 86400000).toISOString().slice(0, 10);
  assert.equal(pickPost(posts, "2026-12-01"), pickPost(posts, later));
});

test("weighted length counts CJK as 2 and URLs as 23", () => {
  assert.equal(weightedLength("abc"), 3);
  assert.equal(weightedLength("鎖"), 2);
  assert.equal(weightedLength("https://lockspace-app.github.io/"), 23);
});

test("OAuth header has the fields X expects", () => {
  const h = oauthHeader("POST", "https://api.x.com/2/tweets",
    { apiKey: "k", apiSecret: "s", accessToken: "t", accessSecret: "ts" }, "n", "1");
  assert.match(h, /^OAuth oauth_consumer_key="k", oauth_nonce="n", oauth_signature="[^"]+", oauth_signature_method="HMAC-SHA1", oauth_timestamp="1", oauth_token="t", oauth_version="1.0"$/);
});
