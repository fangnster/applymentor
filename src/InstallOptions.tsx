import React, { useEffect, useRef, useState } from "react";
import { Download, X, Check, RefreshCw } from "lucide-react";
import "./install.css";

type Status = "preparing" | "ready" | "waiting" | "failed" | "unsupported";
type Text = (en: string, zh: string) => string;
let status: Status = "preparing";
let started = false;
let registration: ServiceWorkerRegistration | undefined;
const listeners = new Set<() => void>();
function report(next: Status) {
  status = next;
  listeners.forEach((update) => update());
}

function observe(reg: ServiceWorkerRegistration) {
  registration = reg;
  function refresh() {
    if (reg.waiting && reg.active) report("waiting");
    else if (reg.active?.state === "activated") report("ready");
    else if (reg.installing || reg.active) report("preparing");
    else report("failed");
  }
  function watch() {
    reg.installing?.addEventListener("statechange", refresh);
    refresh();
  }
  reg.addEventListener("updatefound", watch);
  navigator.serviceWorker.addEventListener("controllerchange", refresh);
  watch();
  navigator.serviceWorker.ready.then(refresh);
}
async function check() {
  try {
    if (!registration || (!registration.active && !registration.installing)) {
      observe(
        await navigator.serviceWorker.register("./sw.js", {
          scope: "./",
          updateViaCache: "none",
        }),
      );
    } else if (!registration.waiting && !registration.installing)
      await registration.update();
  } catch {
    if (!registration?.active) report("failed");
  }
}
function start() {
  if (started) return;
  started = true;
  // The Python workspace at the loopback root has its own update mechanism.
  if (
    !import.meta.env.PROD ||
    !("serviceWorker" in navigator) ||
    (location.protocol !== "https:" &&
      !location.pathname.startsWith("/applymentor/"))
  ) {
    report("unsupported");
    return;
  }
  const init = () => {
    void check();
    addEventListener("online", check);
    let checked = Date.now();
    const periodic = () => {
      if (
        !document.hidden &&
        navigator.onLine &&
        Date.now() - checked >= 4 * 3600000
      ) {
        checked = Date.now();
        void check();
      }
    };
    document.addEventListener("visibilitychange", periodic);
    setInterval(periodic, 4 * 3600000);
  };
  init();
}

export default function InstallOptions({
  t,
  compact = false,
  repo,
}: {
  t: Text;
  compact?: boolean;
  repo?: string;
}) {
  const [phase, setPhase] = useState(status);
  const [installed, setInstalled] = useState(
    matchMedia("(display-mode: standalone)").matches ||
      !!(navigator as any).standalone,
  );
  const [online, setOnline] = useState(navigator.onLine);
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const panel = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const sync = () => setPhase(status);
    const done = () => setInstalled(true);
    const net = () => setOnline(navigator.onLine);
    listeners.add(sync);
    start();
    sync();
    addEventListener("appinstalled", done);
    addEventListener("online", net);
    addEventListener("offline", net);
    return () => {
      listeners.delete(sync);
      removeEventListener("appinstalled", done);
      removeEventListener("online", net);
      removeEventListener("offline", net);
    };
  }, []);
  const ready = phase === "ready" || phase === "waiting";
  const label = !online
    ? t("Offline", "离线")
    : phase === "waiting"
      ? t("Update ready", "更新就绪")
      : installed
        ? t("Offline access", "离线使用")
        : t("Install app", "安装到桌面");
  const stateText = {
    preparing: t(
      "Preparing both workspaces for offline use…",
      "正在准备两个工作台的离线资源…",
    ),
    ready: t("Both workspaces are ready offline", "两个工作台均已支持离线打开"),
    waiting: t(
      "Update downloaded. Save your work and close all ApplyMentor windows to switch versions.",
      "新版已下载。保存编辑并关闭千里策的所有窗口和标签页，下次打开自动更新。",
    ),
    failed: t(
      "Offline setup incomplete. Reconnect and retry.",
      "离线资源未准备好，请联网重试。",
    ),
    unsupported: t(
      "Offline launch unavailable here. Open the HTTPS site in a supported browser.",
      "当前环境不支持离线启动，请用支持的浏览器打开 HTTPS 网站。",
    ),
  };
  async function install() {
    const prompt = (window as any).amInstall;
    if (
      !installed &&
      prompt &&
      online &&
      phase !== "waiting" &&
      phase !== "failed"
    ) {
      (window as any).amInstall = null;
      setBusy(true);
      try {
        await prompt.prompt();
        if ((await prompt.userChoice).outcome === "accepted")
          setInstalled(true);
        else setManual(true);
      } catch {
        setManual(true);
      } finally {
        setBusy(false);
      }
    } else setManual(!installed);
    if (compact) panel.current?.showModal();
  }
  const details = (
    <div className="am-install-info">
      <p role="status">
        <strong>{stateText[phase]}</strong>
      </p>
      {phase === "failed" && online && (
        <button
          type="button"
          onClick={() => {
            report("preparing");
            void check();
          }}
        >
          {t("Retry offline setup", "重新准备离线资源")}
        </button>
      )}
      {!installed &&
        (manual || !compact) &&
        /MicroMessenger/i.test(navigator.userAgent) && (
          <p>
            {t(
              "In WeChat, tap … and open in your browser first. Export your records before switching browsers.",
              "在微信里，先点右上角「…」选择「在浏览器打开」。换浏览器前请先导出备份，记录不会自动同步。",
            )}
          </p>
        )}
      {!installed && (manual || !compact) && (
        <p>
          {t(
            "Use the install icon in Chrome’s address bar or Apps in Edge. On iPhone or iPad, use Safari → Share → Add to Home Screen. On Mac, choose File → Add to Dock.",
            "Chrome 可点地址栏安装图标，Edge 可在「应用」中安装。iPhone 或 iPad 用 Safari 分享到主屏幕，Mac Safari 选「文件 → 添加到程序坞」。",
          )}
        </p>
      )}
      <p>
        {t(
          "Once ready, edit résumés, track jobs, practise interviews and manage shortlists and follow-ups offline. Live searches and cloud AI need internet. Use screenshot recognition online once before going offline.",
          "准备好后可离线改简历、跟踪投递、练面试、管理名单和跟进。实时检索和云端 AI 需要联网。截图识别请先联网成功使用一次。",
        )}
      </p>
      <p>
        {t(
          "The faster site can supply verified public files. Your records stay on this site, in this browser profile. Updates apply automatically after all windows close. Export a backup before switching devices, sites or browsers.",
          "自动选用更快的线路下载公开文件，记录仍留在当前站点和浏览器。更新在所有窗口关闭后生效。换站、换设备或清理数据前请先备份。",
        )}
      </p>
    </div>
  );
  const Icon =
    phase === "waiting" ? RefreshCw : installed && ready ? Check : Download;
  if (compact)
    return (
      <>
        <button
          className="plain am-install"
          aria-label={label}
          title={label}
          type="button"
          onClick={install}
          disabled={busy}
          aria-haspopup="dialog"
          data-status={phase}
        >
          <Icon aria-hidden />
          <span>{label}</span>
        </button>
        <dialog
          ref={panel}
          className="am-install-panel"
          aria-label={t("Desktop & offline access", "桌面与离线使用")}
        >
          <div className="spread">
            <strong>{t("Desktop & offline access", "桌面与离线使用")}</strong>
            <button
              type="button"
              aria-label={t("Close", "关闭")}
              onClick={() => panel.current?.close()}
            >
              <X />
            </button>
          </div>
          {details}
        </dialog>
      </>
    );
  return (
    <>
      {!installed && (
        <button
          className="primary"
          type="button"
          disabled={busy}
          onClick={install}
        >
          {t("Install desktop app", "一键安装到桌面")}
        </button>
      )}
      {details}
      <div className="actions">
        <a className="btn" href="#/web-recruit">
          {t("Open recruiter workspace", "打开猎头工作台")}
        </a>
        <a className="btn" href="#/web-seeker">
          {t("Open job search", "打开求职工作台")}
        </a>
      </div>
      <a href={repo + "/blob/main/" + t("README.md", "README.zh-CN.md")}>
        {t("Advanced setup on GitHub", "高级部署说明 · GitHub")} ↗
      </a>
    </>
  );
}
