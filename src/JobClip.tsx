import React, { useLayoutEffect, useRef, useState } from "react";
import { postingLink } from "./extraJobs";
import {
  detectTopic,
  employerName,
  hosts,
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

// The bookmark runs only when clicked. Never read cookies, forms or page text.
function bookmark(zh: boolean) {
  const target =
    location.origin +
    location.pathname +
    "?lang=" +
    (zh ? "zh" : "en") +
    prefix;
  const code = `(()=>{
    const u=new URL(location.href);
    if(u.protocol!=="https:"||!/(^|\\.)(linkedin\\.com|jobsdb\\.com|liepin\\.com|51job\\.com|zhipin\\.com|maimai\\.cn)$/.test(u.hostname)&&!${JSON.stringify(Object.keys(hosts))}.includes(u.hostname))return alert(${JSON.stringify(zh ? "请在支持的招聘网站打开职位详情" : "Open a supported job posting first")});
    const id=u.searchParams.get('currentJobId'),post=u.searchParams.get('postId');
    const pos=u.searchParams.get("posno"),anchor=u.hash;
    u.search="";u.hash=u.hostname==="jobs.mihoyo.com"&&/^#\\/position\\/\\d+$/.test(u.hash.split("?")[0])?u.hash.split("?")[0]:"";u.username="";u.password="";
    if(u.hostname==="online.asia.ccb.com"&&pos&&/^[A-Z0-9-]+(?:\\/[A-Z0-9-]+)*$/.test(pos)){u.searchParams.set("lang","english");u.searchParams.set("posno",pos);}
    if(u.hostname==="www.bankcomm.com.hk"&&/^#J\\d+$/.test(anchor)){u.search="?channelId=2012886";u.hash=anchor;}
    if(id&&/^\\d+$/.test(id)&&u.hostname.endsWith("linkedin.com"))u.searchParams.set("currentJobId",id);
    if(post&&/^\\d+$/.test(post)&&u.hostname==="careers.tencent.com")u.searchParams.set("postId",post);
    let title=document.querySelector("h1")?.innerText||document.title,company="";
    for(const s of document.querySelectorAll('script[type="application/ld+json"]')){
      try{const data=JSON.parse(s.textContent);const job=[data].flat().find(x=>x?.["@type"]==="JobPosting");
        if(job){title=job.title||title;company=job.hiringOrganization?.name||"";break}
      }catch{}
    }
    const fields=[u.href,String(title).trim().slice(0,250),String(company).trim().slice(0,250)];
    window.open(${JSON.stringify(target)}+encodeURIComponent(JSON.stringify(fields)),"_blank","noopener,noreferrer");
  })()`;
  return "javascript:" + encodeURIComponent(code);
}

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
  const ref = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    if (isClip()) history.replaceState(null, "", "#/web-seeker");
    ref.current?.setAttribute("href", bookmark(zh));
  }, [zh]);
  return (
    <details
      className="ws-clip"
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
          <a
            className="ws-clip-link"
            ref={ref}
            draggable
            onClick={(e) => e.preventDefault()}
          >
            {t("Save to ApplyMentor", "收藏到千里策")}
          </a>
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
