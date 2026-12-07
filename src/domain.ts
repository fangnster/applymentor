import { mainlandCities, isGoLanguage } from "./vocabulary.js";
export const blank = () => ({
  profile: {
    name: "",
    email: "",
    location: "",
    resume: "",
    tracks: "",
    visa: "unknown",
    confirmed: false,
  },
  jobs: [] as any[],
  evidence: [] as any[],
  portals: [] as any[],
  tasks: [] as any[],
  companies: [] as string[],
});
export function seed(n = 0): any {
  if (n === 4) {
    const s = seed(0);
    const project =
      "为虚构预约系统实现 Go API 接口，用 PostgreSQL 唯一约束处理并发重试。写了两个请求同时预订同一时段的集成测试。";
    return {
      ...s,
      demoIndex: 4,
      profile: {
        ...s.profile,
        name: "陈屿",
        location: "深圳",
        tracks: "Go 后端开发 · 跨境远程",
        resume: "后端开发工程师 · Go / PostgreSQL",
        visa: "unknown",
      },
      evidence: [
        { text: project, source: "虚构项目 · 预约服务", confirmed: true },
      ],
      jobs: [
        {
          ...s.jobs[0],
          title: "Backend Engineer · Go",
          location: "Worldwide remote",
          jd: "Required: APIs, Go and PostgreSQL. Design a booking endpoint that handles retries safely. Explain your trade-offs in English. Preferred: Kubernetes. Confirm hiring arrangements and overlap hours with the team.",
          eligibility: "",
        },
        {
          ...s.jobs[1],
          title: "Backend Developer · Golang",
          jd: "Required: Go and PostgreSQL. Must be based in the US.",
        },
        {
          ...s.jobs[2],
          company: "云汀软件",
          title: "Go 后端开发工程师",
          location: "深圳 · 混合办公",
          jd: "必备：Go、SQL、接口测试。负责跨境订单服务，需能用英文写故障复盘。加分：Redis。",
        },
        {
          id: "dev-intern",
          title: "后端开发实习生",
          location: "上海",
          company: "星岸科技",
          jd: "使用 Go 编写测试。",
          status: "New",
          events: [],
        },
      ],
    };
  }
  if (n === 3)
    return {
      ...blank(),
      demoIndex: 3,
      profile: {
        name: "林晓",
        location: "杭州",
        email: "lin@example.invalid",
        tracks: "电商运营",
        visa: "unknown",
        confirmed: true,
        resume:
          "工作经历\n青屿生活（虚构）    电商运营专员    2024.07 至 2026.06\n负责家居类目 60 款商品的活动、库存核对和售后分析。\n\n教育背景\n海川学院（虚构）    电子商务本科    2020.09 至 2024.06",
      },
      evidence: [
        {
          text: "用 Excel 整理 240 条售后记录，发现买家混淆内外尺寸，与设计同事改版商品详情页。改版前后各四周，尺寸相关退货占比从 4.8% 降至 3.1%。同期有促销，另按渠道核对。",
          source: "退货复盘（虚构）",
          confirmed: true,
        },
        {
          text: "用 SQL 核对三个渠道的订单，统一对账表字段，把每周整理时间从两小时缩短至四十分钟。",
          source: "周报（虚构）",
          confirmed: true,
        },
      ],
      jobs: [
        {
          id: "demo0",
          company: "白榆家居",
          title: "电商运营专员",
          location: "杭州",
          jd: "必备：熟练使用 Excel 分析订单和退货原因。\n负责活动复盘，协同客服优化商品详情页。\n加分：能用 SQL 独立核对数据。",
          status: "Saved",
          includeOriginal: true,
        },
        {
          id: "cn-data",
          company: "溪桥零售",
          title: "零售数据分析师",
          location: "上海",
          jd: "要求熟悉 SQL 和 Python，能独立分析会员复购情况。",
          status: "New",
        },
        {
          id: "cn-intern",
          company: "松野文创",
          title: "内容运营实习生",
          location: "杭州",
          jd: "面向在校生，每周到岗三天。请附一份内容策划作品。",
          status: "New",
        },
      ].map((j) => ({ ...j, verified: true, events: [] })),
    };
  const [name, location, role, skill, project] = [
    [
      "Alex Rowan",
      "Toronto, Canada",
      "Backend Engineer",
      "Python, PostgreSQL, APIs",
      "Built a reservation service with transaction-safe seat allocation and retry tests.",
    ],
    [
      "Sam Vale",
      "Lisbon, Portugal",
      "Frontend Engineer",
      "React, TypeScript, accessibility",
      "Built a keyboard-accessible transit map and tested focus order.",
    ],
    [
      "Mika Reed",
      "Osaka, Japan",
      "Data Engineer",
      "SQL, Python, analytics",
      "Built a batch pipeline that reconciles fictional inventory events.",
    ],
  ][n];
  const rows = [
    [
      "Orbit Grove",
      role,
      "Worldwide remote",
      skill + ", Docker",
      "Saved",
      "yes",
    ],
    [
      "Fern Atlas",
      "Platform Engineer",
      "Remote · US only",
      "Python, Kubernetes",
      "New",
      "",
    ],
    [
      "Emberline Studio",
      "Product Engineer",
      "Remote",
      "TypeScript, React",
      "New",
      "",
    ],
    ["Blue Finch Lab", role, "Worldwide remote", skill, "Interview", "yes"],
    ["Plum Signal", role, "Worldwide remote", skill, "Applied", "yes"],
  ];
  const profile = {
    name,
    location,
    email: "candidate@example.invalid",
    tracks: role,
    visa: "no",
    resume: role + " · Independent software projects",
    confirmed: true,
  };
  return {
    ...blank(),
    demoIndex: n,
    profile,
    evidence: [
      {
        text: project + " Stack: " + skill + ".",
        source: "Fictional project notebook",
        confirmed: true,
      },
    ],
    jobs: rows.map(
      ([company, title, location, jd, status, eligibility], i) => ({
        id: "demo" + i,
        company,
        title,
        location,
        jd:
          "Join our small product team. Build reliable software, document decisions and collaborate across time zones. Skills: " +
          jd +
          ".",
        status,
        eligibility,
        verified: true,
        events: [],
        ...(i === 3
          ? {
              when: new Date(Date.now() + 86400000).toISOString(),
              submitted: project,
            }
          : i === 4
            ? { submitted: project }
            : {}),
      }),
    ),
  };
}
const skills = [
  "RAG",
  "CUDA",
  "PyTorch",
  "vLLM",
  "Tableau",
  "Power BI",
  "A/B testing",
  "fine-tuning",
  "pretraining",
  "distributed training",
  "AI agents",
  "Excel",
  "Power Query",
  "Python",
  "PostgreSQL",
  "APIs",
  "Docker",
  "Kubernetes",
  "TypeScript",
  "React",
  "accessibility",
  "SQL",
  "analytics",
  "Rust",
  "JavaScript",
  "Java",
  "Go",
  "AWS",
  "Redis",
  "Kafka",
  "Node.js",
  "GraphQL",
  "LLM",
  "testing",
  "Linux",
  "Terraform",
  "Spark",
  "C++",
  "C#",
  "Vue",
  "Next.js",
  "Angular",
  "Swift",
  "Kotlin",
  "Azure",
  "GCP",
  "MySQL",
  "MongoDB",
  "blockchain",
  "smart contracts",
  "Web3",
  "design systems",
  "Figma",
  "Solidity",
  "CI/CD",
  "machine learning",
  "security",
];
function has(s: string, k: string) {
  return new RegExp(
    "(^|[^a-z0-9])" +
      k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
      "(?=$|[^a-z0-9])",
    "i",
  ).test(s);
}
type Priority = "required" | "preferred" | "other";
const aliases: Record<string, string[]> = {
  RAG: ["检索增强生成", "retrieval augmented generation"],
  "A/B testing": ["A/B 测试"],
  "fine-tuning": ["微调", "fine tuning"],
  pretraining: ["预训练"],
  "distributed training": ["分布式训练"],
  "AI agents": ["智能体", "AI agent"],
  Vue: ["Vue.js", "VueJS"],
  "Next.js": ["NextJS"],
  GCP: ["Google Cloud", "Google Cloud Platform"],
  blockchain: ["区块链"],
  "smart contracts": ["smart contract", "智能合约"],
  "design systems": ["design system", "设计系统"],
  PostgreSQL: ["Postgres"],
  APIs: ["API", "RESTful APIs", "REST API"],
  Kubernetes: ["K8s"],
  TypeScript: ["TS"],
  React: ["ReactJS", "React.js"],
  JavaScript: ["JS"],
  Go: ["Golang"],
  "Node.js": ["NodeJS", "Node JS"],
  accessibility: ["a11y"],
  LLM: ["LLMs", "large language models", "大语言模型", "大模型"],
  "machine learning": ["ML", "机器学习"],
  AWS: ["Amazon Web Services"],
  "CI/CD": ["CI CD"],
};
const names = new Map(
  skills.flatMap((k) =>
    [k, ...(aliases[k] || [])].map((a) => [a.toLowerCase(), k] as const),
  ),
);
const token = new RegExp(
  "(?<![a-z0-9_])(?:" +
    [...names.keys()]
      .sort((a, b) => b.length - a.length)
      .map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join("|") +
    ")(?![a-z0-9_])",
  "gi",
);
const preferred =
  /\b(?:preferred|optional|bonus|desirable|nice[- ]to[- ]haves?|a plus|ideally|an advantage)\b|加分|优先|可选/i;
const required =
  /\b(?:required|requirements?|must(?:[- ]haves?)?|mandatory|essential|minimum qualifications?|basic qualifications?|you need)\b|必备|必须|要求|硬性/i;
const priorityOf = (line: string): Priority =>
  preferred.test(line)
    ? "preferred"
    : required.test(line)
      ? "required"
      : "other";
type Requirement = { priority: Priority; terms: string[] };
function requirements(text: string) {
  const groups = new Map<string, Requirement>();
  let section: Priority = "other";
  for (const raw of text
    .normalize("NFKC")
    .split(
      /\r?\n|[;。!?]|\.(?=\s|$)|,\s*(?=(?:but |however )?(?:preferred|optional|required|bonus|nice to have|must have|加分|优先|必备)\s*:)|\bbut\b|但(?:是)?/i,
    )) {
    const line = raw.trim().replace(/^[#*•\s-]+/, "");
    if (!line) continue;
    const heading = line.split(":")[0];
    if (line.includes(":") && priorityOf(heading) !== "other")
      section = priorityOf(heading);
    else if (
      /^(?:responsibilities|about (?:us|you)|benefits|our stack|what you.ll do|岗位职责|福利)\s*:?$/i.test(
        line,
      )
    )
      section = "other";
    const matches = [...line.matchAll(token)];
    if (!matches.length && priorityOf(line) !== "other" && line.length < 60)
      section = priorityOf(line);
    // A trailing qualifier can apply to an entire list ("Java and Rust are not required").
    const denied = new Set<number>();
    for (let i = matches.length - 1; i >= 0; i--) {
      const m = matches[i],
        next = matches[i + 1];
      const tail = line.slice(m.index + m[0].length, next?.index);
      if (
        /^\s*(?:(?:experience|knowledge|skills?|is|are|was)\s+)*(?:not (?:required|needed|necessary|used)|isn.t required|(?:均|都)?(?:无需|非必需|不要求))/i.test(
          tail,
        ) ||
        (denied.has(i + 1) &&
          /^\s*,?\s*(?:or|and|和|或|、|\/)?\s*$/i.test(tail))
      )
        denied.add(i);
    }
    let last: Requirement | undefined;
    let negated = false;
    const whole = priorityOf(line);
    const mixed = preferred.test(line) && required.test(line);
    const parsed: Requirement[] = [];
    for (const [i, m] of matches.entries()) {
      const term = names.get(m[0].toLowerCase())!;
      const before = line.slice(0, m.index),
        after = line.slice(m.index + m[0].length);
      const bridge = i
        ? line.slice(matches[i - 1].index + matches[i - 1][0].length, m.index)
        : before;
      if (
        (/^go$/i.test(m[0]) && !isGoLanguage(m[0], before, after)) ||
        (term === "React" &&
          /^\s+(?:to|quickly|promptly|appropriately|swiftly)\b/i.test(after))
      )
        continue;
      const context = before.split(/[,，]|\band\b/i).at(-1)!;
      negated =
        (negated && /^\s*(?:or|and|或|、|\/)\s*$/i.test(bridge)) ||
        /(?:\b(?:no|without|lack(?:ing)?|never (?:used|worked with)|do not (?:use|require)|not (?:using|required to know|familiar with))\s+(?:(?:prior|professional|experience|knowledge|of|in|with|using|any|need|for)\s+)*|无需|不要求|没有|未使用)\s*$/i.test(
          context,
        ) ||
        denied.has(i) ||
        /^(?:no|without)\b.*\b(?:required|needed|necessary)$/i.test(line);
      if (negated) {
        last = undefined;
        continue;
      }
      const clause = context + m[0] + after.split(/[,，]|\band\b/i)[0];
      const local = priorityOf(clause);
      const priority =
        local !== "other"
          ? local
          : !mixed && whole !== "other"
            ? whole
            : section;
      if (
        last &&
        (/^\s*(?:or|\/|或(?:者)?)\s*$/i.test(bridge) ||
          (/^\s*,\s*(?:or\s*)?$/i.test(bridge) &&
            (/,\s*or\s+/i.test(line) || /one of|任选/i.test(line))))
      ) {
        if (!last.terms.includes(term)) last.terms.push(term);
      } else {
        last = { priority, terms: [term] };
        parsed.push(last);
      }
    }
    for (const item of parsed) {
      const key = item.terms.slice().sort().join("/");
      const prev = groups.get(key);
      const weight = { required: 2, preferred: 1, other: 0 };
      if (!prev || weight[item.priority] > weight[prev.priority])
        groups.set(key, item);
    }
  }
  return [...groups.values()];
}
export function prepareEvidence(s: any) {
  const sources = new Map<string, Set<string>>();
  function add(text: string, label: string) {
    for (const { terms } of requirements(text || ""))
      for (const term of terms) {
        if (!sources.has(term)) sources.set(term, new Set());
        sources.get(term)!.add(label);
      }
  }
  if (s.profile.confirmed) add(s.profile.resume, "Résumé");
  s.evidence.forEach((e: any, i: number) => {
    if (e.confirmed) add(e.text, e.source?.trim() || "Evidence " + (i + 1));
  });
  return sources;
}
export function proofMap(j: any, s: any, sources = prepareEvidence(s)) {
  return requirements(j.jd || "").flatMap(({ terms, priority }) =>
    terms.map((term) => ({
      term,
      priority,
      group: terms.join(" / "),
      sources: [...(sources.get(term) || [])],
    })),
  );
}
export function evaluate(j: any, s: any, prepared = prepareEvidence(s)) {
  const p = s.profile,
    txt = [j.location, j.jd].join(" ");
  const map = proofMap(j, s, prepared);
  const hits = [
    ...new Set(map.filter((m) => m.sources.length).map((m) => m.term)),
  ];
  const covered = new Set(
    map.filter((m) => m.sources.length).map((m) => m.group),
  );
  const missing = (priority: Priority) => [
    ...new Set(
      map
        .filter((m) => m.priority === priority && !covered.has(m.group))
        .map((m) => m.group),
    ),
  ];
  const requiredGaps = missing("required"),
    preferredGaps = missing("preferred"),
    otherGaps = missing("other"),
    gaps = [...requiredGaps, ...preferredGaps, ...otherGaps];
  const region = geography(txt, p.location, p.preferences),
    us = region.restriction === "US";
  const noSponsor =
    /\b(?:no (?:employment |work |visa )*sponsorship(?!(?: is)? (?:required|needed))\b|(?:cannot|can.t|unable to|will not|do not|does not) (?:provide |offer )?(?:visa )?sponsor|(?:visa )?sponsorship (?:is )?(?:unavailable|not (?:available|provided|offered|supported))|without (?:visa )?sponsorship)|不(?:提供|支持)签证/i.test(
      txt,
    );
  const blockers = [
    j.closed && "closed",
    expired(j.closingDate) && "expired",
    j.eligibility === "no" && "ineligible",
    region.conflict && "location_conflict",
    noSponsor && p.visa === "yes" && "visa_conflict",
  ].filter(Boolean) as string[];
  const unknown = [
    region.unclear && "location_unknown",
    !j.closed && !j.verified && "posting_unknown",
    !["yes", "no"].includes(j.eligibility) && "eligibility_unknown",
    noSponsor && !["yes", "no"].includes(p.visa) && "visa_unknown",
    !map.length && "skills_unknown",
  ].filter(Boolean) as string[];
  const reasons = [
    ...blockers,
    ...unknown,
    ...[
      requiredGaps.length && "required_gap",
      map.length && !hits.length && "no_evidence",
      preferredGaps.length && "preferred_gap",
      otherGaps.length && "other_gap",
    ].filter(Boolean),
  ] as string[];
  const grade = blockers.length
    ? "E"
    : unknown.length
      ? "C"
      : requiredGaps.length || !hits.length || otherGaps.length > hits.length
        ? "D"
        : otherGaps.length || map.every((m) => m.priority === "preferred")
          ? "B"
          : "A";
  return {
    grade,
    hits,
    gaps,
    requiredGaps,
    preferredGaps,
    otherGaps,
    reasons,
    us,
    region,
  };
}
export function pack(j: any, s: any, kind = "Resume") {
  const p = s.profile,
    ev = s.evidence.filter((e) => e.confirmed).map((e) => e.text),
    hits = evaluate(j, s).hits;
  const score = (x: string) => hits.filter((k) => has(x, k)).length;
  ev.sort((a, b) => score(b) - score(a));
  const body = [p.confirmed ? p.resume : "", ...ev]
    .filter(Boolean)
    .join("\n\n");
  if (kind === "Letter")
    return (
      "Dear " +
      j.company +
      " hiring team,\n\nI am applying for " +
      j.title +
      ". Here is relevant work I can discuss:\n\n" +
      (ev[0] || body) +
      "\n\nI would welcome a conversation about your team’s priorities.\n\n" +
      p.name
    );
  if (kind === "Answers")
    return (
      "Why this role?\n[Add a specific reason for joining " +
      j.company +
      ".]\n\nRelevant experience\n" +
      body +
      "\n\nWork authorization and availability\n[Confirm for this role.]"
    );
  return [
    p.name,
    p.email,
    p.location,
    j.title,
    ...ev,
    p.confirmed ? p.resume : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

const norm = (x: any) =>
  String(x ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
function identity(j: any) {
  const platform = norm(j.platform || j.source),
    id = String(j.requisitionId ?? "").trim();
  return platform && id ? JSON.stringify([platform, id]) : "";
}
export function samePosting(a: any, b: any) {
  const x = identity(a),
    y = identity(b);
  if (x && y) return x === y;
  if (
    a.requisitionId &&
    b.requisitionId &&
    String(a.requisitionId) !== String(b.requisitionId)
  )
    return false;
  if (a.id && a.id === b.id && !a.url && !b.url)
    return (
      norm(a.company) === norm(b.company) && norm(a.title) === norm(b.title)
    );
  if (
    !b.url ||
    !/^https?:\/\//i.test(b.url) ||
    ![a.url, ...(a.links || [])].some(
      (url) => url && canonicalUrl(url) === canonicalUrl(b.url),
    )
  )
    return false;
  if (!["company", "title"].every((k) => norm(a[k]) === norm(b[k])))
    return false;
  // A board landing page can host several postings with identical titles.
  let url: URL;
  try {
    url = new URL(canonicalUrl(b.url));
  } catch {
    return false;
  }
  const dedicated =
    /\/(?:jobs?|positions?|openings?|vacancies|careers)\/[^/]+/i.test(
      url.pathname,
    ) ||
    /[?&](?:id|job_?id|gh_jid|requisitionId)=.+/i.test(url.search) ||
    /\d{4,}/.test(url.pathname);
  return (
    dedicated ||
    (norm(a.location) === norm(b.location) && norm(a.jd) === norm(b.jd))
  );
}
const postingKeys = [
  "title",
  "company",
  "location",
  "jd",
  "closingDate",
  "sourceStatus",
  "closed",
];
export function merge(old: any[], incoming: any[]) {
  const out = [...old];
  for (const item of incoming) {
    const exact =
      identity(item) && out.filter((j) => identity(j) === identity(item));
    const matches = exact?.length
      ? exact
      : out.filter((j) => samePosting(j, item));
    const j = matches.length === 1 ? matches[0] : null;
    const links = [
      ...new Set(
        [j?.url, ...(j?.links || []), item.url, ...(item.links || [])].filter(
          Boolean,
        ),
      ),
    ];
    const sources = [
      ...new Set(
        [
          j?.sourceUrl,
          ...(j?.sources || []),
          item.sourceUrl,
          ...(item.sources || []),
        ].filter(Boolean),
      ),
    ];
    const metadata = {
      ...(links.length && (!j || j.links || links.length > 1 || !j.url)
        ? { links }
        : {}),
      ...(sources.length &&
      (!j || j.sources || sources.length > 1 || !j.sourceUrl)
        ? { sources }
        : {}),
    };
    if (!j) {
      const id =
        item.id && !out.some((x) => x.id === item.id)
          ? item.id
          : crypto.randomUUID();
      out.push({ status: "New", events: [], ...item, id, ...metadata });
      continue;
    }
    const updated = { ...j, ...metadata };
    for (const k of ["platform", "requisitionId", "sourceUrl", "url"])
      if (!updated[k] && item[k]) updated[k] = item[k];
    for (const k of postingKeys)
      if (
        item[k] != null &&
        (item[k] !== "" || k === "sourceStatus" || k === "closingDate")
      )
        updated[k] = item[k];
    const changed = postingKeys.some(
      (k) =>
        (updated[k] ?? (k === "closed" ? false : "")) !==
        (j[k] ?? (k === "closed" ? false : "")),
    );
    if (changed) {
      updated.history = [
        ...(j.history || []),
        {
          ...Object.fromEntries(
            [
              ...postingKeys,
              "url",
              "sourceUrl",
              "links",
              "sources",
              "platform",
              "requisitionId",
            ]
              .filter((k) => j[k] != null)
              .map((k) => [k, j[k]]),
          ),
          at: new Date().toISOString(),
        },
      ];
      if (updated.decision) updated.decision = "verify";
      updated.verified = false;
      updated.eligibility = "";
      if (j.aiSuggestions)
        updated.aiSuggestions = j.aiSuggestions.map((x: any) => ({
          ...x,
          stale: true,
        }));
    }
    if (JSON.stringify(updated) !== JSON.stringify(j))
      out[out.indexOf(j)] = updated;
  }
  return out;
}
export function ics(
  title: string,
  when: string,
  minutes = 45,
  id: string = crypto.randomUUID(),
) {
  if (!validInstant(when) || !Number.isFinite(minutes) || minutes <= 0)
    throw new RangeError("Invalid interview time");
  const date = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ApplyMentor//EN",
    "BEGIN:VEVENT",
    "UID:" + id.replace(/[^a-z0-9-]/gi, "") + "@applytrellis.invalid",
    "DTSTAMP:" + date(new Date()),
    "DTSTART:" + date(new Date(when)),
    "DTEND:" + date(new Date(+new Date(when) + minutes * 60000)),
    "SUMMARY:" + title.replace(/[\\;,]/g, "\\$&").replace(/\r?\n|\r/g, "\\n"),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
export function nextAction(j: any, now = Date.now()) {
  if (["Archived", "Rejected", "Withdrawn", "Accepted"].includes(j.status))
    return null;
  if (j.status === "Uncertain") return "verify";
  const times = j.interviews?.map((x: any) => x.start) ?? [j.when];
  if (
    times.some(
      (v: string) =>
        validInstant(v) &&
        Date.parse(v) > now &&
        Date.parse(v) <= now + 86400000,
    )
  )
    return "interview";
  if (j.followPaused) return null;
  if (j.followAt) return Date.parse(j.followAt) <= now ? "follow" : null;
  if (
    j.status === "Applied" &&
    j.submittedAt &&
    !j.followPaused &&
    Date.parse(j.submittedAt) + 604800000 <= now
  )
    return "follow";
  return null;
}

export function validInstant(value: string) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d\d-\d\d[T ](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,6})?)?(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/.test(
      value,
    ) ||
    value.startsWith("0000")
  )
    return false;
  const day = value.slice(0, 10),
    d = new Date(day + "T00:00Z");
  return (
    Number.isFinite(+d) &&
    d.toISOString().slice(0, 10) === day &&
    Number.isFinite(Date.parse(value.replace(" ", "T")))
  );
}
function expired(value: string) {
  if (!value) return false;
  const stamp = value.length === 10 ? value + "T23:59:59.999Z" : value;
  return validInstant(stamp) && Date.parse(stamp) < Date.now();
}
export function extractTime(text: string) {
  const matches = text.match(
    /\b\d{4}-\d\d-\d\d[T ]\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)\b/g,
  );
  if (matches?.length !== 1 || !validInstant(matches[0])) return null;
  return new Date(matches[0].replace(" ", "T")).toISOString();
}
export function canonicalUrl(raw: string) {
  try {
    const url = new URL(raw);
    for (const k of [...url.searchParams.keys()])
      if (/^utm_|^(gh_src|referrer|trackingId)$/i.test(k))
        url.searchParams.delete(k);
    url.searchParams.sort();
    if (/^#(?:apply|description|overview|top)$/i.test(url.hash)) url.hash = "";
    return url.origin + url.pathname.replace(/\/$/, "") + url.search + url.hash;
  } catch {
    return raw;
  }
}
export function resumeImport(p: any, text: string) {
  const lines = text.trim().split(/\r?\n/),
    known = new Set(p.resume.split("\n").map((x) => x.trim().toLowerCase()));
  const extra = lines
    .filter((x) => !x.trim() || !known.has(x.trim().toLowerCase()))
    .join("\n")
    .trim();
  const first = lines[0].trim();
  return {
    ...p,
    name: p.name || (/^[\p{L} .'-]{2,50}$/u.test(first) ? first : ""),
    email: p.email || text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i)?.[0] || "",
    resume: [p.resume, extra].filter(Boolean).join("\n\n"),
    confirmed: false,
  };
}
const countries = [
  ["US", "USA", "United States", "美国"],
  ["Canada", "加拿大"],
  ["UK", "United Kingdom", "Britain", "英国"],
  ["Germany", "德国"],
  ["Japan", "日本"],
  ["China", "中国"],
  ["Singapore", "新加坡"],
  ["Australia", "澳大利亚"],
  ["France", "法国"],
  ["India", "印度"],
  ["Portugal", "葡萄牙"],
  ["Spain", "西班牙"],
  ["Netherlands", "荷兰"],
  ["Brazil", "巴西"],
];

const eu =
  "Austria Belgium Bulgaria Croatia Cyprus Czechia Denmark Estonia Finland France Germany Greece Hungary Ireland Italy Latvia Lithuania Luxembourg Malta Netherlands Poland Portugal Romania Slovakia Slovenia Spain Sweden".split(
    " ",
  );
const europe = [
  ...eu,
  "UK",
  "Norway",
  "Switzerland",
  "Iceland",
  "Ukraine",
  "Serbia",
  "Albania",
  "Belarus",
  "Moldova",
  "Montenegro",
  "Liechtenstein",
];
const groups: Record<string, string[]> = {
  EU: eu,
  Europe: europe,
  "North America": ["US", "Canada", "Mexico"],
  "European Union": eu,
};
for (const name of [
  ...europe,
  "Mexico",
  "New Zealand",
  "South Korea",
  "Israel",
  "Argentina",
  "South Africa",
  "Taiwan",
  "Hong Kong",
  "Malaysia",
  "Indonesia",
  "Philippines",
  "Thailand",
  "Vietnam",
  "Russia",
])
  if (!countries.some((c) => c[0] === name)) countries.push([name]);
function geography(text: string, home: string, preferences = "") {
  const normalize = (v: string) =>
    v
      .replace(/\bU\.S\.(?:A\.)?/gi, "US")
      .replace(/欧盟/g, " EU ")
      .replace(/欧洲/g, " Europe ");
  // Infer only a reported residence, never work authorization or willingness to move.
  const residenceText = mainlandCities.some((city) => has(home, city))
    ? home + " China"
    : home;
  const residence = countries.filter((names) =>
    names.some((n) => has(normalize(residenceText), n)),
  );
  const restrictions: { name: string; exclude: boolean; allowed: string[] }[] =
    [];
  const input = normalize(text).replace(
    /\bnot (?:limited|restricted) to\b|不限于|不局限于/gi,
    " ",
  );
  for (const names of [...countries, ...Object.keys(groups).map((n) => [n])]) {
    for (const alias of names) {
      const term = /^[a-z]/i.test(alias) ? "\\b" + alias + "\\b" : alias;
      const exclude = new RegExp(
        "(?:excluding|except|outside|not (?:available|hiring) in|不含|不包括)\\s*(?:the )?" +
          term,
        "i",
      ).test(input);
      if (
        exclude ||
        new RegExp(
          term +
            "(?:[ -]+(?:residents? |candidates? |applicants? |based )?only\\b|[- ]based (?:candidates|applicants) only)|(?:must (?:reside|live|be based|be located|be residing) in|restricted to|limited to|only (?:available |hiring )?in|仅限)\\s*(?:the )?" +
            term,
          "i",
        ).test(input)
      ) {
        restrictions.push({
          name: names[0],
          exclude,
          allowed: groups[names[0]] || [names[0]],
        });
        break;
      }
    }
  }
  const mobility = [home, preferences, text]
    .join(" ")
    .replace(
      /\b(?:no|without) relocation(?: support)?|relocation (?:is )?(?:not available|not provided)|not (?:willing|open) to relocat(?:e|ion)/gi,
      "",
    );
  const relocation =
    /\b(?:willing|open) to relocat(?:e|ion)|relocation (?:is )?(?:available|provided|offered|support|possible|assistance)|can relocate|可搬迁|接受搬迁/i.test(
      mobility,
    );
  const alternatives =
    /\b(?:or|and)\s+(?:the )?(?:US|USA|Canada|UK|EU|Europe|Germany|France|Australia|Japan|China|India)\b/i.test(
      input,
    );
  const uncertain =
    restrictions.length > 1 ||
    residence.length !== 1 ||
    relocation ||
    alternatives;
  const r = restrictions[0];
  return {
    conflict:
      !!r && !uncertain && r.allowed.includes(residence[0][0]) === r.exclude,
    unclear: !!r && uncertain,
    restriction: restrictions
      .map((x) => (x.exclude ? "except " : "") + x.name)
      .join(", "),
  };
}
type Check = (value: any) => boolean;
const str: Check = (v) => typeof v === "string",
  bool: Check = (v) => typeof v === "boolean",
  count: Check = (v) => Number.isSafeInteger(v) && v >= 0;
const obj: Check = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const options =
  (names: string): Check =>
  (v) =>
    str(v) && names.split(" ").includes(v);
const list =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check);
const safeKey = (k: string) =>
  !["__proto__", "constructor", "prototype"].includes(k);
const mapping =
  (check: Check): Check =>
  (v) =>
    obj(v) && Object.keys(v).every((k) => safeKey(k) && check(v[k]));
function record(
  required: Record<string, Check>,
  optional: Record<string, Check> = {},
): Check {
  const checks = { ...required, ...optional };
  return (v) =>
    obj(v) &&
    Object.keys(required).every((k) => Object.hasOwn(v, k)) &&
    Object.keys(v).every((k) => Object.hasOwn(checks, k) && checks[k](v[k]));
}
const strings = (keys: string) =>
  Object.fromEntries(keys.split(" ").map((k) => [k, str]));
const unique = (rows: any[]) =>
  rows.every((x) => !!x.id.trim()) &&
  new Set(rows.map((x) => x.id)).size === rows.length;
const identified =
  (check: Check): Check =>
  (v) =>
    list(check)(v) && unique(v);
const zone: Check = (v) => {
  if (!str(v) || !/^[a-z][a-z0-9_+./-]*$/i.test(v)) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: v });
    return true;
  } catch {
    return false;
  }
};
const interview = record(
  { id: str, title: str, start: validInstant, end: validInstant, zone },
  { event: str, etag: str },
);
const kind = options("Resume Letter Answers"),
  stage = options(
    "New Saved Preparing Review Uncertain Applied Screen Assessment Interview Offer Accepted Rejected Withdrawn Archived",
  );
const evidence = record({ text: str, source: str, confirmed: bool });
const proof = record(
  { term: str, sources: list(str) },
  { priority: options("required preferred other"), group: str },
);
const documentVersion = record(
  { kind, text: str, at: validInstant },
  {
    evidence: list(evidence),
    requirements: list(proof),
    stale: bool,
    includeOriginal: bool,
  },
);
const attachment = record({
  name: str,
  sha256: (v) => str(v) && /^[0-9a-f]{64}$/i.test(v),
  size: count,
});
const suggestion = record(
  { id: str, text: str, category: str, at: validInstant, stale: bool },
  { fingerprint: str },
);
const mail = record(strings("id subject sender date category"), {
  ...strings("threadId messageId references replyTo"),
  confirmed: bool,
});
const posting = {
  ...strings("location url platform requisitionId sourceUrl sourceStatus"),
  closingDate: (v: any) =>
    str(v) && (!v || validInstant(v.length === 10 ? v + "T00:00Z" : v)),
  closed: bool,
  links: list(str),
  sources: list(str),
};
const historyEntry = record(
  { jd: str, at: validInstant },
  { title: str, company: str, ...posting },
);
const nullableTime: Check = (v) => v === null || validInstant(v);
const localTime: Check = (v) =>
  str(v) &&
  (!v ||
    (/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d(?:\.\d+)?)?$/.test(v) &&
      validInstant(v + "Z")));
const jobRecord = record(
  {
    id: (v) => str(v) && /^[a-zA-Z0-9_-]+$/.test(v) && safeKey(v),
    title: str,
    company: str,
    jd: str,
    status: stage,
  },
  {
    ...posting,
    ...strings(
      "material submitted submittedJD analysis feedback track reply googleEventId submissionNote",
    ),
    eligibility: (v) => v === "" || options("yes no")(v),
    verified: bool,
    invite: bool,
    followPaused: bool,
    stale: bool,
    submittedAt: validInstant,
    checkedAt: validInstant,
    when: nullableTime,
    followLocal: localTime,
    followAt: nullableTime,
    events: list(str),
    history: list(historyEntry),
    versions: list(documentVersion),
    submittedDocuments: list(documentVersion),
    submittedEvidence: list(evidence),
    resumeEvidence: list(evidence),
    decision: (v) => v === "" || options("apply verify pass")(v),
    decisionNote: str,
    practiceCount: count,
    safetyHold: bool,
    fieldNote: str,
    noteTrack: str,
    noteTopic: str,
    noteBasis: str,
    resumeChinese: bool,
    includeOriginal: bool,
    practice: record(
      {
        ...strings("focus claim answer response previous"),
        submitted: bool,
        checks: list(str),
      },
      { followQuestion: str, questionLanguage: options("en zh auto") },
    ),
    submittedVersion: count,
    activeDraft: kind,
    drafts: record({}, strings("Resume Letter Answers")),
    interviews: identified(
      (v) => interview(v) && Date.parse(v.start) < Date.parse(v.end),
    ),
    submittedAttachments: list(attachment),
    snapshotFormat: (v) => v === 2,
    aiSuggestions: identified(suggestion),
  },
);
const profileRecord = record(
  {
    ...strings("name email resume location tracks"),
    visa: options("yes no unknown"),
    confirmed: bool,
  },
  strings("preferences experience"),
);
const portal = record(
  strings("site id"),
  strings("account url status version next at"),
);
const workspace = record(
  {
    profile: profileRecord,
    jobs: identified(jobRecord),
    evidence: list(evidence),
    tasks: list(record({ text: str, done: bool }, { source: str })),
    companies: list(str),
    portals: identified(portal),
  },
  {
    started: bool,
    hideGuide: bool,
    demoIndex: count,
    mailByJob: mapping(identified(mail)),
    scanCursors: mapping(str),
    hiddenScans: list(str),
    searchPreset: record(
      {
        ...strings("query location board"),
        scope: options("smart title all"),
        source: options("greenhouse lever ashby"),
        selected: list(str),
      },
      { track: str },
    ),
  },
);
export function validBackup(x: any) {
  if (!record({ version: (v) => v === 1, state: workspace })(x)) return false;
  const ids = new Set(x.state.jobs.map((j: any) => j.id));
  return Object.keys(x.state.mailByJob || {}).every((id) => ids.has(id));
}

export function interviewKit(j: any, zh: boolean) {
  const jd = j.submittedJD || j.jd,
    cv = j.submitted || j.material || "";
  const topics = skills.filter((k) => has(jd, k)).slice(0, 4);
  return [
    j.company + " · " + j.title,
    zh ? "准备计划 · 30 分钟" : "30-minute preparation plan",
    zh
      ? "5 分钟 · 核对官网产品、客户和团队职责，写下一个有出处的问题。"
      : "5 min · Check the company product, customers and team remit. Write down one question grounded in a public source.",
    zh
      ? "10 分钟 · 用 90 秒介绍自己，再从下面的简历选一个项目。解释背景、个人决策、取舍、结果及验证方式。"
      : "10 min · Give a 90-second introduction. Choose a project below and explain your decision, an alternative, the outcome and how you checked it.",
    zh ? "10 分钟 · 技术追问" : "10 min · Technical follow-ups",
    ...topics.map((k) =>
      zh
        ? "关于 " + k + "，你做过什么？如果没有直接经验，如何说明可迁移的能力？"
        : "Where have you used " +
          k +
          "? If you lack direct experience, which related work transfers?",
    ),
    zh
      ? "举一个失败案例。如何定位问题并避免再次发生？"
      : "Describe one failure. How did you diagnose it and prevent a repeat?",
    zh
      ? "5 分钟 · 反问团队如何衡量前三个月的成功，以及最需要解决的问题。"
      : "5 min · Ask what success looks like in the first three months and which problem needs attention first.",
    zh ? "申请材料" : "Application evidence",
    cv || "—",
    zh ? "职位原文" : "Job description",
    jd,
  ].join("\n\n");
}
export function messageDraft(j: any, p: any, type: string) {
  const body =
    type === "eligibility"
      ? "Could you confirm the eligible hiring locations for this role and whether sponsorship or relocation support is available?"
      : type === "thanks"
        ? "Thank you for taking the time to discuss the role. I especially appreciated [specific topic]. Please let me know if I can provide any further information."
        : "I wanted to follow up on my application. Is there an update on the hiring timeline, or any additional information I can provide?";
  return (
    "Subject: " +
    j.title +
    " · " +
    j.company +
    "\n\nHello " +
    j.company +
    " hiring team,\n\n" +
    body +
    "\n\nBest regards,\n" +
    p.name
  );
}
