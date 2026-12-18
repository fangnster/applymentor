import React, { useEffect, useRef, useState } from "react";
import { ImagePlus, Globe } from "lucide-react";
import { savedLink, onlyLink, publicDetail, withText } from "./postingImport";
import { screenshotText } from "./postingOcr";
import { readPosting } from "./jobSearch";
import { safeLink, type Listing, type T } from "./webJobs";

export function PostingInput({
  job,
  change,
  t,
  busy,
  setBusy,
}: {
  job: Listing;
  change: React.Dispatch<React.SetStateAction<Listing>>;
  t: T;
  busy: boolean;
  setBusy: (b: boolean) => void;
}) {
  const [message, say] = useState("");
  const running = useRef<AbortController | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const raw = onlyLink(job.summary)
    ? job.summary.trim()
    : !job.summary.trim()
      ? job.url
      : "";
  const url = publicDetail(raw.trim());
  useEffect(
    () => () => {
      running.current?.abort();
      setBusy(false);
    },
    [],
  );
  function cancel() {
    running.current?.abort();
    running.current = null;
    setBusy(false);
    say("");
  }
  async function recognize(image?: File) {
    if (running.current || (!image && !url)) return;
    if (
      image &&
      (!/^image\/(png|jpeg|webp)$/.test(image.type) ||
        image.size > 12 * 1024 * 1024)
    ) {
      say(
        t(
          "Choose a PNG, JPEG or WebP under 12 MB.",
          "请选择 12 MB 以内的 PNG、JPEG 或 WebP 截图。",
        ),
      );
      return;
    }
    const ctrl = new AbortController();
    running.current = ctrl;
    setBusy(true);
    const timer = setTimeout(() => ctrl.abort(), image ? 240000 : 35000);
    say(
      image
        ? t(
            "Loading recognition files (0/3). You can cancel and paste text instead.",
            "正在加载识别资源（0/3）。网络慢时可取消并直接贴正文。",
          )
        : t("Reading public posting…", "正在读取公开职位…"),
    );
    try {
      if (image) {
        const text = await screenshotText(image, ctrl.signal, (count) => {
          if (running.current !== ctrl) return;
          say(
            count === 3
              ? t("Reading your screenshot locally…", "正在本机识别截图…")
              : t(
                  "Loading recognition files (" +
                    count +
                    "/3). You can cancel and paste text instead.",
                  "正在加载识别资源（" +
                    count +
                    "/3）。网络慢时可取消并直接贴正文。",
                ),
          );
        });
        ctrl.signal.throwIfAborted();
        const old = raw ? "" : job.summary.trim();
        const combined = [old, text].filter(Boolean).join("\n");
        if (combined.length > 16000) throw Error("length");
        change(withText({ ...job, url: savedLink(raw) || job.url }, combined));
        say(
          t(
            "Check the recognised text, company and numbers. You can add another screenshot.",
            "请核对识别文字、公司和数字。可以继续追加下一张截图。",
          ),
        );
      } else {
        const result = await readPosting(url, ctrl.signal);
        ctrl.signal.throwIfAborted();
        change(withText(job, result.text, { ...result, url }));
        say(
          t(
            "Read from a public index. Verify the employer, location and vacancy on the original site.",
            "已读取公开索引。请核对公司、地点和原站在招状态。",
          ),
        );
      }
    } catch (e) {
      if (running.current !== ctrl) return;
      const reason = e instanceof Error ? e.message : "";
      if (image)
        say(
          ctrl.signal.aborted || reason === "resources"
            ? t(
                "Recognition files could not load. Retry on a stable connection, paste text or use the downloaded single-file edition.",
                "识别资源加载超时或失败。可重试、粘贴正文，或打开已下载的单文件版。",
              )
            : reason === "length"
              ? t(
                  "Too much text. Shorten the description first.",
                  "超过 16000 字，请精简正文后重试。",
                )
              : t(
                  "No clear text found. Enter a job title to save now and add a clearer screenshot later.",
                  "未识别出清晰文字。可先填职位名收藏，之后再补截图。",
                ),
        );
      else {
        change((m) => ({ ...m, url, summary: "" }));
        say(
          reason === "closed"
            ? t(
                "This role appears closed. Check the source before proceeding.",
                "岗位可能已关闭，请先回原站核实。",
              )
            : t(
                "Could not read the public page. Link kept. Save it now or add text or a screenshot.",
                "未能读取公开页，已保留链接。可直接收藏，或补充正文、截图。",
              ),
        );
      }
    } finally {
      clearTimeout(timer);
      ctrl.abort();
      if (running.current === ctrl) {
        running.current = null;
        setBusy(false);
      }
    }
  }
  function paste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const image = Array.from(e.clipboardData.files).find((f) =>
      f.type.startsWith("image/"),
    );
    if (image) {
      e.preventDefault();
      void recognize(image);
      return;
    }
    const text = e.clipboardData.getData("text/plain").trim();
    if (onlyLink(text)) return;
    const html = e.clipboardData.getData("text/html");
    if (!html || html.length > 600000) return;
    const template = document.createElement("template");
    template.innerHTML = html;
    const links = new Map<string, string>();
    for (const a of template.content.querySelectorAll("a[href]")) {
      const link = publicDetail(a.getAttribute("href") || "");
      if (link && !links.get(link))
        links.set(link, a.textContent.trim().slice(0, 250));
    }
    if (links.size === 1) {
      const [[link, title]] = links;
      change((m) => ({ ...m, title: m.title || title, url: m.url || link }));
    }
  }
  return (
    <div className="ws-capture">
      <div className="ws-row">
        <b>{t("Paste one job", "粘贴一个职位")}</b>
        <input
          hidden
          type="file"
          ref={file}
          accept="image/png,image/jpeg,image/webp"
          aria-label={t("Screenshot file", "截图文件")}
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void recognize(f);
          }}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => file.current?.click()}
        >
          <ImagePlus />
          {t("Choose screenshot", "选择截图")}
        </button>
      </div>
      <textarea
        ref={area}
        aria-label={t("Job description", "岗位描述")}
        placeholder={t(
          "Paste a job URL, screenshot or description here",
          "在这里粘贴职位网址、截图或招聘正文",
        )}
        value={job.summary}
        onPaste={paste}
        maxLength={16000}
        rows={raw ? 2 : 5}
        disabled={busy}
        onChange={(e) => {
          say("");
          const value = e.target.value;
          change((m) =>
            onlyLink(value)
              ? { ...m, summary: value, url: savedLink(value) }
              : withText(
                  {
                    ...m,
                    url: onlyLink(m.summary)
                      ? value.trim()
                        ? savedLink(m.summary)
                        : ""
                      : m.url,
                  },
                  value,
                ),
          );
        }}
      />
      {raw && url ? (
        <div className="ws-capture">
          <small>
            {t(
              "Save now or read the description first. Only this public link is sent to Parallel when you click Read. No résumé.",
              "可直接收藏，也可先读取正文。点击读取后仅向 Parallel 发送下方公开链接，不含简历。",
            )}
          </small>
          <small>{url}</small>
          <button
            className="primary"
            type="button"
            disabled={busy}
            onClick={() => void recognize()}
          >
            <Globe />
            {t("Read posting", "读取职位")}
          </button>
        </div>
      ) : raw ? (
        <div>
          <p>
            {t(
              "Use a direct HTTPS job link from LinkedIn, JobsDB HK, Liepin, 51job, BOSS or Maimai. Other HTTPS links can be saved without reading the page.",
              "支持 LinkedIn、香港 JobsDB、猎聘、前程无忧、BOSS 直聘、脉脉的 HTTPS 职位详情链接。其他页面可直接收藏链接，稍后补充正文或截图。",
            )}
          </p>
          {job.summary.trim() && safeLink(raw) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                change({ ...job, summary: "", url: savedLink(raw) });
                area.current?.focus();
              }}
            >
              {t("Keep link and add text", "保留链接并补充正文")}
            </button>
          )}
        </div>
      ) : (
        <small>
          {t(
            "Text and screenshots stay on this device. Check the fields before saving.",
            "文字和截图在本机识别，无需 AI 密钥。请核对下方信息再收藏。",
          )}
        </small>
      )}
      {message && <p role="status">{message}</p>}
      {busy && (
        <button type="button" onClick={cancel}>
          {t("Cancel", "取消")}
        </button>
      )}
    </div>
  );
}
