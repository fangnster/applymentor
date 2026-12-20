import { localLink } from "../analytics/channels.js";
import React, { useRef, useState } from "react";

import { groups, topicNames, type Topic as Focus } from "./roleFocus";
type Text = (en: string, zh: string) => string;
export type Topic =
  "verify" | "outreach" | "resume" | "screen" | "practice" | "sites";
const Content = React.lazy(() =>
  import("./Toolkit").catch(() => ({
    default: ({ t }) => (
      <p role="alert">
        {t(
          "Tools unavailable. Save your work and reload when online.",
          "工具暂不可用，请先保存工作，联网后刷新。",
        )}
      </p>
    ),
  })),
);

export function ToolContent(props: {
  t: Text;
  focus?: Focus;
  mode: Topic | "home" | "library";
  zh?: boolean;
  web?: boolean;
}) {
  return (
    <React.Suspense
      fallback={<p role="status">{props.t("Loading…", "加载中…")}</p>}
    >
      <Content {...props} />
    </React.Suspense>
  );
}

export function ToolButton({
  t,
  topic,
  focus,
  children,
}: {
  t: Text;
  topic: Topic;
  focus?: Focus;
  children: React.ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, show] = useState(false);
  return (
    <>
      <button
        type="button"
        className="link am-tool-link"
        data-topic={topic}
        onClick={() => {
          dialog.current.showModal();
          show(true);
        }}
      >
        {children}
      </button>
      <dialog
        className="am-tool-dialog"
        ref={dialog}
        aria-label={t("Practical toolkit", "实战工具箱")}
        onClose={() => {
          if (!dialog.current?.open) show(false);
        }}
      >
        <button
          type="button"
          style={{ float: "right" }}
          onClick={() => dialog.current.close()}
        >
          {t("Close", "关闭")}
        </button>
        {active && <ToolContent t={t} mode={topic} focus={focus} />}
      </dialog>
    </>
  );
}

type Side = "recruiter" | "seeker";
export function Direction({
  t,
  value,
  change,
  side,
}: {
  t: Text;
  value: Focus;
  change: (value: Focus) => void;
  side: Side;
}) {
  const names = topicNames(t);
  return (
    <select
      aria-label={
        side === "recruiter"
          ? t("Recruiting focus", "寻访方向")
          : t("Job search focus", "求职方向")
      }
      value={value}
      onChange={(e) => change(e.currentTarget.value as Focus)}
    >
      <option value="other">{t("General", "通用方向")}</option>
      {groups(t).map(([label, topics]) => (
        <optgroup label={label} key={label}>
          {topics.map((id) => (
            <option key={id} value={id}>
              {names[id]}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export function ExperienceLink({ side, t }: { side: Side; t: Text }) {
  return (
    <a
      className="am-experience-link"
      href={localLink("./?lang=" + t("en", "zh") + "#/community/" + side)}
      target="_blank"
      rel="noopener noreferrer"
    >
      {t("Related experiences", "相关经验")} ↗
    </a>
  );
}
