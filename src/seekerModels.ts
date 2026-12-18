import type { T } from "./webJobs";

export type ModelSettings = {
  provider: "deepseek" | "qwen";
  model: string;
  secret: string;
  workspace: string;
};
export const defaults: ModelSettings = {
  provider: "deepseek",
  model: "deepseek-flash",
  secret: "",
  workspace: "",
};
export function endpoint(s: ModelSettings) {
  if (s.provider === "deepseek")
    return "https://api.deepseek.com/chat/completions";
  if (
    s.provider !== "qwen" ||
    (s.workspace && !/^[a-z0-9][a-z0-9-]{0,62}$/i.test(s.workspace))
  )
    return "";
  const host = s.workspace
    ? s.workspace + ".cn-beijing.maas.aliyuncs.com"
    : "dashscope.aliyuncs.com";
  return "https://" + host + "/compatible-mode/v1/chat/completions";
}
export const providerLabel = (s: ModelSettings, t: T) =>
  s.provider === "qwen" ? t("Qwen · Beijing", "通义千问 · 北京") : "DeepSeek";
export function usable(s: ModelSettings) {
  return (
    !!endpoint(s) &&
    /^[\w.-]{1,80}$/.test(s.model) &&
    /^[!-~]{6,512}$/.test(s.secret)
  );
}
export const redact = (value: string) =>
  value
    .replace(
      /(?:https?:\/\/|www\.)[^\s]+|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[ ()-]*){8,}[0-9a-z]?|\bsk-[\w-]{8,}/gi,
      "[•••]",
    )
    .replace(
      /^(?:姓名|住址|电话|邮箱|name|address|phone|email)\s*[:：].*$/gim,
      "[•••]",
    );
export async function ask(
  s: ModelSettings,
  preview: string,
  signal: AbortSignal,
  test = false,
) {
  if (!usable(s)) throw Error("settings");
  if (!preview.trim() || preview.includes(s.secret)) throw Error("input");
  const response = await fetch(endpoint(s), {
    method: "POST",
    signal,
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + s.secret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: s.model,
      stream: false,
      max_tokens: test ? 16 : 1200,
      ...(s.provider === "deepseek"
        ? { thinking: { type: "disabled" } }
        : { enable_thinking: false }),
      messages: [{ role: "user", content: preview }],
    }),
  });
  if (!response.ok)
    throw Error(
      (
        {
          401: "auth",
          403: "auth",
          402: "funds",
          429: "limit",
          404: "model",
          400: "model",
        } as Record<number, string>
      )[response.status] || "provider",
    );
  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw Error("empty");
  const tokens = data.usage?.total_tokens;
  return {
    content: content.replaceAll(s.secret, "[•••]").trim().slice(0, 15000),
    tokens: Number.isSafeInteger(tokens) && tokens >= 0 ? tokens : null,
    truncated: data.choices[0].finish_reason === "length",
  };
}
export function explain(code: string, t: T) {
  const errors: Record<string, string> = {
    auth: t(
      "Check your API key, permissions and region.",
      "请检查密钥、接口权限和地域。",
    ),
    funds: t("Check your provider balance.", "请检查服务商账户余额。"),
    limit: t(
      "Service rate or quota limit reached.",
      "请求过多或额度不足，请稍后再试。",
    ),
    model: t(
      "Check the selected model and endpoint.",
      "请核对模型名称与业务空间是否匹配。",
    ),
    empty: t("The model returned no text.", "模型没有返回可用文字。"),
    input: t(
      "Check the preview and remove credentials.",
      "请检查预览内容，不要在正文里填写密钥。",
    ),
    provider: t(
      "The provider is temporarily unavailable.",
      "模型服务暂时不可用。",
    ),
    timeout: t(
      "Timed out. Check usage before retrying.",
      "请求超时，重试前请核对用量。",
    ),
  };
  return (
    errors[code] ||
    t(
      "Connection failed. Check connectivity and browser access. No automatic retry.",
      "连接失败，请检查网络和浏览器跨域访问。不会自动重试。",
    )
  );
}
