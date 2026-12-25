// Public, immutable launch packs only. The browser never passes a page URL to
// the other host. Leave local installs, service workers and old WebViews alone.
import { recommendEntry, sourceExpression, tagNavigation } from "./entry-site.mjs";
import { parseAst } from "rollup/parseAst";
import { transform } from "esbuild";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

// Blob modules lack a relative base. Resolve their imports through a scoped
// build-time alias, and keep Vite's optional chunks on the original site.
function portable(source, bundled) {
  const edits = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (
      [
        "ImportDeclaration",
        "ImportExpression",
        "ExportNamedDeclaration",
        "ExportAllDeclaration",
      ].includes(node.type) &&
      node.source
    ) {
      const spec = node.source;
      if (!/^\.\/[\w.-]+\.js$/.test(spec.value))
        throw Error("Unexpected launch dependency");
      edits.push([
        spec.start,
        spec.end,
        JSON.stringify("@launch/" + spec.value.slice(2)),
      ]);
    }
    if (
      node.type === "MemberExpression" &&
      node.object.type === "MetaProperty" &&
      node.property.name === "url"
    )
      edits.push([
        node.start,
        node.end,
        'new URL("./assets/",document.baseURI).href',
      ]);
    if (
      node.type === "CallExpression" &&
      node.callee.name === "__vite__mapDeps"
    ) {
      // The pack already contains these files. Keep preloading other panels.
      edits.push([
        node.end,
        node.end,
        ".filter(f=>!" + JSON.stringify(bundled) + ".includes(f))",
      ]);
    }
    for (const child of Object.values(node)) visit(child);
  };
  visit(parseAst(source));
  for (const [start, end, text] of edits.sort((a, b) => b[0] - a[0]))
    source = source.slice(0, start) + text + source.slice(end);
  return source;
}

export async function prepareStartup(dir, paired = false) {
  const read = (file) => readFileSync(new URL(file, dir), "utf8");
  const shell = read("index.html");
  const entry = shell.match(
    /<script type="module"[^>]+src="\.\/assets\/([\w-]+\.js)"/,
  )[1];
  const routes = JSON.parse(shell.match(/const routes = (\{[^\n]+\});/)[1]);
  const packs = {};
  const names = [];
  // Keep the recruiter aliases independent of the optional daily job feeds.
  for (const route of ["", "web-recruit", "web-seeker"]) {
    const paths = route ? routes[route] : [];
    const files = [entry, ...paths.map((path) => path.slice("assets/".length))];
    const js = files.filter((f) => f.endsWith(".js"));
    const css = files
      .filter((f) => f.endsWith(".css"))
      .map((f) => read("assets/" + f))
      .join("\n");
    const code = js.map((f) =>
      portable(
        read("assets/" + f),
        files.map((f) => "./" + f),
      ),
    );
    // Daily job refreshes rename the import graph, even for unchanged modules.
    // The original document supplies the filenames for its own release.
    const body = JSON.stringify([css, ...code]).replace(
      /[\w-]+-[\w-]{8}\.js\b/g,
      (file) => {
        if (!names.includes(file)) names.push(file);
        return "\0" + names.indexOf(file) + "\0";
      },
    );
    const bytes = gzipSync(body, { level: 9 });
    const hash = createHash("sha256").update(bytes).digest("base64");
    const path =
      "assets/start-" +
      Buffer.from(hash, "base64").toString("hex").slice(0, 24) +
      ".bin";
    writeFileSync(new URL(path, dir), bytes);
    packs[route] = [path, hash, js];
  }
  const entryHint = (await transform(
    `(${recommendEntry})()`,
    { minify: true, target: "es2020", charset: "utf8" },
  )).code;
  const tagLinks = (await transform(`(${tagNavigation})(${sourceExpression})`, {
    minify: true, target: "es2020",
  })).code;
  for (const file of [
    "recruit-zh.html",
    "tours/en.html", "tours/zh.html",
  ]) {
    // The legacy recruiter redirect runs immediately after the link.
    const marker = file === "recruit-zh.html" ? "<script>location.replace(" : "</body>";
    const html = read(file);
    if (!html.includes(marker)) throw Error("Missing navigation marker in " + file);
    writeFileSync(new URL(file, dir), html.replace(marker, () => `<script>${tagLinks}</script>${marker}`));
  }
  // Warm only built guide destinations. Never copy arbitrary query data.
  for (const [topic, route] of [
    ["job-search", "web-seeker"],
    ["recruiting", "web-recruit"],
  ]) {
    for (const lang of ["en", "zh"]) {
      const file = topic + "-" + lang + ".html";
      const args = JSON.stringify([lang, ...packs[route].slice(0, 2)]);
      const html = read(file).replace(
        "</body>",
        () => `<script>(${warmGuide})(${args});${tagLinks}${entryHint}</script></body>`,
      );
      writeFileSync(new URL(file, dir), html);
    }
  }
  const boot = (
    await transform("(" + start.toString() + ")(window.__launch," + paired + ")", {
      minify: true,
      target: "es2020",
    })
  ).code;
  for (const [file, role] of [
    ["index", ""],
    ["recruit", "web-recruit"],
    ["recruit-en", "web-recruit"],
    ["jobs", "web-seeker"],
  ]) {
    const data = JSON.stringify([
      names,
      role ? { [role]: packs[role] } : packs,
      role,
      // Hash links to the workspace use index.html, which has no route hints.
      ...(!role ? [routes["web-seeker"]] : []),
    ]);
    let original = read(file + ".html");
    // A shorter inline loader keeps the first field in the first few packets.
    const early = original.match(
      /<!-- boot:start -->[\s\S]*?<script>([\s\S]*?)<\/script>/,
    )[1];
    const minified = await transform(early, {
      target: "es2020",
      minify: true,
      charset: "utf8",
    });
    original = original.replace(early, () => minified.code);
    const module = original.match(
      /<script type="module"[^>]*src="\.\/assets\/index-[\w-]+\.js"><\/script>/,
    )[0];
    const hints =
      original.match(
        /<link rel="(?:modulepreload|preload)" [^>]+fetchpriority="high">/g,
      ) || [];
    const marker = hints[0] || module;
    let html = original;
    for (const tag of [...hints, module])
      if (tag !== marker) html = html.replace(tag, "");
    html = html.replace(
      marker,
      () =>
        `<template id="standard-entry">${hints.join("")}${module}</template><script>${boot.replace("window.__launch", () => data)}</script>`,
    );
    if (!role) html = html.replace("</body>", () => `<script>${entryHint}</script></body>`);
    writeFileSync(new URL(file + ".html", dir), html);
  }
}

function warmGuide([lang, path, hash]) {
  // Default to local links even offline. Only a confirmed first visit
  // can swap the two destinations.
  const alternate = document.querySelector("a.alternate");
  if (alternate && location.origin === "https://applymentor-web.pages.dev") {
    const file = alternate.pathname.slice(1);
    alternate.href = "https://fangnster.github.io/applymentor/" +
      (file ? file + ".html" : "?lang=en#/web-seeker");
  }
  if (
    location.protocol !== "https:" ||
    navigator.connection?.saveData ||
    navigator.serviceWorker?.controller
  )
    return;
  const entry = document.querySelector("a.try");
  if (!entry) return;
  const link = document.createElement("link");
  link.rel = "prefetch";
  link.as = "document";
  link.referrerPolicy = "no-referrer";
  function warm() {
    if (document.hidden || link.isConnected || entry.origin !== location.origin) return;
    const rect = entry.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight) return;
    // Use the sanitized same-site destination. A bare ?lang prefetch
    // would miss the cache when the user clicks a tagged guide link.
    const target = new URL("./?lang=" + lang, location.href);
    const source = new URL(entry.href).searchParams.get("utm_source");
    if (source) target.searchParams.set("utm_source", source);
    link.href = target.href;
    document.head.append(link);
    // Warm only the matching GitHub Pages pack. On Cloudflare the
    // seeker may use ordinary JS instead. A prefetch never executes app code.
    if (
      location.origin !== "https://fangnster.github.io" ||
      !location.pathname.startsWith("/applymentor/") ||
      !window.DecompressionStream ||
      !HTMLScriptElement.supports?.("importmap") ||
      !window.Request ||
      !("integrity" in Request.prototype)
    )
      return;
    fetch("./" + path, {
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      integrity: "sha256-" + hash,
      priority: "low",
    })
      .then((r) => r.arrayBuffer())
      .catch(() => {});
  }
  entry.addEventListener("pointerenter", warm, { once: true });
  entry.addEventListener("focus", warm, { once: true });
  window.addEventListener("load", () => setTimeout(warm, 1200), { once: true });
}

function start([names, packs, role, seekerFiles], paired) {
  const base = new URL("./", location.href).href;
  const github = "https://fangnster.github.io/applymentor/";
  const cloudflare = "https://applymentor-web.pages.dev/";
  const other = !paired ? null : base === github ? cloudflare : base === cloudflare ? github : null;
  const route =
    role ||
    location.hash.split("/")[1] ||
    (new URLSearchParams(location.search).has("jobs") ? "web-seeker" : "");
  const pack =
    Object.prototype.hasOwnProperty.call(packs, route) && packs[route];
  const template = document.getElementById("standard-entry");
  function failed() {
    document
      .getElementById("startup")
      ?.dispatchEvent(new Event("workspace-failed"));
  }
  function standard() {
    const fragment = template.content.cloneNode(true);
    const tag = fragment.querySelector("script");
    const script = document.createElement("script");
    script.type = "module";
    script.crossOrigin = "";
    script.src = tag.getAttribute("src");
    script.onerror = failed;
    tag.remove();
    const load = () => document.head.append(script);
    if (document.readyState === "loading") {
      if (!fragment.querySelector("link")) {
        const hint = document.createElement("link");
        hint.rel = "modulepreload";
        hint.href = script.src;
        hint.crossOrigin = "";
        fragment.append(hint);
      }
      document.addEventListener("DOMContentLoaded", load, { once: true });
    } else load();
    template.replaceWith(fragment);
  }
  let controlled = true;
  try {
    controlled = !!navigator.serviceWorker?.controller;
  } catch {}
  if (
    !other ||
    controlled ||
    // A manual retry also works where a WebView blocks blob modules.
    new URLSearchParams(location.search).has("retry") ||
    !pack ||
    !HTMLScriptElement.supports?.("importmap") ||
    !window.DecompressionStream ||
    !Promise.any ||
    !window.Request ||
    !("integrity" in Request.prototype)
  ) {
    standard();
    return;
  }
  document.documentElement.dataset.launch = route || "home";
  const [path, hash, modules] = pack;
  const abort = new AbortController();
  const saveData = navigator.connection?.saveData;
  const elapsed = performance.now();
  const late = elapsed > 1200;
  const read = async (origin) => {
    const res = await fetch(origin + path, {
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      integrity: "sha256-" + hash,
      signal: abort.signal,
      priority: "high",
    });
    if (res.status !== 200) throw Error();
    return res.arrayBuffer();
  };

  // Preload bytes only. Executing a module (even resolving it via
  // modulepreload) before choosing a winner can invalidate the import map.
  const hints = [...template.content.querySelectorAll("link")];
  // On GitHub a single verified transfer avoids waiting for the slowest
  // of the entry script, workspace script and stylesheet. Cloudflare can
  // still reuse ordinary cached modules on its existing connection.
  // The larger seeker bundle benefits from parallel downloads even on
  // a late response. Only a late recruiter entry switches to pack-first.
  const nativeFirst =
    base === cloudflare &&
    (route === "web-seeker" ||
      (role === "web-recruit" && hints.length > 0 && (!late || saveData)));
  if (nativeFirst && !role && seekerFiles) {
    for (const file of ["assets/" + modules[0], ...seekerFiles]) {
      const hint = document.createElement("link");
      hint.href = "./" + file;
      hint.rel = "preload";
      hint.as = file.endsWith(".css") ? "style" : "script";
      hint.crossOrigin = "";
      hint.fetchPriority = "high";
      hints.push(hint);
    }
  }
  const preload = () =>
    Promise.all(
      hints.map(
        (hint) =>
          new Promise((ok, fail) => {
            const link = hint.cloneNode();
            if (link.rel === "modulepreload") {
              link.rel = "preload";
              link.as = "script";
            }
            link.onload = ok;
            link.onerror = fail;
            document.head.append(link);
          }),
      ),
    ).then(() => null);

  // Give the primary path a head start. On error skip the delay, but on
  // slow responses keep both paths eligible until one finishes.
  const timers = [];
  async function hedge(first, ms, second) {
    const delay = new Promise((ok) => timers.push(setTimeout(ok, ms)));
    try {
      const value = await Promise.race([first, delay]);
      if (value !== undefined) return value;
    } catch {
      return second();
    }
    return Promise.any([first, second()]);
  }
  async function race() {
    try {
      // A stalled module must not block startup when a verified pack is
      // available. If the other host fails, try the same-site pack too.
      const local = nativeFirst ? preload() : read(base);
      const peer = () => {
        const remote = read(other);
        if (!nativeFirst) return remote;
        return remote.catch((error) => {
          if (abort.signal.aborted) throw error;
          return read(base);
        });
      };
      // Keep the fast path single-site. A late HTML response has already
      // spent much of the startup budget, so start the fallback immediately.
      const grace = Math.min(nativeFirst ? 400 : 280, Math.max(0, 1200 - elapsed));
      const primary = saveData
        ? local.catch(peer)
        : hedge(local, grace, peer);
      // If both pack transfers stall, let ordinary modules compete too.
      // Keep a short head start for the pack even on a late navigation.
      // An ordinary module transfer still needs time before the 3 s target.
      const rescueAfter = Math.max(380, 1650 - elapsed);
      const attempt =
        !nativeFirst && !saveData && hints.length
          ? hedge(primary, rescueAfter, preload)
          : primary;
      // An early timeout would cancel the rescue pack even though the
      // ordinary modules were already downloading and could still win.
      const budget = (nativeFirst || role === "web-recruit") && !saveData
        ? 5200
        : Math.max(2200, 3900 - performance.now());
      const deadline = new Promise((ok) =>
        timers.push(
          setTimeout(() => ok(null), budget),
        ),
      );
      return await Promise.race([attempt, deadline]);
    } finally {
      timers.forEach(clearTimeout);
      abort.abort();
    }
  }
  async function launch() {
    const bytes = await race();
    if (!bytes) return standard();
    const text = await new Response(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).text();
    const [css, ...code] = JSON.parse(
      text.replace(/\0(\d+)\0/g, (_, i) => names[i]),
    );
    const folder = new URL("assets/", base).href;
    const imports = { "@launch/": folder };
    modules.forEach((name, i) => {
      const url = URL.createObjectURL(
        new Blob([code[i]], { type: "text/javascript" }),
      );
      imports[folder + name] = imports["@launch/" + name] = url;
    });
    // A single import map keeps the framework and both workspaces on the
    // same module instances, including when lazy panels import the shell.
    if (document.readyState === "loading")
      await new Promise((done) =>
        document.addEventListener("DOMContentLoaded", done, { once: true }),
      );
    const map = document.createElement("script");
    map.type = "importmap";
    map.textContent = JSON.stringify({ imports });
    document.head.append(map);
    if (css) {
      const style = document.createElement("style");
      style.textContent = css;
      document.head.append(style);
    }
    const script = document.createElement("script");
    script.type = "module";
    script.src = imports[folder + modules[0]];
    script.onerror = failed;

    document.head.append(script);
  }
  launch().catch(standard);
}
