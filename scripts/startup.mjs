// Public, immutable launch packs only. The browser never passes a page URL to
// the other host. Leave local installs, service workers and old WebViews alone.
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

export async function prepareStartup(dir) {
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
  const boot = (
    await transform("(" + start.toString() + ")(window.__launch)", {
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
    writeFileSync(new URL(file + ".html", dir), html);
  }
}

function start([names, packs, role]) {
  const base = new URL("./", location.href).href;
  const main = "https://fangnster.github.io/applymentor/";
  const backup = "https://applymentor-web.pages.dev/";
  const other = base === main ? backup : base === backup ? main : null;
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
  // Race only after the current origin has had a head start. Include the
  // whole body in the race, cancel the loser and fall back to Vite on failure.
  document.documentElement.dataset.launch = route || "home";
  const [path, hash, modules] = pack;
  const abort = new AbortController();
  // If the HTML was already slow, do not spend more of the cold-start
  // budget waiting for a second response from that host.
  const grace = performance.now() > 1200 ? 0 : base === main ? 280 : 420;
  const timeout = setTimeout(
    () => abort.abort(),
    Math.max(2500, 4500 - performance.now()),
  );
  const read = async (origin) => {
    const res = await fetch(origin + path, {
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      integrity: "sha256-" + hash,
      signal: abort.signal,
    });
    if (res.status !== 200) throw Error();
    return res.arrayBuffer();
  };
  async function race() {
    let delay;
    try {
      const local = read(base);
      if (navigator.connection?.saveData) {
        try {
          return await local;
        } catch {
          return await read(other);
        }
      }
      const wait = new Promise((resolve) => {
        delay = setTimeout(resolve, grace);
      });
      try {
        const result = await Promise.race([local, wait]);
        if (result) return result;
      } catch {
        return await read(other);
      }
      return await Promise.any([local, read(other)]);
    } finally {
      clearTimeout(delay);
      clearTimeout(timeout);
      abort.abort();
    }
  }
  async function launch() {
    const bytes = await race();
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
