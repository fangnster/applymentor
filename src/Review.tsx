import { useState } from "react";
import { api, Field } from "./common";
export async function currentProvider(t: any) {
  const data = await api("providers");
  const provider = data.providers.find((p) => p.id === data.default);
  if (!provider)
    throw Error(
      t(
        "Choose a provider under AI & budget first.",
        "请先在模型与预算中配置服务。",
      ),
    );
  return provider;
}
// Results are proposals only. Nothing returned by a model is dispatched as a tool.
export function ModelReview({
  t,
  run,
  label,
  category,
  prompt,
  onResult,
  disabled = false,
}: any) {
  const [review, set] = useState<any>(null),
    [busy, B] = useState(false);
  return (
    <>
      <button
        disabled={disabled || busy}
        onClick={() =>
          run(async () =>
            set({ provider: await currentProvider(t), prompt, onResult }),
          )
        }
      >
        {label}
      </button>
      <small className="token-note">
        {t(
          "Optional AI · preview first. Sending uses tokens.",
          "可选 AI · 先预览，确认发送才消耗 token。",
        )}
      </small>
      {review && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => set(null)}
        >
          <h2>{t("Review model input", "审核模型输入")}</h2>
          <p>
            {review.provider.base} · {review.provider.model}
          </p>
          <p>
            {t(
              "Your provider may charge for this call. Remove anything you don't want to send.",
              "模型服务可能收费。请移除不希望发送的内容。",
            )}
          </p>
          <Field
            area
            rows={12}
            label={t("Outgoing text", "待发送文本")}
            value={review.prompt}
            set={(prompt) => set({ ...review, prompt })}
          />
          <button onClick={() => set(null)}>{t("Cancel", "取消")}</button>{" "}
          <button
            className="primary"
            disabled={!review.prompt.trim()}
            onClick={() => {
              set(null);
              B(true);
              run(async () => {
                try {
                  const r = await api("ask", {
                    category,
                    prompt: review.prompt,
                    providerId: review.provider.id,
                    revision: review.provider.revision,
                  });
                  review.onResult(r.text);
                } finally {
                  B(false);
                }
              });
            }}
          >
            {t("Send to model", "发送给模型")}
          </button>
        </dialog>
      )}
    </>
  );
}
