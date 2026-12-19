import test from "node:test";
import assert from "node:assert/strict";
import { onRequest } from "../analytics/functions/v1/board-jobs.js";

test("one public cache key, no query, no upstream identifiers, fail closed on stale data", async (t) => {
  const path = "https://applymentor-web.pages.dev/v1/board-jobs";
  const old = globalThis.caches;
  t.after(() => {
    globalThis.caches = old;
  });
  const cache = new Map();
  globalThis.caches = {
    default: {
      match: async (r) => cache.get(r.url)?.clone(),
      put: async (r, res) => cache.set(r.url, res),
    },
  };
  let checked = new Date().toISOString();
  const fetch = t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(
      url,
      "https://fangnster.github.io/applymentor/board-jobs.json",
    );
    assert.equal(opts.redirect, "error");
    assert.equal(opts.headers, undefined);
    return Response.json({ checked, jobs: [] });
  });
  const call = (suffix = "", method = "GET") =>
    onRequest({
      request: new Request(path + suffix, {
        method,
        headers: { cookie: "private" },
      }),
      waitUntil: (p) => p,
    });
  assert.equal((await call("?city=x")).status, 400);
  assert.equal((await call("", "POST")).status, 405);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal((await call()).status, 200);
  assert.deepEqual(await (await call()).json(), { checked, jobs: [] });
  assert.equal(fetch.mock.callCount(), 1);
  cache.clear();
  checked = new Date(Date.now() - 31 * 3600000).toISOString();
  assert.equal((await call()).status, 503);
  assert.equal(cache.size, 0);
});
