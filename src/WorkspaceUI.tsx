import React, { Fragment } from "react";
import { ChevronRight } from "lucide-react";

export type TrailStep = { label: string; title?: string } & (
  { href: string } | { onClick: () => void }
);

export function WorkspaceTrail({
  t,
  steps,
  current,
}: {
  t: (en: string, zh: string) => string;
  steps: TrailStep[];
  current: string;
}) {
  return (
    <div
      className="ws-trail"
      role="navigation"
      aria-label={t("Current location", "当前位置")}
    >
      {steps.map((step, index) => {
        const className =
          step.title !== undefined ? "plain ws-trail-job" : "plain";
        return (
          <Fragment key={index}>
            {"href" in step ? (
              <a className={className} title={step.title} href={step.href}>
                {step.label}
              </a>
            ) : (
              <button
                type="button"
                className={className}
                title={step.title}
                onClick={step.onClick}
              >
                {step.label}
              </button>
            )}
            <ChevronRight aria-hidden />
          </Fragment>
        );
      })}
      <strong aria-current="page" title={current}>
        {current}
      </strong>
    </div>
  );
}

export function WorkspaceNotice({
  error,
  status,
  scrollToError = false,
}: {
  error: string;
  status?: string;
  scrollToError?: boolean;
}) {
  return (
    <>
      {error &&
        (scrollToError ? (
          <p
            role="alert"
            className="warning"
            ref={(el) => el?.scrollIntoView({ block: "nearest" })}
          >
            {error}
          </p>
        ) : (
          <div role="alert">{error}</div>
        ))}
      {status && (
        <div className="ws-flash" role="status">
          {status}
        </div>
      )}
    </>
  );
}

export function BackupInput({
  label,
  onFile,
}: {
  label: string;
  onFile: (file: File) => void;
}) {
  return (
    <label>
      {label}
      <input
        type="file"
        accept=".json"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          // Reselecting the same file after cancelling must fire change again.
          event.currentTarget.value = "";
          if (file) void onFile(file);
        }}
      />
    </label>
  );
}

// A slow optional panel must not suspend the entire workspace.
export function deferredPanel<P extends { t: (en: string, zh: string) => string }>(load: () => Promise<React.ComponentType<P>>) {
  const Panel = React.lazy(() => load().then(component => ({ default: component })).catch(() => ({
    default: ({ t }: P) => (
      <p role="alert">{t("Could not load this panel. Reload when online.", "面板加载失败，请联网后刷新重试。")}</p>
    ),
  })));
  return (props: P) => (
    <React.Suspense fallback={<p role="status">{props.t("Loading…", "正在加载…")}</p>}>
      <Panel {...props} />
    </React.Suspense>
  );
}
