import test from "node:test";
import assert from "node:assert/strict";
import { evaluate, seed, merge, pack, ics } from "../src/domain.ts";
const s = seed(0),
  j = s.jobs[0];
test("explicit regional exclusion overrides skill overlap", () =>
  assert.equal(
    evaluate({ ...j, location: "Remote (US only)", eligibility: "yes" }, s)
      .grade,
    "E",
  ));
test("unknown remote stays unresolved", () =>
  assert.equal(
    evaluate({ ...j, eligibility: "", location: "Remote" }, s).grade,
    "C",
  ));
test("closed roles excluded", () =>
  assert.equal(evaluate({ ...j, closed: true }, s).grade, "E"));
test("identity dedup retains changes as snapshots", () => {
  let a = merge([j], [{ ...j, jd: "New description" }]);
  assert.equal(a.length, 1);
  assert.equal(a[0].history[0].jd, j.jd);
});
test("unconfirmed evidence excluded", () =>
  assert.ok(
    !pack(j, { ...s, evidence: [{ text: "FAKE", confirmed: false }] }).includes(
      "FAKE",
    ),
  ));
test("calendar export escapes newlines", () =>
  assert.ok(
    !ics("abc\nATTENDEE:bad", "2030-01-01T00:00Z").includes("\nATTENDEE:bad"),
  ));
import { nextAction, extractTime } from "../src/domain.ts";
test("follow up only after due date, uncertainty takes precedence", () => {
  const item = { status: "Applied", submittedAt: "2026-01-01T00:00Z" };
  assert.equal(nextAction(item, Date.parse("2026-01-03")), null);
  assert.equal(nextAction(item, Date.parse("2026-01-10")), "follow");
  assert.equal(nextAction({ ...item, status: "Uncertain" }, 0), "verify");
  assert.equal(nextAction({ ...item, status: "Rejected" }, Date.now()), null);
});
test("calendar suggestions require an explicit offset and date", () => {
  assert.equal(
    extractTime("Meet 2030-06-01 10:00+01:00"),
    "2030-06-01T09:00:00.000Z",
  );
  assert.equal(extractTime("next Tuesday at 10 London time"), null);
});
import { resumeImport, canonicalUrl } from "../src/domain.ts";
test("merge only tracking variants, keep distinct job IDs", () => {
  assert.equal(
    canonicalUrl("https://example.org/jobs/1?utm_source=test"),
    canonicalUrl("https://example.org/jobs/1/"),
  );
  assert.notEqual(
    canonicalUrl("https://example.org/?id=1"),
    canonicalUrl("https://example.org/?id=2"),
  );
});
test("import suggests contact without replacing confirmed facts", () => {
  const p = { name: "Existing", resume: "Built a project.", confirmed: true };
  const result = resumeImport(
    p,
    "Another Name\ncandidate@example.invalid\nBuilt a project.",
  );
  assert.equal(result.name, "Existing");
  assert.equal(result.email, "candidate@example.invalid");
  assert.equal(result.confirmed, false);
  assert.equal(result.resume.match(/Built a project/g).length, 1);
});
test("explicit Canada-only is a conflict for a known resident elsewhere", () => {
  assert.equal(
    evaluate({ ...j, location: "Remote · Canada only" }, seed(2)).grade,
    "E",
  );
});
import { validBackup } from "../src/domain.ts";
test("reject malformed nested backups without discarding valid exports", () => {
  assert.equal(validBackup({ version: 1, state: s }), true);
  assert.equal(
    validBackup({ version: 1, state: { ...s, jobs: [null] } }),
    false,
  );
  assert.equal(
    validBackup({ version: 1, state: { ...s, profile: {} } }),
    false,
  );
});
import { proofMap } from "../src/domain.ts";
test("per-term provenance includes confirmed evidence only", () => {
  const map = proofMap(j, {
    ...s,
    evidence: [
      ...s.evidence,
      { text: "Docker", source: "private", confirmed: false },
    ],
  });
  assert.ok(
    map
      .find((x) => x.term === "Python")
      .sources.includes("Fictional project notebook"),
  );
  assert.deepEqual(map.find((x) => x.term === "Docker").sources, []);
});
import { interviewKit, messageDraft } from "../src/domain.ts";
test("interview packet freezes application evidence, emails make no eligibility claims", () => {
  const kit = interviewKit(
    {
      ...j,
      submitted: "Earlier résumé",
      submittedJD: "Earlier posting",
      material: "Changed draft",
    },
    false,
  );
  assert.ok(
    kit.includes("Earlier résumé") &&
      kit.includes("Earlier posting") &&
      !kit.includes("Changed draft"),
  );
  assert.ok(
    messageDraft(j, s.profile, "eligibility").includes("Could you confirm"),
  );
});
test("stable provider identity retains links and user work without duplicate history", () => {
  const old = {
    ...j,
    url: "https://jobs.invalid/a",
    platform: "lever",
    requisitionId: "1",
    sourceUrl: "https://jobs.invalid/",
    submitted: "frozen",
  };
  const next = {
    ...old,
    id: "new",
    url: "https://jobs.invalid/b",
    sourceUrl: "https://jobs.invalid/list",
    submitted: "overwrite",
    jd: "changed",
  };
  const jobs = merge([old], [next, next]);
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].submitted, "frozen");
  assert.equal(jobs[0].history.length, 1);
  assert.deepEqual(jobs[0].links, [old.url, next.url]);
  assert.deepEqual(jobs[0].sources, [old.sourceUrl, next.sourceUrl]);
  assert.equal(merge([old], [{ ...old, requisitionId: "2" }]).length, 2);
  assert.equal(
    merge([old], [{ ...old, id: "other", platform: "ashby" }]).length,
    2,
  );
});
test("shared listing links are ambiguous", () => {
  const row = { ...j, url: "https://jobs.invalid/careers" };
  assert.equal(
    merge([row], [{ ...row, id: "b", title: "Designer" }]).length,
    2,
  );
  assert.equal(
    merge([row], [{ ...row, id: "c", location: "Osaka" }]).length,
    2,
  );
});
test("EU and Europe differ and uncertain residence or relocation needs review", () => {
  const grade = (location, home) =>
    evaluate(
      { ...j, location },
      { ...s, profile: { ...s.profile, location: home } },
    ).grade;
  assert.equal(grade("EU only", "Canada"), "E");
  assert.equal(grade("Europe only", "UK"), "B");
  assert.equal(grade("EU only", "UK"), "E");
  assert.equal(grade("EU only", ""), "C");
  assert.equal(grade("Europe only, relocation available", "Japan"), "C");
  assert.equal(grade("Remote excluding Canada", "Canada"), "E");
});
test("calendar parsing rejects rollover and impossible zones", () => {
  for (const value of [
    "2029-02-29T10:00Z",
    "2030-04-31T10:00Z",
    "2030-01-01T24:00Z",
    "2030-01-01T10:00+14:01",
  ]) {
    assert.equal(extractTime(value), null);
    assert.throws(() => ics("Interview", value));
  }
  assert.equal(
    nextAction({ followPaused: true, followAt: "2020-01-01T00:00Z" }),
    null,
  );
});
test("nested documents, drafts, interviews and stale flags are validated", () => {
  for (const bad of [
    { activeDraft: "constructor" },
    { activeDraft: {} },
    { history: [{}] },
    { submittedDocuments: [null] },
    {
      versions: [
        {
          kind: "Resume",
          at: "2030-02-01T10:00Z",
          text: "",
          requirements: [null],
        },
      ],
    },
    {
      interviews: [
        {
          id: "x",
          title: "Meet",
          start: "2030-01-01T10:00Z",
          end: "2030-01-01T11:00Z",
          zone: "Fake/Zone",
        },
      ],
    },
    {
      aiSuggestions: [
        {
          id: "x",
          category: "a",
          text: "",
          at: "2030-01-01T10:00Z",
          stale: "no",
        },
      ],
    },
  ])
    assert.equal(
      validBackup({ version: 1, state: { ...s, jobs: [{ ...j, ...bad }] } }),
      false,
    );
});
test("ambiguous generic boards keep distinct descriptions while dedicated URLs can change location", () => {
  const a = { ...j, url: "https://example.invalid/jobs" };
  assert.equal(merge([a], [{ ...a, id: "b", jd: "Other team" }]).length, 2);
  const b = { ...a, url: a.url + "/123" };
  const merged = merge(
    [b],
    [{ ...b, id: "new", url: b.url + "?utm_source=test", location: "Berlin" }],
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].history.length, 1);
  assert.equal(
    validBackup({ version: 1, state: { ...s, jobs: merged } }),
    true,
  );
});
test("invalid closing date is rejected and closed deadline excludes", () => {
  assert.equal(
    validBackup({
      version: 1,
      state: { ...s, jobs: [{ ...j, closingDate: "2030-02-31" }] },
    }),
    false,
  );
  assert.equal(evaluate({ ...j, closingDate: "2000-01-01" }, s).grade, "E");
});
test("unchanged scans preserve object identity and review, including legacy rows", () => {
  const a = { ...j, url: "https://example.invalid/jobs/1" };
  assert.equal(merge([a], [{ ...a }])[0], a);
});
test("multiple allowed countries and uncertain relocation do not become hard exclusions", () => {
  for (const location of [
    "US or Canada only",
    "Must be based in the EU or Canada",
    "EU only, open to relocation",
  ]) {
    assert.notEqual(evaluate({ ...j, location }, s).grade, "E");
  }
  assert.equal(
    evaluate({ ...j, location: "EU only, no relocation support" }, s).grade,
    "E",
  );
});
test("distinct fragment-based job links are preserved", () => {
  assert.notEqual(
    canonicalUrl("https://example.invalid/jobs#job=12"),
    canonicalUrl("https://example.invalid/jobs#job=13"),
  );
});

test("alternatives share one requirement and preferred gaps stay optional", () => {
  const role = {
    ...j,
    jd: "Requirements:\n• Go or Python\n• Postgres\nNice to have:\nK8s\nDocker is not required.",
  };
  const fit = evaluate(role, s);
  assert.deepEqual(fit.requiredGaps, []);
  assert.deepEqual(fit.preferredGaps, ["Kubernetes"]);
  assert.deepEqual(fit.hits.sort(), ["PostgreSQL", "Python"]);
  assert.equal(fit.grade, "A");
  assert.equal(proofMap(role, s)[0].group, "Go / Python");
});
test("preferred overlap cannot hide missing required evidence", () => {
  const fit = evaluate(
    { ...j, jd: "Required: Java or Rust. Python preferred." },
    s,
  );
  assert.deepEqual(fit.requiredGaps, ["Java / Rust"]);
  assert.equal(fit.grade, "D");
  assert.ok(fit.reasons.includes("required_gap"));
});
test("ignore ordinary verbs, negated experience and unconfirmed claims", () => {
  const state = {
    ...s,
    profile: {
      ...s.profile,
      resume: "No Java experience. Built APIs with NodeJS and JS.",
    },
    evidence: [{ text: "Java", confirmed: false }],
  };
  const fit = evaluate(
    {
      ...j,
      jd: "Go to market and react to feedback. Required: Java, JavaScript and Node.js. No SQL experience required.",
    },
    state,
  );
  assert.deepEqual(fit.hits, ["JavaScript", "Node.js"]);
  assert.deepEqual(fit.gaps, ["Java"]);
  assert.equal(
    evaluate({ ...j, jd: "Go to meetings and react quickly." }, state).grade,
    "C",
  );
});
test("Chinese requirements and visa restrictions have explicit reasons", () => {
  const role = {
    ...j,
    jd: "必备：Python 或 Golang。加分项：Docker。不提供签证担保。",
  };
  const fit = evaluate(role, { ...s, profile: { ...s.profile, visa: "yes" } });
  assert.equal(fit.grade, "E");
  assert.ok(fit.reasons.includes("visa_conflict"));
  assert.deepEqual(fit.requiredGaps, []);
  assert.deepEqual(fit.preferredGaps, ["Docker"]);
  assert.equal(
    evaluate(role, { ...s, profile: { ...s.profile, visa: "unknown" } }).grade,
    "C",
  );
  assert.ok(evaluate({ ...role, closed: true }, s).reasons.includes("closed"));
});
test("mixed lists keep local priorities and negated alternatives out of proof", () => {
  const state = {
    ...s,
    profile: {
      ...s.profile,
      resume: "No experience with Java or Rust. Used C# and machine learning.",
    },
  };
  const fit = evaluate(
    {
      ...j,
      jd: "Required: Python, Java or Rust, Docker preferred. C# and 机器学习.",
    },
    state,
  );
  assert.deepEqual(fit.requiredGaps, ["Java / Rust"]);
  assert.deepEqual(fit.preferredGaps, ["Docker"]);
  assert.ok(fit.hits.includes("C#") && fit.hits.includes("machine learning"));
});
test("negated restrictions and sponsorship wording do not create hard exclusions", () => {
  const state = { ...s, profile: { ...s.profile, visa: "yes" } };
  const fit = evaluate(
    {
      ...j,
      jd: "Python. Not limited to the US. No sponsorship is required for local applicants.",
    },
    state,
  );
  assert.notEqual(fit.grade, "E");
  assert.equal(
    evaluate(
      { ...j, jd: "Python. We are unable to offer visa sponsorship." },
      state,
    ).grade,
    "E",
  );
});
test("a trailing negation covers the coordinated list, not another clause", () => {
  for (const jd of [
    "Python required. Java and Rust are not required.",
    "必备 Python。Java 和 Rust 都不要求。",
    "Python required, no prior experience in Java or Rust needed.",
  ]) {
    const fit = evaluate({ ...j, jd }, s);
    assert.deepEqual(fit.hits, ["Python"]);
    assert.deepEqual(fit.gaps, []);
  }
});
test("mainland city profiles catch explicit overseas exclusions without guessing from remote alone", () => {
  for (const location of ["北京", "Shenzhen", "杭州"]) {
    const user = { ...s, profile: { ...s.profile, location } };
    assert.ok(
      evaluate({ ...j, location: "Remote · US only" }, user).reasons.includes(
        "location_conflict",
      ),
    );
    assert.ok(
      !evaluate({ ...j, location: "Remote · APAC" }, user).reasons.includes(
        "location_conflict",
      ),
    );
  }
});
