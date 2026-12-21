import { today } from "./workspaceFiles.ts";
import type { Review } from "./verification";
export type Role = {
  id: string;
  title: string;
  client: string;
  task: string;
  intake?: string;
  baseline?: string;
  criteria?: string;
};
export type Evidence = { source: string; excerpt: string; date: string | null };
export type Contact = {
  id: string;
  name: string;
  channel: string;
  location?: string;
  evidence: Evidence[];
};
export const stages = [
  "shortlist",
  "contacted",
  "replied",
  "presented",
  "interview",
  "offer",
  "placed",
  "closed",
] as const;
export type Lead = {
  role: string;
  contact: string;
  stage: (typeof stages)[number];
  draft: string;
  note: string;
  next: string | null;
  disclosure: string;
  reviews?: Review[];
  consent_date?: string | null;
};
export type RecruitingState = {
  roles: Role[];
  contacts: Contact[];
  leads: Lead[];
};
export const newLead = (role: string, contact: string): Lead => ({
  role,
  contact,
  stage: "shortlist",
  draft: "",
  note: "",
  next: null,
  disclosure: "",
});
export { today };

export function recruiterExample(zh: boolean): RecruitingState {
  return {
    roles: [
      {
        id: "inference",
        title: zh ? "推理平台工程师" : "Inference platform engineer",
        client: "Orbit Grove",
        task: zh ? "推理降本" : "inference cost",
      },
    ],
    contacts: [
      {
        id: "lin",
        name: zh ? "林岑" : "Casey Lin",
        channel: zh ? "邮件" : "Email",
        evidence: [
          {
            source: zh
              ? "上次沟通摘要（虚构）"
              : "Conversation notes (fictional)",
            excerpt: zh
              ? "负责模型推理服务的动态批处理，降低了单次请求成本。"
              : "Led dynamic batching for model inference to reduce cost per request.",
            date: "2026-04-09",
          },
        ],
      },
    ],
    leads: [],
  };
}
const vocabulary = [
  ["推理", "inference"],
  ["降本", "降低成本", "成本", "cost"],
  ["动态批处理", "批处理", "batching"],
  ["机器学习", "machine learning"],
  ["后端", "backend"],
  ["出海", "international"],
  ["数据分析", "analytics"],
];
export function evidenceTerms(query: string) {
  const q = query.toLowerCase().trim();
  const words = q.split(/[\s,，、/；;]+/).filter(Boolean);
  for (const group of vocabulary)
    if (group.some((term) => q.includes(term))) words.push(...group);
  return [...new Set(words)];
}
export function matchingEvidence(contact: Contact, terms: string[]) {
  return contact.evidence.filter((e) => {
    const excerpt = evidenceBody(e.excerpt).toLowerCase();
    return terms.some((term) =>
      /^[a-z0-9+# .-]+$/i.test(term)
        ? mentionsTerm(excerpt, term)
        : excerpt.includes(term.toLowerCase()),
    );
  });
}
export function outreach(role: Role, contact: Contact, zh: boolean) {
  const evidence =
    matchingEvidence(contact, evidenceTerms(role.task))[0] ||
    contact.evidence[0];
  return prepareReview(role, contact, evidence, zh).draft;
}

// A quoted field can contain commas, escaped quotes and multiple lines.
export function readContactsCsv(text: string): Contact[] {
  const rows: string[][] = [];
  let row: string[] = [],
    field = "",
    quoted = false,
    closed = false;
  const endField = () => {
    row.push(field.trim());
    field = "";
    closed = false;
  };
  const endRow = () => {
    endField();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  };
  const csv = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (quoted) {
      if (c !== '"') {
        field += c;
        continue;
      }
      if (csv[i + 1] === '"') {
        field += '"';
        i++;
        continue;
      }
      quoted = false;
      closed = true;
      continue;
    }
    if (c === ",") endField();
    else if (c === "\n") endRow();
    else if (c === '"' && !field && !closed) quoted = true;
    else if (c === '"' || (closed && c.trim())) throw Error("CSV");
    else field += c;
  }
  if (quoted) throw Error("CSV");
  endRow();
  const aliases: Record<string, string> = {
    姓名: "name",
    当前所在地: "location",
    所在地: "location",
    联系方式: "channel",
    来源: "source",
    依据: "excerpt",
    日期: "date",
  };
  const header = (rows.shift() || []).map((v) => aliases[v] || v.toLowerCase());
  if (
    !header.includes("name") ||
    new Set(header).size !== header.length ||
    !rows.length
  )
    throw Error("CSV");
  return rows.map((cols) => {
    if (cols.length !== header.length) throw Error("CSV");
    const value = Object.fromEntries(header.map((k, i) => [k, cols[i]]));
    if (
      !value.name ||
      (value.excerpt && !value.source) ||
      (value.date && !/^\d{4}-\d{2}-\d{2}$/.test(value.date))
    )
      throw Error("CSV");
    return {
      id: crypto.randomUUID(),
      name: value.name,
      channel: value.channel || "",
      ...(value.location ? {location:value.location} : {}),
      evidence: value.source
        ? [
            {
              source: value.source,
              excerpt: value.excerpt || "",
              date: value.date || null,
            },
          ]
        : [],
    };
  });
}

export function linkedInProfile(input: string) {
  try {
    const u = new URL(input.trim());
    const profile = /^\/in\/([^/]+)\/?$/.exec(u.pathname);
    return u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      /(^|\.)linkedin\.com$/i.test(u.hostname) &&
      profile
      ? "https://www.linkedin.com/in/" + profile[1].toLowerCase()
      : "";
  } catch {
    return "";
  }
}

export function roleKeywords(role: Role) {
  const clean = (role.title + " " + role.task).replace(/https?:\/\/\S+/gi, "");
  const terms =
    clean.match(
      /\b(?:kv cache|distributed systems|communication overlap|load balancing|disaggregated prefill|machine learning|data warehouse|data analysis)\b|[A-Za-z][A-Za-z0-9+#.-]{1,}/gi,
    ) || [];
  return [...new Set(terms.map((w) => w.replace(/[.-]+$/, "")))]
    .filter((w) => !/^(and|with|the|for|role|from|JD|using|ai|infra)$/i.test(w))
    .slice(0, 14);
}

// Neither the submitter's login nor the recruiter's open questions are proof.
function evidenceBody(text: string) {
  return text
    .replace(/^(?:Co-author|论文署名|PR author|PR 提交人) · [^·\n]+ · /, "")
    .split(/\n(?:顾问核对：|Recruiter note:)/)[0];
}

function mentionsTerm(text: string, term: string) {
  const normalized = (s: string) =>
    " " +
    s
      .toLowerCase()
      .replace(/[^a-z0-9+#]+/g, " ")
      .trim() +
    " ";
  const aliases: Record<string, string[]> = {
    "kv cache": ["kvcache"],
    "disaggregated prefill": [
      "prefill decode disaggregation",
      "pd disaggregation",
    ],
    kubernetes: ["k8s"],
  };
  const words = normalized(text);
  const extra = aliases[term.toLowerCase()];
  return [term, ...(Array.isArray(extra) ? extra : [])].some(
    (k) => normalized(k).length > 2 && words.includes(normalized(k)),
  );
}

export function nextReviewDay() {
  const day = new Date();
  do {
    day.setDate(day.getDate() + 1);
  } while ([0, 6].includes(day.getDay()));
  return [
    day.getFullYear(),
    String(day.getMonth() + 1).padStart(2, "0"),
    String(day.getDate()).padStart(2, "0"),
  ].join("-");
}

export function prepareReview(
  role: Role,
  contact: Contact,
  evidence: Evidence | undefined,
  zh: boolean,
  demo = false,
) {
  const text = evidence?.excerpt || "";
  const firstLine = text.split("\n")[0];
  const title = firstLine.replace(
    /^(?:Co-author|论文署名|PR author|PR 提交人) · [^·\n]+ · /,
    "",
  );
  const topic = title.slice(0, 180);
  const paper =
    (demo && /^(Co-author|论文署名) · /.test(firstLine)) ||
    /^https:\/\/(?:doi\.org\/10\.|arxiv\.org\/abs\/)/.test(
      evidence?.source || "",
    );
  const pr =
    (demo && /^(PR author|PR 提交人) · /.test(firstLine)) ||
    /^https:\/\/github\.com\/[^/]+\/[^/]+\/pull\/\d+/.test(
      evidence?.source || "",
    );
  const terms = roleKeywords(role);
  const sourceText = evidenceBody(text);
  const matched = terms.filter((k) => mentionsTerm(sourceText, k));
  const missing = terms.filter((k) => !matched.includes(k));
  const subject = paper
    ? zh
      ? "你参与署名的论文"
      : "your co-authored paper"
    : pr
      ? zh
        ? "你提交的改动"
        : "your pull request"
      : zh
        ? "这段经历"
        : "this work";
  const draft = zh
    ? `${contact.name}，你好！${topic ? "我看到" + subject + "《" + topic + "》。" : ""}有一个「${role.title}」岗位，你愿意先看看职位说明吗？`
    : `Hi ${contact.name}, ${topic ? "I came across " + subject + " “" + topic + "”. " : ""}Would you be open to taking a look at a ${role.title} role?`;
  const verify = paper
    ? zh
      ? "核对论文中的个人分工、是否负责实现及上线。"
      : "Confirm individual contribution, implementation and production ownership."
    : pr
      ? zh
        ? "核对改动在实际负载下的影响、基线及适用硬件。"
        : "Check production impact, baseline and target hardware."
      : zh
        ? "核实资料中的个人职责与可复现结果。"
        : "Verify individual ownership and reproducible results.";
  const note = [
    topic && (zh ? "依据：" : "Evidence: ") + topic,
    matched.length &&
      (zh ? "与岗位重合的关键词：" : "Shared terms: ") + matched.join(", "),
    missing.length &&
      (zh ? "摘录中未找到，需核实：" : "Not found in this excerpt. Verify: ") +
        missing.slice(0, 5).join(", "),
    verify,
    zh
      ? "内部复核地点及联系意愿；经审阅后再决定是否联系。"
      : "Review location and interest before deciding whether to reach out.",
  ]
    .filter(Boolean)
    .join("\n");
  return { draft, note, next: nextReviewDay() };
}

// Scope the comparison to a single client brief. Never match names or a shared paper.
export function profileKey(value: string) {
  const v = value.trim();
  const li = linkedInProfile(v);
  if (li) return li;
  const gh =
    /^(?:https:\/\/github\.com\/|@)([a-z0-9][a-z0-9-]{0,38})\/?(?:[?#].*)?$/i.exec(
      v,
    );
  return gh ? "https://github.com/" + gh[1].toLowerCase() : "";
}
export function baselineKeys(text = "") {
  return new Set(text.split(/\r?\n/).map(profileKey).filter(Boolean));
}
export function identities(c: Contact) {
  const keys = new Set(
    [c.channel, ...c.evidence.map((e) => e.source)]
      .map((v) => (v.startsWith("@") ? "" : profileKey(v)))
      .filter(Boolean),
  );
  for (const e of c.evidence) {
    if (
      !/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+\/?$/i.test(e.source)
    )
      continue;
    const account = /^(?:PR author|PR 提交人) · ([a-z0-9-]+) · /i.exec(
      e.excerpt,
    )?.[1];
    if (account && profileKey("@" + account))
      keys.add(profileKey("@" + account));
  }
  return [...keys];
}
export function origin(keys: string[], baseline: Set<string>) {
  if (!baseline.size) return "none";
  if (keys.some((k) => baseline.has(k))) return "known";
  const sites = new Set([...baseline].map((k) => new URL(k).hostname));
  return keys.some((k) => sites.has(new URL(k).hostname))
    ? "unlisted"
    : "unknown";
}
export function criteria(role: Role, defaults: string[]) {
  const terms = role.criteria?.trim()
    ? role.criteria.split(/[,，、;；\n]+/)
    : defaults;
  const distinct = new Map<string, string>();
  for (const term of terms) {
    const v = term.trim().slice(0, 60);
    if (v) distinct.set(v.toLowerCase(), v);
  }
  return [...distinct.values()].slice(0, 8);
}
export function coverage(c: Contact, focus: string[]) {
  const hits = focus.filter((term) =>
    mentionsEvidence(
      c.evidence.map((e) => e.excerpt),
      term,
    ),
  );
  return { hits, missing: focus.filter((term) => !hits.includes(term)) };
}
export function due(l: Lead, date = today()) {
  return Boolean(
    l.next && l.next <= date && l.stage !== "placed" && l.stage !== "closed",
  );
}

export function mentionsEvidence(texts: string[], term: string) {
  // Do not split “KV cache” or “machine learning” into unrelated words.
  const aliases = vocabulary.find((group) =>
    group.includes(term.toLowerCase()),
  ) || [term];
  return texts.some((raw) => {
    const text = evidenceBody(raw).toLowerCase();
    return aliases.some((key) =>
      /^[a-z0-9+# .-]+$/i.test(key)
        ? mentionsTerm(text, key)
        : text.includes(key.toLowerCase()),
    );
  });
}
