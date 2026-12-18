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
