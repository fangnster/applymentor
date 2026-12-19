import React, { useRef, useState } from "react";

type Text = (en: string, zh: string) => string;
export type Topic = "verify" | "outreach" | "resume" | "credit" | "sites";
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
  children,
}: {
  t: Text;
  topic: Topic;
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
        onClose={() => show(false)}
      >
        <button
          type="button"
          style={{ float: "right" }}
          onClick={() => dialog.current.close()}
        >
          {t("Close", "关闭")}
        </button>
        {active && <ToolContent t={t} mode={topic} />}
      </dialog>
    </>
  );
}
