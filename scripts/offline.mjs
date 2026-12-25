// Run after Vite. Only the known public app files below can enter Cache Storage.
import { splitDirectory } from "./directory.mjs";
import { sourceExpression } from "./entry-site.mjs";
import { prepareStartup } from "./startup.mjs";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";

import { fileURLToPath } from "node:url";

// The default build stands alone. The mirrored deployment tests need two
// origins serving the exact same build, isolated from all release artifacts.
const paired = process.argv[2] === "--paired-fixture";
const dir = new URL(paired ? "../node_modules/.cache/paired-app/" : "../dist/", import.meta.url);
if (paired) {
  const { build } = await import("vite");
  await build({ base: "./", logLevel: "error", build: { outDir: fileURLToPath(dir) } });
}
const digest = (bytes) => createHash("sha256").update(bytes).digest("base64");
const shares = ["jobs", "recruit", "recruit-en"];
const paths = [
  "./",
  ...shares.map((page) => page + ".html"),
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
const source = ${sourceExpression};
if (source) target.searchParams.set("utm_source", source);
target.hash = /^#\\/${route}(?:\\/|$)/.test(location.hash) ? location.hash : "#/${route}";
location.replace(target.href);
</script>`,
  );
  paths.push(file);
}
for (const file of readdirSync(new URL("assets/", dir)).sort()) {
  if (/\.(js|css|traineddata-[\w-]+\.gz)$/.test(file))
    paths.push("assets/" + file);
}
await prepareStartup(dir, paired);
const bytes = (path) =>
  readFileSync(new URL(path === "./" ? "index.html" : path, dir));
const files = Object.fromEntries(
  paths.map((path) => [path, digest(bytes(path))]),
);
// Use two content-addressed transfers. Daily job updates leave the PDF reader intact.
// Only this explicit public manifest is packed. OCR remains strictly on demand.
const core = paths.filter(
  (path) =>
    !/\/(tesseract-core|chi_sim\.traineddata|eng\.traineddata)/.test(path),
);
// Pages refreshes the public employer feed daily. It changes the seeker bundle
// and the names of chunks that reference each other. Keep those substitutions
// with that release's worker so yesterday's mirror can still supply the shell.
// Only replace exact matches. A different minifier simply gets a new pack.
const directories =
  process.env.APPLYMENTOR_BUNDLE_PUBLIC_JOBS === "1"
    ? splitDirectory(JSON.parse(bytes("employer-jobs.json")))
    : {};
// A CSS and JS file can share a base name. Their hash order is not stable.
core.sort((a, b) => Number(a.endsWith(".js")) - Number(b.endsWith(".js")));
const packs = [false, true].map((pdf) => {
  const entries = core.filter(
    (path) => path.startsWith("assets/pdfText-") === pdf,
  );
  const feeds = {};
  const tokens = entries
    .filter((path) => path.endsWith(".js"))
    .map((path) => path.slice(7));
  const chunks = entries.map((path) => {
    const raw = bytes(path);
    if (
      pdf ||
      (path !== "./" && !path.endsWith(".html") && !path.endsWith(".js"))
    )
      return raw;
    let text = raw.toString();
    if (text.includes("\0") || !Buffer.from(text).equals(raw))
      throw Error("Invalid shell text");
    const key = path.startsWith("assets/WebSeeker-")
      ? "quick"
      : path.startsWith("assets/employerIndex-")
        ? "rest"
        : "";
    if (key && directories[key]?.length !== 0 && directories[key]) {
      const part = JSON.stringify(directories[key]).replace(
        /([,{])"(\w+)":/g,
        "$1$2:",
      );
      if (text.includes(part)) {
        feeds[key] = gzipSync(part).toString("base64");
        text = text.replaceAll(part, "\0" + key + "\0");
      }
    }
    tokens.forEach((name, i) => {
      text = text.replaceAll(name, "\0" + i + "\0");
    });
    return Buffer.from(text);
  });
  const body = gzipSync(Buffer.concat(chunks), { level: 9 });
  const hash = digest(body);
  const name =
    "assets/offline-" +
    Buffer.from(hash, "base64").toString("hex").slice(0, 24) +
    ".bin";
  writeFileSync(new URL(name, dir), body);
  return {
    name,
    hash,
    entries,
    feeds,
    tokens: pdf ? [] : tokens,
    sizes: chunks.map((chunk) => chunk.length),
  };
});
const version = digest(JSON.stringify({ files, packs, paired }) + worker.toString());
writeFileSync(
  new URL("sw.js", dir),
  `(${worker})(${JSON.stringify(files)}, ${JSON.stringify(packs)}, ${paired}, ${JSON.stringify(version)});\n`,
);

function worker(files, packs, paired, version) {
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
  const core = packs.flatMap((pack) => pack.entries);
  const ocr = paths.filter((path) => !core.includes(path));
  const github = "https://fangnster.github.io/applymentor/";
  const cloudflare = "https://applymentor-web.pages.dev/";
  const peer = !paired ? null : scope === github ? cloudflare : scope === cloudflare ? github : null;
  const types = {
    js: "application/javascript",
    css: "text/css",
    html: "text/html; charset=utf-8",
    png: "image/png",
    svg: "image/svg+xml",
    json: "application/json",
    webmanifest: "application/manifest+json",
  };
  function localResponse(path, body) {
    const ext = path === "./" ? "html" : path.split(".").pop();
    if (!types[ext]) throw Error("Unknown offline resource");
    return new Response(body, { headers: { "Content-Type": types[ext] } });
  }

  // Race only version-pinned public files, never a navigation, API or user URL.
  // Read the whole response before accepting a winner, including SRI checks.
  async function fastest(path, hash) {
    const cancel = new AbortController();
    const deadline = setTimeout(() => cancel.abort(), 75000);
    let grace;
    async function read(base) {
      const response = await fetch(new URL(path, base), {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        integrity: "sha256-" + hash,
        signal: cancel.signal,
      });
      if (response.status !== 200) throw Error("Incomplete public resource");
      return response.arrayBuffer();
    }
    try {
      const local = read(scope);
      if (!peer) return await local;
      // Give a healthy origin a head start. On error start the peer immediately.
      // A stalled body or integrity check must not block the fallback.
      const delay = new Promise((resolve) => {
        grace = setTimeout(resolve, scope === github ? 400 : 800);
      });
      try {
        const ready = await Promise.race([local, delay]);
        if (ready) return ready;
      } catch {
        return await read(peer);
      }
      return await Promise.any([local, read(peer)]);
    } finally {
      clearTimeout(grace);
      clearTimeout(deadline);
      cancel.abort();
    }
  }
  function inflate(data) {
    return new Response(
      new Response(data).body.pipeThrough(new DecompressionStream("gzip")),
    );
  }
  async function unpack(pack) {
    if (typeof DecompressionStream === "undefined") return null;
    const compressed = await fastest(pack.name, pack.hash);
    const data = await inflate(compressed).arrayBuffer();
    const feeds = {};
    for (const [key, value] of Object.entries(pack.feeds)) {
      feeds[key] = await inflate(
        Uint8Array.from(atob(value), (c) => c.charCodeAt(0)),
      ).text();
    }
    let offset = 0;
    const entries = new Map();
    for (const [i, path] of pack.entries.entries()) {
      const next = offset + pack.sizes[i];
      let part = data.slice(offset, next);
      if (
        pack.tokens.length &&
        (path === "./" || path.endsWith(".html") || path.endsWith(".js"))
      ) {
        const template = new TextDecoder().decode(part);
        part = new TextEncoder().encode(
          template.replace(
            /\0(quick|rest|\d+)\0/g,
            (_, key) => feeds[key] ?? pack.tokens[Number(key)],
          ),
        ).buffer;
      }
      const sha = await crypto.subtle.digest("SHA-256", part);
      if (btoa(String.fromCharCode(...new Uint8Array(sha))) !== files[path])
        throw Error("Offline version mismatch");
      entries.set(path, part);
      offset = next;
    }
    if (offset !== data.byteLength) throw Error("Unexpected offline data");
    return entries;
  }
  async function download(path) {
    // Only our official GitHub deployment shares the public OCR mirror.
    // No page URLs, search terms, screenshots or credentials are forwarded.
    const large = ocr.includes(path);
    if (large && scope === github) {
      try {
        const mirror = new URL(path, cloudflare);
        const response = await checked(path, mirror.href, 60000);
        // Return a same-site resource even for module imports.
        return new Response(response.body, {
          headers: {
            "Content-Type": path.endsWith(".js")
              ? "application/javascript"
              : "application/gzip",
          },
        });
      } catch {
        // The mirror may be unreachable or one release behind.
        return checked(path, url(path), 160000);
      }
    }
    if (!large && peer && !path.endsWith(".html"))
      return localResponse(path, await fastest(path, files[path]));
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
        // Cache updates are atomic at worker activation. A missing pack on both
        // CDNs falls back to the original individual, integrity-checked files.
        const packed = new Map();
        const queue = [...ocr];
        await Promise.all(
          packs.map(async (pack) => {
            if (
              previous.length &&
              pack.entries.length === 1 &&
              pack.entries[0].startsWith("assets/pdfText-") &&
              (await caches.match(url(pack.entries[0]), {
                cacheName: previous[0],
              }))
            ) {
              queue.push(...pack.entries);
              return;
            }
            const parts = await unpack(pack).catch(() => null);
            if (parts) for (const [name, data] of parts) packed.set(name, data);
            queue.push(...pack.entries);
          }),
        );
        async function next() {
          while (queue.length) {
            const path = queue.shift();
            if (packed.has(path)) {
              await cache.put(url(path), localResponse(path, packed.get(path)));
              continue;
            }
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
        // Switch only after the entire verified offline release is durable.
        // Taking over requests must never reload another window's open editor.
        await self.skipWaiting();
      })(),
    );
  });
  async function olderCaches() {
    return (await caches.keys()).filter(
      (k) => k.startsWith(prefix) && k !== current,
    );
  }
  self.addEventListener("activate", (event) => {
    event.waitUntil(
      (async () => {
        // Open tabs may still lazy-load a chunk from the preceding release.
        for (const key of (await olderCaches()).slice(0, -1))
          await caches.delete(key);
        await self.clients.claim();
      })(),
    );
  });

  // Fetch only the canonical public document. Never forward a workspace URL,
  // referrer, cookies or query parameters, and never overwrite a verified cache.
  async function onlinePage(path) {
    const response = await fetch(url(path), {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: path.endsWith(".html") ? "follow" : "error",
      signal: AbortSignal.timeout(5000),
    });
    if (
      response.status !== 200 ||
      new URL(response.url).origin !== self.location.origin ||
      !/^text\/html\b/i.test(response.headers.get("content-type") || "")
    )
      return;
    const body = await response.clone().text();
    if (
      !/^\s*<!doctype html>/i.test(body) ||
      !/<\/(?:html|script)>\s*$/i.test(body)
    )
      return;
    if (path === "./" && !body.includes('id="root"')) return;
    // A synthetic response preserves the address bar and the original query.
    return new Response(response.body, { headers: response.headers });
  }
  self.addEventListener("fetch", (event) => {
    const req = event.request;
    if (req.method !== "GET" || req.headers.has("range")) return;
    const u = new URL(req.url);
    u.hash = "";
    if (req.mode === "navigate") u.search = "";
    const path = lookup.get(u.href);
    if (!path) {
      if (
        u.href.startsWith(url("assets/")) &&
        /-[\w-]{8,}\.(js|css)$/.test(u.href)
      ) {
        event.respondWith(
          (async () => {
            const previous = (await olderCaches()).at(-1);
            const old =
              previous && (await caches.match(u.href, { cacheName: previous }));
            return old || fetch(req);
          })(),
        );
      }
      return;
    }
    event.respondWith(
      (async () => {
        if (
          req.mode === "navigate" &&
          (path === "./" || path.endsWith(".html"))
        ) {
          const fresh = await onlinePage(path).catch(() => null);
          if (fresh) return fresh;
        }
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
