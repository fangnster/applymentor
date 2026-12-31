import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { packet } from "../scripts/send-jobs.mjs";
import { refresh } from "../scripts/daily-feeds.mjs";

test("public handoff refuses incomplete or mismatched editions", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "public-handoff-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const checked = new Date().toISOString();
  const put = (name, data) => writeFileSync(join(dir, name + "-jobs.json"), JSON.stringify(data));
  put("employer", { checked, jobs: [{}] });
  put("board", { checked, jobs: [] });
  put("first", { cards: [[]], boardStamp: checked });
  assert.throws(() => packet(dir), /No current listings/);
  put("board", { checked, jobs: [{}] });
  assert.match(packet(dir).digest, /^[a-f0-9]{64}$/);
  assert.equal(Object.keys(JSON.parse(packet(dir).body)).length, 3);
  put("first", { cards: [[]], boardStamp: "old" });
  assert.throws(() => packet(dir), /Mixed editions/);
  const workflow = readFileSync(".github/workflows/pages.yml", "utf8");
  assert.ok(!workflow.includes("github.io/"));
  assert.ok(workflow.includes("node scripts/send-jobs.mjs"));
  assert.ok(!workflow.includes("dist/live"));
});

test("daily updates can change public JSON without rebuilding the workspace", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "applymentor-feed-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const dest = join(dir, "live");
  writeFileSync(join(dir, "sw.js"), "approved");
  const now = new Date().toISOString();
  writeFileSync(join(dir, "employer-jobs.json"), JSON.stringify({
    checked: now, jobs: [{ title: "Data Analyst", city: "上海", url: "https://jobs.apple.com/en-us/details/123456789" }],
  }));
  writeFileSync(join(dir, "board-jobs.json"), JSON.stringify({ checked: now, jobs: [] }));
  await refresh(dir, dest);
  assert.equal(readFileSync(join(dir, "sw.js"), "utf8"), "approved");
  assert.ok(readdirSync(dest).every((name) => name.endsWith(".json")));
  assert.equal(JSON.parse(readFileSync(join(dest, "employer-jobs.json"))).checked, now);
  writeFileSync(join(dir, "employer-jobs.json"), "{}");
  await assert.rejects(refresh(dir, dest), /Invalid employer/);
});
