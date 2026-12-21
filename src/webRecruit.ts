import { cities, placeMatcher, searchPlace, type Place } from "./location.ts";
import { regionalProspects } from "./sourcingPlan";
import { publicJSON, pull, loginPattern } from "./verification";
import { stages, type RecruitingState, type Role } from "./recruiting";

export const webBase = "#/web-recruit";
export const emptyRecruiting = (): RecruitingState => ({
  roles: [],
  contacts: [],
  leads: [],
});
export const backupLimit = 32 * 1024 * 1024;
export class StaleWorkspace extends Error {}
export class InvalidRecords extends Error {}

// Same shape and reference constraints as server/recruiting.py. Never use imported
// IDs for arbitrary navigation and don't silently discard malformed user data.
export function validRecruiting(s: any): s is RecruitingState {
  const fields = (o: any, keys: string) =>
    o &&
    typeof o === "object" &&
    !Array.isArray(o) &&
    Object.keys(o).every((k) => keys.split(" ").includes(k));
  const str = (v: unknown, max = 12000, required = false) =>
    typeof v === "string" && v.length <= max && (!required || !!v.trim());
  const day = (v: unknown) =>
    v == null ||
    (typeof v === "string" &&
      /^(?!0000)\d{4}-\d\d-\d\d$/.test(v) &&
      Number.isFinite(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v);
  const key = (v: unknown) =>
    typeof v === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
  if (
    !fields(s, "roles contacts leads") ||
    !Array.isArray(s.roles) ||
    s.roles.length > 1000 ||
    !Array.isArray(s.contacts) ||
    s.contacts.length > 10000 ||
    !Array.isArray(s.leads) ||
    s.leads.length > 30000
  )
    return false;
  const roles = new Set<string>(),
    contacts = new Set<string>(),
    pairs = new Set<string>();
  for (const r of s.roles) {
    if (
      !fields(r, "id title client task intake baseline criteria") ||
      !key(r.id) ||
      roles.has(r.id) ||
      ![r.title, r.client, r.task].every((v) => str(v, 240, true)) ||
      [r.intake, r.baseline, r.criteria].some((v) => v !== undefined && !str(v))
    )
      return false;
    roles.add(r.id);
  }
  for (const c of s.contacts) {
    if (
      !fields(c, "id name channel evidence location") ||
      !key(c.id) ||
      contacts.has(c.id) ||
      !str(c.name, 240, true) ||
      !str(c.channel) ||
      (c.location !== undefined && !str(c.location, 240)) ||
      !Array.isArray(c.evidence) ||
      c.evidence.length > 250
    )
      return false;
    for (const e of c.evidence)
      if (
        !fields(e, "source excerpt date") ||
        !str(e.source, 2048, true) ||
        !str(e.excerpt) ||
        !day(e.date)
      )
        return false;
    contacts.add(c.id);
  }
  for (const l of s.leads) {
    if (
      !fields(
        l,
        "role contact stage draft note next disclosure consent_date reviews",
      ) ||
      !roles.has(l.role) ||
      !contacts.has(l.contact) ||
      !stages.includes(l.stage) ||
      !str(l.draft) ||
      !str(l.note) ||
      !str(l.disclosure) ||
      !day(l.next) ||
      !day(l.consent_date) ||
      (["presented", "interview", "offer", "placed"].includes(l.stage) &&
        (!l.consent_date || !l.disclosure.trim()))
    )
      return false;
    if (l.reviews !== undefined) {
      if (!Array.isArray(l.reviews) || l.reviews.length > 50) return false;
      const seen = new Set<string>();
      for (const v of l.reviews) {
        if (
          !fields(
            v,
            "source title login account sha files signals checked notes outcome",
          ) ||
          !str(v.source, 2048, true) ||
          seen.has(v.source.toLowerCase()) ||
          !str(v.title, 320) ||
          !str(v.login, 39) ||
          !str(v.account, 20) ||
          !str(v.sha, 40) ||
          !str(v.files) ||
          !str(v.signals, 80) ||
          !str(v.checked, 10, true) ||
          !day(v.checked) ||
          !str(v.notes) ||
          !["pending", "clarify", "supported", "conflict"].includes(
            v.outcome,
          ) ||
          ((v.account || v.login || v.sha || v.files || v.signals) &&
            (!pull(v.source) ||
              !loginPattern.test(v.login) ||
              !/^\d+$/.test(v.account) ||
              !/^[a-f0-9]{40}$/.test(v.sha) ||
              !v.files.trim()))
        )
          return false;
        seen.add(v.source.toLowerCase());
      }
    }
    const pair = l.role + ":" + l.contact;
    if (pairs.has(pair)) return false;
    pairs.add(pair);
  }
  return true;
}

type Snapshot = { revision: string; state: RecruitingState };
// Check and replace within one transaction across windows. Keep a fresh revision
// even when clearing so stale tabs cannot resurrect forgotten contacts.
export async function browserWorkspace(change?: Snapshot): Promise<Snapshot> {
  if (
    change &&
    (!validRecruiting(change.state) ||
      new Blob([JSON.stringify(change.state)]).size > backupLimit - 1024)
  )
    throw new InvalidRecords();
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("applymentor.web.recruiter.v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("records");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise<Snapshot>((resolve, reject) => {
      const tx = db.transaction("records", change ? "readwrite" : "readonly");
      const table = tx.objectStore("records");
      const request = table.get("workspace");
      let result: Snapshot;
      tx.onabort = () => reject(tx.error);
      tx.oncomplete = () => resolve(result);
      request.onsuccess = () => {
        try {
          result =
            request.result === undefined
              ? { revision: "", state: emptyRecruiting() }
              : request.result;
          if (
            !result ||
            typeof result.revision !== "string" ||
            !validRecruiting(result.state)
          )
            throw new InvalidRecords();
          if (!change) return;
          if (result.revision !== change.revision) throw new StaleWorkspace();
          result = { revision: crypto.randomUUID(), state: change.state };
          table.put(result, "workspace");
        } catch (err) {
          reject(err);
          tx.abort();
        }
      };
    });
  } finally {
    db.close();
  }
}

// Keep the public search separate from the confidential workspace and backups.
export type PublicWork = {
  location?: string;
  area?: "shanghai" | "nearby";
  accountId?: number;
  cachedAt?: number;
  source: string;
  title: string;
  excerpt: string;
  authors: string[];
  date: string | null;
};
export type WorkCache = {
  role: string;
  query: string;
  method: "both" | "pr" | "paper";
  repo: string;
  time: number;
  partial: boolean;
  refresh: boolean;
  rows: PublicWork[];
};
export const workCacheKey = "applymentor.web.recruiter.lastSearch.v1";
// Keep the original key readable for existing installations. Only other
// assignments move into the bounded history, never contact-level lookups.
const olderKey = workCacheKey + ".other";
function recentSearches() {
  const now = Date.now();
  const read = (key: string) => {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return null;
    }
  };
  const extra = read(olderKey);
  const latest = read(workCacheKey);
  const list = [latest, ...(Array.isArray(extra) ? extra.slice(0, 4) : [])];
  const live = list.filter(
    (item): item is WorkCache =>
      typeof item?.role === "string" &&
      Number.isSafeInteger(item.time) &&
      item.time <= now + 60000 &&
      item.time >= now - 7 * 86400000,
  );
  if (latest && !live.includes(latest)) localStorage.removeItem(workCacheKey);
  if (
    extra &&
    (!Array.isArray(extra) || extra.some((item) => !live.includes(item)))
  ) {
    localStorage.setItem(
      olderKey,
      JSON.stringify(live.filter((item) => item !== latest)),
    );
  }
  return live;
}
export function forgetWorks(role?: string) {
  try {
    if (!role) {
      localStorage.removeItem(workCacheKey);
      localStorage.removeItem(olderKey);
      return true;
    }
    const rest = recentSearches().filter((item) => item.role !== role);
    if (rest.length)
      localStorage.setItem(workCacheKey, JSON.stringify(rest[0]));
    else localStorage.removeItem(workCacheKey);
    if (rest.length > 1)
      localStorage.setItem(olderKey, JSON.stringify(rest.slice(1)));
    else localStorage.removeItem(olderKey);
    return true;
  } catch {
    return false;
  }
}
export function cachedWorks(role: string): WorkCache | null {
  try {
    const value = recentSearches().find((item) => item.role === role);
    if (!value || JSON.stringify(value).length > 300000) return null;
    const str = (v: unknown, max: number) =>
      typeof v === "string" && v.length <= max;
    if (
      value.role !== role ||
      !["both", "pr", "paper"].includes(value.method) ||
      typeof value.partial !== "boolean" ||
      typeof value.refresh !== "boolean" ||
      !str(value.query, 160) ||
      !value.query.trim() ||
      !str(value.repo, 140) ||
      (value.repo &&
        (value.method !== "pr" ||
          !/^[a-z\d][a-z\d-]{0,38}\/[\w.-]{1,100}$/i.test(value.repo))) ||
      !Array.isArray(value.rows) ||
      !value.rows.length ||
      value.rows.length > 24
    )
      return null;
    value.rows = value.rows.filter(
      (item) =>
        item.cachedAt === undefined ||
        (Number.isSafeInteger(item.cachedAt) &&
          item.cachedAt <= value.time &&
          item.cachedAt >= Date.now() - 7 * 86400000),
    );
    if (!value.rows.length) return null;
    for (const item of value.rows) {
      if (
        !str(item.source, 2048) ||
        !str(item.title, 500) ||
        !str(item.excerpt, 710) ||
        !Array.isArray(item.authors) ||
        !item.authors.length ||
        !item.authors.every((a: unknown) => str(a, 240)) ||
        !(item.date === null || str(item.date, 10))
      )
        return null;
      if (pull(item.source)) {
        if (
          value.method === "paper" ||
          item.authors.length !== 1 ||
          !loginPattern.test(item.authors[0])
        )
          return null;
      } else if (
        value.method === "pr" ||
        !/^https:\/\/doi\.org\/10\.\d{4,9}\/\S+$/i.test(item.source)
      )
        return null;
    }
    return value;
  } catch {
    return null;
  }
}
export function rememberWorks(value: WorkCache) {
  try {
    const text = JSON.stringify(value);
    if (text.length > 300000) return false;
    const rest = recentSearches()
      .filter((item) => item.role !== value.role)
      .slice(0, 4);
    if (rest.length) localStorage.setItem(olderKey, JSON.stringify(rest));
    else localStorage.removeItem(olderKey);
    localStorage.setItem(workCacheKey, text);
    return true;
  } catch {
    return false;
  }
}

const skills = [
  ["KV cache", "键值缓存"],
  ["disaggregated prefill", "PD 分离"],
  ["routing", "路由"],
  ["load balancing", "负载均衡"],
  ["TTFT"],
  ["TPOT"],
  ["Megatron-LM"],
  ["NCCL"],
  ["FSDP"],
  ["MFU"],
  ["communication overlap", "通信掩盖"],
  ["checkpointing"],
  ["XLA"],
  ["MLIR"],
  ["vLLM"],
  ["SGLang"],
  ["Kubernetes"],
  ["CUDA"],
  ["Triton"],
  ["PyTorch"],
  ["inference", "推理"],
  ["quantization", "量化"],
  ["batching", "批处理"],
  ["distributed systems", "分布式"],
  ["recommendation", "推荐系统"],
  ["data warehouse", "数据仓库"],
  ["machine learning", "机器学习"],
  ["observability", "可观测"],
  ["latency", "延迟"],
  ["training", "训练"],
  ["retrieval", "检索"],
  ["optimization", "优化"],
  ["backend", "后端"],
  ["frontend", "前端"],
  ["data analysis", "数据分析"],
  ["speech", "语音"],
  ["ROCm"],
  ["Rust"],
  ["Python"],
  ["Java"],
  ["Go"],
  ["Kafka"],
  ["Spark"],
  ["SQL"],
  ["LLM", "大模型"],
  ["RAG"],
  ["NLP"],
  ["React"],
  ["C++"],
  ["GPU"],
  ["TensorRT"],
  ["TypeScript"],
  ["JavaScript"],
  ["Flink"],
  ["agent", "智能体"],
  ["Linux"],
];
export function suggestions(role: Role) {
  const text = [role.title, role.task, role.intake]
    .join(" ")
    .toLowerCase()
    .replace(
      /pd\s*分离|prefill\s*[/–-]\s*decode\s+disaggregation/g,
      "disaggregated prefill",
    )
    .replace(/kv[-_ ]?cache/g, "kv cache")
    .replace(/\s+/g, " ");
  const tokens = text.split(/[^a-z0-9+#]+/);
  return skills
    .filter(
      ([name, zh]) =>
        (zh && text.includes(zh)) ||
        (/[ -]/.test(name)
          ? text.includes(name.toLowerCase())
          : tokens.includes(name.toLowerCase())),
    )
    .map(([name]) => name)
    .slice(0, 14);
}

// A PR may start as a proposal and ship code without changing its summary.
// Only explicit title labels are eligible for the optional filter.
export const supportingChange = ({ title }: { title: string }) =>
  /^(?:\[(?:docs?|documentation|ci(?:\/cd|\/build)?|tests?|release)\]|(?:docs?|ci|tests?|chore|release)(?:\([^)]+\))?:|bump(?:ing)? (?:the )?version\b)/i.test(
    title.trim(),
  );

export function samePaperTitle(a: string, b: string) {
  const normalized = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFKC")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  return !!normalized(a) && normalized(a) === normalized(b);
}

function prSummary(body: unknown) {
  const clean = String(body || "")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .split(
      /\*\*BEFORE SUBMITTING, PLEASE READ|^#{1,4}\s+(?:PR )?Checklist\s*$/im,
    )[0]
    .replace(/^\s*[-*]\s+\[[ xX]\].*$/gm, "")
    .trim();
  return clean.length > 700 ? clean.slice(0, 699).trimEnd() + "…" : clean;
}

// Only hint the origins. The public query is built at submit time.
export function warmPublicSearch(method: WorkCache["method"] | "linkedin") {
  if (!navigator.onLine || method === "linkedin") return;
  for (const kind of method === "both" ? ["pr", "paper"] : [method]) {
    if (document.querySelector('link[data-research="' + kind + '"]')) continue;
    const link = document.createElement("link");
    link.rel = "preconnect";
    link.crossOrigin = "anonymous";
    link.href =
      kind === "pr" ? "https://api.github.com" : "https://api.crossref.org";
    link.dataset.research = kind;
    document.head.appendChild(link);
    window.setTimeout(() => link.remove(), 12000);
  }
}

function contributions(items: unknown[]): PublicWork[] {
  return items
    .filter(
      (v: any) =>
        v.pull_request?.merged_at &&
        /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/.test(
          v.html_url,
        ) &&
        v.user?.type === "User" &&
        /^[\w-]+$/.test(v.user.login),
    )
    .map((v: any) => ({
      source: v.html_url,
      title: String(v.title).slice(0, 320),
      excerpt: prSummary(v.body),
      authors: [v.user.login],
      ...(Number.isSafeInteger(v.user.id) && v.user.id > 0
        ? { accountId: v.user.id }
        : {}),
      date: v.pull_request.merged_at.slice(0, 10),
    }));
}

export async function searchPublic(
  kind: "paper" | "pr",
  query: string,
  repo: string,
  signal?: AbortSignal,
  preview?: (rows: PublicWork[]) => void,
) {
  if (!query.trim() || query.length > 160) throw Error("query");
  if (kind === "pr") {
    if (repo && !/^[a-z\d][a-z\d-]{0,38}\/[\w.-]{1,100}$/i.test(repo))
      throw Error("repo");
    const q = [
      "is:pr is:merged archived:false",
      repo && "repo:" + repo,
      query.trim(),
    ]
      .filter(Boolean)
      .join(" ");
    const data = await publicJSON(
      "https://api.github.com/search/issues?" +
        new URLSearchParams({ q, per_page: "12" }),
      signal,
      preview
        ? (items) => {
            const rows = contributions(items);
            if (rows.length) preview(rows);
            return !!rows.length;
          }
        : undefined,
    );
    return contributions(data.items);
  }
  const data = await publicJSON(
    "https://api.crossref.org/works?" +
      new URLSearchParams({
        "query.title": query.trim(),
        rows: "12",
        select: "DOI,title,author,published",
      }),
    signal,
  );
  return data.message.items.flatMap((v: any) => {
    if (
      !/^10\.\d{4,9}\/\S+$/i.test(v.DOI) ||
      !Array.isArray(v.author) ||
      !v.title?.[0]
    )
      return [];
    const authors = v.author
      .map((a: any) => [a.given, a.family].filter(Boolean).join(" ").trim())
      .filter((n: string) => n && n.length <= 240);
    const parts = v.published?.["date-parts"]?.[0];
    const date =
      parts?.length === 3
        ? parts.map((n: number) => String(n).padStart(2, "0")).join("-")
        : null;
    return authors.length
      ? [
          {
            source:
              "https://doi.org/" + encodeURI(v.DOI).replaceAll("#", "%23"),
            title: String(v.title[0]).slice(0, 500),
            authors,
            date,
            excerpt: "",
          },
        ]
      : [];
  });
}

// Public, repository-specific sampling. No free-text brief or private contact list
// is used to build either request. Search indexes are hints, never proof of residence.
export const regionalTerms = 'vllm OR sglang OR "LLM Infra" OR "LLM inference"';
export type Area = NonNullable<PublicWork["area"]>;
// Both regional queries are fixed. Re-rank the same complete public sample
// in this tab when the recruiter changes focus. Never cache a brief or a profile.
const recent = new Map<Area, { until: number; rows: PublicWork[] }>();
export async function regionalWorks(
  area: Area,
  signal: AbortSignal,
  preview: (rows: PublicWork[]) => void,
  localReady?: Promise<void>,
) {
  const cached = recent.get(area);
  if (cached && cached.until > performance.now()) return cached.rows;
  let reduced = false;
  const cities =
    area === "shanghai"
      ? "location:Shanghai location:上海"
      : "location:Suzhou location:Hangzhou location:Wuxi location:Nanjing location:苏州 location:杭州 location:无锡 location:南京";
  const search = async (
    kind: string,
    q: string,
    size: number,
    partial?: (items: unknown[]) => boolean,
  ) => {
    const request = (limit: number) =>
      publicJSON(
        "https://api.github.com/search/" +
          kind +
          "?" +
          new URLSearchParams({ q, per_page: String(limit) }),
        signal,
        partial,
        area === "nearby" ? "low" : "high",
      );
    // Retry one interrupted Shanghai batch, never a quota denial. Keep
    // already verified partial work when the smaller retry returns.
    const data = await request(size).catch((err) => {
      if (
        area !== "shanghai" ||
        signal.aborted ||
        !(
          err instanceof TypeError ||
          err?.name === "TimeoutError" ||
          /^50[234]$/.test(err?.message)
        )
      )
        throw err;
      reduced ||= size > 36;
      return request(Math.min(size, 36));
    });
    if (!Array.isArray(data.items)) throw Error("source");
    return data;
  };
  const accounts = new Map<string, number>();
  let incomplete = false;
  const rows: PublicWork[] = [];
  const streaming = new Map<string, PublicWork[]>();
  const publish = () => {
    if (signal.aborted) return;
    // A later index chunk or a retry may contradict an earlier account ID.
    preview(
      [...rows, ...Array.from(streaming.values()).flat()].filter(
        (w) => accounts.get(w.authors[0].toLowerCase()) === w.accountId,
      ),
    );
  };
  async function checkBatch(logins: string[]) {
    const q =
      "is:pr is:merged org:vllm-project org:sgl-project repo:InternLM/lmdeploy " +
      logins.map((v) => "author:" + v).join(" ");
    function validated(items: unknown[]) {
      const subset: PublicWork[] = [];
      for (const work of contributions(items)) {
        const login = work.authors[0].toLowerCase();
        if (
          !work.accountId ||
          !logins.includes(login) ||
          accounts.get(login) !== work.accountId
        )
          continue;
        if (
          !/^https:\/\/github\.com\/(?:(?:vllm-project|sgl-project)\/[\w.-]+|internlm\/lmdeploy)\/pull\/\d+$/i.test(
            work.source,
          )
        )
          continue;
        subset.push({ ...work, area });
      }

      return subset;
    }
    // A valid author is not enough. Wait for the same technical evidence
    // as the final ranking, even if the response starts with docs or CI.
    const seen = new Set<number>();
    const result = await search("issues", q, 75, (items) => {
      if (signal.aborted) return true;
      const partial = validated(items);
      const before = seen.size;
      for (const person of regionalProspects(partial, ""))
        seen.add(person.hits[0].work.accountId!);
      if (seen.size > before) {
        streaming.set(q, [...(streaming.get(q) || []), ...partial]);
        publish();
      }
      return seen.size >= 3;
    });
    incomplete ||= !!result.incomplete_results;
    if (signal.aborted) return;
    const joined = new Map(
      [...(streaming.get(q) || []), ...validated(result.items)].map((item) => [
        item.source,
        item,
      ]),
    );
    streaming.delete(q);
    rows.push(...joined.values());
    publish();
  }

  // Start checking the first 16 Shanghai accounts while the second half
  // of the index is still in flight. Keep the original request budget.
  const jobs: Promise<void>[] = [];
  let batch: string[] = [];
  const limit = area === "shanghai" ? 2 : 1;
  function flush() {
    if (!batch.length || signal.aborted || jobs.length >= limit) return;
    jobs.push(
      checkBatch(batch).catch(() => {
        incomplete = true;
      }),
    );
    batch = [];
  }
  function collect(items: any[]) {
    for (const user of items) {
      if (
        user?.type !== "User" ||
        typeof user.login !== "string" ||
        !loginPattern.test(user.login) ||
        !Number.isSafeInteger(user.id) ||
        user.id <= 0
      )
        continue;
      const login = user.login.toLowerCase();
      if (accounts.has(login)) {
        if (accounts.get(login) !== user.id) {
          accounts.set(login, 0);
          incomplete = true;
        }
        continue;
      }
      if (batch.length === 16 || batch.join(" ").length + login.length > 230)
        flush();
      if (jobs.length >= limit) break;
      accounts.set(login, user.id);
      batch.push(login);
    }
  }
  try {
    const users = await search(
      "users",
      regionalTerms + " " + cities,
      limit * 16,
      area === "shanghai"
        ? (items) => {
            collect(items);
            if (batch.length === 16) flush();
            return jobs.length > 0;
          }
        : undefined,
    );
    incomplete ||= !!users.incomplete_results;
    if (localReady && users.items.length)
      await Promise.race([
        localReady,
        new Promise<void>((resolve) => setTimeout(resolve, 400)),
      ]);
    collect(users.items);
    flush();
  } catch (error) {
    if (!jobs.length) throw error;
    incomplete = true;
  }
  await Promise.all(jobs);
  if (incomplete) {
    publish();
    throw Error("partial");
  }
  if (!signal.aborted && !reduced && regionalProspects(rows, "").length)
    recent.set(area, { until: performance.now() + 60000, rows });
  return rows;
}

// Scope the author pool before looking up contributions. Also sample the
// topic directly, so developers without a technical bio can still qualify.
export type BioMatch = { login: string; location: string; bio: string };
export async function locatedWorks(
  place: Place,
  query: string,
  repo: string,
  signal: AbortSignal,
  showBios: (matches: BioMatch[]) => void,
) {
  const data = await cities().catch(() => ({}));
  signal.throwIfAborted();
  const matches = placeMatcher(place, data);
  const term = searchPlace(place, data)
    .replace(/["\\:\r\n]/g, " ")
    .trim();
  if (!term || !query.trim() || query.length > 160) throw Error("query");
  if (repo && !/^[a-z\d][a-z\d-]{0,38}\/[\w.-]{1,100}$/i.test(repo))
    throw Error("repo");
  const search = (kind: string, q: string, n: number) =>
    publicJSON(
      "https://api.github.com/search/" +
        kind +
        "?" +
        new URLSearchParams({ q, per_page: String(n) }),
      signal,
    );
  const scope = 'type:user location:"' + term + '"';
  const skill = query
    .replace(/\S+:\S+/g, "")
    .slice(0, 90)
    .trim();
  const users = await search(
    "users",
    scope + (skill ? " " + skill + " in:bio" : ""),
    16,
  );
  const handles = new Map<string, number>();
  for (const user of users.items) {
    if (
      user?.type === "User" &&
      typeof user.login === "string" &&
      loginPattern.test(user.login) &&
      Number.isSafeInteger(user.id) &&
      user.id > 0
    )
      handles.set(user.login.toLowerCase(), user.id);
  }
  const base = [
    "is:pr is:merged archived:false",
    repo && "repo:" + repo,
    query.trim(),
  ]
    .filter(Boolean)
    .join(" ");
  let scoped = base;
  for (const login of handles.keys()) {
    const next = scoped + " author:" + login;
    if (next.length <= 255) scoped = next;
  }
  const requests = [search("issues", base, 36)];
  if (scoped !== base) requests.unshift(search("issues", scoped, 50));
  const groups = await Promise.all(requests);
  const rows = groups.flatMap((g, i) =>
    contributions(g.items).filter(
      (w) =>
        w.accountId &&
        (i === groups.length - 1 ||
          handles.get(w.authors[0].toLowerCase()) === w.accountId),
    ),
  );
  const unique = [...new Map(rows.map((w) => [w.source, w])).values()];
  const authors = unique.map((w) => w.authors[0]);
  const includeBios = !repo && skill && !query.includes(":");
  const candidates = includeBios
    ? users.items
        .filter(
          (u: any) =>
            typeof u?.login === "string" &&
            handles.get(u.login.toLowerCase()) === u.id &&
            u.id,
        )
        .map((u: any) => String(u.login))
        .slice(0, 10)
    : [];
  const queue = [...new Set<string>([...candidates, ...authors])].slice(0, 16);
  const bios: BioMatch[] = [];
  const locations = new Map<number, string>();
  async function next() {
    while (queue.length) {
      signal.throwIfAborted();
      const login = queue.shift()!;
      if (!loginPattern.test(login)) continue;
      const profile = await publicJSON(
        "https://api.github.com/users/" + encodeURIComponent(login),
        signal,
      ).catch((e) => {
        if (e.message !== "404") throw e;
      });
      if (
        profile?.type === "User" &&
        profile.login === login &&
        Number.isSafeInteger(profile.id) &&
        profile.id > 0 &&
        typeof profile.location === "string" &&
        profile.location.length <= 240 &&
        matches(profile.location)
      ) {
        if (
          unique.some(
            (w) => w.accountId === profile.id && w.authors[0] === login,
          )
        )
          locations.set(profile.id, profile.location.trim());
        if (
          includeBios &&
          handles.get(login.toLowerCase()) === profile.id &&
          typeof profile.bio === "string" &&
          skill
            .toLowerCase()
            .split(/\s+/)
            .every((term) => profile.bio.toLowerCase().includes(term))
        )
          bios.push({
            login,
            location: profile.location.trim(),
            bio: profile.bio.slice(0, 200),
          });
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, next));
  if (!signal.aborted)
    showBios(bios.sort((a, b) => a.login.localeCompare(b.login)));
  return unique.flatMap((w) =>
    locations.has(w.accountId!)
      ? [{ ...w, location: locations.get(w.accountId!) }]
      : [],
  );
}
