// Run after Vite. Only the known public app files below can enter Cache Storage.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

const dir = new URL("../dist/", import.meta.url);
const digest = (bytes) => createHash("sha256").update(bytes).digest("base64");
const paths = [
  "./",
  "app.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "mark.svg",
  "library.json",
  "guide.css",
  "job-search-en.html",
  "job-search-zh.html",
  "recruiting-en.html",
  "recruiting-zh.html",
];
for (const [file, route] of [
  ["ApplyMentor.html", "web-seeker"],
  ["ApplyMentor-Recruiter.html", "web-recruit"],
]) {
  // Existing online bookmarks keep their origin, language and recruiter route.
  writeFileSync(
    new URL(file, dir),
    `<!doctype html><meta charset=utf-8><meta name="robots" content="noindex"><title>ApplyMentor</title>
<a href="./#/${route}">Open ApplyMentor · 打开千里策</a>
<script>
const lang = new URLSearchParams(location.search).get("lang");
const target = new URL("./", location.href);
if (lang === "zh" || lang === "en") target.searchParams.set("lang", lang);
target.hash = /^#\\/${route}(?:\\/|$)/.test(location.hash) ? location.hash : "#/${route}";
location.replace(target.href);
</script>`,
  );
  paths.push(file);
}
for (const file of readdirSync(new URL("assets/", dir)).sort()) {
  if (/\.(js|css|traineddata-[\w-]+\.gz)$/.test(file)) paths.push("assets/" + file);
}
const files = Object.fromEntries(
  paths.map((path) => [
    path,
    digest(readFileSync(new URL(path === "./" ? "index.html" : path, dir))),
  ]),
);
const version = digest(JSON.stringify(files) + worker.toString());
writeFileSync(
  new URL("sw.js", dir),
  `(${worker})(${JSON.stringify(files)}, ${JSON.stringify(version)});\n`,
);

function worker(files, version) {
  const scope = self.registration.scope;
  const prefix = "applymentor-static:" + scope + ":";
  const current = prefix + version;
  const url = (path) => new URL(path, scope).href;
  const paths = Object.keys(files);
  const lookup = new Map(paths.map((path) => [url(path), path]));
  lookup.set(url("index.html"), "./");
  // Cloudflare Pages gives HTML bookmarks extensionless canonical URLs.
  for (const path of paths) {
    if (path.endsWith(".html")) lookup.set(url(path.slice(0, -5)), path);
  }
  const ocr = paths.filter((path) =>
    /\/(tesseract-core|chi_sim\.traineddata|eng\.traineddata)/.test(path),
  );
  const core = paths.filter((path) => !ocr.includes(path));
  async function download(path) {
    // Only our official GitHub deployment shares the public OCR mirror.
    // No page URLs, search terms, screenshots or credentials are forwarded.
    const large = ocr.includes(path);
    if (large && scope === "https://fangnster.github.io/applymentor/") {
      try {
        const mirror = new URL(path, "https://applymentor-web.pages.dev/");
        const response = await checked(path, mirror.href, 60000);
        // Return a same-site resource even for module imports.
        return new Response(response.body, {
          headers: { "Content-Type": path.endsWith(".js")
            ? "application/javascript" : "application/gzip" },
        });
      } catch {
        // The mirror may be unreachable or one release behind.
        return checked(path, url(path), 160000);
      }
    }
    return checked(path, url(path), large ? 220000 : 45000);
  }
  async function checked(path, source, timeout) {
    // Do not store HTML error pages or mix files from adjacent CDN deployments.
    const response = await fetch(source, {
      credentials: "omit",
      cache: "no-cache",
      redirect: path.endsWith(".html") ? "follow" : "error",
      referrerPolicy: "no-referrer",
      integrity: "sha256-" + files[path],
      signal: AbortSignal.timeout(timeout),
    });
    if (response.status !== 200) throw Error("Incomplete app download");
    if (response.redirected) {
      if (new URL(response.url).origin !== self.location.origin)
        throw Error("Unexpected origin");
      return new Response(response.body, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }
    return response;
  }
  self.addEventListener("install", (event) => {
    event.waitUntil(
      (async () => {
        const existing = await caches.has(current);
        const cache = await caches.open(current);
        const previous = (await caches.keys()).filter(
          (k) => k.startsWith(prefix) && k !== current,
        );
        const queue = [...core, ...ocr];
        async function next() {
          while (queue.length) {
            const path = queue.shift();
            let response;
            // Only reuse identical content-addressed assets from our own scope.
            if (path.startsWith("assets/")) {
              for (const key of previous) {
                response = await caches.match(url(path), { cacheName: key });
                if (response) break;
              }
            }
            // OCR is large. Retain it on first use without delaying startup.
            if (!response && ocr.includes(path)) continue;
            await cache.put(url(path), response || (await download(path)));
          }
        }
        const results = await Promise.allSettled(
          Array.from({ length: 4 }, next),
        );
        if (results.some((r) => r.status === "rejected")) {
          if (!existing) await caches.delete(current);
          throw Error("Keeping the previous offline version");
        }
      })(),
    );
  });
  // Default waiting lifecycle keeps every open editor on its original version.
  self.addEventListener("activate", (event) => {
    event.waitUntil(
      (async () => {
        for (const key of await caches.keys())
          if (key.startsWith(prefix) && key !== current)
            await caches.delete(key);
        await self.clients.claim();
      })(),
    );
  });
  self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.method !== "GET" || req.headers.has("range")) return;
    const u = new URL(req.url);
    u.hash = "";
    if (req.mode === "navigate") u.search = "";
    const path = lookup.get(u.href);
    if (!path) return;
    event.respondWith(
      (async () => {
        const cache = await caches.open(current);
        const hit = await cache.match(url(path));
        if (hit) return hit;
        const response = await download(path);
        try {
          await cache.put(url(path), response.clone());
        } catch {
          /* allow online use when full */
        }
        return response;
      })(),
    );
  });
}
