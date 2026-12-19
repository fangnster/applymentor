import test from "node:test";
import assert from "node:assert/strict";
import {
  publicJSON,
  professionalProfile,
  professionalEvidence,
  locationHint,
  routeForShanghai,
  readProfileLink,
  sameAccountSites,
  roleHistory,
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

const author = {
  ...user,
  html_url: "https://github.com/qa-user",
  location: "Shanghai, China",
  company: "Test Lab",
  email: "qa@example.org",
  bio: "Engineer qa@example.org",
};
const zh = (_, v) => v;
test("profile checks require the same public account and link only to a professional profile", async (t) => {
  fixture(t, [
    author,
    [
      { url: "https://linkedin.com.evil/in/fake" },
      { url: "https://www.linkedin.com/in/qa-test/?ref=foo" },
    ],
  ]);
  const result = await professionalProfile("QA-user", source, 71);
  assert.equal(result.linkedin, "https://www.linkedin.com/in/qa-test/");
  assert.equal(result.emailListed, true);
  assert.equal(result.socialChecked, true);
  assert.match(
    locationHint("上海大模型工程师", result.location, zh),
    /到岗待确认/,
  );
  assert.match(locationHint("北京", result.location, zh), /异地意愿/);
  assert.match(locationHint("上海", "", zh), /未填写地点/);
  assert.doesNotMatch(
    JSON.stringify(professionalEvidence(result, zh)),
    /@example|ref=foo/,
  );
});
test("identity mismatch cannot be reinterpreted as missing public channels", async (t) => {
  fixture(t, [author, { ...base, user: { ...user, login: "different" } }]);
  await assert.rejects(professionalProfile("qa-user", source, 72), /identity/);
  await assert.rejects(professionalProfile("qa-user", source), /identity/);
  await assert.rejects(
    professionalProfile("qa-user", "https://other.site", 71),
    /identity/,
  );
});
test("a linked PR verifies legacy records, no dummy email, spoofed URL or invented social result", async (t) => {
  fixture(t, [
    base,
    {
      ...author,
      blog: "https://github.com@fake.invalid",
      email: [user.id + "+" + user.login, "users.noreply.github.com"].join("@"),
    },
    {},
  ]);
  const result = await professionalProfile("qa-user", source);
  assert.equal(result.emailListed, false);
  assert.equal(result.website, "");
  assert.equal(result.socialChecked, false);
  assert.equal(result.linkedin, "");
});
test("role history favors substantive inference work and skips CI, docs and the original PR", () => {
  const row = (n, title) => ({
    source: "https://github.com/demo/training/pull/" + n,
    title,
    date: "2026-01-01",
  });
  const matches = roleHistory(
    [
      row(10, "KV cache"),
      row(2, "[Fix][CI] KV cache"),
      row(3, "docs(router): KV cache"),
      row(9, "Feature release"),
      row(8, "Optimize prefill"),
      {
        ...row(1, "Quiet author preferences"),
        source: "https://github.com/example/misc/pull/1",
      },
    ],
    "上海推理优化",
    source,
  );
  assert.deepEqual(
    matches.map((x) => x.title),
    ["Optimize prefill", "Feature release"],
  );
});

test("Shanghai routing separates employer or school, contact and mobility", () => {
  const p = { location: "Shanghai", bio: "", website: "https://demo.example/" };
  assert.equal(routeForShanghai(), "review");
  assert.equal(routeForShanghai(p), "review");
  assert.equal(routeForShanghai({ ...p, crossCheck: "site-contact" }), "ask");
  const linked = { ...p, linkedin: "https://www.linkedin.com/in/demo/" };
  assert.equal(routeForShanghai({ ...linked, location: "Hangzhou" }), "move");
  assert.equal(routeForShanghai({ ...linked, location: "深圳" }), "hold");
  assert.equal(
    routeForShanghai({ ...linked, location: "Shanghai / Shenzhen" }),
    "hold",
  );
  assert.equal(routeForShanghai({ ...linked, crossCheck: "conflict" }), "hold");
  const school = { ...linked, location: "Shanghai Jiao Tong University" };
  assert.equal(routeForShanghai(school), "review");
  assert.equal(
    routeForShanghai({ ...school, bio: "Open to AI Infra opportunities" }),
    "city",
  );
});

test("only a single LinkedIn signal on the author's own profile can be offered for review", async (t) => {
  const file = (md) => ({
    html_url: "https://github.com/qa-user/qa-user/blob/main/README.md",
    encoding: "base64",
    content: btoa(md),
  });
  const link = "[LinkedIn](https://www.linkedin.com/in/demo-user)";
  fixture(t, [
    file(link + "<!--" + link.replace("demo-user", "ignored") + "-->"),
    file(link + link.replace("demo-user", "unrelated")),
    file(link.replace("linkedin.com", "linkedin.com.example")),
    {
      ...file(link),
      html_url: "https://github.com/other/other/blob/main/README.md",
    },
  ]);
  const result = await readProfileLink(user);
  assert.equal(result.linkedin, "https://www.linkedin.com/in/demo-user/");
  assert.equal(await readProfileLink(user), undefined);
  assert.equal(await readProfileLink(user), undefined);
  await assert.rejects(() => readProfileLink(user), /source/);
});

test("account sites require a deployed Pages repo under the very same PR author", async (t) => {
  const site = {
    owner: user,
    full_name: "qa-user/qa-user.github.io",
    has_pages: true,
    homepage: "https://untrusted.example",
  };
  const accounts = [user];
  fixture(t, [
    {
      items: [
        { ...site, owner: { ...user, id: 99 } },
        { ...site, fork: true },
        { ...site, has_pages: false },
        { ...site, full_name: "qa-user/unrelated.github.io" },
      ],
    },
    { items: [site] },
  ]);
  assert.equal((await sameAccountSites(accounts)).sites.size, 0);
  assert.equal(
    (await sameAccountSites(accounts)).sites.get(71),
    "https://qa-user.github.io/",
  );
});

test("site checks require a backlink, technical context and explicit contact, and stop on conflicts", () => {
  const siteReview = {
    url: "https://qa-user.github.io/",
    cv: "",
    backlink: true,
    email: true,
    skills: ["vLLM"],
    locations: ["shanghai"],
    linkedin: "",
    differentLinks: false,
  };
  const p = {
    login: "qa-user",
    location: "",
    siteOnly: true,
    siteReview,
    checked: "2026-01-02",
  };
  assert.equal(routeForShanghai(p), "ask");
  for (const change of [
    { backlink: false },
    { email: false },
    { skills: [] },
    { locations: [] },
  ])
    assert.equal(
      routeForShanghai({ ...p, siteReview: { ...siteReview, ...change } }),
      "review",
    );
  assert.equal(routeForShanghai({ ...p, location: "上海" }), "ask");
  assert.equal(routeForShanghai({ ...p, location: "Hangzhou" }), "hold");
  assert.equal(
    routeForShanghai({
      ...p,
      siteReview: { ...siteReview, differentLinks: true },
    }),
    "hold",
  );
  assert.equal(routeForShanghai({ ...p, crossCheck: "conflict" }), "hold");
  assert.equal(
    routeForShanghai({
      ...p,
      location: "Shanghai Jiao Tong University",
      bio: "",
    }),
    "review",
  );
  const records = professionalEvidence(p, (_, zh) => zh);
  assert.equal(records.length, 1);
  assert.equal(records[0].source, siteReview.url);
  assert.match(records[0].excerpt, /到岗意愿未确认/);
});

test("hidden and sample LinkedIn links never count as public contact", async (t) => {
  const link = "[LinkedIn](https://www.linkedin.com/in/demo-user/)";
  const docs = [
    "<!-- " + link + " --！》",
    "<!-- " + link + " -->",
    "~~~md\n" + link + "\n~~~",
  ];
  fixture(
    t,
    docs.map((doc) => ({
      html_url: "https://github.com/qa-user/qa-user/blob/main/README.md",
      encoding: "base64",
      content: btoa(unescape(encodeURIComponent(doc))),
    })),
  );
  for (const ignored of docs)
    assert.equal(await readProfileLink(user), undefined);
});
