import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { mergeChecks } from "../src/applicationChecks.ts";
const file = "public/board-jobs.json";
function read(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}
const previous = read(process.argv[2]);
const fresh = read(process.argv[3]);
const feed = read(file);
if (!feed || !Array.isArray(feed.jobs)) throw Error("No valid board feed");
const checks = mergeChecks(previous?.applicationChecks, fresh, Date.now());
const payload = JSON.stringify({ ...feed, applicationChecks: checks });
if (Buffer.byteLength(payload) > 131072)
  throw Error("Keep original board feed within edge limit");
writeFileSync(file + ".tmp", payload);
renameSync(file + ".tmp", file);
console.log(
  "Application evidence retained:",
  checks.length,
  "fresh observations:",
  fresh?.length ?? 0,
);
