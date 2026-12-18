import { publicPages } from "./scripts/guides.jsx";

import { readFileSync } from "node:fs";
import { supportPage } from "./scripts/support-pages.mjs";

const pages = publicPages();
const link = process.env.APPLYMENTOR_APPROVED_STRIPE_TIP_URL;
if (link) {
  for (const lang of ["zh", "en"]) {
    const file = "support-" + lang + ".html";
    const html = readFileSync(new URL("./public/" + file, import.meta.url), "utf8");
    pages.set(file, supportPage(html,lang,link));
  }
}
export default {
  plugins: [
    {
      // A blocking stylesheet in the head would hide the loader on slow links.
      // Inline just the shell CSS. Lazy workspace styles stay separate.
      name: "inline-shell-style",
      transformIndexHtml: {
        order: "post",
        handler(html, { bundle }) {
          if (!bundle) return html;
          return html.replace(/<link rel="stylesheet"[^>]*href="\.\/(assets\/index-[^"]+\.css)"[^>]*>/g, (tag, file) => {
            const css = bundle[file];
            if (css?.type !== "asset" || typeof css.source !== "string") return tag;
            return "<style>" + css.source + "</style>";
          });
        },
      },
    },
    {
      name: "applymentor-public-guides",
      generateBundle() {
        for (const [fileName, source] of pages)
          this.emitFile({ type: "asset", fileName, source });
      },
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          const name = req.url.split("?")[0].slice(1);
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
