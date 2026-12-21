import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { refresh } from "../scripts/daily-feeds.mjs";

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
