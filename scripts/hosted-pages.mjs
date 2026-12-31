// Public bookmarks only. The community build stays independently
// installable. Never copy a session, an arbitrary target or a site bundle here.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const host = "https://applymentor-web.pages.dev/";
const pages = [
  "index", "jobs", "ApplyMentor", "recruit", "recruit-zh", "recruit-en",
  "ApplyMentor-Recruiter", "job-search-zh", "job-search-en",
  "recruiting-zh", "recruiting-en", "pricing-zh", "pricing-en",
  "support-zh", "support-en",
];

export function destination(root, page, location) {
  const link = new URL(location);
  const params = link.searchParams;
  const target = new URL(root);
  const docs = page.match(/^(job-search|recruiting|pricing|support)-(zh|en)$/);
  const fallback = page.endsWith("-en") ? "en" : page === "index" ? "" : "zh";
  const lng = params.get("lang") || (page === "index" ? params.get("jobs") : "") || fallback;
  if (lng === "en" || lng === "zh") target.searchParams.set("lang", lng);
  if (docs) {
    target.pathname = "/" + page + ".html";
    if (/^#[\w-]{1,45}$/.test(link.hash)) target.hash = link.hash;
  } else {
    const choice = params.get("product");
    if (/^#\/(?:web-seeker|web-recruit)(?:\/[a-zA-Z0-9_-]{1,100}){0,5}$/.test(link.hash)) {
      target.hash = link.hash;
    } else if (page === "jobs" || page === "ApplyMentor") {
      target.hash = "/web-seeker";
    } else if (page !== "index") {
      target.hash = "/web-recruit";
    } else if (params.get("view") === "compare" || link.hash === "#compare") {
      target.searchParams.set("view", "compare");
    } else if (choice === "jobs" || choice === "talent") {
      target.searchParams.set("product", choice);
    } else if (/^(zh|en)$/.test(params.get("jobs") || "")) {
      target.hash = "/web-seeker";
    }
  }
  const source = params.get("utm_source");
  if (source && /^[\w-]{1,32}$/.test(source)) target.searchParams.set("utm_source", source);
  return target.href;
}

function pageHtml(name) {
  const url = destination(host, name, host);
  return '<!doctype html><html lang="en"><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex">' +
    '<title>ApplyMentor Pro · 千里策与伯乐眼</title>' +
    '<link rel="canonical" href="' + url + '">' +
    // The archived app's service worker checks this marker before accepting a new root page.
    '<body id="root" style="font:17px/1.6 system-ui;margin:12vh auto;max-width:32rem;padding:1rem">' +
    '<p>Opening ApplyMentor Pro…<br>正在进入新版…</p>' +
    '<a style="color:#284acb" rel="noreferrer" href="' + url + '">Continue · 继续打开</a>' +
    '<script>const next=(' + destination.toString() + ')(' + JSON.stringify(host) + ',' +
    JSON.stringify(name) + ',location.href);document.querySelector("a").href=next;' +
    'if(navigator.serviceWorker?.controller)navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{});' +
    'location.replace(next);</script></body></html>\n';
}

export function build(dir) {
  mkdirSync(dir);
  for (const page of pages) writeFileSync(join(dir, page + ".html"), pageHtml(page));
  writeFileSync(join(dir, "404.html"), pageHtml("index"));
  // Release the former offline fetch handler without clearing personal data.
  writeFileSync(join(dir, "sw.js"),
    'self.addEventListener("install",e=>e.waitUntil(self.skipWaiting()));\n' +
    'self.addEventListener("activate",e=>e.waitUntil(self.clients.claim().then(()=>self.registration.unregister())));\n');
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) build(process.argv[2]);
