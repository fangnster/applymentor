// A chat preview crawler sees static Chinese metadata. The browser boots the
// exact same versioned modules as the main site, without a redirect or iframe.
export function shareJobs(html) {
  const title = "千里策 · 求职助手";
  const description =
    "搜职位、改简历、跟踪投递、练面试。免费开源，无需注册，无需上传简历。";
  const base = "https://applymentor-web.pages.dev/";
  const image = base + "jobs-zh.png";
  const canonical = base + "jobs";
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
  const files = JSON.parse(routes[1])["web-seeker"];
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
<html lang="zh-CN" data-jobs>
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
<meta property="og:locale" content="zh_CN">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:image:width" content="640">
<meta property="og:image:height" content="640">
<meta property="og:image:alt" content="${title}">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">
<link rel="icon" href="./mark.svg">
<link rel="manifest" href="./app.webmanifest">
${prompt[0]}
<script>
(() => {
  const u = new URL(location.href);
  if (!u.hash) {
    // Drop messenger tracking parameters. A forwarded link still works even
    // when its fragment is lost. Explicit routes, including clips, win.
    const lang = u.searchParams.get("lang") === "en" ? "en" : "zh";
    const source = u.searchParams.get("utm_source");
    const retry = u.searchParams.get("retry");
    const qa = u.searchParams.get("am_test") === "1";
    u.search = "?lang=" + lang;
    if (source === "class" || source === "phd") u.searchParams.set("utm_source", source);
    if (retry && /^\\d{13}$/.test(retry)) u.searchParams.set("retry", retry);
    if (qa) u.searchParams.set("am_test", "1");
    u.hash = "/web-seeker";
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
[data-jobs] .am-boot { max-width:26rem; margin:clamp(2rem,16vh,9rem) auto 0; padding:1.5rem; }
[data-jobs] .am-boot strong::before {content:"千里策";display:block;font-size:1rem;color:var(--blue,#294ced);margin-bottom:.4rem;letter-spacing:.08em}
[data-jobs] .am-boot a:not([hidden]) {padding:.75rem 0;line-height:1.5}
[data-jobs] .am-boot a:first-of-type:not([hidden]) {text-align:center;color:white;background:#294ced;text-decoration:none;border-radius:.75rem}
</style>
</head>
<body>
<div id="root">
<img hidden loading="lazy" width="640" height="640" alt="" src="./jobs-zh.png">
${boot[0]}
<noscript>请开启 JavaScript，或在系统浏览器中打开。<a href="./job-search-zh.html">查看求职指南</a></noscript>
</div>
${script[0]}
</body></html>`;
}
