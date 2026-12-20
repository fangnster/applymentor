import test from "node:test";
import assert from "node:assert/strict";
import { applicationAccess, rankApplications } from "../src/applicationRank.ts";
import { applicationChecks } from "../src/applicationChecks.ts";

function posting(c) {
  if(c.result==="email")return {...c,url:mail};
  const [host, board, id] = c.key.split("/");
  return {
    ...c,
    url:
      host === "pageup"
        ? "https://careers.pageuppeople.com/" +
          board +
          "/cw/en/job/" +
          id +
          "/credit"
        : "https://" + host + "/en-US/" + board + "/job/Hong-Kong/Credit_" + id,
  };
}
const login = posting(applicationChecks.find((x) => x.result === "login"));
const blocked = posting(applicationChecks.find((x) => x.result === "blocked"));
const now = Math.max(...applicationChecks.map(c=>Date.parse(c.checked))) + 1000;
const mail =
  "https://online.asia.ccb.com/PersonalHKWeb/careeropportunity/actGetCareerJobList.do?lang=english&posno=CR%2FABC";
const reports = new Map();
const one = { url: "https://example.org/jobs/1" };
const two = {
  url: "https://example.org/jobs/2",
  applySeen: true,
  officialGateway: true,
};
test("only confirmed channels win ties, neutral order and every distinct job survive", () => {
  const jobs = [
    { url: blocked.url },
    one,
    { url: mail },
    two,
    { url: login.url },
  ];
  const out = rankApplications(jobs, reports, now);
  assert.deepEqual(out.jobs, [jobs[2], jobs[4], one, two, jobs[0]]);
  assert.equal(out.access.get(mail), "email");
  assert.equal(out.access.get(two.url), undefined);
  assert.equal(out.access.get(blocked.url), "blocked");
  assert.equal(out.access.get(login.url), "login");
  assert.equal(
    applicationAccess(
      { url: login.url.replace("/SMITH2/", "/OTHER/") },
      reports,
      now,
    ),
    undefined,
  );
  assert.equal(
    applicationAccess({ url: login.url + "1" }, reports, now),
    undefined,
  );
});
test("no escalation of summaries, weak matches, cached hits or untrusted URLs", () => {
  for (const fields of [
    { via: "Exa" },
    { listUrl: "a" },
    { cachedAt: now },
    { snippet: true },
    { related: true },
    { url: mail + "&track=1" },
    { url: mail.replace(".com/", ".com.example.org/") },
    { url: mail + "%2Fx" },
  ])
    assert.equal(
      applicationAccess({ url: mail, ...fields }, reports, now),
      undefined,
    );
});
test("failed checks expire within a day, login in a week, future evidence is ignored", () => {
  for (const c of applicationChecks.map(posting)) {
    const t = Date.parse(c.checked);
    assert.equal(applicationAccess(c, reports, t - 1), undefined);
    assert.equal(applicationAccess(c, reports, t), c.result);
    assert.equal(
      applicationAccess(
        c,
        reports,
        t + 86400000 * (["login","email"].includes(c.result) ? 7 : 1),
      ),
      undefined,
    );
  }
});
test("local reports override exactly one job and interaction prevents late jumps", () => {
  const user = new Map([
    [two.url, { at: now, result: "opened" }],
    [mail, { at: now, result: "failed" }],
  ]);
  assert.deepEqual(
    rankApplications([one, { url: mail }, two], user, now).jobs,
    [two, one, { url: mail }],
  );
  assert.equal(applicationAccess(two, user, now + 86400000), undefined);
  assert.deepEqual(
    rankApplications(
      [one, { url: mail }, two],
      user,
      now,
      new Map([[one.url, 0]]),
    ).jobs,
    [one, two, { url: mail }],
  );
});
