import test from "node:test";
import assert from "node:assert/strict";
import {
  publicJSON,
  pull,
  handles,
  inspectPull,
  inspectCommit,
  related,
  fileKind,
  interview,
} from "../src/verification.ts";

const source = "https://github.com/demo/training/pull/10",
  user = { login: "qa-user", id: 71, type: "User" };
const sha = "a".repeat(40);
const base = {
  html_url: source,
  user,
  title: "Fix gradient bucket reuse",
  merged_at: "2026-01-01",
  commits: 102,
};
function fixture(t, rows) {
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(opts.referrerPolicy, "no-referrer");
    assert.equal(opts.credentials, "omit");
    assert.equal(new URL(url).origin, "https://api.github.com");
    assert.ok(rows.length);
    return Response.json(rows.shift());
  });
}
test("strict links and identity from attribution, never recruiter notes", () => {
  for (const url of [
    "https://github.com/demo/../pull/42",
    source + "?secret",
    source.replace(".com", ".com.evil"),
    "http://github.com/a/b/pull/1",
  ])
    assert.equal(pull(url), undefined);
  assert.deepEqual(
    handles({
      channel: "",
      evidence: [
        { source, excerpt: "PR 提交人 · QA-user · title\n顾问核对：alice" },
      ],
    }),
    ["qa-user"],
  );
  assert.equal(fileKind("src/tests/util.py"), "test");
  assert.equal(fileKind("examples/serve.py"), "support");
  assert.equal(fileKind("src/gather.cu"), "code");
});
test("merged PR, account id and linked non-merge commit must agree", async (t) => {
  const row = {
    author: user,
    parents: [{}],
    sha,
    commit: { message: "Fix gradient bucket reuse\nCo-authored-by: Claude" },
  };
  fixture(t, [
    base,
    [
      { ...row, parents: [{}, {}] },
      { ...row, author: null },
      { ...row, author: { id: 1 } },
      { ...row, sha: "b".repeat(40), commit: { message: "format" } },
      row,
    ],
    {
      sha,
      author: user,
      parents: [{}],
      files: [{ filename: "tests/a.py" }, { filename: "src/main.py" }],
    },
    { sha, author: { id: 84 } },
    base,
    { ...base, merged_at: null },
  ]);
  const pr = await inspectPull(source, "QA-user", "71");
  assert.deepEqual(
    [pr.merges, pr.other, pr.unknown, pr.choices.length, pr.partial],
    [1, 1, 1, 2, true],
  );
  assert.equal(pr.choices[0].sha, sha);
  await assert.rejects(inspectCommit(pr, "bad"), /identity/);
  const result = await inspectCommit(pr, sha);
  assert.match(result.files, /^src\/main/);
  assert.match(result.signals, /ai shared mixed partial/);
  await assert.rejects(inspectCommit(pr, sha), /identity/);
  await assert.rejects(inspectPull(source, "qa-user", "99"), /identity/);
  await assert.rejects(inspectPull(source, "", ""), /source/);
});
test("public matches are grouped by numeric id and exclude current PR and duplicates", async (t) => {
  const hit = {
    ...base,
    html_url: source.replace("training", "runtime"),
    pull_request: { merged_at: "2026-01-01" },
  };
  fixture(t, [
    {
      items: [
        hit,
        hit,
        { ...hit, html_url: source },
        { ...hit, html_url: source + "8", user: { ...user, id: 82 } },
        { ...hit, html_url: source + "9", pull_request: {} },
      ],
    },
  ]);
  const found = await related({ source, login: user.login, account: "71" });
  assert.deepEqual(
    found.map((x) => x.source),
    [hit.html_url],
  );
});
test("interview follows source, specific files and local brief", () => {
  const q = interview(
    { task: "TTFT" },
    "configuration reload",
    "src/router.py",
    (_, zh) => zh,
  );
  assert.match(q[0][0], /router.py/);
  assert.match(q[1][0], /回滚/);
  assert.match(q[2][0], /TTFT/);
  assert.match(
    interview({ task: "GPU" }, "optimizer", "", (en) => en)[1][0],
    /throughput/,
  );
});

test("a slow GitHub body previews only complete items, including split UTF-8 and escaped braces", async (t) => {
  const first = {
    title: '推理 "}, {',
    user: { login: "demo" },
    labels: [{ id: 2 }],
  };
  const second = { title: "Other" };
  const bytes = new TextEncoder().encode(
    JSON.stringify({ items: [first, second] }),
  );
  let stream;
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        new ReadableStream({
          start(c) {
            stream = c;
          },
        }),
      ),
  );
  const previews = [];
  const full = publicJSON(
    "https://api.github.com/search/issues",
    undefined,
    (items) => {
      previews.push(items);
      return true;
    },
  );
  await new Promise((resolve) => setImmediate(resolve));
  for (const byte of bytes.slice(0, -8)) stream.enqueue(Uint8Array.of(byte));
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(previews, [[first]]);
  stream.enqueue(bytes.slice(-8));
  stream.close();
  assert.deepEqual(await full, { items: [first, second] });
  assert.equal(previews.length, 1);
});
