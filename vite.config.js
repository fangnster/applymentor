import { campaigns } from "./analytics/channels.js";
import { splitDirectory } from "./scripts/directory.mjs";
import { firstJobs } from "./scripts/first-jobs.mjs";
import { sharePage } from "./scripts/share-jobs.mjs";
import { publicPages } from "./scripts/guides.jsx";

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { supportPage, patreonPage } from "./scripts/support-pages.mjs";

const pages = publicPages();
const tourVideos = new Map([
  ["tours/en.mp4", "docs/demo.mp4"],
  ["tours/zh.mp4", "docs/demo-zh.mp4"],
]);
const link = process.env.APPLYMENTOR_APPROVED_STRIPE_TIP_URL;
const gift = process.env.APPLYMENTOR_APPROVED_PATREON_PRODUCT;
if (link || gift) {
  for (const lang of ["zh", "en"]) {
    const file = "support-" + lang + ".html";
    const html = readFileSync(
      new URL("./public/" + file, import.meta.url),
      "utf8",
    );
    pages.set(file, patreonPage(supportPage(html, lang, link), lang, gift));
  }
}
// Only warm the requested workspace, including its static imports. The
// recruiter, job seeker and installed workspaces have separate lazy entries.
function workspacePreloads(bundle) {
  const paths = {};
  for (const [route, name] of [
    ["web-seeker", "WebSeeker"],
    ["web-recruit", "Recruiter"],
  ]) {
    const entry = Object.values(bundle).find(
      (chunk) =>
        chunk.type === "chunk" &&
        // A deferred settings panel can share exports with its parent chunk.
        // Rollup then gives the parent a null facade.
        chunk.moduleIds.some((id) => id.endsWith("/src/" + name + ".tsx")),
    );
    if (!entry) throw Error("Missing workspace entry " + name);
    const files = new Set();
    function collect(chunk) {
      if (!chunk || chunk.isEntry || files.has(chunk.fileName)) return;
      files.add(chunk.fileName);
      for (const css of chunk.viteMetadata?.importedCss || []) files.add(css);
      for (const dep of chunk.imports) collect(bundle[dep]);
    }
    collect(entry);
    paths[route] = [...files];
  }
  return `<script>
    (() => {
      // Share the same workspace without a URL fragment in messaging apps.
      const entry = new URL(location.href);
      const lang = entry.searchParams.get("jobs");
      if (!entry.hash && (lang === "zh" || lang === "en")) {
        entry.searchParams.delete("jobs");
        entry.searchParams.set("lang", lang);
        entry.hash = "/web-seeker";
        history.replaceState(history.state, "", entry.href);
      }
      const routes = ${JSON.stringify(paths)};
      const warmed = new Set();
      function preload(route) {
        if (!Array.isArray(routes[route]) || warmed.has(route)) return;
        warmed.add(route);
        for (const file of routes[route]) {
          const link = document.createElement("link");
          link.rel = file.endsWith(".css") ? "preload" : "modulepreload";
          if (link.rel === "preload") link.as = "style";
          link.crossOrigin = "";
          link.href = "./" + file;
          document.head.append(link);
        }
      }
      if (!document.documentElement.dataset.launch) preload(location.hash.split("/")[1]);
      // A homepage visit alone must not fetch either workspace or record entry.
      function intent(e) {
        const link = e.target.closest?.('a[href="#/web-recruit"],a[href="#/web-seeker"]');
        if (link && !navigator.connection?.saveData) preload(link.hash.slice(2));
      }
      document.addEventListener("pointerover", intent);
      document.addEventListener("focusin", intent);
    })();
  </script>`;
}

// Only the official Pages build opts in. Keep local builds
// independent of any directory that happens to exist on the builder's machine.
const directory = process.env.APPLYMENTOR_BUNDLE_PUBLIC_JOBS === "1"
  ? JSON.parse(readFileSync(new URL("./public/employer-jobs.json", import.meta.url), "utf8"))
  : null;

const publicJobs = directory && splitDirectory(directory);
const boards = new URL("./public/board-jobs.json", import.meta.url);
const boardJobs = publicJobs && existsSync(boards) ? JSON.parse(readFileSync(boards, "utf8")) : null;

export default {
  define: {
    __PUBLIC_BOARD_JOBS__: JSON.stringify(boardJobs && {
      checked: boardJobs.checked,
      applicationChecks: boardJobs.applicationChecks,
      jobs: [
        ...boardJobs.jobs.filter(j => j.city === "香港" && /credit/i.test(j.title)).slice(0, 4),
        ...boardJobs.jobs.filter(j => j.city === "上海" && /数据分析|data analyst/i.test(j.title)).slice(0, 4),
      ],
    }),
    __PUBLIC_FULL_BOARDS__: JSON.stringify(boardJobs),
    __PUBLIC_EMPLOYER_JOBS__: JSON.stringify(publicJobs?.quick ?? null),
    __PUBLIC_EXTRA_JOBS__: JSON.stringify(publicJobs?.rest ?? []),
  },
  build: {
    rollupOptions: {
      output: {
        // Keep tiny shared helpers in the shell instead of adding separate
        // requests on every cold start. Heavy features remain lazy.
        manualChunks(id) {
          if (
            id.endsWith("/index.html") ||
            /\/src\/(main\.tsx|WorkspaceUI\.tsx|workspaceFiles\.ts|roleFocus\.ts|lastWorkspace\.ts|Review\.tsx|application\.ts)$/.test(
              id,
            ) ||
            id.includes("/lucide-react/")
          )
            return "index";
        },
        banner: () => "/*! Preact license: see preact-license.txt */",
      },
    },
  },
  resolve: {
    alias: [
      { find: /^react-dom\/client$/, replacement: "preact/compat/client" },
      { find: /^react-dom$/, replacement: "preact/compat" },
      { find: /^react\/jsx-runtime$/, replacement: "preact/jsx-runtime" },
      {
        find: /^react\/jsx-dev-runtime$/,
        replacement: "preact/jsx-dev-runtime",
      },
      { find: /^react$/, replacement: "preact/compat" },
    ],
  },
  plugins: [
    {
      name: "inline-public-campaigns",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          return html.replace("/* public-campaigns */[]", JSON.stringify(campaigns));
        },
      },
    },
    {
      // A blocking stylesheet in the head would hide the loader on slow links.
      // Inline just the shell CSS. Lazy workspace styles stay separate.
      name: "inline-shell-style",
      transformIndexHtml: {
        order: "post",
        handler(html, { bundle }) {
          if (!bundle) return html;
          html = html.replace("</head>", workspacePreloads(bundle) + "</head>");
          return html.replace(
            /<link rel="stylesheet"[^>]*href="\.\/(assets\/index-[^"]+\.css)"[^>]*>/g,
            (tag, file) => {
              const css = bundle[file];
              if (css?.type !== "asset" || typeof css.source !== "string")
                return tag;
              return "<style>" + css.source + "</style>";
            },
          );
        },
      },
    },
    {
      name: "applymentor-public-guides",
      writeBundle({ dir }) {
        const shell = readFileSync(join(dir, "index.html"), "utf8");
        for (const page of ["jobs", "recruit", "recruit-en"]) {
          const preview = page === "jobs" ? firstJobs(directory, boardJobs) : null;
          if (preview) writeFileSync(join(dir, "first-jobs.json"), JSON.stringify(preview));
          writeFileSync(join(dir, page + ".html"), sharePage(shell, page, preview));
        }
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "assets/preact-license.txt",
          source: readFileSync("node_modules/preact/LICENSE", "utf8"),
        });
        for (const [fileName, file] of tourVideos)
          this.emitFile({ type: "asset", fileName, source: readFileSync(new URL(file, import.meta.url)) });
        for (const [fileName, source] of pages)
          this.emitFile({ type: "asset", fileName, source });
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const name = req.url.split("?")[0].slice(1);
          if (tourVideos.has(name)) {
            req.url = "/" + tourVideos.get(name);
            return next();
          }
          if (!pages.has(name)) return next();
          const type = name.endsWith(".xml")
            ? "application/xml"
            : name.endsWith(".txt")
              ? "text/plain"
              : "text/html";
          res.setHeader("Content-Type", type + "; charset=utf-8");
          res.end(pages.get(name));
        });
      },
    },
  ],
};
