// Each URL has a static preview and boots the same app without a redirect.
export function sharePage(html, page) {
  const hiring = page !== "jobs";
  const en = page === "recruit-en";
  const title = !hiring
    ? "千里策 · 求职助手"
    : en
      ? "ApplyMentor · Recruiter workspace"
      : "千里策 · 猎头工作台";
  const description = !hiring
    ? "搜职位、改简历、跟踪投递、练面试。免费开源，无需注册，无需上传简历。"
    : en
      ? "Find candidates through papers and merged GitHub pull requests. Verify contributions and build a shortlist in your browser. Free, no sign-up."
      : "从论文和 GitHub 合并的代码中找到技术人才，核对个人贡献，建立候选名单。免费使用，无需注册或安装。";
  const base = "https://applymentor-web.pages.dev/";
  const card = hiring
    ? en
      ? "recruit-card-en.png"
      : "recruit-card-zh.png"
    : "jobs-zh.png";
  const image = base + card;
  const canonical = base + page;
  const route = hiring ? "web-recruit" : "web-seeker";
  const attr = hiring ? "data-recruit" : "data-jobs";
  const width = hiring ? 1200 : 640,
    height = hiring ? 630 : 640;
  const script = html.match(
    /<script type="module"[^>]+src="(\.\/assets\/index-[\w-]+\.js)"[^>]*><\/script>/,
  );
  const routes = html.match(/const routes = (\{[^\n]+\});/);
  const boot = html.match(/<!-- boot:start -->[\s\S]*?<!-- boot:end -->/);
  const styles = html.match(/<style(?: [^>]*)?>[\s\S]*?<\/style>/g);
  const prompt = html.match(
    /<script>addEventListener\("beforeinstallprompt"[\s\S]*?<\/script>/,
  );
  if (!script || !routes || !boot || !prompt || !styles?.length)
    throw Error("Cannot locate the unified application shell");
  const files = JSON.parse(routes[1])[route];
  // Let the HTML preload scanner fetch the entry, styles and workspace
  // concurrently, before parsing the shell CSS or executing the main module.
  const hints = [script[1], ...files.map((f) => "./" + f)].map((file) => {
    if (!/^\.\/assets\/[\w.-]+\.(css|js)$/.test(file))
      throw Error("Invalid preload");
    const rel = file.endsWith(".css")
      ? 'rel="preload" as="style"'
      : 'rel="modulepreload"';
    return (
      "<link " + rel + ' href="' + file + '" crossorigin fetchpriority="high">'
    );
  });
  return `<!doctype html>
<html lang="${en ? "en" : "zh-CN"}" ${attr}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>${title}</title>
${hints.join("\n")}
<meta name="description" content="${description}">
<link rel="canonical" href="${canonical}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${en ? "en_US" : "zh_CN"}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="${width}">
<meta property="og:image:height" content="${height}">
<meta property="og:image:alt" content="${title}">
<meta name="twitter:card" content="${hiring ? "summary_large_image" : "summary"}">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<link rel="icon" href="./mark.svg">
<link rel="manifest" href="./app.webmanifest">
${prompt[0]}
<script>
(() => {
  const u = new URL(location.href);
  if (!u.hash.startsWith("#/") || (${hiring} && u.hash.startsWith("#/demo-recruit"))) {
    // Drop messenger tracking parameters. A forwarded link still works even
    // when its fragment is lost. Explicit routes, including clips, win.
    const lang = ${hiring ? JSON.stringify(en ? "en" : "zh") : 'u.searchParams.get("lang") === "en" ? "en" : "zh"'};
    const tags = u.searchParams.getAll("utm_source");
    const source = tags.length === 1 ? tags[0].toLowerCase() : "";
    const retry = u.searchParams.get("retry");
    const qa = u.searchParams.get("am_test") === "1";
    u.search = "?lang=" + lang;
    if (["linkedin","devto","juejin","eleduck","x","2ai","ai55","atb","maimai","reddit","v2ex","profile","github","class","phd"].includes(source)) u.searchParams.set("utm_source", source);
    if (retry && /^\\d{13}$/.test(retry)) u.searchParams.set("retry", retry);
    if (qa) u.searchParams.set("am_test", "1");
    u.hash = "/${route}";
    history.replaceState(history.state, "", u.href);
  }
  // Some mobile WebViews lack signal composition. Preserve cancellation and
  // unsubscribe on first abort without changing modern browser behavior.
  if (typeof AbortSignal !== "undefined" && !AbortSignal.any) {
    AbortSignal.any = signals => {
      const controller = new AbortController();
      const stop = e => {
        for (const signal of signals) signal.removeEventListener("abort", stop);
        controller.abort(e.target.reason);
      };
      for (const signal of signals) {
        if (signal.aborted) { stop({target: signal}); break; }
        signal.addEventListener("abort", stop, { once: true });
      }
      return controller.signal;
    };
  }
})();
</script>
${styles.join("\n")}
<style>
[${attr}] .am-boot { max-width:26rem; margin:clamp(2rem,16vh,9rem) auto 0; padding:1.5rem; }
[${attr}] .am-boot strong::before {content:"${en ? "ApplyMentor" : "千里策"}";display:block;font-size:1rem;color:var(--blue,#294ced);margin-bottom:.4rem;letter-spacing:.08em}
[${attr}] .am-boot a:not([hidden]) {padding:.75rem 0;line-height:1.5}
[${attr}] .am-boot a:first-of-type:not([hidden]) {text-align:center;color:white;background:#294ced;text-decoration:none;border-radius:.75rem}
</style>
</head>
<body>
<div id="root">
<img hidden loading="lazy" width="${width}" height="${height}" alt="" src="./${card}">
${boot[0]}
<noscript>${en ? "Enable JavaScript or open in your browser." : "请开启 JavaScript，或在系统浏览器中打开。"} <a href="./${hiring ? "recruiting" : "job-search"}-${en ? "en" : "zh"}.html">${en ? "Recruiting guide" : hiring ? "查看猎头指南" : "查看求职指南"}</a></noscript>
</div>
${script[0]}
</body></html>`;
}
