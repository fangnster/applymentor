// Publish only the three generated public files. This step gets a short-lived
// GitHub identity for their exact digest. It never needs a provider credential.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const host = "https://applymentor-web.pages.dev";
const endpoint = host + "/live/publish";
const limits = { employer: 1000000, board: 131072, first: 100000 };

export function packet(dir) {
  const data = {};
  for (const [name, max] of Object.entries(limits)) {
    const raw = readFileSync(join(dir, name + "-jobs.json"));
    if (raw.length > max) throw Error("Public data exceeds the file limit");
    data[name] = raw.toString("utf8");
    const rows = JSON.parse(data[name])[name === "first" ? "cards" : "jobs"];
    if (!Array.isArray(rows) || !rows.length) throw Error("No current listings in " + name);
  }
  if (JSON.parse(data.board).checked !== JSON.parse(data.first).boardStamp)
    throw Error("Mixed editions");
  const body = JSON.stringify(data);
  return { body, digest: createHash("sha256").update(body).digest("hex") };
}

async function submit(dir) {
  const { body, digest } = packet(dir);
  const env = process.env;
  const url = new URL(env.ACTIONS_ID_TOKEN_REQUEST_URL);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".actions.githubusercontent.com") ||
      url.username || url.password || url.port || !env.ACTIONS_ID_TOKEN_REQUEST_TOKEN)
    throw Error("Expected a GitHub-hosted runner");
  url.searchParams.set("audience", endpoint + "#" + digest);
  const options = { redirect: "error", signal: AbortSignal.timeout(30000) };
  const reply = await fetch(url, {
    ...options, headers: { Authorization: "Bearer " + env.ACTIONS_ID_TOKEN_REQUEST_TOKEN },
  });
  if (!reply.ok) throw Error("Identity unavailable");
  const { value } = await reply.json();
  if (typeof value !== "string" || value.split(".").length !== 3) throw Error("Invalid response");
  const response = await fetch(endpoint, {
    ...options, method: "POST", body,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + value },
  });
  if (!response.ok || (await response.json()).digest !== digest)
    throw Error("Primary site rejected update (HTTP " + response.status + ")");
  console.log("Primary site confirmed public jobs edition", digest.slice(0, 12));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { await submit(process.argv[2]); }
  catch (err) {
    // Never log request details, URLs, environment variables or tokens.
    const message = String(err.message);
    console.error(message.startsWith("Primary site rejected") ? message : "Could not publish the public directory");
    process.exitCode = 1;
  }
}
