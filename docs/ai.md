# Local AI settings and reviewed batches

Open **AI & budget** in the local app. No provider is required for ordinary tracking. Saving settings, opening this page and previewing a batch make no model requests.

## Browser job search

Use **AI settings** inside [the browser edition](https://fangnster.github.io/applymentor/ApplyMentor.html?lang=en) for DeepSeek, Qwen (Beijing), OpenAI or Claude. Only enter a restricted key on a trusted device and page. Browser scripts and extensions may be able to access it. The key lives in page memory and is excluded from backups. The optional connection test sends a short fixed prompt. Review and edit every job-specific request before sending it directly to your provider. Usage can incur fees. [Quick start](seeker.md) · [中文使用说明](seeker.zh-CN.md)

## Connect your own model in the full local workspace

1. Add a name, OpenAI-compatible base URL including its version path (for example `https://example.org/v1`), and model ID. Save one entry per model and choose a default. HTTP is allowed only on localhost, 127.0.0.1 or ::1. Redirects, URL credentials, query strings and fragments are rejected. Keep secrets out of paths, labels, prompts and model IDs.
2. If required, enter **your own** API key. Session storage lives in server memory until restart. OS storage uses the native macOS, Windows or Linux Secret Service keyring. If locked or unavailable, unlock it or explicitly choose session storage. There is no plaintext fallback. Re-enter the key when changing storage. Changing the base URL removes the old association. Removing a provider deletes its saved key. A keyless local model also works.
3. **List models** explicitly requests `GET /models`. **Test** sends “Reply OK.” to `POST /chat/completions` and may incur charges. A provider can support chat without supporting model listing. The default output cap is 2,048 tokens (`max_tokens`).
4. Legacy `APPLYTRELLIS_AI_BASE_URL`, `APPLYTRELLIS_AI_MODEL` and optional `APPLYTRELLIS_AI_KEY` remain available as an environment entry. These credentials are never copied to another entry. To use priced calls, add a separate provider and enter your key there.

## Understand the limits

Prices are USD per million input and output tokens. Leave missing prices blank. Enter zero only for genuinely free usage. Daily and monthly limits apply across all providers and categories in this local workspace. Both periods use UTC request start time. A blank limit disables that period. Manual calls and connection tests can run without limits. Batches require at least one positive token or USD limit. USD limits require both prices. Token limits count input plus output.

Before sending, the server locks the local SQLite ledger, checks active limits and commits a reservation. It allows one input token per UTF-8 byte plus 64 for message framing and reserves the output cap. Concurrent requests see outstanding reservations. A batch must fit at review submission. Each job is checked again immediately before dispatch, so intervening usage can pause remaining work.

Reported prompt and completion counts replace the estimate when both are valid. Missing counts, errors and interrupted requests retain the estimate because charges may have occurred. Unknown prices are excluded from displayed dollar totals and counted separately. Uncertain usage blocks further capped calls in that period. Unknown costs also block dollar-capped calls. Open Request history and verify actual token counts and, if available, billed USD against provider records before continuing. Never guess a zero charge. Price edits apply only to future calls. Local limits cannot guarantee the provider invoice. Different tokenization, fees, other clients and incorrect prices can change actual costs. Set a provider-side spending limit too.

## Review and recover

Select jobs individually or start with the first three. Five is the maximum per batch. Review the exact prompts, destination and estimate before approving. Each prompt includes the saved company, title, location and job description. Résumé text is opt-in. Verify generated claims before reuse. No task submits an application.

Approval is single-use. A fresh approval can incur new charges for the same jobs. Tasks run sequentially in one server process. Pause and cancel affect waiting jobs. A request already sent can finish and incur charges. Resume continues queued tasks only. Restart pauses remaining work and marks in-flight requests interrupted. A provider edit or credential change invalidates previous approvals. Cancel and review the remaining jobs again if the provider revision changes. Check provider history before deliberately starting a new batch.

Results stay in batch history by job and source version. Changed jobs are skipped before dispatch. If a source changes after dispatch, its draft remains attached to the earlier version. No workspace text is overwritten. Copy reviewed text manually. Prompts, optional résumé excerpts, results and usage metadata persist locally in SQLite outside the workspace JSON export. Single manual calls retain usage metadata only. Clearing local data deletes this history, limits and saved provider entries once active requests finish. Environment variables and provider-side records remain.

## Local API

Under `/api/v1`, use `GET /providers`, `POST /providers`, `POST /providers/default`, `DELETE /providers/{id}`, and explicit `POST /providers/models` or `POST /providers/test`. Read `/usage`, read or replace `/budgets` via GET or PUT, and send `{"prompt":"…","category":"manual"}` to `POST /ask` for `{"text":"…"}`. Category is optional and local. Include the default providerId and revision from the providers response to reject changed destinations. Verify uncertain finished records with POST /usage/{id}/reconcile and actual input, output and optional billed USD. Send job IDs in `jobs`, an `instruction` and optional boolean `resume` to `POST /batches/preview`. After review, post the same fields with the returned `review` token to `/batches`. Read `/tasks` and `/batches`, or POST to `/batches/{id}/pause`, `/resume` or `/cancel` under that batch.

## 中文速览

在本地应用的「模型与预算」中添加自己的模型和密钥。默认仅保存在服务内存，重启后需重新输入，也可选择系统密钥环。更换接口地址会移除旧密钥。列出模型会访问服务商，测试会发送一条可能收费的请求。

按每百万 token 的美元价格填写输入、输出单价。空白表示未知，免费才填零。日限额和月限额按 UTC 计算，跨模型共享。可设置 token 或金额限额。启用金额限额后，当前周期存在未知费用时会阻止新请求。用量不确定时请在请求记录中按账单核对。缺少用量、请求失败或中断时保留估算。账单以服务商为准，建议同时设置服务商侧限额。

批处理至少需要一项限额。可快捷选择前三个岗位，每批最多五个。发送前核对完整提示词、模型和预估费用。简历正文需单独勾选。暂停或取消只影响等待中的任务。重启后需手动继续，已发出的请求不会自动重试。结果按岗位和来源版本独立保存，不会覆盖工作区。批次提示词和结果保存在本地数据库，不包含在工作区 JSON 导出中。
