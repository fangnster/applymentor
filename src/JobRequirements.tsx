import { useEffect, useRef, useState } from "react";
import { publicPosting, readRequirements } from "./jobSearch";
import type { T } from "./webJobs";

export function JobRequirements({
  url,
  t,
  save,
}: {
  url: string;
  t: T;
  save: (summary: string) => boolean;
}) {
  const latest = useRef(save);
  latest.current = save;
  const [status, set] = useState("");
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  if (!publicPosting(url)) return null;
  async function load() {
    const controller = new AbortController();
    active.current = controller;
    set("busy");
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const result = await readRequirements(url, controller.signal);
      if (!controller.signal.aborted)
        set(latest.current(result) ? "saved" : "failed");
      else set("failed");
    } catch (e) {
      set(e instanceof Error ? e.message : "failed");
    } finally {
      clearTimeout(timer);
    }
  }
  return (
    <div className="ws-tools">
      <button disabled={status === "busy"} onClick={load}>
        {status === "busy"
          ? t("Reading…", "读取中…")
          : t("Load job requirements", "联网读取岗位要求")}
      </button>
      <small>
        {!status
          ? t(
              "Sends only the public posting URL to Parallel. Replaces the job summary if successful.",
              "只向 Parallel 发送这条公开职位网址。成功后用岗位要求替换摘要。",
            )
          : status === "busy"
            ? ""
            : status === "saved"
              ? t(
                  "Saved. Check against the original posting.",
                  "已保存，请对照原站核实。",
                )
              : status === "closed"
                ? t(
                    "This posting appears closed. Check the source.",
                    "原页显示招聘可能已结束，请核对。",
                  )
                : t(
                    "Could not load. Original record unchanged.",
                    "暂时无法读取，原记录未改动。",
                  )}
      </small>
    </div>
  );
}
