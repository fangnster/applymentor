import { rememberFocus } from "./roleFocus";
import { ToolButton, ExperienceLink } from "./ToolEntry";
import { count as usage } from "./usage";
import { EmployerRoute } from "./EmployerRoute";
import { JobClip, isClip } from "./JobClip";
import { PublicHeader, WorkspaceHelp } from "./PublicUI";
import { boardName, jobKey as jobId } from "./domesticJobs";
import { publicPosting } from "./jobSearch";
import { defaults, usable, prepare, type RequestPreview } from "./seekerModels";
import { cacheKey } from "./SeekerNetwork";
import React, { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Sparkles,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  MessagesSquare,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { LiveJobs, JobRequirements } from "./LiveJobs";
export { takeDraft } from "./LiveJobs";
import {
  groups,
  practiceTopic,
  suggested,
  switchTrack,
} from "./practiceTracks";
import { onlyLink, normalizePosting } from "./postingImport";
import {
  type Records,
  type Saved,
  type Listing,
  type T,
  type Topic,
  empty,
  validRecords,
  savedReviewer,
  noNotes,
  questions,
  boardLinks,
  searchListings,
  topicNames,
  evidence,
  safeLink,
  checked,
  stages,
} from "./webJobs";
import "./webSeeker.css";

const key = "applymentor.web.jobseeker.v1";
function today() {
  const d = new Date();
  return new Date(Date.now() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
function download(filename: string, body: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([body], { type: "text/plain;charset=utf-8" }),
  );
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function load() {
  try {
    const raw = localStorage.getItem(key);
    const data = raw === null ? empty() : JSON.parse(raw);
    if (validRecords(data)) return { data, raw, problem: false };
  } catch {}
  return { data: empty(), raw: null, problem: true };
}
function Board({ j }: { j: Listing }) {
  return boardName(j) ? (
    <span className="ws-source">{boardName(j)}</span>
  ) : null;
}
function linkTo(j: Listing, t: T) {
  if (j.listUrl && safeLink(j.listUrl))
    return (
      <a className="ws-out" href={j.listUrl} target="_blank" rel="noreferrer">
        {t("Open results", "查看原站列表")} <ExternalLink />
      </a>
    );
  return j.url && safeLink(j.url) ? (
    <a className="ws-out" href={j.url} target="_blank" rel="noreferrer">
      {t("View posting", "查看原文")} <ExternalLink />
    </a>
  ) : null;
}
const summary = (j: Listing, zh: boolean) =>
  zh ? j.summary : j.english || j.summary;
function blankListing(): Listing {
  return {
    title: "",
    company: "",
    summary: "",
    english: "",
    url: "",
    topic: "other",
    city: "",
  };
}
function FocusPicker({
  t,
  value,
  change,
}: {
  t: T;
  value: Topic;
  change: (k: Topic) => void;
}) {
  const names = topicNames(t);
  return (
    <label>
      {t("Practice focus", "面试方向")}
      <select value={value} onChange={(e) => change(e.target.value as Topic)}>
        <option value="other">{names.other}</option>
        {groups(t).map(([group, keys]) => (
          <optgroup key={group} label={group}>
            {keys.map((k) => (
              <option key={k} value={k}>
                {names[k]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
type Page = "discover" | "saved" | "profile" | "add" | "detail" | "edit";
const missingTitle = (s: string) =>
  ["职位名称待补充", "Job title pending"].includes(s);
const missingCompany = (s: string) =>
  ["公司待补充", "Employer pending"].includes(s);
function savedKey(j: Listing) {
  const key = jobId(j);
  return j.url || (!missingCompany(j.company) && !missingTitle(j.title))
    ? key
    : JSON.stringify([key, j.summary]);
}
// Keep the editor, OCR and evidence controls out of the initial search.
function deferredPanel<P extends { t: T }>(load: () => Promise<React.ComponentType<P>>) {
  const Panel = React.lazy(() => load().then(component => ({ default: component })).catch(() => ({
    default: ({ t }: P) => (
      <p role="alert">{t("Could not load this panel. Reload when online.", "面板加载失败，请联网后刷新重试。")}</p>
    ),
  })));
  return (props: P) => (
    <React.Suspense fallback={<p role="status">{props.t("Loading…", "正在加载…")}</p>}>
      <Panel {...props} />
    </React.Suspense>
  );
}
const PostingInput = deferredPanel(() => import("./PostingInput").then(m => m.PostingInput));
const PostingFit = deferredPanel(() => import("./PostingFit").then(m => m.PostingFit));
const ExperienceNotes = deferredPanel(() => import("./ExperienceNotes").then(m => m.ExperienceNotes));

// Keep optional AI controls out of the first search and manual workflows.
const SeekerAI = React.lazy<typeof import("./SeekerAI").SeekerAI>(() =>
  import("./SeekerAI")
    .then(({SeekerAI}) => ({default: SeekerAI}))
    .catch(() => ({default: ({t,close}) => (
      <div role="alert">
        {t("Could not load AI settings. Reload when online.", "AI 设置加载失败，联网后请刷新重试。")}
        <button type="button" onClick={close}>{t("Close","关闭")}</button>
      </div>
    )})),
);

export default function WebSeeker({
  zh,
  toggle,
  standalone = false,
}: {
  zh: boolean;
  toggle: () => void;
  standalone?: boolean;
}) {
  const t: T = (a, b) => (zh ? b : a);
  const [model, configure] = useState(defaults);
  const [ai, setAI] = useState<RequestPreview | null | undefined>(undefined);
  const desktop =
    !standalone &&
    ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  const [initial] = useState(load),
    raw = useRef(initial.raw);
  const [data, setData] = useState(initial.data),
    [blocked, block] = useState(initial.problem);
  const [problem, problemSet] = useState(""),
    [flash, tell] = useState("");
  const [page, setPage] = useState<Page>("discover"),
    [id, setId] = useState(""),
    [tab, choose] = useState(0);
  const [clearSearch, resetSearch] = useState(0);
  // Switching panels or returning from an offline example is not a new visit.
  const firstVisit = useRef(!isClip());
  useEffect(() => {
    firstVisit.current = false;
  }, []);
  const [offline, examples] = useState(false);
  const [term, setTerm] = useState("Credit Analyst"),
    [city, setCity] = useState("Hong Kong");
  const [site, setSite] = useState(""),
    [topic, setTopic] = useState("");
  const [newDraft, setNewDraft] = useState(blankListing);
  const [revised, setRevised] = useState(blankListing);
  const manual = page === "edit" ? revised : newDraft;
  const setManual = page === "edit" ? setRevised : setNewDraft;
  const [inputError, showError] = useState("");
  const searchScroll = useRef(0);
  // A pending return-to-results frame must not scroll the next workspace.
  const restoreFrame = useRef<number | null>(null);
  function cancelRestore() {
    if (restoreFrame.current !== null) cancelAnimationFrame(restoreFrame.current);
    restoreFrame.current = null;
  }
  React.useLayoutEffect(() => cancelRestore, []);
  const jobTabs = useRef<HTMLDivElement>(null);
  const questionTitle = useRef<HTMLHeadingElement>(null);
  const [capturing, setCapturing] = useState(false);
  const [captureKey, resetCapture] = useState(0);
  const backToPosting = useRef<"edit" | "add" | null>(null);
  const [stageFilter, setStageFilter] = useState("");
  const [sourceDraft, draft] = useState(data.resume);
  const [importing, start] = useState(false);
  const [reviewText, review] = useState(false);
  const [practice, setPractice] = useState(0);
  useEffect(() => {
    const changed = (e: StorageEvent) => {
      if ((e.key === null || e.key === key) && e.storageArea === localStorage)
        block(true);
    };
    addEventListener("storage", changed);
    return () => removeEventListener("storage", changed);
  }, []);
  const dirty = page === "profile" && sourceDraft !== data.resume;
  useEffect(() => {
    if (!dirty) return;
    function leave(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  const current = data.jobs.find((j) => j.id === id);
  const toolFocus = current ? practiceTopic(current) : undefined;
  React.useLayoutEffect(() => {
    if (toolFocus && page === "detail" && !blocked) rememberFocus("seeker", toolFocus);
  }, [id, page, toolFocus, blocked]);
  function persist(next: Records) {
    tell("");
    problemSet("");
    try {
      if (blocked || localStorage.getItem(key) !== raw.current) {
        block(true);
        return false;
      }
      if (!validRecords(next)) throw Error();
      const value = JSON.stringify(next);
      localStorage.setItem(key, value);
      raw.current = value;
      if (next.jobs.length < data.jobs.length) rememberFocus("seeker", null);
      setData(next);
      return true;
    } catch {
      problemSet(
        t(
          "Not saved. Check available storage and field lengths. Export your records before clearing data.",
          "保存失败，请检查浏览器存储空间和内容长度。清理数据前请先备份。",
        ),
      );
      return false;
    }
  }
  const notes = data.experience ?? noNotes;
  function saveNotes(next: string[]) {
    if (!persist({ ...data, experience: next })) return false;
    tell(
      t(
        "Experience updated. Matches use the latest entries.",
        "补充经历已更新，所有职位按最新经历匹配。",
      ),
    );
    return true;
  }
  const reviewSaved = React.useMemo(
    () =>
      page === "saved" && (data.resume.trim() || notes.length)
        ? savedReviewer(data.resume, notes, t)
        : null,
    [page, data.resume, notes, zh],
  );
  function savedFit(job: Listing) {
    if (!reviewSaved || job.summary.trim().length < 30) return null;
    const { items } = reviewSaved(job);
    const core = items.filter((i) => !i.optional);
    if (!core.length) return null;
    const count = core.filter((i) => i.status === "direct").length;
    return (
      <small className="ws-match-count">
        {t("Duties with evidence", "有依据的职责")} · {count}/{core.length}
      </small>
    );
  }
  function go(p: Page, saved = false) {
    if (page === "profile" && (importing || p === "profile")) return;
    if (
      !saved &&
      page === "profile" &&
      p !== "profile" &&
      sourceDraft !== data.resume &&
      !confirm(
        t("Discard unsaved résumé changes?", "放弃未保存的简历底稿修改？"),
      )
    )
      return;
    cancelRestore();
    if (page === "discover" && p !== page)
      searchScroll.current = window.scrollY;
    backToPosting.current =
      (page === "add" || page === "edit") && p === "profile" ? page : null;
    showError("");
    if (p === "profile") draft(data.resume);
    tell("");
    problemSet("");
    if (p === "saved" || p === "discover") setId("");
    setPage(p);
    setPractice(0);
    review(false);
    if (p === "discover" && page !== p)
      restoreFrame.current = requestAnimationFrame(() => {
        restoreFrame.current = null;
        if (standalone || location.hash.startsWith("#/web-seeker"))
          window.scrollTo(0, searchScroll.current);
      });
    else window.scrollTo(0, 0);
  }
  const existing = (j: Listing) =>
    data.jobs.find((v) => savedKey(v) === savedKey(j));
  function panel(n: number) {
    choose(n);
    tell("");
    review(false);
    requestAnimationFrame(() =>
      jobTabs.current?.scrollIntoView({ block: "start" }),
    );
  }
  function nextQuestion() {
    setPractice(practice + 1);
    requestAnimationFrame(() =>
      questionTitle.current?.scrollIntoView({ block: "nearest" }),
    );
  }
  function open(j: Saved, n = 0) {
    setId(j.id);
    choose(n);
    go("detail");
  }
  function saveListing(j: Listing, stay = false, linked = false) {
    const prev = existing(j);
    if (prev) {
      if (
        page === "add" &&
        (!prev.summary ||
          missingTitle(prev.title) ||
          missingCompany(prev.company))
      ) {
        const filled = {
          ...prev,
          title: missingTitle(prev.title) ? j.title : prev.title,
          company: missingCompany(prev.company) ? j.company : prev.company,
          city: prev.city || j.city,
          summary: prev.summary || j.summary,
        };
        if (!prev.focus && !prev.answers.some(Boolean)) {
          filled.topic = j.focus ?? suggested(filled);
          filled.focus = j.focus;
        }
        if (
          !persist({
            ...data,
            jobs: data.jobs.map((v) => (v.id === prev.id ? filled : v)),
          })
        )
          return false;
      }
      if (page === "add") setManual(blankListing());
      open(prev);
      tell(
        t(
          "Already saved. Opened the existing entry.",
          "已收藏，已打开原记录。",
        ),
      );
      return true;
    }
    const record: Saved = {
      ...j,
      id: crypto.randomUUID(),
      stage: 0,
      next: "",
      applied: "",
      note: "",
      cv: "",
      answers: ["", "", ""],
    };
    if (persist({ ...data, jobs: [record, ...data.jobs] })) {
      if (!offline) usage("save", "seeker", linked);
      setStageFilter("");
      if (stay) return true;
      if (page === "add") setManual(blankListing());
      open(record);
      tell(
        t(
          "Saved in this browser. No application sent.",
          "已存入本浏览器，未投递。",
        ),
      );
      return true;
    }
    return false;
  }
  function edit(patch: Partial<Saved>) {
    if (!current) return;
    return persist({
      ...data,
      jobs: data.jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)),
    });
  }
  const topics = topicNames(t),
    status = stages(t);
  const results = searchListings(term, city, site, topic);
  const due = (j: Saved) => j.next && j.stage < 4 && j.next <= today();
  const tracked = data.jobs
    .filter((j) =>
      stageFilter === "due"
        ? due(j)
        : stageFilter === "" || String(j.stage) === stageFilter,
    )
    .sort((a, b) => (a.next || "9999").localeCompare(b.next || "9999"));
  const activeTab =
    page === "detail" || page === "edit"
      ? "saved"
      : page === "add"
        ? "discover"
        : page;
  const perJob = React.useMemo(
    () => (current ? evidence(current, data.resume, t, notes) : null),
    [
      id,
      data.resume,
      notes,
      zh,
      current?.summary,
      current?.title,
      current?.english,
    ],
  );
  const qa = current ? questions(current, t) : [];
  function aiAction() {
    // Supplemental entries stay out of AI requests unless deliberately added to a draft.
    const snippets = evidence(current, current.cv || data.resume, t).hits.slice(
      0,
      3,
    );
    setAI(
      prepare(
        tab,
        t,
        current.title + " · " + current.company,
        summary(current, zh),
        snippets.join("\n"),
        qa[practice][0],
        current.answers[practice],
      ),
    );
  }
  const panels = [
    t("Application", "投递跟踪"),
    t("Tailor résumé", "修改简历"),
    t("Practise", "面试准备"),
  ];
  const path =
    page === "detail"
      ? panels[tab]
      : page === "edit"
        ? t("Edit job", "编辑职位")
        : page === "profile"
          ? t("Master résumé", "简历底稿")
          : page === "add"
            ? t("Add a posting", "粘贴职位")
            : page === "saved"
              ? t("My jobs", "我的职位")
              : offline
                ? t("Offline job archive", "离线职位库")
                : t("Find jobs", "找工作");
  function revise(j: Saved) {
    setRevised({
      title: missingTitle(j.title) ? "" : j.title,
      company: missingCompany(j.company) ? "" : j.company,
      city: j.city,
      url: j.url,
      summary: j.summary,
      english: j.english,
      topic: j.topic,
      focus: j.focus,
    });
    go("edit");
  }
  function submitPosting(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (capturing || blocked) return;
    const j = normalizePosting(manual, t);
    if (
      (manual.url.trim() || onlyLink(manual.summary)) &&
      (!j.url || j.url.length > 2048)
    ) {
      showError(
        t(
          "Use an HTTPS link up to 2,048 characters, or remove it and keep the text.",
          "请使用不超过 2048 字的 https 职位链接，或删掉链接、只保存文字。",
        ),
      );
      return;
    }
    if (!j.url && !j.summary && !manual.title.trim()) {
      showError(
        t(
          "Add a title, a link, or a job description first.",
          "请先填写职位名称，或粘贴链接、截图、招聘正文。",
        ),
      );
      return;
    }
    if (page === "edit" && current) {
      if (
        data.jobs.some(
          (v) => v.id !== current.id && j.url && jobId(v) === jobId(j),
        )
      ) {
        showError(
          t(
            "That link belongs to another saved job.",
            "这个链接已在另一条收藏中，请核对。",
          ),
        );
        return;
      }
      const focus = j.focus ?? j.topic;
      if (
        !edit({
          ...j,
          ...(j.url ? { listUrl: undefined } : {}),
          ...(j.summary !== current.summary
            ? { english: "", snippet: false }
            : {}),
          ...switchTrack(current, focus),
          focus: j.focus,
        })
      )
        return;
      go("detail");
      tell(
        t(
          "Job updated. Your résumé and tracking details are unchanged.",
          "职位已更新，简历和投递进度已保留。",
        ),
      );
    } else saveListing(j);
  }
  async function read(file: File) {
    if (
      dirty &&
      !confirm(
        t(
          "Replace unsaved changes with imported text?",
          "用新导入的文字替换尚未保存的修改？",
        ),
      )
    )
      return;
    start(true);
    problemSet("");
    tell("");
    try {
      const { resumeText } = await import("./resumeReader");
      const value = await resumeText(file);
      draft(value);
      tell(
        t(
          "Text extracted. Check line breaks and details before saving.",
          "已提取文字，请检查分行、联系方式和遗漏，再保存底稿。",
        ),
      );
    } catch {
      problemSet(
        t(
          "Could not read the text. Use a text PDF, DOCX, Pages or TXT, or paste below. Scans and encrypted documents are unsupported.",
          "未能提取文字。请用文字版 PDF、DOCX、Pages、TXT，或直接粘贴。扫描件和加密文件不支持。",
        ),
      );
    } finally {
      start(false);
    }
  }
  async function restore(file: File, merge = false) {
    try {
      if (file.size > 10 * 1024 * 1024) throw Error();
      const record = JSON.parse(await file.text());
      if (
        record.workspace !== "applymentor.seeker.v1" ||
        !validRecords(record.data)
      )
        throw Error();
      if (merge) {
        if (dirty) {
          problemSet(
            t("Save the master before merging.", "合并前请先保存底稿。"),
          );
          return;
        }
        const seen = new Set(data.jobs.map(savedKey));
        const incoming = record.data.jobs
          .filter((j) => {
            const k = savedKey(j);
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          })
          .map((j) => ({ ...j, id: crypto.randomUUID() }));
        const resume = data.resume || (notes.length ? "" : record.data.resume);
        // A job-only merge must not mix two people's experience.
        const experience =
          !data.resume && !notes.length
            ? (record.data.experience ?? [])
            : notes;
        if (
          !incoming.length &&
          resume === data.resume &&
          experience.length === notes.length
        ) {
          tell(
            t("No new jobs or profile to import.", "没有新增职位或个人资料。"),
          );
          return;
        }
        if (
          confirm(
            t(
              "Add " +
                incoming.length +
                " jobs? Existing jobs, résumé and experience take priority.",
              "新增 " +
                incoming.length +
                " 个职位？已有职位、底稿及补充经历以本机为准。",
            ),
          ) &&
          persist({ resume, experience, jobs: [...incoming, ...data.jobs] })
        ) {
          setStageFilter("");
          setId("");
          backToPosting.current = null;
          draft(resume);
          tell(
            t(
              "Merged without replacing existing jobs.",
              "合并完成，已有职位未覆盖。",
            ),
          );
        }
        return;
      }
      if (
        confirm(
          t(
            "Replace this browser’s job search records and experience with the backup?",
            "用备份替换本浏览器的求职记录、底稿和补充经历？",
          ),
        ) &&
        persist(record.data)
      ) {
        setId("");
        backToPosting.current = null;
        setRevised(blankListing());
        setStageFilter("");
        setManual(blankListing());
        draft(record.data.resume);
        tell(t("Backup restored.", "已恢复备份。"));
      }
    } catch {
      problemSet(
        t(
          "Invalid job search backup. Existing data is unchanged.",
          "求职备份无效，原资料未改动。",
        ),
      );
    }
  }
  const nav = [
    ["discover", Search, t("Find jobs", "找工作")],
    ["saved", BriefcaseBusiness, t("My jobs", "我的职位")],
    ["profile", FileText, t("Résumé & data", "简历与数据")],
  ] as const;
  const notice = blocked
    ? t(
        "Storage unavailable or changed in another window. Reload before editing. Your original records were not overwritten.",
        "无法读取本地资料，或其他窗口已更新。请先刷新，原资料未覆盖。",
      )
    : problem;
  return (
    <div className="ws am-surface" spellCheck={false}>
      {ai !== undefined && (
        <React.Suspense fallback={<p role="status">{t("Loading AI settings…","正在加载 AI 设置…")}</p>}>
          <SeekerAI
            t={t}
            settings={model}
            update={configure}
            request={ai}
            close={() => setAI(undefined)}
            append={(text) => {
              if (
                !current ||
                !edit({ cv: [text, current.cv].filter(Boolean).join("\n\n") })
              )
                return false;
              review(false);
              tell(
                t(
                  "Profile added to this draft only.",
                  "摘要已插入当前职位简历，底稿未变。",
                ),
              );
              return true;
            }}
          />
        </React.Suspense>
      )}
      <PublicHeader {...{ t, zh, toggle, standalone }} section="seeker">
        {nav.map(([name, Icon, text]) => (
          <button
            key={name}
            aria-pressed={activeTab === name}
            onClick={() => go(name)}
          >
            <Icon />
            {text}
            {name === "saved" && <b>{data.jobs.length}</b>}
          </button>
        ))}
        <button className="ws-ai-button" onClick={() => setAI(null)}>
          <Sparkles />
          {usable(model)
            ? t("AI ready", "AI 已启用")
            : t("AI settings", "AI 设置")}
        </button>
      </PublicHeader>
      <main className="ws-wrap">
        {desktop && (
          <a className="ws-back" href="#/app">
            <ArrowLeft /> {t("Full desktop workspace", "返回完整桌面工作台")}
          </a>
        )}
        <WorkspaceHelp
          t={t}
          zh={zh}
          status={t(
            "Records stay in this browser · Back up regularly",
            "仅此浏览器保存 · 请定期备份",
          )}
        >
          <ol>
            <li>
              {t(
                "Enter a role and city. Select Employer sites only to search locally, or use Tavily with your own key. Search LinkedIn, Hong Kong JobsDB or supported mainland sites including Maimai, then save a result. More job sites opens external pages. Use Add a posting to bring one back.",
                "填职位和城市，点「联网搜职位」。选「仅企业直招」可在本机搜索，也可选择自备密钥的 Tavily。可收藏猎聘、前程无忧、BOSS 直聘、脉脉、LinkedIn 和香港 JobsDB 的公开结果。其他网站点「更多招聘网站」，看中后回到这里「粘贴职位」。",
              )}
            </li>
            <li>
              {t(
                "Open My jobs, choose a role, then tailor a copy of your résumé. Check imported text before printing to PDF.",
                "从「我的职位」打开岗位，点「修改简历」导入底稿，按职位修改副本，核对后打印为 PDF。",
              )}
            </li>
            <li>
              {t(
                "Apply on the original site. Record the stage and next follow-up here, then practise the interview questions.",
                "到原站核实并申请。回来手动记录进度和跟进日期，再点「面试准备」练习。",
              )}
            </li>
            <li>
              {t(
                "AI is optional. With your own key, review the text before sending it to DeepSeek, Qwen, OpenAI or Claude. Calls may cost tokens.",
                "AI 可选。用自己的 DeepSeek、通义千问、OpenAI 或 Claude 密钥，先删掉预览中的敏感信息，确认才发送，可能收费。",
              )}
            </li>
          </ol>
          {page === "discover" && !offline && (
            <button className="link" onClick={() => examples(true)}>
              {t("Offline job archive", "离线职位库")}
            </button>
          )}
          <small>
            {t(
              "Use a regular browser. Export a backup under Résumé & data before switching browsers or devices. Files are not encrypted.",
              "请使用普通浏览器窗口。换浏览器、换设备或清理数据前，先在「简历与数据」导出备份，文件未加密。",
            )}
          </small>
        </WorkspaceHelp>
        <div
          className="ws-trail"
          role="navigation"
          aria-label={t("Current location", "当前位置")}
        >
          <button
            type="button"
            className="plain"
            onClick={() => {
              examples(false);
              go("discover");
            }}
          >
            {t("Job search", "求职工作台")}
          </button>
          {page === "add" ||
          (page === "profile" && backToPosting.current === "add") ? (
            <>
              <ChevronRight />
              <button className="plain" onClick={() => go("discover")}>
                {t("Search", "返回搜索")}
              </button>
              {page === "profile" && (
                <>
                  <ChevronRight />
                  <button className="plain" onClick={() => go("add")}>
                    {t("Draft", "待收藏职位")}
                  </button>
                </>
              )}
            </>
          ) : (
            current && (
              <>
                <ChevronRight />
                <button className="plain" onClick={() => go("saved")}>
                  {t("My jobs", "我的职位")}
                </button>
                <ChevronRight />
                <button
                  className="plain ws-trail-job"
                  title={current.title}
                  onClick={() =>
                    page === "detail"
                      ? panel(0)
                      : go(backToPosting.current === "edit" ? "edit" : "detail")
                  }
                >
                  {current.title}
                </button>
              </>
            )
          )}
          <ChevronRight />
          <strong aria-current="page">{path}</strong>
        </div>
        {notice && <div role="alert">{notice}</div>}
        {flash && (
          <div className="ws-flash" role="status">
            {flash}
          </div>
        )}
        <div hidden={page !== "discover"}>
          <div className="ws-row">
            <h1>{t("Find your next role", "找一份合适的工作")}</h1>
            <button onClick={() => go("add")}>
              <Plus />
              {t("Add a posting", "粘贴职位")}
            </button>
          </div>
          {!offline && (
            <JobClip
              t={t}
              zh={zh}
              save={(j) => saveListing(normalizePosting(j, t))}
            />
          )}
          {!offline ? (
            <LiveJobs
              initialVisit={
                firstVisit.current && page === "discover" && !blocked
              }
              t={t}
              key={clearSearch}
              onSave={(j, linked) => saveListing(j, true, linked)}
              isSaved={(j) => !!existing(j)}
            />
          ) : (
            page === "discover" && (
              <>
                <button className="plain" onClick={() => examples(false)}>
                  <ArrowLeft />
                  {t("Back to online search", "返回联网搜索")}
                </button>
                <small>
                  {t(
                    "This archive contains Hong Kong finance roles. For other fields, return to online search.",
                    "离线库仅收录香港金融岗位，其他方向请返回联网搜索。",
                  )}
                </small>
                <div className="ws-search">
                  <div className="ws-query">
                    <label>
                      <Search />
                      <input
                        type="search"
                        aria-label={t("Job or company", "职位或公司")}
                        placeholder={t("Job or company", "职位或公司")}
                        maxLength={100}
                        value={term}
                        onChange={(e) => setTerm(e.target.value)}
                      />
                    </label>
                    <input
                      type="search"
                      aria-label={t("Location", "工作地点")}
                      value={city}
                      placeholder={t("Location", "工作地点")}
                      maxLength={80}
                      onChange={(e) => setCity(e.target.value)}
                    />
                    <select
                      aria-label={t("Source", "职位来源")}
                      value={site}
                      onChange={(e) => setSite(e.target.value)}
                    >
                      <option value="">{t("All sources", "全部来源")}</option>
                      <option>LinkedIn</option>
                      <option>JobsDB</option>
                    </select>
                  </div>
                  <div className="ws-row ws-chips">
                    {["", "bonds", "institutions", "loans"].map((k) => (
                      <button
                        key={k}
                        aria-pressed={topic === k}
                        onClick={() => setTopic(k)}
                      >
                        {k ? topics[k as Topic] : t("All tracks", "全部方向")}
                      </button>
                    ))}
                  </div>
                  <div className="ws-row ws-links">
                    <b>{t("Search live", "原站核对")}</b>
                    {boardLinks(term, city).map(([name, url]) => (
                      <a key={name} href={url} target="_blank" rel="noreferrer">
                        {name}
                        <ExternalLink />
                      </a>
                    ))}
                    <small>
                      {t(
                        "Switch to online search to save results directly.",
                        "返回联网搜索可直接收藏查询结果。",
                      )}
                    </small>
                  </div>
                </div>
                <div className="ws-row ws-count">
                  <h2>
                    {t(
                      "Offline archive · Hong Kong credit jobs",
                      "离线职位库 · 香港信用分析岗位",
                    )}{" "}
                    <span>{results.length}</span>
                  </h2>
                  <small>
                    {t("Curated on ", "收录于 ")}
                    {checked}
                    {t(
                      " · Check availability at source",
                      " · 非实时，以原站在招状态为准",
                    )}
                  </small>
                </div>
                {!results.length && (
                  <div className="ws-card">
                    <h3>{t("No local matches", "本地收录中没有匹配项")}</h3>
                    <p>
                      {t(
                        "Try the live search links above, or reset these filters.",
                        "请点击上方原站链接查最新职位，或重置筛选。",
                      )}
                    </p>
                    <button
                      onClick={() => {
                        setTerm("");
                        setCity("Hong Kong");
                        setTopic("");
                        setSite("");
                      }}
                    >
                      {t("Clear filters", "重置筛选")}
                    </button>
                  </div>
                )}
                <div className="ws-grid">
                  {results.map((j) => (
                    <article className="ws-card ws-job" key={j.url}>
                      <div className="ws-row">
                        <span className="ws-tag">{topics[j.topic]}</span>
                        <Board j={j} />
                      </div>
                      <h3>{j.title}</h3>
                      <div className="ws-org">
                        {j.company} · {j.city}
                      </div>
                      <p>{summary(j, zh)}</p>
                      <div className="ws-row">
                        {linkTo(j, t)}
                        <button
                          className={existing(j) ? "" : "primary"}
                          onClick={() => saveListing(j)}
                        >
                          {existing(j)
                            ? t("Open saved job", "打开已存职位")
                            : t("Save & prepare", "收藏并准备")}
                          <ArrowRight />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )
          )}
        </div>
        {(page === "add" || page === "edit") && (
          <>
            <h1>{path}</h1>
            <form
              className="ws-card ws-form"
              noValidate
              onSubmit={submitPosting}
              onInput={() => showError("")}
            >
              <PostingInput
                key={captureKey}
                job={manual}
                change={setManual}
                t={t}
                busy={capturing}
                setBusy={setCapturing}
              />
              <fieldset className="ws-capture-fields" disabled={capturing}>
                {(["title", "company", "city", "url"] as const).map((k, i) => (
                  <label key={k}>
                    {
                      [
                        t("Job title", "职位名称"),
                        t("Company", "公司"),
                        t("Location", "工作地点"),
                        t("Original link (optional)", "原文链接（选填）"),
                      ][i]
                    }
                    <input
                      maxLength={i === 3 ? 2048 : i === 2 ? 160 : 250}
                      type={i === 3 ? "url" : "text"}
                      value={manual[k]}
                      onChange={(e) =>
                        setManual({
                          ...manual,
                          [k]: e.target.value,
                          ...(k === "url" && onlyLink(manual.summary)
                            ? { summary: "" }
                            : {}),
                        })
                      }
                    />
                  </label>
                ))}
                <FocusPicker
                  t={t}
                  value={manual.focus ?? suggested(manual)}
                  change={(focus) =>
                    setManual({ ...manual, focus, topic: focus })
                  }
                />
              </fieldset>
              <div className="ws-save-box">
                <small aria-live="polite">
                  {capturing
                    ? t(
                        "Reading. Cancel above to enter details now.",
                        "正在识别，可在上方取消后手动填写。",
                      )
                    : t(
                        "A link, a job title or a description is enough. Add missing details later.",
                        "链接、职位名、正文有一项就能收藏，缺少的信息可以稍后补充。",
                      )}
                </small>
                {inputError && <div role="alert">{inputError}</div>}
                {blocked && <small>{notice}</small>}
                <div className="ws-row">
                  {page === "edit" ? (
                    <button type="button" onClick={() => go("detail")}>
                      {t("Cancel edit", "取消编辑")}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={capturing}
                      onClick={() => {
                        setManual(blankListing());
                        resetCapture((k) => k + 1);
                        showError("");
                        problemSet("");
                      }}
                    >
                      {t("Reset form", "清空表单")}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="primary"
                    disabled={capturing || blocked}
                  >
                    {page === "edit"
                      ? t("Save job changes", "保存职位修改")
                      : t("Save & prepare", "收藏并准备")}
                  </button>
                </div>
              </div>
              {manual.summary.trim() &&
                !onlyLink(manual.summary) &&
                !capturing && (
                  <PostingFit
                    job={manual}
                    resume={data.resume}
                    notes={notes}
                    saveNotes={saveNotes}
                    t={t}
                    profile={() => go("profile")}
                  />
                )}
            </form>
          </>
        )}
        {page === "saved" && (
          <>
            <div className="ws-row">
              <h1>{t("My jobs", "我的职位")}</h1>
              <select
                aria-label={t("Filter by stage", "按进度筛选")}
                value={stageFilter}
                onChange={(e) => setStageFilter(e.target.value)}
              >
                <option value="">{t("All stages", "全部进度")}</option>
                <option value="due">
                  {t("Due", "待跟进")} · {data.jobs.filter(due).length}
                </option>
                {status.map((v, i) => (
                  <option key={i} value={i}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            {!tracked.length && (
              <div className="ws-card">
                <p>
                  {t(
                    "No jobs here yet. Save one or choose another stage.",
                    "当前列表为空。先收藏一个职位，或换个进度看看。",
                  )}
                </p>
                <button onClick={() => go("discover")}>
                  {t("Browse roles", "去看职位")}
                  <ArrowRight />
                </button>
              </div>
            )}
            {tracked.map((j) => (
              <button
                className="ws-card ws-saved"
                key={j.id}
                onClick={() => open(j)}
              >
                <div>
                  <b>{j.title}</b>
                  <small>
                    {[
                      j.company,
                      j.city,
                      boardName(j) === "脉脉"
                        ? t("Maimai", "脉脉")
                        : boardName(j),
                      j.listUrl ? t("List only", "仅列表线索") : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                  {missingTitle(j.title) && j.url && (
                    <small className="ws-bookmark-url">{j.url}</small>
                  )}
                  {savedFit(j)}
                </div>
                <span className="ws-tag">{status[j.stage]}</span>
                {j.next && j.stage < 4 && (
                  <span className={due(j) ? "ws-due" : ""}>
                    <CalendarDays /> {j.next}
                  </span>
                )}
                <ChevronRight />
              </button>
            ))}
          </>
        )}
        {page === "profile" && (
          <>
            {current && !backToPosting.current && (
              <button className="plain" onClick={() => go("detail")}>
                <ArrowLeft />
                {t("Back to role", "回到职位")}
              </button>
            )}
            {backToPosting.current && (
              <button
                className="plain"
                onClick={() => go(backToPosting.current)}
              >
                <ArrowLeft />
                {backToPosting.current === "edit"
                  ? t("Back to editing", "返回编辑职位")
                  : t("Back to draft posting", "返回待收藏职位")}
              </button>
            )}
            <h1>{t("My résumé", "我的简历底稿")}</h1>
            <div className="ws-card ws-form">
              <p>
                {t(
                  "Import text or paste it below. Check for missing content. Saving a master does not change existing job versions.",
                  "导入文件或直接粘贴。先检查提取的文字，保存底稿不会覆盖各职位已编辑的版本。",
                )}
              </p>
              <label className="ws-file">
                <Upload />
                {importing
                  ? t("Reading…", "正在读取…")
                  : t("Import résumé", "导入简历")}{" "}
                · PDF / Pages / DOCX / TXT · ≤ 24 MB
                <input
                  type="file"
                  disabled={importing}
                  accept=".txt,.md,.docx,.pages,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void read(file);
                  }}
                />
              </label>
              <label>
                {t("Master résumé", "简历底稿")}
                <textarea
                  disabled={importing}
                  rows={13}
                  maxLength={80000}
                  value={sourceDraft}
                  onChange={(e) => draft(e.target.value)}
                />
              </label>
              <div className="ws-row">
                <button
                  className="primary"
                  disabled={blocked || importing}
                  onClick={() => {
                    if (persist({ ...data, resume: sourceDraft })) {
                      if (backToPosting.current)
                        go(backToPosting.current, true);
                      else if (current) {
                        go("detail", true);
                      }
                      tell(t("Master résumé saved.", "底稿已保存。"));
                    }
                  }}
                >
                  <Check />
                  {t("Save master", "保存底稿")}
                </button>
                <small>
                  {dirty && t("Not saved · ", "尚未保存 · ")}
                  {sourceDraft.length} {t("characters", "字")}
                </small>
              </div>
            </div>
            <div className="ws-card">
              <ExperienceNotes notes={notes} saveNotes={saveNotes} t={t} />
              <small>
                {t(
                  "These entries stay separate when you change your résumé. Backups include them.",
                  "补充经历独立保存，换底稿后仍保留，导出备份时一并带走。",
                )}
              </small>
            </div>
            <details className="ws-card">
              <summary>
                {t(
                  "Transfer to desktop, backup or clear",
                  "备份、恢复与清除 · 与桌面版互转",
                )}
              </summary>
              <p>
                {t(
                  "Unencrypted. Use a trusted browser, not private mode. Keep a backup before clearing site data or changing computers. No cloud sync.",
                  "本地资料及备份未加密。请使用个人电脑，勿用隐私窗口。换设备、移动离线文件或清理浏览器前先备份，不会云同步。",
                )}
              </p>
              <small>
                {t(
                  "Use the same JSON backup here and in Desktop → Online job search. The full desktop database is separate. API keys and search caches are excluded.",
                  "网页版和桌面版「联网求职」可互相导入这里的 JSON。完整工作台数据库独立。备份不含密钥和搜索缓存。",
                )}
              </small>
              <div className="ws-tools">
                <button
                  onClick={() =>
                    download(
                      "ApplyMentor-" + today() + ".json",
                      JSON.stringify({
                        workspace: "applymentor.seeker.v1",
                        data,
                      }),
                    )
                  }
                >
                  {t("Export saved records", "导出已保存资料")}
                </button>
                <label>
                  {t("Merge new jobs", "合并导入新职位")}
                  <input
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void restore(file, true);
                    }}
                  />
                </label>
                <label>
                  {t("Restore backup", "恢复备份")}
                  <input
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) void restore(file);
                    }}
                  />
                </label>
                <button
                  disabled={blocked}
                  onClick={() => {
                    if (
                      confirm(
                        t(
                          "Delete all job search data in this browser?",
                          "确认清除本浏览器的求职底稿、补充经历、职位和练习？",
                        ),
                      ) &&
                      persist(empty())
                    ) {
                      configure(defaults);
                      rememberFocus("seeker", null);
                      try {
                        localStorage.removeItem(cacheKey);
                      } catch {}
                      resetSearch((n) => n + 1);
                      examples(false);
                      draft("");
                      setId("");
                      backToPosting.current = null;
                      setRevised(blankListing());
                      setManual(blankListing());
                      setStageFilter("");
                      tell(t("Records cleared.", "求职资料已清除。"));
                    }
                  }}
                >
                  <Trash2 />
                  {t("Clear records", "清除求职资料")}
                </button>
              </div>
            </details>
          </>
        )}
        {page === "detail" && current && (
          <>
            <div className="ws-row ws-detail-title">
              <h1>{current.title}</h1>
              <button onClick={() => revise(current)}>
                {t("Edit job", "编辑职位")}
              </button>
            </div>
            {missingTitle(current.title) && current.url && (
              <small className="ws-bookmark-url">{current.url}</small>
            )}
            <div className="ws-row ws-org">
              <span>
                {[current.company, current.city].filter(Boolean).join(" · ")}
              </span>
              {linkTo(current, t)}
            </div>
            <EmployerRoute job={current} t={t} />
            {summary(current, zh) ? (
              <p className="ws-brief">{summary(current, zh)}</p>
            ) : (
              <small>
                {t(
                  "No description yet. Use Edit job to add text or a screenshot. You can already track this job and practise.",
                  "暂缺正文。点「编辑职位」可补充文字或截图，现在就能跟踪进度和练面试。",
                )}
              </small>
            )}
            {current.listUrl && (
              <p>
                {t(
                  "This listing had no individual link. Find the company and title on the original results page.",
                  "这条线索没有单独的职位链接。请到原站列表按公司和职位核对。",
                )}
              </p>
            )}
            {current.snippet && (
              <p>
                {t(
                  "This public snippet may be stale. Check the posting before applying.",
                  "该条来自公开摘要，投递前请在原站核对是否仍在招聘。",
                )}
              </p>
            )}
            {current.fromSearch && publicPosting(current.url) && (
              <JobRequirements
                key={current.id}
                url={current.url}
                t={t}
                save={(text) =>
                  edit({
                    summary: text,
                    english: "",
                    topic:
                      current.focus || current.answers.some(Boolean)
                        ? practiceTopic(current)
                        : suggested({ title: current.title, summary: text }),
                  })
                }
              />
            )}
            <div ref={jobTabs} className="ws-tabs">
              {panels.map((name, i) => {
                const Icon = [CalendarDays, FileText, MessagesSquare][i];
                return (
                  <button
                    key={i}
                    aria-pressed={tab === i}
                    onClick={() => {
                      choose(i);
                      tell("");
                      review(false);
                    }}
                  >
                    <Icon />
                    {name}
                  </button>
                );
              })}
              <button className="ws-ai-button" onClick={aiAction}>
                <Sparkles />
                {
                  [
                    t("Check fit", "AI 分析匹配"),
                    t("English profile", "AI 英文摘要"),
                    t("Review answer", "AI 点评回答"),
                  ][tab]
                }
              </button>
            </div>
            <small>
              {t(
                "Edits save in this browser. Apply on the original site and update your status here.",
                "修改自动保存到本浏览器。请去原站投递，再回来手动更新进度。",
              )}
            </small>
            {tab === 0 && (
              <PostingFit
                job={current}
                resume={data.resume}
                notes={notes}
                saveNotes={saveNotes}
                t={t}
                profile={() => go("profile")}
              />
            )}
            {tab === 0 && (
              <div className="ws-card ws-form">
                {current.stage === 0 && !current.cv && (
                  <p>
                    {t(
                      "Start with Tailor résumé. After applying on the original site, come back to record a date and a follow-up.",
                      "建议先点「修改简历」。去原站申请后，回来记录投递日期和下次跟进时间。",
                    )}
                  </p>
                )}
                <div className="ws-dates">
                  <label>
                    {t("Stage", "申请进度")}
                    <select
                      value={current.stage}
                      onChange={(e) => {
                        const stage = Number(e.target.value);
                        edit({
                          stage,
                          applied:
                            stage === 2 && !current.applied
                              ? today()
                              : current.applied,
                        });
                      }}
                    >
                      {status.map((v, i) => (
                        <option key={i} value={i}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("Applied on", "投递日期")}
                    <input
                      type="date"
                      max={today()}
                      value={current.applied}
                      onChange={(e) => edit({ applied: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("Next follow-up", "下次跟进")}
                    <input
                      type="date"
                      value={current.next}
                      onChange={(e) => edit({ next: e.target.value })}
                    />
                  </label>
                </div>
                <small>
                  {t(
                    "Open My jobs → Due to review follow-ups. No notifications are sent.",
                    "在「我的职位 → 待跟进」查看到期事项，不会发送通知。",
                  )}
                </small>
                <label>
                  {t("Notes", "跟进记录")}
                  <textarea
                    rows={5}
                    maxLength={8000}
                    placeholder={t(
                      "What happened? What’s next?",
                      "上次沟通了什么？下一步要做什么？",
                    )}
                    value={current.note}
                    onChange={(e) => edit({ note: e.target.value })}
                  />
                </label>
                <div className="ws-row">
                  <button className="primary" onClick={() => panel(1)}>
                    {t("Prepare résumé", "准备这份简历")}
                    <ArrowRight />
                  </button>
                  <button
                    className="plain"
                    onClick={() => {
                      if (
                        confirm(
                          t(
                            "Remove this job, its résumé and practice answers?",
                            "删除该职位、对应简历和练习记录？",
                          ),
                        ) &&
                        persist({
                          ...data,
                          jobs: data.jobs.filter((j) => j.id !== id),
                        })
                      ) {
                        setId("");
                        go("saved");
                      }
                    }}
                  >
                    <Trash2 />
                    {t("Remove job", "删除职位")}
                  </button>
                </div>
              </div>
            )}
            {tab === 1 && (
              <div className="ws-edit">
                <section className="ws-card ws-form">
                  <div className="ws-row">
                    <h2>{t("Résumé for this job", "这份工作的简历")}</h2>
                    <button onClick={() => go("profile")}>
                      <Upload />
                      {data.resume
                        ? t("Edit master", "修改底稿")
                        : t("Import résumé", "导入简历")}
                    </button>
                  </div>
                  {data.resume && (
                    <button
                      onClick={() => {
                        if (
                          !current.cv ||
                          confirm(
                            t(
                              "Replace this version with the master?",
                              "用底稿替换该职位已编辑的版本？",
                            ),
                          )
                        ) {
                          edit({ cv: data.resume });
                          review(false);
                        }
                      }}
                    >
                      {current.cv
                        ? t("Reset from master", "从底稿重新起草")
                        : t("Start from master", "用底稿起草")}
                    </button>
                  )}
                  {!reviewText && <ToolButton t={t} topic="resume" focus={toolFocus}>{t("Example · Describe your contribution", "改写示例 · 写清个人贡献")}</ToolButton>}
                  {!reviewText && (
                    <label>
                      {t("Edit text", "编辑正文")}
                      <textarea
                        rows={19}
                        maxLength={90000}
                        value={current.cv}
                        placeholder={t(
                          "Import your résumé or write here. Tailor the summary and experience to this role.",
                          "先导入简历或直接在这里写。把相关经历放在前面，写清你的行动和结果。",
                        )}
                        onChange={(e) => edit({ cv: e.target.value })}
                      />
                    </label>
                  )}
                  <article
                    className={"ws-paper" + (reviewText ? " visible" : "")}
                  >
                    {current.cv}
                  </article>
                  <div className="ws-tools">
                    <button
                      disabled={!current.cv.trim()}
                      onClick={() => review(!reviewText)}
                    >
                      {reviewText
                        ? t("Edit", "继续编辑")
                        : t("Preview", "预览")}
                    </button>
                    <button
                      disabled={!current.cv.trim()}
                      className="primary"
                      onClick={() => window.print()}
                    >
                      {t("Print / Save PDF", "打印 / 存为 PDF")}
                    </button>
                    <button
                      disabled={!current.cv.trim()}
                      onClick={() =>
                        download(
                          current.company.replace(/[^\p{L}\p{N} -]/gu, "") +
                            "-CV.txt",
                          current.cv,
                        )
                      }
                    >
                      <Download />
                      TXT
                    </button>
                  </div>
                  <small>
                    {t(
                      "Text only. Check names, dates and sensitive details before sharing.",
                      "仅保留文字，导出前请核对姓名、时间和敏感信息。",
                    )}
                  </small>
                </section>
                <aside className="ws-card ws-form">
                  <h2>{t("Relevant evidence", "底稿里的相关经历")}</h2>
                  <p>
                    {data.resume
                      ? t(
                          "Matched by keywords. Check each excerpt, then adapt it to show what you did and the outcome.",
                          "按岗位关键词提取原句。核实后写明自己做了什么、结果如何，研究计划不能当成成果。",
                        )
                      : t(
                          "Import your master résumé to find relevant examples.",
                          "导入底稿后，可在这里找到与岗位要求相关的原句。",
                        )}
                  </p>
                  {perJob.hits.map((line) => (
                    <div key={line} className="ws-excerpt">
                      {notes.some((s) => s.includes(line)) && (
                        <b>{t("Added experience · ", "补充经历 · ")}</b>
                      )}
                      {line}
                      <button
                        className="plain"
                        onClick={() => {
                          const area =
                            document.querySelector<HTMLTextAreaElement>(
                              ".ws-edit textarea",
                            );
                          if (!area) return;
                          let pos = current.cv.indexOf(line);
                          if (pos < 0) {
                            const value = (
                              current.cv +
                              "\n" +
                              line
                            ).trimStart();
                            if (!edit({ cv: value })) return;
                            pos = value.lastIndexOf(line);
                          }
                          requestAnimationFrame(() => {
                            area.focus();
                            area.setSelectionRange(pos, pos + line.length);
                            area.scrollIntoView({ block: "center" });
                          });
                        }}
                        disabled={reviewText}
                      >
                        {current.cv.includes(line)
                          ? t("Select in draft", "定位原句")
                          : t("Add to draft", "加入简历")}
                      </button>
                    </div>
                  ))}
                  {data.resume && !perJob.hits.length && (
                    <p>
                      {t(
                        "No matching lines. Check your wording against the job description.",
                        "没有找到对应原句，请对照岗位描述手动核实。",
                      )}
                    </p>
                  )}
                  {data.resume && perJob.missing.length > 0 && (
                    <small>
                      {t(
                        "Not explicit in your records. Verify before adding — ",
                        "未明确提及，请核实后再补充　",
                      )}
                      {perJob.missing.join(" / ")}
                    </small>
                  )}
                  <button onClick={() => panel(2)}>
                    {t("Start practising", "开始练面试")}
                    <ArrowRight />
                  </button>
                </aside>
              </div>
            )}
            {tab === 2 && (
              <section className="ws-card ws-form">
                <div className="ws-practice-head">
                  <FocusPicker
                    t={t}
                    value={practiceTopic(current)}
                    change={(focus) => {
                      if (edit(switchTrack(current, focus))) setPractice(0);
                    }}
                  />
                  <small>
                    {t(
                      "Each focus keeps its own answers. Switch back to continue.",
                      "不同方向的回答分开保存，切回来可继续练习。",
                    )}
                  </small>
                </div>
                <div className="ws-tools">
                  {qa.map((_, i) => (
                    <button
                      key={i}
                      aria-pressed={practice === i}
                      onClick={() => setPractice(i)}
                    >
                      {t("Question " + (i + 1), "第 " + (i + 1) + " 题")}
                      {current.answers[i].trim() && <Check />}
                    </button>
                  ))}
                </div>
                <h2 ref={questionTitle}>{qa[practice][0]}</h2>
                <p>{qa[practice][1]}</p>
                <ToolButton t={t} topic="practice" focus={toolFocus}>
                  {t("Worked case", "实战案例")} · {topicNames(t)[toolFocus]}
                </ToolButton>
                <ExperienceLink t={t} side="seeker" />
                {current.cv && (
                  <details>
                    <summary>
                      <BookOpen />
                      {t(
                        "Review your résumé for this job",
                        "对照这份工作的简历",
                      )}
                    </summary>
                    <p className="ws-brief">{current.cv}</p>
                  </details>
                )}
                <label>
                  {t("My answer", "我的回答")}
                  <textarea
                    maxLength={8000}
                    rows={7}
                    value={current.answers[practice]}
                    onChange={(e) =>
                      edit({
                        focus: practiceTopic(current),
                        answers: current.answers.map((v, i) =>
                          i === practice ? e.target.value : v,
                        ),
                      })
                    }
                  />
                </label>
                <div className="ws-row">
                  <small>
                    {t(
                      "Self-check · What evidence supports your conclusion? What would change it?",
                      "自查 · 什么证据支持这个结论？什么情况会改变你的判断？",
                    )}
                  </small>
                  <button
                    className="primary"
                    onClick={() => (practice < 2 ? nextQuestion() : panel(0))}
                  >
                    {practice < 2
                      ? t("Next question", "下一题")
                      : t("Back to tracking", "回到投递跟踪")}
                    <ArrowRight />
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
