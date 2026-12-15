import { publicPages } from "./scripts/guides.jsx";

const pages = publicPages();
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
