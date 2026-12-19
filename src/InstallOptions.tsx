import React, { useState, useEffect } from "react";

export default function InstallOptions({
  t,
  repo,
}: {
  t: (en: string, zh: string) => string;
  repo: string;
}) {
  const [ready, set] = useState(!!(window as any).amInstall);
  const [installed, installedNow] = useState(
    matchMedia("(display-mode: standalone)").matches,
  );
  useEffect(() => {
    const refresh = () => set(!!(window as any).amInstall);
    const done = () => {
      installedNow(true);
      set(false);
    };
    addEventListener("beforeinstallprompt", refresh);
    addEventListener("appinstalled", done);
    refresh();
    return () => {
      removeEventListener("beforeinstallprompt", refresh);
      removeEventListener("appinstalled", done);
    };
  }, []);
  return (
    <>
      <section className="box">
        <h2>{t("Add ApplyMentor to your desktop", "把千里策装到桌面")}</h2>
        <p>
          {t(
            "Both workspaces, no developer tools. Opens online. Keep using this browser and site for your records.",
            "求职和猎头两个入口都保留，无需开发环境。启动需要联网，资料保存在当前站点的浏览器里。",
          )}
        </p>
        <div className="actions">
          {installed ? (
            <strong>
              {t("Already running as an app", "正在应用窗口中运行")}
            </strong>
          ) : ready ? (
            <button
              className="primary"
              onClick={async () => {
                const prompt = (window as any).amInstall;
                (window as any).amInstall = null;
                set(false);
                try {
                  await prompt.prompt();
                  if ((await prompt.userChoice).outcome === "accepted")
                    installedNow(true);
                } catch {
                  /* manual instructions remain available */
                }
              }}
            >
              {t("Install desktop app", "一键安装到桌面")}
            </button>
          ) : null}
          <a className="btn" href="#/web-recruit">
            {t("Open recruiter workspace", "打开猎头工作台")}
          </a>
          <a className="btn" href="#/web-seeker">
            {t("Open job search", "打开求职工作台")}
          </a>
        </div>
        {!installed && !ready && (
          <p>
            {t(
              "If available, use the install icon in Chrome’s address bar, Edge → Apps → Install this site, or Safari on Mac → File → Add to Dock. You can also download a file below.",
              "支持时可点 Chrome 地址栏的安装图标，或用 Edge「应用 → 将此站点安装为应用」、Mac Safari「文件 → 添加到程序坞」。也可以直接下载下面的单文件。",
            )}
          </p>
        )}
      </section>
      <h2>
        {t("Prefer a file you can open offline?", "想离线打开？下载单文件")}
      </h2>
      <p>
        {t(
          "Save the HTML file and double-click it on Windows or Mac. Public searches require internet access. Use the same browser and file path. Back up before moving, switching versions or clearing browser data. Records do not sync automatically.",
          "Windows 和 Mac 保存后双击 HTML 即可打开。查公开资料需要联网。请固定浏览器和文件路径，换版本、移动文件或清理浏览器前先导出备份，各版本资料不自动同步。",
        )}
      </p>
      <div className="actions">
        <a
          className="btn primary"
          download="ApplyMentor-Recruiter.html"
          href="./ApplyMentor-Recruiter.html"
        >
          {t("Download recruiter file", "下载猎头版")}
        </a>
        <a
          className="btn"
          download="ApplyMentor.html"
          href="./ApplyMentor.html"
        >
          {t("Download job search file", "下载求职版")}
        </a>
      </div>
      <h2>{t("Full local service · advanced", "完整本机服务 · 进阶")}</h2>
      <p>
        {t(
          "Install Python 3.11+ and Node.js 22.13+ with npm first. Extract the official source ZIP. Double-click the launcher for your system. It installs dependencies and opens your browser. Leave the terminal open while working.",
          "先准备 Python 3.11+ 和 Node.js 22.13+（含 npm）。解压官方源码包，双击对应启动器，首次自动下载依赖并打开浏览器。使用期间保留终端窗口。",
        )}
      </p>
      <p>
        <strong>Windows</strong> · ApplyMentor.cmd　<strong>Mac</strong> ·
        ApplyMentor.command
      </p>
      <div className="actions">
        <a className="btn" href={repo + "/archive/refs/heads/main.zip"}>
          {t("Download source ZIP", "下载官方源码包")} ↗
        </a>
        <a href={repo + "/blob/main/" + t("README.md", "README.zh-CN.md")}>
          {t("English setup guide", "中文安装说明")}
        </a>
      </div>
      <p>
        {t(
          "If the OS blocks the launcher, use the browser version. Do not bypass security warnings. Terminal option for macOS and Linux",
          "如系统拦截启动器，请使用网页版，勿绕过安全提示。macOS 和 Linux 也可在解压目录运行",
        )}
      </p>
      <pre className="box">bash start.sh</pre>
    </>
  );
}
