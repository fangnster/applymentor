# 千里策 · 做自己的伯乐

**[招聘方演示](https://fangnster.github.io/applymentor/?lang=zh#/demo-recruit/role/inference) · [求职者演示](https://fangnster.github.io/applymentor/?lang=zh&case=developer#/demo/discover) · [使用场景](#workflows) · [技术架构](#architecture) · [验证成果](#validation) · [English](README.md)**

千里策（ApplyMentor）是免费的开源招聘与求职工作台，帮助双方把岗位要求和实际做过的项目一一对照。

- **招聘方**可以从论文和 GitHub 已合并的代码贡献中发现人才，核对个人贡献，围绕具体工作起草邀约并安排跟进。
- **求职者**可以对照已有经历筛选岗位，找出能力差距，调整简历，跟踪投递进度，练习面试。

基础功能无需 AI 密钥。可以先用虚构案例体验，也可以[用真实岗位找人](https://fangnster.github.io/applymentor/?lang=zh#/web-recruit)、[免安装找工作](https://fangnster.github.io/applymentor/?lang=zh#/web-seeker)或[本机安装](https://fangnster.github.io/applymentor/?lang=zh#/install)。

<a id="workflows"></a>

## 使用场景

### 招聘方 · 从一次代码提交找到值得追问的问题

1. 根据岗位要求，检索相关论文或 GitHub 上已合并的代码贡献。
2. 核对署名，记录原文能确认的事实。演示中的候选人提交了合并短请求的调度器改动，基准测试只覆盖了模拟流量。
3. 据此起草邀约，追问“真实流量下，合并短请求对延迟有什么影响？”审阅后自行联系候选人，再安排跟进。

### 求职者 · 从岗位要求准备一道面试题

1. 搜索职位，核实远程岗位的雇佣地区。演示中的陈屿需要确认公司能否与在深圳的员工签约。
2. 将 Go 和 PostgreSQL 等岗位要求与项目经历逐项对照，找出还缺少依据的技能，针对岗位修改一份简历副本。
3. 跟踪投递进度，用投递时的简历练习面试。例如，结合预约系统解释请求中途失败后，怎样重试才能避免重复预订。

<a id="architecture"></a>

## 技术架构

两个工作台都在浏览器中处理资料，使用 IndexedDB 保存记录。外部检索和可选的大模型调用分别处理不同的数据。

| 网页版模块 | 关键设计 |
|---|---|
| 公开信息检索 | 招聘方自选公开关键词检索 Crossref 论文与 GitHub 贡献。求职搜索向 Parallel 发送岗位词、地点和所选平台，读取详情时发送公开职位网址。 |
| 依据核对 | 将原文摘录与招聘方判断分开保存。求职端用本地 OCR 识别岗位截图，展示技能对应的经历，提示地域冲突。 |
| 记录保存 | 资料保存在浏览器中，无云同步。清除网站数据前可导出 JSON 备份。浏览器记录与备份均无额外加密。 |
| 可选 AI 辅助 | 使用自己的 DeepSeek、通义千问、OpenAI 或 Claude 密钥，预览并确认后才将文字发给模型服务商，可能产生费用。保存邀约草稿不会自动发信。 |

<a id="validation"></a>

## 验证成果

[0.3.0-preview.8 本地验证记录](docs/verification.md)涵盖语言路由、授权确认、失败重试、重复回执与反馈撤回等场景。

| Python 测试 | Node 测试 | Chrome 浏览器场景 |
|---:|---:|---:|
| 96 项 | 56 项 | 51 个 |

在隔离的 Workers/D1 环境中，10 条模拟反馈达到展示门槛，系统发布汇总。撤回后样本数低于门槛，系统停止展示该组结果。以上验证只涉及软件行为，未评估实际招聘效果。

## 快速上手


**求职者**　粘贴职位网址、截图或正文，在本机对照简历，看哪些经历相关、哪些要求还要核实。也能直接搜岗位、改简历、跟踪投递、练面试。无需 AI 密钥。[中文使用说明](docs/seeker.zh-CN.md) · [单文件版](https://fangnster.github.io/applymentor/ApplyMentor.html?lang=zh)

联网搜索支持 LinkedIn、香港 JobsDB 及大陆部分城市的猎聘、前程无忧和 BOSS 直聘。搜索会将职位词、地点和所选平台发送给 Parallel，读取详情会发送公开职位链接。截图在本机识别。简历和记录留在当前浏览器。可选 AI 功能使用自己的 DeepSeek、通义千问、OpenAI 或 Claude 密钥，确认后将预览文字直发模型服务商，可能收费。

**猎头网页版**　粘贴去掉敏感信息的岗位要求，自选公开关键词查 Crossref 论文、GitHub 已合并 PR，或打开 arXiv、领英核对。也可导入已有联系人。选择署名人、记录依据、起草话术并保存跟进日期。不会自动联系任何人。

资料保存在当前浏览器的 IndexedDB，不上传到千里策，不做云同步。主动检索时，所选网站会收到检索条件。请使用可信设备，避免隐私窗口。到「数据与备份」导出 JSON 并妥善保管，清除站点数据前先备份。浏览器存储和备份文件没有额外加密。

[从论文和代码贡献找人](https://fangnster.github.io/applymentor/recruiting-zh.html) · [本地求职指南](https://fangnster.github.io/applymentor/job-search-zh.html)

[分享中文演示](https://fangnster.github.io/applymentor/recruit-zh.html) · [自愿反馈与撤回](docs/feedback.zh-CN.md)

### 猎头如何寻找和跟进候选人

1. 在「按项目成果找人」中选示例论文或「GitHub 已合并贡献」。点「查看署名和依据」。论文列出多位作者，PR 显示提交人。
2. 选择署名人，读原文摘录，在「顾问核对与待问问题」记下判断。例如，论文可以问“基准测试由谁设计？”，PR 可以问“在真实流量下，短请求延迟有什么变化？”点「确认人选并加入本岗位」，出处和笔记会一起保存。
3. 在人选卡点「生成话术和复核安排」，把想问的问题写进开场白，编辑下次跟进日期，点「保存联系记录」。打开「待跟进」即可找回这位人选。保存草稿不会发送消息。

**可选操作** · 点「复制示例链接」只分享中文示例，不带个人记录。展开「找人顺利吗？」可先预览选项。只有点「同意并发送反馈」才会提交，不发送笔记或人选资料。可以跳过，也可以撤回。

公开演示使用虚构资料，无需注册或模型密钥，操作不会发出联系消息。安装后可以检索真实的 arXiv 论文和 GitHub 贡献，结合已有联系人建立岗位名单。话术、客户推荐前的披露记录和跟进都可以本地管理。配置自己的模型后，还可以扩展双语检索词、准备首轮沟通提纲。

[中文产品主页](https://fangnster.github.io/applymentor/?lang=zh) · [选择其他体验](https://fangnster.github.io/applymentor/?lang=zh#/try) · [下载源码](https://github.com/fangnster/applymentor/releases/download/v0.3.0-preview.15/ApplyMentor-0.3.0-preview.15.zip) · [支持项目](https://fangnster.github.io/applymentor/support-zh.html)

<details open>
<summary>求职者指南 · 找岗位、改简历、跟踪投递、练面试</summary>

**找岗位、改简历、跟踪投递、练面试，在自己的电脑上就能搞定。免费开源，简历无需上传，AI 可选。**

[数据分析](https://fangnster.github.io/applymentor/?lang=zh&case=developer&focus=data#/demo/discover) · [AI 应用与防骗演练](https://fangnster.github.io/applymentor/?lang=zh&case=developer&focus=apps#/demo/discover) · [模型训练与推理优化](https://fangnster.github.io/applymentor/?lang=zh&case=developer&focus=core#/demo/discover)

点开一条虚构职位，加入自己的职位，再选一道技术问题练习。安装后可选「人工智能与数据团队」搜索真实岗位。方向命中可能只来自公司介绍，请核对职责。

**[试搜 Go 后端岗位](https://fangnster.github.io/applymentor/?lang=zh&case=developer#/demo/discover)**　**[直接练一道技术面试题](https://fangnster.github.io/applymentor/?lang=zh&case=developer&exercise=retry#/demo/job/demo0)**

公开演示使用虚构数据。真实搜索需安装本机版。请勿在演示中填写私人资料。

## 三分钟，帮住在深圳的陈屿选一个岗位

1. 搜 `Go 后端 -实习`。对比深圳混合办公、全球远程和仅限美国的岗位。再核实签约地、工作许可和时区。
2. 打开 Orbit Grove。用预约服务的并发测试说明你做过什么。没有 Kubernetes 的实际经验，就保留为待补项。
3. 点「模拟面试」，将提问语言切到 English。回答请求超时后如何安全重试，再解释数据库已提交时怎么办。保存后可以对照上次回答。

## 安装后能搜到哪里

| 渠道 | 实际用法 |
| --- | --- |
| V2EX 酷工作 | 在「找新职位」点中文开发岗快捷按钮，再点搜索。读取近期公开帖，打开原帖核实雇主、地点和时效。多岗帖子可改用全文搜索 |
| BOSS 直聘、猎聘、电鸭 | 在产品中打开原站，自行筛选，粘贴有权使用的描述和链接。需要时在原站登录 |
| 海外雇主 | 内置 43 个公司招聘板，可增填受支持的 Greenhouse、Lever、Ashby 招聘板。另有 Arbeitnow 首页 |
| LinkedIn、Remote OK | 打开原站搜索，手动带回岗位 |

搜索范围取决于选中的来源。切换快捷按钮会替换来源选择。可保存一组常用筛选，下次重新查询。试试 `前端开发 React`、`后端 Go -实习`，或在地点栏填 `新加坡`。远程不保证能在中国大陆签约。[中文来源、安装与连接指南](docs/setup.zh-CN.md)

## 可选的社区经验

**[这个岗位真在招吗？](https://fangnster.github.io/applymentor/?lang=zh&check=headcount#/community)** 试试七个求职场景。无需登录即可拿到一句能直接问招聘方的话，也可以只转发问题，不公开自己的经历。

**觉得 JD 不靠谱？** 打开职位详情的「这个岗位，下一步核实什么」。可以只在本机查看建议，也可以主动读取跨雇主汇总。无需登录即可自愿贡献亲身结果，凭码撤回。网络信息可能关联身份。GitHub 发帖仍然公开，单独计数。均无需 AI token。[发送内容与撤回规则](docs/feedback.zh-CN.md) · [公开分享与防骗](docs/community.md)

## 邀请同行练同一道题

[中文重试题](https://fangnster.github.io/applymentor/?lang=zh&case=developer&exercise=retry#/demo/job/demo0)只打开虚构项目。可以在练习区复制固定链接发给朋友，各自答一次，再到[经验广场](https://fangnster.github.io/applymentor/?lang=zh#/community)讨论解法。欢迎带一个反例、一次失败测试或一条搜错的职位反馈。请用虚构数据。

[⭐ 给项目加星](https://github.com/fangnster/applymentor)　[👍 点赞](https://github.com/fangnster/applymentor/discussions/1#discussion-11494747)　[💬 留言反馈](https://github.com/fangnster/applymentor/discussions/1#issue-comment-box)

GitHub 互动自愿且公开。请勿贴简历、密钥或雇主私信。[分享脱敏经历](https://github.com/fangnster/applymentor/issues/new?template=experience.md) · [参与产品规划](https://github.com/fangnster/applymentor/discussions/2)

保留[运营案例](https://fangnster.github.io/applymentor/?lang=zh&case=retail#/demo/discover)和[首次使用指南](docs/first-application.zh-CN.md)。[中文视频](https://fangnster.github.io/applymentor/tours/zh.html)和[中文动图](docs/tour-zh.gif)演示更名前的运营流程。播放页提供下载与图文步骤。ApplyMentor 原名 ApplyTrellis，仓库已更名为 applymentor。请更新演示收藏并升级旧版本以使用社区搜索。本机数据目录保持兼容。

## 不配密钥能做什么？接入 AI 后有什么不同？

**日常跟踪可以全程使用 0 个 AI token。** 邮箱授权和模型密钥相互独立。配置密钥不会自动读信，也不会替你投递或接受录用。没有回复不会被当成失败。

1. 找到岗位后，系统按本机规则匹配。你决定投不投。实际提交后，在职位里核对材料并登记，阶段转为已申请。
2. 打开职位 → 申请阶段 → 从通知判断阶段。粘贴一条脱敏通知，适用于 QQ、163、Outlook 和招聘平台私信。摘句仅临时展示。规则会标出匹配词，你核对公司、岗位和时间后确认。含义不清时手动选择。
3. 使用 Gmail 时，可另行[配置 Google 授权](docs/setup.zh-CN.md)。在外部连接选择职位、主动搜索并关联邮件，再核对主题建议。每次最多 15 封，不持续监控。关联会保存邮件头并暂停默认跟进，正文需另行请求。回执不能代替实际投递版本。
4. 自己填写时间，保存本机面试安排会推进较早阶段。收到录用和接受录用分开。未通过可根据明确通知确认，撤回、接受和归档由你决定。

| 环节 | 免费基础功能，无需模型 | 接入自己的模型后增加 |
| --- | --- | --- |
| 找职位 | 粘贴国内岗位、查询支持的公开招聘板、按规则核对经历和限制 | 分析匹配理由、风险和待确认问题，每批最多审核五个岗位 |
| 准备投递 | 本机导入简历、勾选经历、编辑申请材料、检查遗漏、导出 PDF 和 Word | 提取简历要点，按岗位改写简历、求职信和申请短答 |
| 跟踪进度 | 自行在招聘方网站提交，记录投递版本、状态、面试和下一步 | 按你提供的上下文起草回复和跟进邮件 |
| 面试陪练 | 按投递材料练习、规则追问、自评、保存并对照上一次回答 | 点评具体回答，提出改进建议和追问 |

**API 密钥用于授权，token 是用量单位。** 在本机「模型与预算」填写兼容 OpenAI 的接口地址、模型名称和所需密钥。部分本地模型不需要密钥。

保存配置不会发送简历。选择远程模型后，服务商会收到你确认发送的内容，可能包含完整简历，请先预览、删减。测试连接和实际调用都可能收费。可设日、月用量或费用限额，批量任务需先设限额。实际费用以服务商账单为准。

[查看功能对照](https://fangnster.github.io/applymentor/?lang=zh#/capabilities) · [密钥与预算中文说明](docs/ai.md#中文速览)

**省用量的办法**是先用规则筛选，只对少数值得投的岗位调用模型。假设比较 30 个岗位，仅对 3 个各做一次模型分析，就是 3 次分析请求。实际 token 取决于每次输入和输出长度。长简历、重复改稿和批量任务会叠加。只保存配置、查看提示词、用模板或确认阶段均不消耗模型 token。测试模型可能收费。

### 让一次求职经验帮到更多人

到[经验广场](https://fangnster.github.io/applymentor/?lang=zh#/community)主动加载公开投稿。按最新或讨论数量浏览，在 GitHub 原帖点赞、追问。发帖请保留标题中的 `[Experience]`，写明适用岗位、做法、结果和局限，删去个人及公司信息。GitHub 账号对外可见。

在「成长 → 经验广场」选一条方法，改写成自己的练习任务。完成后可以回原帖反馈。练习记录不会自动发布。无法访问 GitHub 时仍可用内置示例。社区内容不自动进入匹配规则或模型训练。

## 简历样例

[查看中文简历大图](https://fangnster.github.io/applymentor/examples/resume-zh.png) · [打开 PDF](https://fangnster.github.io/applymentor/examples/resume-zh.pdf) · [下载 Word](https://fangnster.github.io/applymentor/examples/resume-zh.docx) · [切换中英文样例](https://fangnster.github.io/applymentor/?lang=zh#/examples)

</details>

## 在自己电脑上使用

从源码启动后，点「联网求职」进入相同工作台。运行 `npm run build` 也会生成可单独打开的 `dist/ApplyMentor.html`。

从 [GitHub 发布页](https://github.com/fangnster/applymentor/releases) 下载源码并解压。本版提供开源代码和免安装求职网页，不发布桌面安装包。请勿使用其他账号提供的安装程序。

在 macOS 或 Linux 上准备 Python 3.11+、Node.js 22.13+ 和 npm。在解压目录打开终端，运行 `bash start.sh`。首次启动需要联网下载依赖。升级前保存草稿、导出备份并停止旧服务。

已有 Git 克隆可运行 `git remote set-url origin https://github.com/fangnster/applymentor.git`。旧版社区搜索请升级。[社区冷启动计划](docs/community-pilot.zh-CN.md)

也可直接从 GitHub 安装。

```sh
git clone https://github.com/fangnster/applymentor.git
cd applymentor
bash start.sh
```

启动后在浏览器输入 `http://127.0.0.1:8765/?lang=zh#/start`。公开演示不能访问你的本机工作台。

- **国内职位**。进入「职位 → 添加职位」，粘贴有权使用的招聘内容。把职位、公司、工作地点和链接各写一行，点击「从描述补全空栏」，核对后再保存。无需提供招聘平台密码。
- **海外职位**。「找新职位」支持按需查询 [45 个公开来源（含中文社区，英文说明）](docs/sources.md)。暂不自动登录国内招聘平台或代投。
- **搜索与设置**。按 ⌘K 或 Ctrl+K 查找本机记录。在「模型与预算」配置可选模型及限额。模型服务商可能收费。

[本地配置](docs/setup.zh-CN.md) · [中文资源库](https://fangnster.github.io/applymentor/?lang=zh#/library)

## 隐私边界

仅在可信的单用户电脑上使用，保持服务绑定本机回环地址。应用没有账户登录或数据库加密，本机其他进程可能访问接口。保护设备、导出文件和备份，避免多标签页同时修改。

扫描会访问招聘网站。选用模型时，提示内容会发送至配置的服务。可选 Google 连接能读取邮件数据、创建草稿、发信和修改日历，令牌默认存入操作系统原生凭据库。凭据库不可用时授权失败。仅在 POSIX 上显式设置 `APPLYTRELLIS_TOKEN_STORAGE=file` 才启用明文文件存储。切换前请先断开连接。辅助填表需另装浏览器，仅支持部分站点。表单提交前网站就可能收到字段。请先查看[连接权限与撤销](docs/setup.zh-CN.md)和[安全说明（英文）](SECURITY.md)。

## 测试与打包

在已安装 `requirements.txt` 的 Python 环境中运行以下命令。

```sh
python -m pytest -q
npm ci && npm test && npm run build
npx playwright install chromium
npm run e2e
python scripts/release.py
```

如需生成新的源码压缩包，可在仓库外准备 UTF-8 私密词表，每行一项。省略 `--deny-file` 时仅执行内置检查。

```sh
python scripts/release.py --deny-file ../private-terms.txt --archive ../ApplyMentor.zip
```

压缩包仅收录[白名单](scripts/release-files.txt)内的文件。检查会拦截缺失项、符号链接、清单外已跟踪文件及部分密钥、邮箱和本机路径。清单外未跟踪文件不会打包。推送前务必在本机检查私密词表，并人工核对暂存内容、历史、元数据、截图和[中文动图](docs/tour-zh.gif)每一帧。自动检测无法识别所有个人信息或画面文字。持续集成仅使用公开规则。

## 托管公开演示

在仓库 Pages 设置中选择 GitHub Actions，核对分支后手动运行 **Static demo**。工作流检查输入，将仓库地址写入构建，仅部署 `dist`。在生成的网址后添加 `#/demo` 即可体验。公开演示会显示仓库地址。请保持 Python 服务私有，勿把密钥写入 Vite 环境变量。

[参与贡献（英文）](CONTRIBUTING.md) · [更新记录（英文）](CHANGELOG.md) · [发布清单（英文）](docs/launch.md) · [Career-Ops 对比测试计划（英文）](docs/benchmark.md) · [MIT 许可](LICENSE)

[测试范围与限制（英文）](docs/verification.md)

随附的 Noto Sans SC 字体按 [SIL OFL 1.1](server/fonts/OFL.txt) 分发。
