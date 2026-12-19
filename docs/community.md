# 一句话也有用 · Community observations

[English below](#how-observations-work)

[免登录反馈与撤回](feedback.zh-CN.md) · [四周冷启动试验记录](community-pilot.zh-CN.md)

以下说明专门介绍 GitHub 公开短评。免登录服务无需公开发帖，两条渠道独立。

## 先帮自己，再决定是否公开

例如，JD 写着“做大模型应用”，面试才发现主要做标注。可以只在职位详情记一句感受。选择「AI 应用 → 实际工作与 JD 不符 → 亲身参与」，马上得到一个核实问题。下次可以问团队，入职首月要交付什么、由谁验收。即使没有人发帖，这一步也有用。

| 操作 | 谁能看到 | 怎么撤回 |
| --- | --- | --- |
| 职位详情随手记 | 本机工作区及其备份。演示只用虚构信息 | 清除本机记录，旧备份需另行处理 |
| 预览三个标签 | 留在页面，不带入笔记原话、公司、简历、职位链接或邮件 | 收起预览即可 |
| 打开 GitHub 草稿 | 标签进入网址，GitHub 和浏览器可能留存。还要手动提交 | 不提交就没有公开帖 |
| 提交短评 | GitHub 账号、时间、标签及补充文字公开，可能被搜索、复制或关联身份 | 编辑更正或关闭。关闭仍可公开阅读 |
| 单独勾选参与统计 | 允许公开计数、导出标签汇总。默认不勾选 | 关闭帖子或移除正文的授权行。索引更新后下次刷新生效，无法收回旧副本 |

以上不需要模型或 AI token。不要上传证据原件、私信、密钥、合同、精确时间线或可定位个人的信息。想吐槽就描述看到的要求。没收到回复可选「流程没下文」。猜测请标为个人感受。不要点名指控或号召围攻。

## 怎样积累可信的经验

在「实战工具箱 → 经验与反馈」手动查看公开汇总。浏览器向 GitHub 查询近 90 天未关闭的候选短评，最多最新 100 条，读取公开正文和账号用于验证格式、去重。网络请求会向 GitHub 暴露常规连接信息。普通经验列表也可展示未授权统计或已关闭的公开讨论。GitHub 统计与独立的免登录反馈服务分开，不自动训练模型。

只有保留完整授权前缀的短评才计入。按岗位方向、问题和依据分别计数，同一账号在同一组合只计一次，满三个账号才显示。门槛不能保证匿名或真实性。主动发言者存在偏差，同一人也可能有多个账号，不能推算发生率、企业信誉或录用概率。样本不足时留空。

在「成长」里可把建议加入自己的任务。导出的 JSON 供个人工具读取，含统计窗口、是否截断、分组数量和编辑预写的中英文问题。请保留日期和限制，使用前刷新。导出不含原帖、账号、公司或本机记录。不要让 Agent 根据数量自动投递、拒绝或联系雇主。

维护者每周可按以下流程审阅。此流程依赖人工，没有持续审核承诺。

1. 排查重复、广告、泄露和人身攻击。隐藏敏感内容，关闭滥用帖。需纠错可在原帖留言或通过仓库的私密安全渠道联系，勿重复敏感材料。
2. 分开核对亲历、JD 和推测，寻找反例。多人提及只触发调查。需要补充细节时先取得作者同意。
3. 把可复现问题改写成虚构测试、面试追问或核实清单。在变更记录说明依据类型、适用范围、反例和复核日期。发现错误就更正或撤下，补回归测试。
4. 不出售个人资料。统计授权仅涵盖上述计数与汇总导出。引用、训练、其他商业再利用另行取得授权。开源代码许可不会自动授予帖子内容的使用权。

## 遇到可疑招聘

职位、粘贴的通知和手动读取的邮件可触发本地文字提示。留意入职押金、培训贷、刷单充值、索要验证码、远控、可疑链接和陌生代码。独立查找官网联系方式核实，勿用对方提供的唯一联系方式。不要在存有密钥的机器上运行陌生面试仓库。

可在职位详情暂停当前界面关联的 Gmail 发送和辅助填表。暂停不影响草稿、进行中的操作、其他客户端、直接 API 调用或外部平台。提示依赖文字规则，会漏报和误报，无法验证对方身份、附件、重定向或图片。没有提示也要核实。若已受损，停止联系，私下保留凭证，尽快联系银行、支付机构、平台和警方，撤销泄露的密钥。中国大陆可拨打 110。

参考[中国就业网的求职提醒](https://chinajob.mohrss.gov.cn/c/2026-05-18/543038.shtml)和[美国 FTC 的任务骗局说明](https://consumer.ftc.gov/consumer-alerts/2025/08/how-spot-avoid-task-scams)。

## How observations work

Seven editorial examples work without a GitHub login. Share a fixed question and link, or keep your experience private. Sharing a question sends no feedback to the project. A separate [no-login service](feedback.md) accepts structured outcomes with consent. Network metadata can identify contributors.

A posting promised model development but the interview focused on labeling. Keep a private note or select AI applications, work differs and first-hand experience. Ask what you would deliver in the first month. This works offline without a model. Local backups include notes. Use fictional details in the demo.

Preview sends nothing. Opening GitHub puts only selected tags and standard text in the URL, which may be logged. Publishing takes a separate action. Your account, timestamps and anything you add become public. Avoid identifying details, employer names, messages, accusations and evidence files. Distinguish observation from opinion. Correct a post by editing it.

Counting requires a separate opt-in. On request your browser contacts GitHub and reads public accounts and posts. The sample covers up to 100 recent open candidates over 90 days. Each eligible account counts once per exact role, topic and evidence combination. Three accounts are needed for display. This cannot ensure anonymity, independence or truth. Never infer prevalence, employer safety or hiring odds.

Close the issue or remove the consent line to leave future counts after indexing and refresh. Public discussions, history and prior exports may persist. In Growth, save an editorial check as a task. JSON includes grouped counts, sampling limits and bilingual prompts for your own tools. Refresh before reuse. No raw text, account IDs or private records are exported.

Maintainers can review reports weekly, remove abuse, seek counterexamples and turn reproducible problems into fictional regression cases. Ask for corrections on the thread without repeating sensitive material. Use a private channel for leaks. Record scope and review dates. Consent covers aggregation and aggregate exports only. Seek separate permission for quotes, training or further commercial reuse. No automatic training or sale of personal records.

Safety hints inspect available text locally and can miss threats or flag legitimate requests. Verify independently through official contacts. Never pay to unlock work, share secrets or run unknown interview software on a trusted device. The per-job pause covers Gmail sending and assisted filling in this interface. Drafts, ongoing actions, other clients, direct API calls and outside sites remain possible. If exposed, preserve evidence privately, contact payment providers and authorities and rotate secrets. See the [FTC task scam guide](https://consumer.ftc.gov/consumer-alerts/2025/08/how-spot-avoid-task-scams).
