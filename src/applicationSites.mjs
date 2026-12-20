// Canonical public job pages only. Both the scheduled reader and the ranking
// code must derive the same key. Never forward arbitrary URLs from a feed.
const workday = new Set([
  "citi.wd5.myworkdayjobs.com/2",
  "smithweb.wd108.myworkdayjobs.com/SMITH2",
  "spgi.wd5.myworkdayjobs.com/SPGI_Careers",
  "dbs.wd3.myworkdayjobs.com/DBS_Careers",
  "mufgub.wd3.myworkdayjobs.com/MUFG-Careers",
  "manulife.wd3.myworkdayjobs.com/MFCJH_Jobs",
  "htisec.wd3.myworkdayjobs.com/hti_careers",
  "fubonbank.wd102.myworkdayjobs.com/Fubon_HK_CAREER",
  "htsc.wd102.myworkdayjobs.com/huatai_careers",
  "mizuhogroup.wd102.myworkdayjobs.com/External",
]);
const boards = [
  ["tencent", /^careers\.tencent\.com\/jobdesc\.html\?postId=(\d{10,22})$/],
  [
    "bytedance",
    /^jobs\.bytedance\.com\/experienced\/position\/(\d{15,22})\/detail$/,
  ],
  ["nio", /^nio\.jobs\.feishu\.cn\/index\/position\/(\d{15,22})\/detail$/],
  [
    "moonton",
    /^moonton\.jobs\.feishu\.cn\/index\/position\/(\d{15,22})\/detail$/,
  ],
  ["dewu", /^careers\.dewu\.com\/index\/position\/(\d{15,22})\/detail$/],
  ["bilibili", /^jobs\.bilibili\.com\/social\/positions\/(\d{2,12})$/],
  ["xiaohongshu", /^job\.xiaohongshu\.com\/social\/position\/(\d{2,12})$/],
  [
    "hsbc",
    /^apply\.careers\.hsbc\.com\/job\/[a-zA-Z0-9_.,%&()'+-]+\/(\d{5,14})\/$/,
  ],
  [
    "standard",
    /^jobs\.standardchartered\.com\/job\/[a-zA-Z0-9_.,%&()'+-]+\/(\d{5,14})\/$/,
  ],
  [
    "pageup/798",
    /^careers\.pageuppeople\.com\/798\/cw\/en\/job\/(\d{5,10})\/[a-z0-9-]+$/,
  ],
];
const greenhouse =
  /^(?:flexport|okx|schonfeld|virtu|thetradedesk|flowtraders|worldquant)$/;
export function roleKey(url, title = "") {
  if (
    typeof url !== "string" ||
    url.length > 500 ||
    !url.startsWith("https://") ||
    /\.\.|%(?!2C|27|28|29|20|26)|[\s\\]/i.test(url)
  )
    return "";
  const path = url.slice(8);
  for (const [board, pattern] of boards) {
    const m = pattern.exec(path);
    if (m) return board + "/" + m[1];
  }
  const chiyu = /^www\.chiyubank\.com\/cyben\/index\/fxwl\/gzjh\/credit_approval\/(\d{19})\/index\.shtml$/.exec(path);
  if (chiyu) return "chiyu/" + chiyu[1];
  const gh = /^job-boards\.greenhouse\.io\/([a-z]+)\/jobs\/(\d{4,12})$/.exec(
    path,
  );
  if (gh && greenhouse.test(gh[1])) return "gh/" + gh[1] + "/" + gh[2];
  // BOCOM reuses numbered anchors on a shared vacancies page.
  const bank =
    /^www\.bankcomm\.com\.hk\/hk\/shtml\/bhk\/en\/2012886\/2012940\/2500146\/2500163\/list\.shtml\?channelId=2012886#(J\d{1,7})$/.exec(
      path,
    );
  if (
    bank &&
    typeof title === "string" &&
    /^[a-zA-Z0-9, –()-]{4,100}$/.test(title) &&
    /credit analy/i.test(title)
  )
    return (
      "bocom/" + bank[1] + "/" + title.toLowerCase().replace(/[^a-z0-9]+/g, "-")
    );
  const wd =
    /^([a-z0-9]+\.wd\d+\.myworkdayjobs\.com)\/(?:en-US\/)?([\w-]+)\/job\/([\w,.-]+\/[\w.,&()+-]+_([a-zA-Z0-9-]*))$/.exec(
      path,
    );
  if (!wd) return "";
  const board = wd[1] + "/" + wd[2];
  if (!workday.has(board)) return "";
  // Huatai uses empty or repeated numeric suffixes, so retain the full slug.
  if (board.startsWith("htsc."))
    return wd[3].length <= 160 ? board + "/" + wd[3] : "";
  return /^[a-zA-Z0-9-]{1,40}$/.test(wd[4]) ? board + "/" + wd[4] : "";
}
export function validObservation(key, result) {
  if (key === "ccb/contact" || /^chiyu\/\d{19}$/.test(key)) return result === "email";
  if (key.length > 220 || key.includes("..")) return false;
  if (/^bocom\/J\d{1,7}\/[a-z0-9-]{4,100}$/.test(key))
    return ["email", "limited", "blocked"].includes(result);
  const [host, site, id, slug, ...extra] = key.split("/");
  if (extra.length || !site) return false;
  if (host === "gh")
    return (
      slug === undefined &&
      greenhouse.test(site) &&
      /^\d{4,12}$/.test(id) &&
      ["form", "limited", "blocked"].includes(result)
    );
  if (
    result === "accepting" || result === "inactive"
      ? !workday.has(host + "/" + site)
      : !["login", "limited", "blocked", "entry"].includes(result)
  )
    return false;
  if (workday.has(host + "/" + site))
    return host.startsWith("htsc.")
      ? /^[\w,.-]+\/[\w.,&()+-]+_[a-zA-Z0-9-]*$/.test(
          id + "/" + (slug || ""),
        ) &&
          !!id &&
          !!slug
      : slug === undefined && !!id && /^[a-zA-Z0-9-]{1,40}$/.test(id);
  return (
    /^pageup\/798\/\d{5,10}$/.test(key) ||
    (id === undefined &&
      boards.some(([name]) => name === host) &&
      /^\d{2,22}$/.test(site))
  );
}
