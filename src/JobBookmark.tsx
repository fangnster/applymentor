import { useLayoutEffect, useRef } from "react";
import { hosts, type T } from "./webJobs";

// The bookmark runs only when clicked. Never read cookies, forms or page text.
function bookmark(zh: boolean, prefix: string) {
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

export function JobBookmark({
  zh,
  prefix,
  t,
}: {
  zh: boolean;
  prefix: string;
  t: T;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    ref.current?.setAttribute("href", bookmark(zh, prefix));
  }, [zh, prefix]);
  return (
    <a
      className="ws-clip-link"
      ref={ref}
      draggable
      onClick={(e) => e.preventDefault()}
    >
      {t("Save to ApplyMentor", "收藏到千里策")}
    </a>
  );
}
