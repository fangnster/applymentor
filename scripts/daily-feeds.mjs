// Scheduled runs publish data under /live/ on GitHub Pages. Never rebuild
// application files or the service worker for a change to a vacancy.
import { build } from "esbuild";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

export async function refresh(input, output) {
  const read = (name) => JSON.parse(readFileSync(join(input, name), "utf8"));
  const directory = read("employer-jobs.json");
  const boards = existsSync(join(input, "board-jobs.json"))
    ? read("board-jobs.json") : null;
  if (!directory.jobs?.length || !Number.isFinite(Date.parse(directory.checked)))
    throw Error("Invalid employer directory");
  const result = await build({
    entryPoints: ["scripts/first-jobs.mjs"], platform: "node",
    format: "esm", bundle: true, write: false,
  });
  const { firstJobs } = await import("data:text/javascript;base64," +
    Buffer.from(result.outputFiles[0].contents).toString("base64"));
  const preview = firstJobs(directory, boards);
  mkdirSync(output, { recursive: true });
  for (const [name, record] of [
    ["employer-jobs.json", directory], ["board-jobs.json", boards],
    ["first-jobs.json", preview],
  ]) {
    if (record) writeFileSync(join(output, name), JSON.stringify(record));
  }
}
