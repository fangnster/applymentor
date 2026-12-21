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
      "https://fangnster.github.io/applymentor/live/board-jobs.json",
    );
    assert.equal(opts.redirect, "manual");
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

test("a redirect cannot replace the public feed or enter the edge cache", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", async () =>
    Response.redirect("https://example.invalid/", 302),
  );
  const response = await onRequest({
    request: new Request("https://applymentor-web.pages.dev/v1/board-jobs"),
    waitUntil: () => assert.fail("unexpected cache write"),
  });
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(fetch.mock.callCount(), 1);
  assert.equal(fetch.mock.calls[0].arguments[1].redirect, "manual");
});

test("expanded feeds fit through the mirror but oversized inputs still fail", async t => {
  const request = new Request("https://applymentor-web.pages.dev/v1/board-jobs");
  let jobs = Array(160).fill({title:"数据分析师"});
  t.mock.method(globalThis,"fetch",async()=>Response.json({checked:new Date().toISOString(),jobs}));
  const get = () => onRequest({request, waitUntil:()=>{}});
  assert.equal((await (await get()).json()).jobs.length,160);
  jobs = Array(193).fill({});
  assert.equal((await get()).status,503);
  jobs = ["岗".repeat(50000)];
  assert.equal((await get()).status,503);
});
