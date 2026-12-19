// Build the optional double-click preview without real user records or network dependencies.
import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
for (const hiring of [false, true]) {
const { outputFiles } = await build({
  stdin: {
    contents: hiring ? 'import "./src/PortableRecruiter"' : `import React from "react";
 import {createRoot} from "react-dom/client";
 import "./src/style.css";
 import WebSeeker from "./src/WebSeeker";
 function App(){
  const [zh,set]=React.useState(()=>new URLSearchParams(location.search).get("lang")!=="en");
  React.useEffect(()=>{document.documentElement.lang=zh?"zh-CN":"en";
  document.title=zh?"千里策 · 免安装求职版":"ApplyMentor · Job search";
  if(location.protocol==="https:" || location.protocol==="http:"){
   const url=new URL(location.href);url.searchParams.set("lang",zh?"zh":"en");
   history.replaceState(null,"",url);
  }},[zh]);
  return <WebSeeker standalone zh={zh} toggle={()=>set(x=>!x)}/>
 }
 createRoot(document.getElementById("app")).render(<App/>);`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  bundle: true,
  write: false,
  outfile: "preview.js",
  minify: true,
  format: "iife",
  target: "es2022",
  define: { "import.meta.env": "{}", "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "embedded-worker",
      setup(b) {
        b.onResolve({ filter: /\.(?:mjs|wasm\.js)\?raw$/ }, (args) => ({
          path: require.resolve(args.path.split("?")[0]),
          namespace: "text",
        }));
        b.onResolve({ filter: /\.traineddata\.gz\?url$/ }, (args) => ({
          path: require.resolve(args.path.split("?")[0]),
          namespace: "ocr",
        }));
        b.onLoad({ filter: /.*/, namespace: "ocr" }, (args) => ({
          contents: readFileSync(args.path), loader: "dataurl",
        }));
        b.onLoad({ filter: /.*/, namespace: "text" }, (args) => ({
          contents: readFileSync(args.path, "utf8"),
          loader: "text",
        }));
      },
    },
  ],
});
const asset = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text;
// Show the same inline indicator while the self-contained OCR bundle downloads.
const shell = readFileSync("index.html", "utf8");
const bootStyle = shell.match(/<style id="boot-style">[\s\S]*?<\/style>/)?.[0];
const bootScreen = shell.split("<!-- boot:start -->")[1]?.split("<!-- boot:end -->")[0];
if (!bootStyle || !bootScreen) throw Error("Missing startup indicator");
const notices = [
  "tesseract.js-core/LICENSE",
  "pdfjs-dist/LICENSE",
  "react/LICENSE",
  "react-dom/LICENSE",
  "lucide-react/LICENSE",
]
  .map((p) => readFileSync("node_modules/" + p, "utf8"))
  .join("\n");
writeFileSync(
  hiring ? "dist/ApplyMentor-Recruiter.html" : process.argv[2] || "dist/ApplyMentor.html",
  `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src 'none';connect-src ${hiring ? "https://api.github.com https://api.crossref.org" : "https://mcp.parallel.ai https://api.openai.com https://api.anthropic.com https://api.deepseek.com https://dashscope.aliyuncs.com https://*.cn-beijing.maas.aliyuncs.com"};style-src 'unsafe-inline';script-src 'unsafe-inline' 'wasm-unsafe-eval' blob:;worker-src blob:;base-uri 'none';form-action 'none'"><title>千里策 · ApplyMentor</title>${bootStyle}<div id="app">${bootScreen}</div><style>${asset(".css")}</style><script>${asset(".js").replace(/<\/script/gi, "<\\/script")}</script><!--${notices.replaceAll("-->", "-- >")}--></html>`,
);
}
