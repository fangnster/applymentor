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
export function evaluate(j: any, s: any) {
  const p = s.profile,
    txt = [j.location, j.jd].join(" "),
    proof = [
      p.confirmed ? p.resume : "",
      ...s.evidence.filter((e) => e.confirmed).map((e) => e.text),
    ].join(" ");
  const terms = skills.filter((k) => has(txt, k)),
    hits = terms.filter((k) => has(proof, k)),
    gaps = terms.filter((k) => !hits.includes(k));
  const region = geography(txt, p.location, p.preferences);
  const us = region.restriction === "US";
  const blocked =
    region.conflict ||
    j.closed ||
    j.eligibility === "no" ||
    expired(j.closingDate) ||
    (p.visa === "yes" &&
      /no (?:visa )?sponsorship|cannot sponsor|不提供签证/i.test(txt));
  const grade = blocked
    ? "E"
    : region.unclear || !j.verified || j.eligibility !== "yes"
      ? "C"
      : !hits.length || gaps.length > hits.length
        ? "D"
        : gaps.length
          ? "B"
          : "A";
  return { grade, hits, gaps, us, region };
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
    "PRODID:-//ApplyTrellis//EN",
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
  const residence = countries.filter((names) =>
    names.some((n) => has(normalize(home), n)),
  );
  const restrictions: { name: string; exclude: boolean; allowed: string[] }[] =
    [];
  const input = normalize(text);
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
const proof = record({ term: str, sources: list(str) });
const documentVersion = record(
  { kind, text: str, at: validInstant },
  { evidence: list(evidence), requirements: list(proof), stale: bool },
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
  },
);
export function validBackup(x: any) {
  if (!record({ version: (v) => v === 1, state: workspace })(x)) return false;
  const ids = new Set(x.state.jobs.map((j: any) => j.id));
  return Object.keys(x.state.mailByJob || {}).every((id) => ids.has(id));
}
export function proofMap(j: any, s: any) {
  const terms = skills.filter((k) => has(j.jd || "", k));
  return terms.map((term) => ({
    term,
    sources: [
      ...(s.profile.confirmed && has(s.profile.resume, term) ? ["Résumé"] : []),
      ...s.evidence
        .filter((e) => e.confirmed && has(e.text, term))
        .map((e) => e.source),
    ],
  }));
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
