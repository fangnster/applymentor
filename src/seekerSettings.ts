import type { T } from "./webJobs";

export type ModelSettings = {
  provider: "deepseek" | "qwen" | "openai" | "claude";
  model: string;
  secret: string;
  workspace: string;
};
export const models = {
  deepseek: ["deepseek-flash", "deepseek-v4-pro"],
  qwen: ["qwen-plus", "qwen-turbo", "qwen-max"],
  openai: ["gpt-6.2-sol", "gpt-6-luna"],
  claude: ["claude-haiku-5-5", "claude-sonnet-5-5"],
};
export const keyPages = {
  deepseek: "https://platform.deepseek.com/api_keys",
  qwen: "https://help.aliyun.com/zh/model-studio/get-api-key",
  openai: "https://platform.openai.com/api-keys",
  claude: "https://platform.claude.com/settings/keys",
};
export function fresh(provider: ModelSettings["provider"]): ModelSettings {
  return { provider, model: models[provider][0], secret: "", workspace: "" };
}
export const defaults = fresh("deepseek");
export function endpoint(s: ModelSettings) {
  if (s.provider === "openai")
    return "https://api.openai.com/v1/chat/completions";
  if (s.provider === "claude") return "https://api.anthropic.com/v1/messages";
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
  ({
    qwen: t("Qwen · Beijing", "通义千问 · 北京"),
    deepseek: "DeepSeek",
    openai: "OpenAI",
    claude: "Claude · Anthropic",
  })[s.provider];
export function usable(s: ModelSettings) {
  return (
    !!endpoint(s) &&
    !/^sk-/i.test(s.model) &&
    !/^sk-/i.test(s.workspace) &&
    /^[\w.-]{1,80}$/.test(s.model) &&
    /^[!-~]{6,512}$/.test(s.secret)
  );
}
