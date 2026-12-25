import React, { useState as use, useEffect, useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { Brand, local, Site } from "./common";
import { Opening } from "./Opening";
import "./style.css";
import { useTheme } from "./PublicUI";

const loadSeeker = () =>
  import("./WebSeeker").catch(() => ({
    default: ({ zh }: { zh: boolean }) => <Opening zh={zh} failed />,
  }));
const LazySeeker = React.lazy<typeof import("./WebSeeker").default>(loadSeeker);
let WebSeeker: typeof LazySeeker | typeof import("./WebSeeker").default = LazySeeker;
const loadRecruiter = () =>
  import("./Recruiter").catch(() => ({
    default: ({ zh }: { zh: boolean }) => <Opening zh={zh} hiring failed />,
  }));
const LazyRecruiter = React.lazy<typeof import("./Recruiter").default>(loadRecruiter);
let Recruiter: typeof LazyRecruiter | typeof import("./Recruiter").default = LazyRecruiter;
const StartWorkspace = React.lazy<typeof import("./Recruiter").StartWorkspace>(
  () =>
    import("./Recruiter")
      .then(({ StartWorkspace }) => ({ default: StartWorkspace }))
      .catch(() => ({
        default: ({ zh }: { zh: boolean }) => <Opening zh={zh} failed />,
      })),
);
const Workspace = React.lazy<typeof import("./Workspace").default>(() =>
  import("./Workspace").catch(() => ({
    default: ({ zh }: { zh: boolean }) => <Opening zh={zh} failed />,
  })),
);

function preference(key: string, value?: string) {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function Root() {
  const [outdated, flag] = use(false);
  useEffect(() => {
    if (!local || location.hash.startsWith("#/web-")) return;
    const script = document
      .querySelector('script[type="module"][src*="assets/index-"]')
      ?.getAttribute("src");
    if (!script) return;
    const check = async () => {
      if (location.hash.startsWith("#/web-")) return;
      try {
        const r = await fetch("/", { cache: "no-store" });
        if (r.ok && !(await r.text()).includes(script)) flag(true);
      } catch {
        /* Keep the open workspace usable while offline. */
      }
    };
    addEventListener("focus", check);
    addEventListener("hashchange", check);
    return () => {
      removeEventListener("focus", check);
      removeEventListener("hashchange", check);
    };
  }, []);
  const requestedLanguage = new URLSearchParams(location.search).get("lang");
  const [hash, H] = use(location.hash),
    [zh, Z] = use(
      (
        (requestedLanguage === "zh" || requestedLanguage === "en"
          ? requestedLanguage
          : null) ||
        preference("language") ||
        navigator.language
      )
        .toLowerCase()
        .startsWith("zh"),
    );
  const { dark, theme } = useTheme();
  useLayoutEffect(() => {
    const change = () => {
      H(location.hash);
      const lang = new URLSearchParams(location.search).get("lang");
      if (lang === "en" || lang === "zh") Z(lang === "zh");
    };
    // A deep link can arrive between the initial render and listener setup.
    addEventListener("popstate", change);
    change();
    addEventListener("hashchange", change);
    return () => {
      removeEventListener("hashchange", change);
      removeEventListener("popstate", change);
    };
  }, []);
  const [, route = "", rawPage, id] = hash.split("/");
  const page = (rawPage || "today").split("?")[0].toLowerCase();
  useLayoutEffect(() => {
    const share = (route === "web-seeker" && zh && document.documentElement.hasAttribute("data-jobs")) ||
      (route === "web-recruit" && document.documentElement.hasAttribute("data-recruit") &&
        document.querySelector('meta[property="og:locale"]')?.getAttribute("content") === (zh ? "zh_CN" : "en_US"));
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", share
        ? document.querySelector('meta[property="og:description"]')!.getAttribute("content")!
        : tDescription(zh));
    document.documentElement.lang = zh ? "zh-CN" : "en";
    document.title = share ? document.querySelector('meta[property="og:title"]')!.getAttribute("content")! :
      route === "web-seeker" ? (zh ? "千里策 · 求职助手" : "Job search · ApplyMentor") :
      route === "web-recruit" ? (zh ? "千里策 · 猎头工作台" : "Recruiting · ApplyMentor") :
      zh ? "千里策 · 开源猎头与求职工作台 | ApplyMentor"
      : "ApplyMentor · Technical recruiting and job search";
  }, [zh, route]);
  // Only a navigation should reset the reader's position, not a language change.
  useLayoutEffect(() => {
    if (
      hash === "#/demo/job/demo0" &&
      new URLSearchParams(location.search).get("exercise") === "retry"
    ) {
      const section = document.getElementById("section-practice");
      section?.focus();
      section?.scrollIntoView();
      return;
    }
    if (route === "features" || route === "capabilities")
      document.getElementById(route)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [hash, route]);
  const t = (a: string, b: string) => (zh ? b : a),
    props = {
      t,
      zh,
      toggle: () => {
        preference("language", zh ? "en" : "zh");
        const url = new URL(location.href);
        url.searchParams.set("lang", zh ? "en" : "zh");
        if (
          route === "demo" &&
          ["developer", "tech", "retail"].includes(
            url.searchParams.get("case") || "",
          )
        ) {
          url.searchParams.set("case", zh ? "tech" : "developer");
          if (page === "job" && !/^demo[0-2]$/.test(id || ""))
            url.hash = "/demo/discover";
          location.assign(url.toString());
          return;
        }
        history.replaceState(history.state, "", url);
        Z(!zh);
      },
      dark,
      theme,
      route,
      page,
      id,
    };
  useEffect(() => {
    if (!["app", "demo", "recruit", "demo-recruit"].includes(route)) return;
    if (!route.startsWith("demo") && !local) return;
    sessionStorage.setItem("applymentor.last.#/" + route, hash);
    if (local && !route.startsWith("demo"))
      localStorage.setItem("applymentor.mode", route);
  }, [hash, route]);
  if (route === "try" || (route === "start" && !local))
    return <Site {...props} />;
  if (route === "start")
    return (
      <React.Suspense fallback={<Opening zh={zh} />}>
        <StartWorkspace {...{ t, zh, local }} />
      </React.Suspense>
    );
  if (route === "web-seeker")
    return (
      <React.Suspense fallback={<Opening zh={zh} />}>
        <WebSeeker zh={zh} toggle={props.toggle} />
      </React.Suspense>
    );
  if (
    route === "web-recruit" ||
    route === "demo-recruit" ||
    (route === "recruit" && local)
  )
    return (
      <React.Suspense fallback={<Opening zh={zh} hiring />}>
        <Recruiter
          key={route}
          {...props}
          hash={hash}
          demo={route === "demo-recruit"}
          web={route === "web-recruit"}
        />
      </React.Suspense>
    );
  if (route === "demo" || (route === "app" && local))
    return (
      <React.Suspense fallback={<Opening zh={zh} />}>
        {outdated && (
          <div role="alert" className="warning">
            {t(
              "Update available. Save drafts before reloading.",
              "发现新版本，请保存草稿后刷新。",
            )}{" "}
            <button onClick={() => location.reload()}>
              {t("Reload", "刷新")}
            </button>
          </div>
        )}
        <Workspace
          key={
            route +
            (route === "demo" &&
            !new URLSearchParams(location.search).has("case")
              ? zh
                ? "zh"
                : "en"
              : "")
          }
          {...props}
          demo={route === "demo"}
        />
      </React.Suspense>
    );
  if ((route === "app" || route === "recruit") && !local)
    return (
      <main className="reading">
        <Brand zh={zh} />
        <h1>{t("Local workspace required", "请使用本地工作台")}</h1>
        <p>
          {t(
            "This link opens the installed app. To work in the browser instead, choose a workspace. Local installation data will stay separate.",
            "这个链接用于本机安装版。也可选择下面的免安装工作台，安装版资料不会自动带入网页。",
          )}
        </p>
        <div className="actions">
          <a className="btn primary" href="#/web-recruit">
            {t("Recruiter workspace", "猎头工作台")}
          </a>
          <a className="btn" href="#/web-seeker">
            {t("Job seeker workspace", "求职工作台")}
          </a>
        </div>
        <a href="#/install">{t("Install locally", "本地安装")}</a>
      </main>
    );
  return <Site {...props} />;
}
const tDescription = (zh: boolean) =>
  zh
    ? "千里策是本地开源的技术人才寻访与求职工作台。猎头从论文和 GitHub 代码贡献找人、核对依据和跟进，求职者找岗位、改简历、跟踪投递、练面试。简历无需上传，AI 可选。"
    : "ApplyMentor helps recruiters find candidates through papers and GitHub contributions. Job seekers find jobs, tailor résumés, track applications and practise interviews locally.";
// The existing LinkedIn preview card points at the Chinese landing URL.
// Normalize only a fresh arrival, before React reads the URL. Do not save a preference.
if (
  location.pathname === "/applymentor/" &&
  location.search === "?lang=zh" &&
  !location.hash &&
  (
    performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined
  )?.type === "navigate" &&
  /^https:\/\/(?:www\.)?linkedin\.com(?:\/|$)/i.test(document.referrer)
) {
  history.replaceState(history.state, "", "?lang=en");
}

async function mount() {
  const draft = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
    "#startup #job-draft, #startup #recruit-draft",
  );
  const route = draft instanceof HTMLTextAreaElement ? "#/web-recruit" : "#/web-seeker";
  if (draft && location.hash === route) {
    // Keep the native field usable while the workspace downloads. Avoid
    // replacing the focused input halfway through a Chinese IME composition.
    const progress = document.querySelector("#startup [role=progressbar]");
    progress?.setAttribute("aria-label", document.documentElement.lang.startsWith("zh")
      ? "正在准备工作台…" : "Opening your workspace…");
    function keepDraft() {
      draft.dispatchEvent(new Event("workspace-failed", { bubbles: true }));
      window.addEventListener("hashchange", () => {
        createRoot(document.getElementById("root")!).render(<Root />);
      }, { once: true });
    }
    async function finishComposition(field: HTMLTextAreaElement | HTMLInputElement) {
      if (field.dataset.composing) {
        await new Promise<void>((resolve) => {
          const done = () => {
            field.removeEventListener("blur", done);
            field.removeEventListener("compositionend", done);
            resolve();
          };
          field.addEventListener("blur", done);
          field.addEventListener("compositionend", done);
        });
      }
    }
    if (draft instanceof HTMLTextAreaElement) {
      const loaded = await loadRecruiter();
      await finishComposition(draft);
      if (location.hash === route && draft.value && !("takeRecruitDraft" in loaded)) {
        return keepDraft();
      }
      if (location.hash === route && "takeRecruitDraft" in loaded) {
        loaded.takeRecruitDraft(draft);
        Recruiter = loaded.default;
      }
    } else {
      const loaded = await loadSeeker();
      await finishComposition(draft);
      if (location.hash === route && draft.value && !("takeDraft" in loaded)) {
        return keepDraft();
      }
      if (location.hash === route && "takeDraft" in loaded) {
        loaded.takeDraft(draft);
        WebSeeker = loaded.default;
      }
    }
  }
  createRoot(document.getElementById("root")!).render(<Root />);
}
void mount();
