import { useEffect, useState } from "react";

// The inline shell handles the first network request. Keep its visual treatment
// while the seeker chunk or the recruiter's browser storage is opening.
export function Opening({
  zh,
  hiring = false,
  failed = false,
}: {
  zh: boolean;
  hiring?: boolean;
  failed?: boolean;
}) {
  const share =
    hiring && document.documentElement.hasAttribute("data-recruit")
      ? zh
        ? "recruit"
        : "recruit-en"
      : zh && !hiring && document.documentElement.hasAttribute("data-jobs")
        ? "jobs"
        : "";
  const wechat = zh && share && /MicroMessenger/i.test(navigator.userAgent);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (failed) return;
    const delay = share ? Math.max(0, 3500 - performance.now()) : 8000;
    const timer = setTimeout(() => setSlow(true), delay);
    return () => clearTimeout(timer);
  }, [failed, share]);
  const retry = new URL(location.href);
  retry.searchParams.set("retry", String(Date.now()));
  const alternate =
    location.hostname === "fangnster.github.io" &&
    location.pathname.startsWith("/applymentor/")
      ? "https://applymentor-web.pages.dev/"
      : location.hostname === "applymentor-web.pages.dev"
        ? "https://fangnster.github.io/applymentor/"
        : "";
  const destination = new URL(
    share
      ? share + (alternate.includes("github.io") ? ".html" : "")
      : "?lang=" +
          (zh ? "zh" : "en") +
          (hiring ? "#/web-recruit" : "#/web-seeker"),
    alternate || location.href,
  );
  const tags = retry.searchParams.getAll("utm_source");
  if (
    tags.length === 1 &&
    [
      "github",
      "profile",
      "linkedin",
      "class",
      "phd",
      "v2ex",
      "devto",
      "juejin",
      "eleduck",
      "x",
      "2ai",
      "ai55",
      "atb",
      "maimai",
      "reddit",
    ].includes(tags[0].toLowerCase())
  )
    destination.searchParams.set("utm_source", tags[0].toLowerCase());
  if (retry.searchParams.get("am_test") === "1")
    destination.searchParams.set("am_test", "1");
  const title = hiring
    ? zh
      ? "猎头工作台"
      : "Recruiter workspace"
    : zh
      ? "求职工作台"
      : "Job seeker workspace";
  const message = failed
    ? zh
      ? "工作台加载失败，请检查网络后重试。"
      : "Could not load the workspace. Check your connection and retry."
    : slow
      ? zh
        ? "仍在准备工作台，可以继续等待或重新加载。"
        : "Still opening the workspace. You can wait or reload."
      : zh
        ? "正在准备工作台…"
        : "Opening your workspace…";
  return (
    <div className="am-boot" data-boot-failed={failed || undefined}>
      <strong>{title}</strong>
      {!failed && <div role="progressbar" aria-label={message} />}
      <p role="status">{message}</p>
      {(failed || slow) && wechat && (
        <p>也可点微信右上角「…」，选择「在浏览器打开」。</p>
      )}
      {(failed || slow) && (
        <a href={retry.href}>{zh ? "重新加载当前页面" : "Reload this page"}</a>
      )}
      {(failed || slow) && alternate && (
        <a
          href={destination.href}
          target={share ? "_self" : "_blank"}
          rel="noopener noreferrer"
        >
          {share && zh
            ? "打开备用入口（本地记录不互通）"
            : zh
              ? "改用另一入口（本地记录不互通）"
              : "Open alternate site (separate local records)"}
        </a>
      )}
    </div>
  );
}
