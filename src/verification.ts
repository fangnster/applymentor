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
// GitHub can send large PR bodies across several chunks. Only preview a
// syntactically complete prefix of the top-level items array. The caller
// still needs the complete response for its cache.
async function readSearch(r: Response, preview: (items: unknown[]) => boolean) {
  const reader = r.body!.getReader();
  const decoder = new TextDecoder();
  let text = "",
    depth = 0,
    quoted = false,
    escaped = false,
    shown = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return JSON.parse(text + decoder.decode());
    const start = text.length;
    text += decoder.decode(value, { stream: true });
    if (shown || text.length > 128 * 1024) continue;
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
      let prefix;
      try {
        prefix = JSON.parse(text.slice(0, boundary) + "]}");
      } catch {
        continue;
      }
      if (Array.isArray(prefix.items)) shown = preview(prefix.items);
    }
  }
}
export async function publicJSON(
  url: string,
  signal?: AbortSignal,
  preview?: (items: unknown[]) => boolean,
) {
  const r = await fetch(url, {
    priority: "high",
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
