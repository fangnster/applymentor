import { deferredPanel } from "./WorkspaceUI";
import { useLayoutEffect, useState } from "react";
import { postingLink } from "./extraJobs";
import {
  detectTopic,
  employerName,
  origin,
  type Listing,
  type T,
} from "./webJobs";

const prefix = "#/web-seeker/clip/";
export const isClip = () => location.hash.startsWith(prefix);
function draft(value: string, title = "", company = "") {
  const url = postingLink(value.trim());
  if (!url) return null;
  return {
    url,
    title: title.slice(0, 250),
    company: employerName(url) || company.slice(0, 250),
    city: "",
  };
}
function initial() {
  if (!isClip() || location.hash.length > 10000) return null;
  try {
    const [url, title, company] = JSON.parse(
      decodeURIComponent(location.hash.slice(prefix.length)),
    );
    if ([url, title, company].every((v) => typeof v === "string"))
      return draft(url, title, company);
  } catch {}
  return null;
}

// A bookmarklet is only needed when opening the import instructions.
const JobBookmark = deferredPanel(() => import("./JobBookmark").then(m => m.JobBookmark));

export function JobClip({
  t,
  zh,
  save,
}: {
  t: T;
  zh: boolean;
  save: (job: Listing) => boolean;
}) {
  const [job, set] = useState(initial);
  const [error, fail] = useState(() => isClip() && !job);
  const [opened, show] = useState(false);
  useLayoutEffect(() => {
    if (isClip()) history.replaceState(null, "", "#/web-seeker");
  }, []);
  return (
    <details
      className="ws-clip"
      onToggle={e => { if (e.currentTarget.open) show(true); }}
      open={!!job || error}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("text/uri-list")) e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        const link =
          e.dataTransfer
            .getData("text/uri-list")
            .split(/\r?\n/)
            .find((a) => a.startsWith("https://")) ||
          e.dataTransfer.getData("text/plain");
        const next = draft(link);
        set(next);
        fail(!next);
      }}
    >
      <summary>
        {t(
          "Save from a job site · drop a link here",
          "从招聘网站收藏 · 可拖入职位链接",
        )}
      </summary>
      {error && (
        <p role="alert">
          {t(
            "Open a supported job detail page, or use Add a posting.",
            "请打开支持的职位详情页，其他链接可用「粘贴职位」。",
          )}
        </p>
      )}
      {job && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (
              save({
                ...job,
                title: job.title.trim(),
                company: job.company.trim(),
                topic: detectTopic(job.title),
                summary: "",
                english: "",
              })
            )
              set(null);
          }}
        >
          <a href={job.url} target="_blank" rel="noreferrer">
            {t("Review original", "核对原文")} · {origin(job.url)} ↗
          </a>
          {(["title", "company", "city"] as const).map((k, i) => (
            <label key={k}>
              {
                [
                  t("Job title to save", "收藏职位名称"),
                  t("Employer", "雇主名称"),
                  t("City (optional)", "城市（选填）"),
                ][i]
              }
              <input
                value={job[k]}
                maxLength={i === 2 ? 100 : 250}
                onChange={(e) => set({ ...job, [k]: e.target.value })}
              />
            </label>
          ))}
          <small>
            {t(
              "You can add the title and employer after saving.",
              "职位名称和公司可以收藏后再补。",
            )}
          </small>
          <div className="ws-tools">
            <button className="primary">
              {t("Confirm and save", "确认收藏")}
            </button>
            <button type="button" onClick={() => set(null)}>
              {t("Cancel", "取消")}
            </button>
          </div>
        </form>
      )}
      {location.protocol !== "file:" && (
        <p>
          {t(
            "Drag this link to your desktop bookmarks bar. On a posting, click the bookmark to review the title, employer and link here.",
            "将这个链接拖到电脑浏览器书签栏。在职位详情页点该书签，回到这里确认名称、雇主和链接。",
          )}{" "}
          {opened && <JobBookmark t={t} zh={zh} prefix={prefix} />}
        </p>
      )}
      <small>
        {t(
          "Works with supported LinkedIn, JobsDB, mainland and employer job links. If bookmarks are blocked, drag a job link here. No search API needed.",
          "支持领英、JobsDB、国内招聘平台与部分企业的职位链接。页面禁用书签时，可将职位链接拖到这里。无需搜索 API。",
        )}
      </small>
    </details>
  );
}
