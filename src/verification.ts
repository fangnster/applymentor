import type { Contact, Role } from "./recruiting";

export type Translate = (en: string, zh: string) => string;
export type Review = {
  source: string;
  title: string;
  login: string;
  account: string;
  sha: string;
  files: string;
  signals: string;
  checked: string;
  notes: string;
  outcome: "pending" | "clarify" | "supported" | "conflict";
};
export const loginPattern = /^[a-z\d][a-z\d-]{0,38}$/i;
export function pull(source: string) {
  const m =
    /^https:\/\/github\.com\/([a-z\d][a-z\d-]{0,38}\/[\w.-]{1,100})\/pull\/([1-9]\d{0,10})\/?$/i.exec(
      source,
    );
  if (!m || /\/\.{1,2}$/.test(m[1])) return;
  return { repo: m[1], number: m[2], label: m[1] + " #" + m[2] };
}
export function handles(c: Contact) {
  const found = new Set<string>();
  for (const u of [c.channel, ...c.evidence.map((e) => e.source)]) {
    const login = /^https:\/\/github\.com\/([a-z\d][a-z\d-]{0,38})\/?$/i.exec(
      u,
    )?.[1];
    if (login) found.add(login.toLowerCase());
  }
  for (const e of c.evidence) {
    const login =
      pull(e.source) &&
      /^(?:PR author|PR 提交人) · ([a-z\d-]+) · /i.exec(e.excerpt)?.[1];
    if (login && loginPattern.test(login)) found.add(login.toLowerCase());
  }
  return [...found];
}
export function fileKind(file: string) {
  if (
    /(^|\/)(tests?|__tests__|testing|specs?|e2e)(\/|$)|(^|\/)test_|[._-](test|spec)\./i.test(
      file,
    )
  )
    return "test";
  if (
    /(^|\/)(docs?|examples?|samples?|\.github|tutorials?|proposals?|benchmarks?)\/|\.(mdx?|rst|txt)$/i.test(
      file,
    )
  )
    return "support";
  if (
    /\.(py|ts|tsx|js|jsx|go|java|rs|c|cpp|cu|cuh|cc|h|hpp|rb|scala|swift|kt|cs|sh|sql|vue)$/i.test(
      file,
    )
  )
    return "code";
  return "other";
}
const aiSignal =
  /(?:co-authored-by:\s*(?:claude|copilot|codex|gemini|chatgpt)\b|\bai assistance was used\b|\b(?:generated|assisted) (?:by|with) (?:claude|copilot|codex|gemini|chatgpt)\b)/i;
// GitHub can send large PR bodies across several chunks. Only preview
// complete new records from the top-level items array. A true return stops
// previews, but the caller always gets the full response for final ranking.
async function readSearch(r: Response, preview: (items: unknown[]) => boolean) {
  const reader = r.body!.getReader();
  const decoder = new TextDecoder();
  let text = "",
    depth = 0,
    quoted = false,
    escaped = false,
    shown = false,
    parsed = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    const start = text.length;
    text += decoder.decode(value, { stream: true });
    // The first relevant change can be buried behind long PR bodies.
    // Decode each complete record only once while waiting for a useful hit.
    if (shown || start > 2 * 1024 * 1024) continue;
    let boundary = 0;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (escaped) escaped = false;
      else if (quoted && ch === "\\") escaped = true;
      else if (ch === '"') quoted = !quoted;
      else if (!quoted) {
        if (ch === "{" || ch === "[") depth++;
        if (ch === "}" || ch === "]") depth--;
        if (depth === 2 && ch === "}") boundary = i + 1;
      }
    }
    if (boundary && depth > 0) {
      let items: unknown[];
      try {
        if (!parsed) {
          const prefix = JSON.parse(text.slice(0, boundary) + "]}");
          if (!Array.isArray(prefix.items)) continue;
          items = prefix.items;
        } else {
          const tail = text.slice(parsed, boundary).replace(/^\s*,/, "");
          items = JSON.parse("[" + tail + "]");
        }
      } catch {
        continue;
      }
      parsed = boundary;
      shown = preview(items);
    }
  }
}
export async function publicJSON(
  url: string,
  signal?: AbortSignal,
  preview?: (items: unknown[]) => boolean,
  priority: RequestPriority = "high",
) {
  const r = await fetch(url, {
    priority,
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    cache: "no-store",
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(15000)])
      : AbortSignal.timeout(15000),
  });
  if (!r.ok) {
    const reset = Number(r.headers.get("x-ratelimit-reset")) * 1000;
    if (
      (r.status === 403 || r.status === 429) &&
      reset > Date.now() &&
      r.headers.get("x-ratelimit-remaining") === "0"
    )
      throw Error("quota:" + new Date(reset).toLocaleTimeString());
    throw Error(String(r.status));
  }
  return preview && r.body ? readSearch(r, preview) : r.json();
}

const api = "https://api.github.com/";
export type CandidateCommit = {
  sha: string;
  subject: string;
  ai: boolean;
  shared: boolean;
};
export type Inspection = {
  source: string;
  login: string;
  account: string;
  title: string;
  choices: CandidateCommit[];
  count: number;
  merges: number;
  other: number;
  unknown: number;
  partial: boolean;
  ai: boolean;
};
export async function inspectPull(
  source: string,
  login: string,
  account: string,
): Promise<Inspection> {
  const p = pull(source);
  if (!p) throw Error("source");
  const url = api + "repos/" + p.repo + "/pulls/" + p.number;
  const pr = await publicJSON(url);
  const user = pr.user;
  if (
    !pr.merged_at ||
    pr.html_url?.toLowerCase() !== source.replace(/\/$/, "").toLowerCase() ||
    user?.type !== "User" ||
    !Number.isSafeInteger(user.id) ||
    user.id <= 0 ||
    !loginPattern.test(user.login)
  )
    throw Error("source");
  if (
    (login && login.toLowerCase() !== user.login.toLowerCase()) ||
    (account && account !== String(user.id))
  )
    throw Error("identity");
  const rows = await publicJSON(url + "/commits?per_page=100");
  const choices: CandidateCommit[] = [];
  let merges = 0,
    other = 0,
    unknown = 0;
  for (const row of rows) {
    if (
      !Array.isArray(row.parents) ||
      !row.author?.id ||
      !/^[a-f0-9]{40}$/.test(row.sha)
    ) {
      unknown++;
      continue;
    }
    if (row.parents.length > 1) {
      merges++;
      continue;
    }
    if (row.author.id !== user.id) {
      other++;
      continue;
    }
    const message = String(row.commit.message || "");
    choices.push({
      sha: row.sha,
      subject: message.split("\n")[0].slice(0, 240),
      ai: aiSignal.test(message),
      shared: /^co-authored-by:/im.test(message),
    });
  }
  // Prefer the commit whose subject most closely matches this PR. Stacked
  // branches can start with earlier, unrelated changes by the same author.
  const tokens = (text: string) =>
    new Set(text.toLowerCase().match(/[a-z0-9]{3,}/g) || []);
  const title = tokens(String(pr.title));
  const relevance = (c: CandidateCommit) => {
    const words = tokens(c.subject);
    return (
      [...words].filter((w) => title.has(w)).length /
      Math.max(1, words.size + title.size)
    );
  };
  choices.sort((a, b) => relevance(b) - relevance(a));
  return {
    source,
    title: String(pr.title).slice(0, 320),
    login: user.login,
    account: String(user.id),
    choices,
    count: rows.length,
    merges,
    other,
    unknown,
    partial: pr.commits > rows.length || (rows.length === 100 && !pr.commits),
    ai: aiSignal.test(String(pr.body || "").replace(/<!--[\s\S]*?-->/g, "")),
  };
}
export async function inspectCommit(pr: Inspection, sha: string) {
  const choice = pr.choices.find((c) => c.sha === sha);
  if (!choice) throw Error("identity");
  const data = await publicJSON(
    api +
      "repos/" +
      pull(pr.source)!.repo +
      "/commits/" +
      choice.sha +
      "?per_page=100",
  );
  if (
    data.sha !== sha ||
    String(data.author?.id) !== pr.account ||
    data.parents?.length > 1
  )
    throw Error("identity");
  if (!Array.isArray(data.files) || !data.files.length) throw Error("files");
  const paths: string[] = data.files.map((f: { filename: string }) =>
    f.filename.replace(/[\r\n]/g, " "),
  );
  const sorted = paths.sort(
    (a, b) => Number(fileKind(b) === "code") - Number(fileKind(a) === "code"),
  );
  const selected: string[] = [];
  for (const path of sorted) {
    if (selected.join("\n").length + path.length >= 11999) break;
    selected.push(path);
  }
  if (!selected.length) throw Error("files");
  return {
    sha,
    files: selected.join("\n"),
    signals: [
      (choice.ai || pr.ai) && "ai",
      choice.shared && "shared",
      (pr.other || pr.unknown) && "mixed",
      pr.partial && "partial",
      (paths.length >= 100 || selected.length < paths.length) && "limited",
    ]
      .filter(Boolean)
      .join(" "),
  };
}
export type Related = { source: string; title: string; date: string };
export async function related(
  pr: Pick<Inspection, "source" | "account" | "login">,
): Promise<Related[]> {
  const q = "is:pr is:merged is:public author:" + pr.login;
  const data = await publicJSON(
    api +
      "search/issues?" +
      new URLSearchParams({
        q,
        per_page: "50",
        sort: "created",
        order: "desc",
      }),
  );
  const seen = new Set([pr.source.toLowerCase().replace(/\/$/, "")]);
  const rows: Related[] = [];
  for (const row of data.items) {
    if (
      !row.pull_request?.merged_at ||
      String(row.user?.id) !== pr.account ||
      !pull(row.html_url) ||
      seen.has(row.html_url.toLowerCase())
    )
      continue;
    seen.add(row.html_url.toLowerCase());
    rows.push({
      source: row.html_url,
      title: String(row.title).slice(0, 320),
      date: row.pull_request.merged_at.slice(0, 10),
    });
  }
  return rows;
}

export function interview(
  role: Role,
  title: string,
  files: string,
  t: Translate,
) {
  const scope = title + " " + files;
  const scenarios: [RegExp, string, string, string, string][] = [
    [
      /barrier|all.?gather|symmetric.memory|reduce.scatter|gradient bucket|outer reduce/i,
      "What if GPU groups share the same buffer or signal slots?",
      "两组 GPU 共用缓冲区或同步信号时，怎样避免读到旧数据？",
      "Ask for the ordering guarantee, a stress test and a cross-node fallback.",
      "听同步顺序、压力测试和跨机回退方案。",
    ],
    [
      /muon|optimizer|newton.schulz/i,
      "How could a faster optimizer leave training throughput unchanged?",
      "优化器耗时下降，整步训练却没变快，怎么查？",
      "Look for the slowest rank, synchronization and end-to-end timing.",
      "听最慢的卡、同步点和端到端计时。",
    ],
    [
      /fsdp|1f1b|backward|gradient|pipeline.parallel/i,
      "How would you catch a missing or double-counted gradient?",
      "同一参数参与多次反向计算，如何发现漏算或重复累加？",
      "Compare with a serial reference and explain when buffers can be freed.",
      "听串行对照、完成条件和显存释放时机。",
    ],
    [
      /dynamic.config|reload|model.labels/i,
      "How would you detect and roll back a reload that loses node labels?",
      "配置重载后节点标签丢失，如何提前发现并回滚？",
      "Ask about canary traffic, failure reproduction and recovery checks.",
      "听小流量验证、故障复现和恢复检查。",
    ],
    [
      /in.flight|request.stats|response body|buffering/i,
      "What happens to counters and buffers when a streaming request fails twice?",
      "流式请求重试两次再断开，计数和缓冲区如何回收？",
      "Check failures before and after the first token, cleanup and memory under load.",
      "听首字前后失败、重复清理和压测内存。",
    ],
    [
      /disaggregat|prefill|p\/d|decode.deploy/i,
      "What happens if the decode node fails during cache transfer?",
      "缓存传到一半解码节点宕机，怎么恢复请求？",
      "Look for retry limits, state cleanup and tail latency under failure.",
      "听重试上限、资源回收与故障下的尾延迟。",
    ],
    [
      /rout|prefix/i,
      "When should a request bypass a busy cache hit?",
      "缓存命中了，但目标节点排队很长，什么时候应该改道？",
      "Compare queue time, recomputation cost and first-token latency.",
      "听排队时长、重算成本与首字延迟。",
    ],
    [
      /cache|transfer|copies|lookup|polling/i,
      "How do you separate copy time from waiting for the scheduler?",
      "如何区分缓存传输本身的耗时和调度器等待的耗时？",
      "Ask about timestamps, hit and miss groups, and concurrency.",
      "听时间戳、命中与未命中的分组及并发度。",
    ],
  ];
  const scenario = scenarios.find(([re]) => re.test(scope));
  const paths = files.split("\n");
  const terms = title.toLowerCase().match(/[a-z]{4,}/g) || [];
  const file =
    paths.find(
      (path) =>
        fileKind(path) === "code" &&
        terms.some((w) => path.split("/").pop()?.toLowerCase().includes(w)),
    ) || paths[0];
  const focus = (file?.split("/").pop() || title).slice(0, 110);
  const requirement = role.intake?.trim() || role.task || role.title;
  const transfer = /MFU|分布式训练|训练框架|NCCL/i.test(requirement)
    ? t(
        "When scaling beyond one interconnect domain, how would you verify throughput and numerical correctness?",
        "从单个互联域扩到多机，如何同时验证吞吐提升和计算结果正确？",
      )
    : /TTFT|推理平台|vLLM|推理服务/i.test(requirement)
      ? t(
          "How would you check first-token and inter-token latency on a heterogeneous cluster under load?",
          "换到异构集群、提高并发后，怎样确认首字延迟（TTFT）和后续输出速度都达标？",
        )
      : t(
          "What would you measure before applying this to ",
          "迁移到这个场景前，你会先测什么？ ",
        ) +
        (requirement.length > 100
          ? requirement.slice(0, 99) + "…"
          : requirement);
  return [
    [
      t("Which part of “", "在「") +
        focus +
        t(
          "” did you design yourself? What did others or tools contribute?",
          "」中，哪部分由你设计？同事或工具做了什么？",
        ),
      t(
        "Ask for a specific decision, rejected alternative and review history.",
        "听具体决策、被否决的方案和评审过程。",
      ),
    ],
    scenario
      ? [t(scenario[1], scenario[2]), t(scenario[3], scenario[4])]
      : [
          t(
            "How would you reproduce the original problem and test the fix?",
            "如何复现原问题并验证改动有效？",
          ),
          t(
            "Look for a baseline, failure case and reproducible test.",
            "听基线、失败条件和可复现实验。",
          ),
        ],
    [
      transfer,
      t(
        "Ask about scale, real versus simulated load and rollback thresholds.",
        "听规模、真实与模拟负载的区别，以及回滚阈值。",
      ),
    ],
  ];
}

// A PR anchors an account, not a legal identity or employment history.
// Never infer availability from a GitHub handle, a commit address or a time zone.
export type SiteReview = {
  url: string;
  cv: string;
  partial: boolean;
  backlink: boolean;
  skills: string[];
  workLine?: string;
  locations: string[];
  email: boolean;
  linkedin: string;
  differentLinks: boolean;
};
export type ProfessionalProfile = {
  siteReview?: SiteReview;
  imported?: boolean;
  importedIntro?: boolean;
  login: string;
  account: string;
  source: string;
  url: string;
  location: string;
  company: string;
  bio: string;
  linkedin: string;
  readmeSource?: string;
  siteOnly?: boolean;
  website: string;
  otherWorks?: Related[];
  emailListed: boolean;
  socialChecked: boolean;
  crossCheck?: "match" | "conflict" | "site-contact";
  crossSource?: string;
  checked: string;
};

export function professionalLink(value: unknown) {
  if (typeof value !== "string") return "";
  const slug =
    /^https:\/\/(?:(?:www|[a-z]{2})\.)?linkedin\.com\/in\/([a-z\d_-]{2,120})\/?(?:[?#].*)?$/i.exec(
      value.trim(),
    )?.[1];
  return slug ? "https://www.linkedin.com/in/" + slug + "/" : "";
}

export function profileSite(value: unknown) {
  if (typeof value !== "string") return "";
  if (/^[a-z0-9-]+\.github\.io(?:\/|$)/i.test(value))
    value = "https://" + value;
  if (typeof value !== "string" || !/^https:\/\//i.test(value)) return "";
  try {
    const url = new URL(value);
    if (
      url.username ||
      url.password ||
      url.port ||
      !/^[a-z\d.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
      /\.(local|localhost|internal)$/i.test(url.hostname)
    )
      return "";
    return url.origin + url.pathname;
  } catch {
    return "";
  }
}

export async function professionalProfile(
  login: string,
  source: string,
  expectedId?: number,
  signal?: AbortSignal,
): Promise<ProfessionalProfile> {
  const ref = pull(source);
  if (!loginPattern.test(login) || !ref) throw Error("identity");
  if (!expectedId) {
    // Saved records from older versions carry attribution but no numeric ID.
    const pr = await publicJSON(
      api + "repos/" + ref.repo + "/pulls/" + ref.number,
      signal,
    );
    if (
      !pr.merged_at ||
      pr.user?.type !== "User" ||
      pr.user?.login?.toLowerCase() !== login.toLowerCase() ||
      pr.html_url?.toLowerCase() !== source.toLowerCase().replace(/\/$/, "")
    )
      throw Error("identity");
    expectedId = pr.user.id;
  }
  if (!Number.isSafeInteger(expectedId) || expectedId <= 0)
    throw Error("identity");
  const endpoint = api + "users/" + login;
  const data = await publicJSON(endpoint, signal);
  const url = "https://github.com/" + login;
  if (
    data.id !== expectedId ||
    data.type !== "User" ||
    data.login?.toLowerCase() !== login.toLowerCase() ||
    data.html_url?.toLowerCase() !== url.toLowerCase()
  )
    throw Error("identity");
  const clean = (v: unknown) =>
    typeof v === "string"
      ? v
          .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[…]")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 240)
      : "";
  let linkedin = professionalLink(data.blog);
  let socialChecked = false;
  try {
    const social = await publicJSON(endpoint + "/social_accounts", signal);
    if (Array.isArray(social)) {
      socialChecked = true;
      for (const link of social) linkedin ||= professionalLink(link?.url);
    }
  } catch (err) {
    if (signal?.aborted) throw err;
  }
  return {
    login: data.login,
    account: String(data.id),
    url,
    source,
    linkedin,
    socialChecked,
    website: professionalLink(data.blog) ? "" : profileSite(data.blog),
    emailListed:
      typeof data.email === "string" &&
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email) &&
      !/@(?:users\.)?noreply\.github\.com$/i.test(data.email),
    company: clean(data.company),
    bio: clean(data.bio),
    location: clean(data.location),
    checked: new Date().toISOString().slice(0, 10),
  };
}

// Query public repository metadata only. A Pages deployment is a lead to
// inspect, not proof of authorship of the site or a recruiting contact.
export async function sameAccountSites(
  accounts: { login: string; id: number }[],
  signal?: AbortSignal,
) {
  const batches: Map<string, number>[] = [];
  for (const { login, id } of accounts) {
    if (!loginPattern.test(login) || !Number.isSafeInteger(id) || id <= 0)
      continue;
    let batch = batches.at(-1);
    if (
      !batch ||
      batch.size >= 14 ||
      [...batch.keys(), login].join(" ").length > 215
    ) {
      if (batches.length === 2) break;
      batch = new Map();
      batches.push(batch);
    }
    batch.set(login.toLowerCase(), id);
  }
  const sites = new Map<number, string>();
  const outcomes = await Promise.allSettled(
    batches.map(async (batch) => {
      const q =
        "github.io in:name " +
        [...batch.keys()].map((v) => "user:" + v).join(" ");
      const response = await publicJSON(
        api +
          "search/repositories?" +
          new URLSearchParams({ q, per_page: "50" }),
        signal,
      );
      if (!Array.isArray(response?.items)) throw Error("source");
      for (const item of response.items) {
        const owner = item?.owner;
        if (
          typeof owner?.login !== "string" ||
          owner.type !== "User" ||
          !Number.isSafeInteger(owner.id)
        )
          continue;
        const name = owner.login.toLowerCase();
        if (
          batch.get(name) !== owner.id ||
          item.has_pages !== true ||
          item.fork ||
          item.disabled ||
          typeof item.full_name !== "string" ||
          item.full_name.toLowerCase() !== name + "/" + name + ".github.io"
        )
          continue;
        sites.set(owner.id, "https://" + name + ".github.io/");
      }
      if (
        response.incomplete_results ||
        response.total_count > response.items.length
      )
        throw Error("partial");
    }),
  );
  return {
    sites,
    partial:
      outcomes.some((o) => o.status === "rejected") ||
      accounts.length > batches.reduce((n, b) => n + b.size, 0),
  };
}

// Voluntary first-party links only. Do not extract addresses from commit metadata.
export async function readProfileLink(
  profile: ProfessionalProfile,
  signal?: AbortSignal,
) {
  const name = profile.login;
  if (!loginPattern.test(name)) throw Error("identity");
  const file = await publicJSON(
    api + "repos/" + name + "/" + name + "/readme",
    signal,
  );
  const expected = "https://github.com/" + name + "/" + name + "/blob/";
  if (
    file?.encoding !== "base64" ||
    typeof file.content !== "string" ||
    file.content.length > 180000 ||
    typeof file.html_url !== "string" ||
    !file.html_url.toLowerCase().startsWith(expected.toLowerCase())
  )
    throw Error("source");
  const md = new TextDecoder().decode(
    Uint8Array.from(atob(file.content), (c) => c.charCodeAt(0)),
  );
  return introLink(profile, md, file.html_url);
}
export function introLink(
  profile: ProfessionalProfile,
  markdown: string,
  source: string,
) {
  // An unterminated HTML comment hides the remainder of a Markdown page.
  // Examples in code blocks are not author-declared contact methods.
  const md = markdown
    .replace(/<!--[\s\S]*?(?:-->|$)/g, "")
    .replace(/```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]*`/g, "");
  const links = [...md.matchAll(/\[([^\]]{0,50})\]\((https:\/\/[^\s)]+)\)/gi)]
    .filter(([, label]) => /linkedin|领英/i.test(label))
    .map(([, _, link]) => professionalLink(link))
    .filter(Boolean);
  const unique = [...new Set(links)];
  if (unique.length !== 1) return;
  return { ...profile, linkedin: unique[0], readmeSource: source };
}
const institution = /university|college|institute|大学|学院|研究所|研究院/i;
export function locationHint(brief: string, location: string, t: Translate) {
  if (!location) return t("No self-reported location", "未填写地点");
  if (institution.test(location))
    return (
      location +
      t(" · institution, verify work city", " · 机构名称，工作城市待核实")
    );
  const cities = [
    /上海|\bshanghai\b/i,
    /北京|\bbeijing\b/i,
    /深圳|\bshenzhen\b/i,
    /杭州|\bhangzhou\b/i,
    /广州|\bguangzhou\b/i,
    /香港|\bhong kong\b/i,
    /新加坡|\bsingapore\b/i,
  ];
  const targets = cities.filter((re) => re.test(brief));
  if (!targets.length)
    return location + t(" · confirm work site", " · 工作地点待确认");
  return (
    location +
    (targets.some((re) => re.test(location))
      ? t(
          " · city mentioned, confirm availability",
          " · 提及目标城市，到岗待确认",
        )
      : t(" · confirm location or relocation", " · 需确认工作地点或异地意愿"))
  );
}

// Recent work demonstrates continuity in a domain, never a second employer.
export function roleHistory(rows: Related[], brief: string, source: string) {
  const target = pull(source)?.repo.toLowerCase();
  const inference = /推理|大模型|inference|vllm|sglang|\bllm\b/i.test(brief);
  const titleMatch =
    /kv[-_ ]?(?:cache|connector|offload|transfer|block)|prefill|decod|inference|speculative|quantiz|attention|cuda|latency|throughput|triton|parallel|kernel|fp8|nvfp4|scheduler|moe\b/i;
  const relevantProject =
    /^(?:vllm-project|sgl-project|flashinfer-ai|llm-d|NVIDIA\/TensorRT-LLM)\//i;
  function score(r: Related) {
    const repo = pull(r.source)?.repo;
    if (
      !repo ||
      r.source === source ||
      /\[(?:ci|docs?|tests?|chore|release|build)\]|^(?:docs?|tests?|ci|chore|build)(?:\([^)]+\))?:|^bump\b/i.test(
        r.title,
      )
    )
      return 0;
    const same = repo.toLowerCase() === target;
    if (!inference) return same ? 2 : 1;
    const strong = titleMatch.test(r.title);
    const field = same || relevantProject.test(repo + "/");
    return (strong ? 4 : 0) + (field ? 2 : 0) + Number(same);
  }
  return rows
    .map((row) => ({ row, score: score(row) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.row.date.localeCompare(a.row.date))
    .slice(0, 3)
    .map((item) => item.row);
}

export function professionalEvidence(
  profile: ProfessionalProfile,
  t: Translate,
) {
  const text = [
    (profile.imported
      ? t("Local profile copy", "本机导入的主页副本")
      : t("GitHub self-report", "GitHub 自述")) +
      " · @" +
      profile.login,
    profile.location,
    profile.company,
    profile.bio,
    profile.linkedin && t("LinkedIn listed", "本人关联领英"),
    profile.emailListed && t("Public email listed", "列有公开邮箱"),
    t(
      "Employment, location and interest unconfirmed",
      "任职、到岗及意愿未确认",
    ),
  ]
    .filter(Boolean)
    .join(" · ");
  return [
    ...(profile.siteReview ? siteEvidence(profile, t) : []),
    ...(profile.siteOnly && !profile.crossCheck
      ? []
      : profile.siteOnly
        ? [
            {
              source: profile.website,
              excerpt:
                t("Site review", "人工核对同账号网站") +
                " · @" +
                profile.login +
                " · " +
                (profile.location || t("City unknown", "城市未确认")) +
                " · " +
                t("Availability unknown", "到岗意愿未确认"),
              date: profile.checked,
            },
          ]
        : [{ source: profile.url, excerpt: text, date: profile.checked }]),
    ...(profile.readmeSource
      ? [
          {
            source: profile.readmeSource,
            date: profile.checked,
            excerpt:
              (profile.importedIntro
                ? t(
                    "Saved README lists LinkedIn",
                    "本机导入的个人简介列有领英链接",
                  )
                : t("Profile README lists LinkedIn", "个人简介列有领英链接")) +
              " · @" +
              profile.login,
          },
        ]
      : []),
    ...(profile.crossSource && profile.crossCheck
      ? [
          {
            source: profile.crossSource,
            date: profile.checked,
            excerpt:
              t("Manual profile review", "人工跨站核对") +
              " · @" +
              profile.login +
              " · " +
              (profile.crossCheck === "conflict"
                ? t("Conflict — pause outreach", "资料冲突，暂缓联系")
                : profile.crossCheck === "site-contact"
                  ? t(
                      "Matching work and public contact on linked site",
                      "官网成果相符，列有公开职业联系方式",
                    )
                  : t(
                      "Work matches the linked profile",
                      "关联页面与公开成果相符",
                    )),
          },
        ]
      : []),
    ...(profile.otherWorks || []).map((row) => ({
      source: row.source,
      excerpt: [t("PR author", "PR 提交人"), profile.login, row.title].join(
        " · ",
      ),
      date: row.date,
    })),
    ...(profile.linkedin
      ? [
          {
            source: profile.linkedin,
            excerpt:
              t("Linked from GitHub", "GitHub 主页关联") +
              " · @" +
              profile.login,
            date: profile.checked,
          },
        ]
      : []),
  ];
}

const cityPatterns = [
  /上海|\bshanghai\b/i,
  /杭州|\bhangzhou\b/i,
  /苏州|\bsuzhou\b/i,
  /无锡|\bwuxi\b/i,
  /南京|\bnanjing\b/i,
  /深圳|\bshenzhen\b/i,
  /北京|\bbeijing\b/i,
  /广州|\bguangzhou\b/i,
  /香港|\bhong kong\b/i,
  /新加坡|\bsingapore\b/i,
];
export function siteSignals(p: ProfessionalProfile) {
  const r = p.siteReview;
  const base = institution.test(p.location) ? "" : p.location;
  if (!r?.backlink) return { conflict: false, contact: false, city: "" };
  const locations = [...r.locations, base].filter(Boolean);
  const cities = new Set(
    locations.map((c) => cityPatterns.findIndex((re) => re.test(c))),
  );
  const conflict =
    cities.size > 1 ||
    r.differentLinks ||
    !!(
      p.linkedin &&
      r.linkedin &&
      p.linkedin.toLowerCase() !== r.linkedin.toLowerCase()
    );
  return {
    conflict,
    contact: !conflict && !!r.skills.length && !!(r.email || r.linkedin),
    city: r.skills.length && !conflict ? r.locations[0] || "" : "",
  };
}
function siteEvidence(p: ProfessionalProfile, t: Translate) {
  const r = p.siteReview!,
    signals = siteSignals(p);
  const text = [
    t("Site check", "网站核验") + " · @" + p.login,
    r.backlink
      ? t("Links to same GitHub account", "回链同一 GitHub 账号")
      : t("Account link missing", "未核实账号回链"),
    ...(r.backlink
      ? [
          r.locations.join(" / "),
          r.skills.join(", "),
          r.email && t("Email link listed", "网站有邮箱入口"),
          r.linkedin && "LinkedIn",
          signals.conflict && t("Conflict, pause", "资料冲突，暂缓"),
        ]
      : []),
    t("Availability unknown", "到岗意愿未确认"),
  ]
    .filter(Boolean)
    .join(" · ");
  return [
    { source: r.url, excerpt: text, date: p.checked },
    ...(r.cv
      ? [
          {
            source: r.cv,
            excerpt: t("Linked CV", "关联公开履历") + " · @" + p.login,
            date: p.checked,
          },
        ]
      : []),
    ...(r.linkedin && !signals.conflict && r.linkedin !== p.linkedin
      ? [
          {
            source: r.linkedin,
            excerpt:
              t("Website lists LinkedIn", "网站关联领英") + " · @" + p.login,
            date: p.checked,
          },
        ]
      : []),
  ];
}
// Search location is a hint only. A positive route still requires confirmation
// from the person. Never infer mobility from employers, language or a name.
export function routeForShanghai(profile?: ProfessionalProfile) {
  if (!profile) return "review";
  const signals = siteSignals(profile);
  if (profile.crossCheck === "conflict" || signals.conflict) return "hold";
  const city = profile.location || signals.city;
  if (institution.test(city))
    return (profile.linkedin || profile.emailListed || signals.contact) &&
      /open to (?:work|ai infra|opportunities)|求职中/i.test(profile.bio)
      ? "city"
      : "review";
  const local = /上海|\bshanghai\b/i.test(city);
  const nearby =
    /杭州|苏州|无锡|南京|\b(?:hangzhou|suzhou|wuxi|nanjing)\b/i.test(city);
  if (city && !local && !nearby) return "hold";
  if (
    (local && nearby) ||
    /北京|深圳|广州|香港|新加坡|\b(?:beijing|shenzhen|guangzhou|hong kong|singapore)\b/i.test(
      city,
    )
  )
    return "hold";
  if (
    !city ||
    (!profile.linkedin &&
      !profile.emailListed &&
      !signals.contact &&
      !(
        (profile.website || profile.crossSource) &&
        profile.crossCheck === "site-contact"
      ))
  )
    return "review";
  return local ? "ask" : "move";
}

// Append dated evidence, retaining previous notes and avoiding exact duplicates.
export function withProfile(
  contact: Contact,
  value: ProfessionalProfile,
  t: Translate,
) {
  const extra = professionalEvidence(value, t).filter(
    (v) =>
      !contact.evidence.some(
        (e) =>
          e.source === v.source && e.date === v.date && e.excerpt === v.excerpt,
      ),
  );
  return { ...contact, evidence: [...contact.evidence, ...extra] };
}
