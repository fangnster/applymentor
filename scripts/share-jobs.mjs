import { campaigns } from "../analytics/channels.js";
// Each URL has a static preview and boots the same app without a redirect.
export function sharePage(html, page, preview = null) {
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
  // Paint the search field and cards before parsing the shell stylesheet.
  const early = !hiring && preview;
  const deferStyles = hiring || early;
  const payload = early ? JSON.stringify(preview).replace(/</g, "\\u003c") : "";
  const critical = (style) => style.includes('id="boot-style"');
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
    if (${JSON.stringify(campaigns)}.includes(source)) u.searchParams.set("utm_source", source);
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
${(deferStyles ? styles.filter(critical) : styles).join("\n")}
<style>
[${attr}] .am-boot { max-width:26rem; margin:clamp(2rem,16vh,9rem) auto 0; padding:1.5rem; }
[${attr}] .am-boot strong::before {content:"${en ? "ApplyMentor" : "千里策"}";display:block;font-size:1rem;color:var(--blue,#294ced);margin-bottom:.4rem;letter-spacing:.08em}
[${attr}] .am-boot a:not([hidden]) {padding:.75rem 0;line-height:1.5}
[${attr}] .am-boot a:first-of-type:not([hidden]) {text-align:center;color:white;background:#294ced;text-decoration:none;border-radius:.75rem}
</style>
${
  early
    ? `<style>
[data-jobs] #startup.am-boot{max-width:39rem;margin:clamp(0rem,7vh,4rem) auto 0;padding:1rem;line-height:1.45}
[data-jobs] #startup strong:before{font-size:.95rem;margin-bottom:.2rem}
[data-jobs] #startup p{font-size:.875rem}
[data-jobs] #startup input{margin-top:1rem}
[data-jobs] #startup input:focus{outline:2px solid #294ced;outline-offset:1px}
[data-jobs] am-openings:not([hidden]){display:block;margin:.8rem 0;text-align:left;font:500 15px/1.4 system-ui,sans-serif;color:#142444}
[data-jobs] am-openings>div{display:flex;justify-content:space-between;align-items:center;gap:.5rem;font-weight:650;font-size:13px}
[data-jobs] am-openings>div span,[data-jobs] am-openings small{display:block;color:#52637a;font:400 12px/1.5 system-ui,sans-serif}
[data-jobs] am-openings small{margin-top:3px}
[data-jobs] #root am-openings a{display:flex;align-items:flex-start;text-align:left;gap:.7rem;border:1px solid #dce3ef;border-radius:12px;padding:11px 12px;margin-top:7px;background:#fff;color:#142444;text-decoration:none;overflow-wrap:anywhere}
[data-jobs] #root am-openings a:hover{border-color:#294ced}
[data-jobs] am-openings b{flex:none;font-size:12px;color:#2143bf;background:#edf2ff;padding:3px 7px;border-radius:6px}
</style>`
    : ""
}
</head>
<body>
<div id="root">
<img hidden loading="lazy" width="${width}" height="${height}" alt="" src="./${card}">
${boot[0]}
${early ? `<script>(${startPreview})(${payload})</script>` : ""}
<noscript>${en ? "Enable JavaScript or open in your browser." : "请开启 JavaScript，或在系统浏览器中打开。"} <a href="./${hiring ? "recruiting" : "job-search"}-${en ? "en" : "zh"}.html">${en ? "Recruiting guide" : hiring ? "查看猎头指南" : "查看求职指南"}</a></noscript>
</div>
${deferStyles ? styles.filter((s) => !critical(s)).join("\n") : ""}
${script[0]}
</body></html>`;
}

// Runs before the application modules. Typing never sends a search.
function startPreview({ names, roles, cards, built, boardStamp }) {
  const input = document.getElementById("job-draft");
  if (!input || !window.customElements || customElements.get("am-openings"))
    return;
  // Reuse only the original, dated public board records. The search module
  // validates them again and only merges records from the same build.
  if (boardStamp) {
    window.__amFirstBoard = {
      checked: boardStamp,
      jobs: cards
        .filter((row) => row[6] && Number.isFinite(row[7]))
        .map(([c, , title, company, url, until, posted, checked]) => ({
          city: names[c][0], title, company, url, posted,
          until: new Date(until * 1000).toISOString(),
          checked: new Date(checked).toISOString(),
        })),
    };
  }
  const norm = (s) => s.toLowerCase().replace(/[\s'’]/g, "");
  const places = names.map((list) => list.map(norm));
  const keys = roles.map((list) => list.map(norm));
  const zh = document.documentElement.lang.startsWith("zh");
  const box = document.getElementById("startup");
  box.querySelector("[role=status]").textContent = zh
    ? "输入城市和职位，先在本机匹配。完整工作台加载中…"
    : "Type a city and role for local matches while the workspace loads.";
  // The alternate site and installed shells can predate the daily build.
  // Refresh a fixed, cacheable file only for older shells, never per query.
  const now = Date.now() / 1000;
  if (
    now - built >= 20 * 3600 &&
    navigator.onLine &&
    (location.origin === "https://applymentor-web.pages.dev" ||
      (location.origin === "https://fangnster.github.io" &&
        location.pathname.startsWith("/applymentor/")))
  ) {
    const origins = new Set(cards.map((row) => new URL(row[4]).origin));
    fetch("https://fangnster.github.io/applymentor/live/first-jobs.json", {
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
    })
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (
          !(
            data.built > built &&
            data.built <= now + 300 &&
            now - data.built < 30 * 3600
          ) ||
          JSON.stringify(data.names) !== JSON.stringify(names) ||
          JSON.stringify(data.roles) !== JSON.stringify(roles) ||
          !Array.isArray(data.cards) ||
          data.cards.length > 300
        )
          return;
        const fresh = data.cards.filter(
          ([c, roles, title, company, url, until, posted]) => {
            const u = new URL(url);
            return (
              Number.isInteger(c) &&
              names[c] &&
              Array.isArray(roles) &&
              typeof title === "string" &&
              typeof company === "string" &&
              !u.username &&
              !u.password &&
              u.protocol === "https:" &&
              origins.has(u.origin) &&
              Number.isFinite(until) &&
              until > now &&
              until <= data.built + (posted ? 30 : 168) * 3600
            );
          },
        );
        cards = fresh;
        document.querySelectorAll("am-openings").forEach((el) => el.show());
      })
      .catch(() => {
        /* Keep only unexpired local cards on a failed refresh. */
      });
  }
  class Openings extends HTMLElement {
    static get observedAttributes() {
      return ["query", "city"];
    }
    connectedCallback() {
      this.show();
    }
    disconnectedCallback() {
      clearTimeout(this.timer);
    }
    attributeChangedCallback() {
      if (this.isConnected) this.show();
    }
    show() {
      clearTimeout(this.timer);
      this.textContent = "";
      this.hidden = true;
      let text = norm(this.getAttribute("query") || "");
      let city = places.findIndex((list) =>
        list.some((v) => text.startsWith(v)),
      );
      if (city >= 0) {
        text = text
          .slice(places[city].find((v) => text.startsWith(v)).length)
          .replace(/^市/, "");
      } else {
        const location = norm(this.getAttribute("city") || "");
        city = places.findIndex((list) => list.includes(location));
        if (location && city < 0) return;
      }
      const selected = this.getAttribute("city");
      if (selected && (city < 0 || !places[city].includes(norm(selected))))
        return;
      const role = keys.findIndex((list) => list.includes(text));
      if (text && role < 0) return;
      const now = Date.now() / 1000;
      if (now < built - 300) return;
      const cities = new Set(),
        topics = new Set();
      const some = cards
        .filter(([c, rr, , , , until]) => {
          if (
            until <= now ||
            (city >= 0 && c !== city) ||
            (role >= 0 && !rr.includes(role))
          )
            return false;
          if (city < 0 && role < 0) {
            if (cities.has(c) || topics.has(rr[0])) return false;
            cities.add(c);
            topics.add(rr[0]);
          }
          return true;
        })
        .slice(0, 3);
      if (!some.length) return;
      this.hidden = false;
      const header = document.createElement("div");
      header.textContent =
        city < 0 || role < 0
          ? zh
            ? "公开职位速览"
            : "Explore open roles"
          : zh
            ? "本机匹配"
            : "Local matches";
      if (this.closest(".ws-live"))
        header.textContent = zh ? "本机预览 · 联网搜职位后可收藏" : "Preview · Search to save jobs";
      const note = document.createElement("span");
      note.textContent = zh ? "打开原文核对在招状态 ↗" : "Check availability ↗";
      header.append(note);
      this.append(header);
      for (const [c, , title, company, url, , posted] of some) {
        const link = document.createElement("a");
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        const place = document.createElement("b");
        place.textContent = names[c][zh ? 0 : 1];
        const label = document.createElement("span");
        label.textContent = title;
        const org = document.createElement("small");
        org.textContent = company + (posted ? " · " + posted : "");
        label.append(org);
        link.append(place, label);
        this.append(link);
      }
      this.timer = setTimeout(
        () => this.show(),
        Math.ceil((Math.min(...some.map((j) => j[5])) - now) * 1000),
      );
    }
  }
  customElements.define("am-openings", Openings);
  const section = document.createElement("am-openings");
  section.setAttribute("query", input.value);
  input.after(section);
  input.addEventListener("input", () =>
    section.setAttribute("query", input.value),
  );
}
