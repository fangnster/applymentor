import {
  loginPattern,
  professionalLink,
  introLink,
  profileSite,
  pull,
  type ProfessionalProfile,
  type SiteReview,
} from "./verification";

// Template content is inert. Never mount external markup, including images,
// scripts, styles or iframes, into the application document.
function fragment(html: string) {
  if (html.length > 1500000) throw Error("size");
  const box = document.createElement("template");
  box.innerHTML = html;
  const dom = box.content;
  dom
    .querySelectorAll(
      "script,style,noscript,svg,template,iframe,object,embed,form,[hidden],[aria-hidden='true']",
    )
    .forEach((node) => node.remove());
  dom.querySelectorAll("[style]").forEach((n) => {
    if (
      /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(
        n.getAttribute("style") || "",
      )
    )
      n.remove();
  });
  return dom;
}

const clean = (s: string) =>
  s
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[…]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
function hrefs(root: ParentNode) {
  return Array.from(root.querySelectorAll("a[href]"), (a) =>
    a.getAttribute("href")!.trim(),
  );
}
function single(values: string[]) {
  const all = new Set(values.filter(Boolean));
  return all.size === 1 ? [...all][0] : "";
}

// A saved public profile is an optional offline source when GitHub's API is
// unavailable. Require both the login and the numeric account from the PR.
export function savedProfile(
  html: string,
  login: string,
  accountId: number,
  source: string,
): ProfessionalProfile {
  if (
    !pull(source) ||
    !loginPattern.test(login) ||
    !Number.isSafeInteger(accountId) ||
    accountId <= 0
  )
    throw Error("identity");
  const dom = fragment(html);
  const card =
    dom.querySelector(".js-profile-editable-replace") ||
    dom.querySelector(".vcard-details")?.parentElement;
  if (!card) throw Error("identity");
  const field = (k: string) =>
    clean(card.querySelector('[itemprop="' + k + '"]')?.textContent || "");
  const url = "https://github.com/" + login;
  const avatar =
    card.querySelector('a[itemprop="image"]')?.getAttribute("href") ||
    card
      .querySelector('img[itemprop="image"],img.avatar')
      ?.getAttribute("src") ||
    "";
  if (
    field("additionalName").toLowerCase() !== login.toLowerCase() ||
    avatar.split("?")[0] !==
      "https://avatars.githubusercontent.com/u/" + accountId ||
    !hrefs(card).some(
      (h) =>
        h.toLowerCase() === url.toLowerCase() + "?tab=followers" ||
        h.toLowerCase() === "/" + login.toLowerCase() + "?tab=followers",
    )
  )
    throw Error("identity");
  const links = hrefs(card);
  const blog =
    card
      .querySelector('[itemprop="url"] a[href],a[itemprop="url"]')
      ?.getAttribute("href") || "";
  return {
    login,
    source,
    url,
    account: String(accountId),
    imported: true,
    location: field("homeLocation"),
    company: field("worksFor"),
    bio: clean(card.querySelector(".user-profile-bio")?.textContent || ""),
    website: professionalLink(blog) ? "" : profileSite(blog),
    linkedin: single(links.map(professionalLink)),
    emailListed: links.some(isMail),
    socialChecked: true,
    checked: new Date().toISOString().slice(0, 10),
  };
}

// Local README snapshots are checked against the author's own repository.
// Read only the Markdown array, never evaluate scripts from the file.
export function savedIntro(html: string, profile: ProfessionalProfile) {
  if (html.length > 1500000 || !loginPattern.test(profile.login))
    throw Error("source");
  const box = document.createElement("template");
  box.innerHTML = html;
  const dom = box.content;
  const url =
    dom.querySelector('meta[property="og:url"]')?.getAttribute("content") || "";
  const repo = (profile.login + "/" + profile.login).toLowerCase();
  const prefix = "https://github.com/" + repo + "/blob/";
  if (
    !url.toLowerCase().startsWith(prefix) ||
    !/^[a-z0-9._-]+\/readme\.md$/i.test(url.slice(prefix.length)) ||
    dom
      .querySelector('meta[name="octolytics-dimension-repository_nwo"]')
      ?.getAttribute("content")
      ?.toLowerCase() !== repo
  )
    throw Error("source");
  const data = dom.querySelector(
    'script[type="application/json"][data-target="react-app.embeddedData"]',
  )?.textContent;
  if (!data) throw Error("source");
  const payload = JSON.parse(data).payload;
  const lines = (
    payload?.["codeViewBlobLayoutRoute.StyledBlob"] ||
    payload?.codeViewBlobLayoutRoute?.StyledBlob
  )?.rawLines;
  if (!Array.isArray(lines) || !lines.every((l) => typeof l === "string"))
    throw Error("source");
  const updated = introLink(profile, lines.join("\n"), url);
  if (!updated && lines.join("\n").includes("<!--")) throw Error("hidden");
  if (!updated || (profile.linkedin && updated.linkedin !== profile.linkedin))
    throw Error("link");
  return { ...updated, importedIntro: true };
}

const isMail = (h: string) =>
  /^mailto:[^\s?@]+@[^\s?@]+\.[a-z]{2,}(?:\?|$)/i.test(h) &&
  !/@(?:users\.)?noreply\./i.test(h);
const tech: [RegExp, string][] = [
  [/vllm[- ]ascend/i, "vLLM-Ascend"],
  [/\bvllm\b/i, "vLLM"],
  [/\bsglang\b/i, "SGLang"],
  [/\blmdeploy\b/i, "LMDeploy"],
  [/\b(?:llm|model|distributed) inference|模型推理|推理优化/i, "LLM inference"],
  [/\bAI Infra(?:structure)?\b|AI\s*基础设施/i, "AI Infra"],
  [/\bKV[- ]cache\b/i, "KV cache"],
  [/sequence parallelism|序列并行/i, "Sequence parallelism"],
];
const cities =
  "Shanghai|Hangzhou|Suzhou|Nanjing|Wuxi|Shenzhen|Beijing|Guangzhou|Hong Kong|Singapore|上海|杭州|苏州|南京|无锡|深圳|北京|广州|香港|新加坡";
const cityRegex = new RegExp(
  "(?:\\b(?:location|based in|work(?:ing|s)? (?:at|in)|office in)\\b|所在地|工作(?:地点|城市)|常驻|现居)[\\s:：,]*(" +
    cities +
    ")(?![a-z]|\\s*(?:Jiao Tong|University|Institute|大学|学院|研究院))",
  "gi",
);
const readPage = (html: string, login: string) => {
  const dom = fragment(html),
    links = hrefs(dom);
  // A minified table may have adjacent label and value cells with no whitespace.
  const walker = document.createTreeWalker(dom, NodeFilter.SHOW_TEXT);
  const pieces: string[] = [];
  let length = 0;
  while (length < 40000 && walker.nextNode()) {
    const value = walker.currentNode.textContent || "";
    pieces.push(value);
    length += value.length + 1;
  }
  const text = pieces.join(" ").slice(0, 40000).replace(/\s+/g, " ");
  const backlink = links.some(
    (h) =>
      h.toLowerCase().replace(/\/$/, "") ===
      "https://github.com/" + login.toLowerCase(),
  );
  const locations = Array.from(text.matchAll(cityRegex), (v) => v[1]);
  const line = text
    .match(
      /(?:currently work(?:ing)? in |I am an? |主要从事|目前(?:就职|任职|从事))[^.!?。！？\n]{6,205}/gi,
    )
    ?.find(
      (line) =>
        tech.some(([re]) => re.test(line)) &&
        !/@|\d{7,}|https?:|\[at\]/i.test(line),
    );

  return {
    title: clean(dom.querySelector("title")?.textContent || "")
      .toLowerCase()
      .replace(/^(cv|résumé|resume|简历)\s*[|·—:-]\s*/i, ""),
    backlink,
    locations,
    workLine: line?.trim(),
    email: links.some(isMail),
    linkedin: links.map(professionalLink).filter(Boolean),
    skills: tech.filter(([re]) => re.test(text)).map(([, name]) => name),
    cv: links.find((h) => /^(?:\/?(?:cv|resume)(?:\/|\.html)?)$/i.test(h)),
  };
};

async function pageText(url: string, signal: AbortSignal) {
  const response = await fetch(url, {
    method: "GET",
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
  });
  if (
    !response.ok ||
    !/^text\/html\b/i.test(response.headers.get("content-type") || "") ||
    !response.body
  )
    throw Error("source");
  const reader = response.body.getReader(),
    decode = new TextDecoder();
  let size = 0,
    text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 700000) {
      await reader.cancel();
      throw Error("size");
    }
    text += decode.decode(value, { stream: true });
  }
  return text + decode.decode();
}

// Only after a click on the shown host. No server proxy or fallback to a
// third-party reader. At most one extra, same-origin HTML CV, never a PDF.
export async function reviewSite(
  url: string,
  login: string,
  signal: AbortSignal,
): Promise<SiteReview> {
  if (
    !loginPattern.test(login) ||
    !url ||
    profileSite(url) !== url ||
    url.length > 1024
  )
    throw Error("source");
  const home = readPage(await pageText(url, signal), login);
  const pages = [home];
  let cv = "",
    partial = false;
  if (home.backlink && home.cv) {
    const candidate = new URL(home.cv, url);
    if (candidate.origin === new URL(url).origin) {
      try {
        const page = readPage(await pageText(candidate.href, signal), login);
        // A CV linked from the verified home may omit the social footer.
        // Require a matching, non-generic page title and shared field as well.
        const sameTitle =
          home.title.length >= 4 &&
          !/^(?:home|index|portfolio|about|profile|cv|resume)$/i.test(
            home.title,
          ) &&
          page.title === home.title;
        if (
          page.backlink ||
          (sameTitle && page.skills.some((k) => home.skills.includes(k)))
        ) {
          cv = candidate.href;
          pages.push(page);
        } else partial = true;
      } catch (e) {
        if (signal.aborted) throw e;
        partial = true;
      }
    }
  }
  const locations = [
    ...new Set(pages.flatMap((p) => p.locations).map((v) => v.toLowerCase())),
  ];
  const linked = pages.filter((p) => p.backlink).flatMap((p) => p.linkedin);
  return {
    url,
    workLine: home.backlink ? home.workLine : undefined,
    cv,
    partial,
    backlink: home.backlink,
    skills: [...new Set(pages.flatMap((p) => p.skills))],
    locations,
    linkedin: home.backlink ? single(linked) : "",
    email: home.backlink && home.email,
    differentLinks: new Set(linked.map((v) => v.toLowerCase())).size > 1,
  };
}
