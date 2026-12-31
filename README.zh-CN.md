# 千里策 Pro 与伯乐眼 Pro

[English](README.md) · [Pro 性能对比](https://fangnster.pages.dev/zh/projects/applymentor/#compare) · [咨询 Pro 私测](https://fangnster.pages.dev/zh/opportunities/)

**两款付费产品，正在私测。** 千里策 Pro 帮求职者找工作、改简历和练面试。伯乐眼 Pro 帮招聘方从公开代码和论文核对个人贡献，准备有针对性的追问。

## 找人才 · 前五名里有多少相关代码作者？

用同样的 12 个工程岗位，每岗各查一次。伯乐眼 Pro 和 [DINQ](https://dinq.me/) 的 GitHub 检索各返回 60 条。核对每位作者的实际改动后，按账号去重。

| 12 岗复测 | 伯乐眼 Pro | DINQ |
| --- | ---: | ---: |
| 有岗位相关代码的账号 | **19** | 3 |
| 至少命中一个账号的岗位 | **9/12** | 3/12 |
| 返回前五名的耗时中位数 | 13.62 秒 | **3.57 秒** |

伯乐眼找到了更多有相关代码的账号，DINQ 返回更快。排除历史库和历次前五名后，伯乐眼新增 1 个，DINQ 新增 0 个。

**此前的 72 岗测试**中，伯乐眼 Pro 和 [Autumn](https://www.autumn.ai/) 各有 **49/72** 岗找到当批新增的代码作者，去重后分别为 71 和 73 个账号。12 岗是其中的子集。两轮均为 2026 年 12 月内部测试。不同入口和测试时间可能影响结果。未核实求职意愿或录用结果。

## 找工作 · 什么时候能看到第一条职位？

千里策 Pro 本机实测，页面已经打开。三次首次检索的首张职位卡用时 **0.47–1.13 秒**，另测三次远程搜岗为 **1.79–2.29 秒**。其他来源继续加载。保持岗位和城市不变时，12 次调整筛选条件均无需重新联网。

[Teal](https://www.tealhq.com/) 与[豆包](https://www.doubao.com/)只比较使用流程，未做同条件测速。

[查看逐项数据、测试范围和工具对比](https://fangnster.pages.dev/zh/projects/applymentor/#compare) · [了解 Pro 试用](https://fangnster.pages.dev/zh/opportunities/)

---

## 社区版源码归档

本仓库仅保留社区版源码，原有许可不变。社区版不再提供功能或安全更新。Pro 版单独维护，源码不公开。老用户请在原浏览器和原站点导出备份。

<details>
<summary>社区版存档说明、旧数据备份和本地部署</summary>

[原站点](https://applymentor-web.pages.dev/?lang=zh&utm_source=github) · [安装说明](https://applymentor-web.pages.dev/?lang=zh#/install) · [支持社区项目](https://applymentor-web.pages.dev/support-zh)

| 工作台 | 在线体验 | 使用指南 | 备用站 |
| --- | --- | --- | --- |
| 猎头 | [找候选人](https://applymentor-web.pages.dev/recruit?utm_source=github) | [猎头指南](https://applymentor-web.pages.dev/recruiting-zh?utm_source=github) | [GitHub Pages](https://fangnster.github.io/applymentor/recruit.html?utm_source=github) |
| 求职 | [搜职位](https://applymentor-web.pages.dev/jobs?utm_source=github) | [求职指南](https://applymentor-web.pages.dev/job-search-zh?utm_source=github) | [GitHub Pages](https://fangnster.github.io/applymentor/jobs.html?utm_source=github) |

**找不到上次的记录？** 请先用原来的浏览器和书签打开。主站和备用站的记录分别保存在本机，切换站点或浏览器前请导出备份。

以下截图来自 **0.3.0-preview.27** 免安装网页版。人选、贡献、企业、职位和简历经历均为虚构示例，实际搜索结果会变化。

## 猎头怎么从一段代码找到值得聊的人

1. 在「找人才」点「填入示例岗位」。找上海及周边的人选，点「上海优先找人」。想同时查 GitHub 和 Crossref 论文，选「不限地点 · 代码与论文」，核对公开检索词后点「搜索人选」。指定当前所在地时只查 GitHub。
2. 打开原文核对提交人或论文署名。**论文有多位作者时，先选要加入的署名人**，再点「加入名单」。首次保存会在本机创建项目。点「调整检索」可修改条件，点「换个岗位」会清除上次的地点。

![推理优化岗同时找到代码贡献者和论文，论文卡片可选择署名人](docs/sourcing-zh.png)

3. 点「查看名单」，打开人选，核对贡献并记下待问问题。合并记录能说明谁提交了代码。谁设计了测试、有没有上线，还要向本人核实。
4. 点「生成话术和复核安排」，修改开场白，填「下次跟进日期」，再点「保存联系记录」。回到「待跟进」就能查到安排。消息由你自行发送。

> 看到你提交了优化 KV 缓存路由的改动。想请教一下，长短请求混在一起时，你们是怎么测首个 token 延迟的？

![候选人详情列出代码原文、顾问待问问题，以及跨项目、个人贡献和技术面试核验入口](public/recruiter-zh.png)

<details>
<summary>怎么继续上次的项目、查看联系历史和对比人选？</summary>

到「招聘项目」按岗位或客户代号筛选，点「只看到期」查看今天及逾期的跟进。在「继续已有项目」点「继续找人」可以为同一岗位补充人选。联系前可先在「人才库」查看其他项目的记录。

![招聘项目显示客户代号、入选人数及下次跟进日期](docs/projects-zh.png)

已有客户名单时，展开「核对重点与原名单」，每行贴一个 GitHub 或 LinkedIn 个人主页。未匹配的账号仍需人工核实。进入「岗位名单」可勾选 2–3 人并排对照。原名单只在本机比对，导出「设置」里的备份时会一并保存。

上海优先搜索还可点「补查同账号个人网站」。工作地点和到岗意愿要分开确认。点「核验网站与履历」时浏览器会直连所示网站，对方可见你的 IP。GitHub 限流时可打开原文或在本机读取已保存的公开主页 HTML 文件。[查看核验说明](https://applymentor-web.pages.dev/recruiting-zh?utm_source=github#profiles)

</details>

## 求职者怎么从搜岗位走到面试

1. 试试「香港 · 信用分析师」，点「联网搜职位」。从 JobsDB 或 LinkedIn 打开职位原文，合适就点「收藏职位」。已有链接、截图或招聘正文时，直接用「粘贴职位」，核对职位名称后点「收藏并准备」。

![香港信用分析师搜索结果，JobsDB 和 LinkedIn 职位均可打开原文并收藏](docs/discovery-zh.png)

2. 在「简历与数据」保存简历底稿。从「我的职位」打开岗位，进入「投递跟踪」。如果只存了链接，先点「编辑职位」补上正文。展开「值得投吗？」里的职责，逐句对照岗位要求和自己的经历。比如做过境内信用债研究，能说明有固收研究经验，但离岸美元债经验仍需单独核实。

![本机对照岗位和简历原句，区分有直接依据的固收研究和需要核实的离岸债经验](docs/preview-zh.png)

3. 从「我的职位」打开收藏，点「修改简历」编辑岗位专用副本，可打印成 PDF。到原站提交申请，再回「投递跟踪」手动记录进度和跟进日期。
4. 点「面试准备」，先说出自己的判断，再解释依据和什么情况会让你改主意。以下练习无需 AI 密钥。

<details>
<summary>客户销售额增长，回款却变慢了。你会提高他的信用额度吗？</summary>

![信用分析师面试练习，示例回答说明何时暂缓提额，以及哪些证据可能改变判断](docs/practice-zh.png)

</details>

**换个城市试试。** 「上海 · 数据分析师」可查企业直招和招聘平台。「伦敦 · 数据分析师」可搜 LinkedIn，Indeed 会在新页打开。香港和部分内地城市支持「仅企业直招」，在本机匹配公开目录。招聘网站打不开时，先看「官网同名职位」，再核对部门和岗位编号。若筛选后看不到职位，可点「重置筛选」。

[第一次投递](docs/first-application.zh-CN.md) · [职位来源与隐私说明](docs/seeker.zh-CN.md)

## 哪些数据留在本机，什么时候需要 AI

GitHub 备用站首次识图优先从主站获取三个公开识图文件，校验通过后保存在本机，失败时回退原站。截图不会上传。

| 场景 | 使用与数据说明 |
| --- | --- |
| 网页版保存 | 求职记录保存在浏览器本地存储，猎头资料保存在 IndexedDB。不同浏览器、网页版与本机副本之间不会自动同步。清理数据、换设备前请导出备份，备份文件未加密。 |
| 上次搜索 | 当前浏览器的 localStorage 保留求职版最近一次成功搜索，猎头版按岗位分开保留最近一次成功搜索（最多 5 个岗位），7 天后不再恢复。默认先显示上次结果，再向原来源重查公开检索条件。猎头版只在原岗位的「找人」页恢复，不缓存联系人补证查询。可取消勾选自动更新，或点「清除搜索缓存」。 |
| 联网检索 | 企业目录在本机匹配。手动综合搜索可直查部分企业，香港金融职位列表经 Cloudflare 读取，不传搜索词。招聘平台搜索把职位词、地点和所选网站发给 Parallel。手动综合搜索和支持的单站搜索均可关闭自动补查。开启后可用 Exa、Tavily 补查职位词、城市和目标站点，Exa 还可核对公开猎聘职位链接和香港职位列表，无需密钥。选择自备 Tavily 密钥时只使用个人额度。读取职位时会发送公开网址。猎头检索使用公开关键词和成果链接。请去掉客户机密，原站可能限流或要求登录。 |
| 不配 AI 密钥 | 可以收藏职位、对照经历、准备联系话术、记录进度和练习面试。截图在浏览器本机识别，请先联网成功识图一次。实时搜索需要网络。 |
| 求职网页版可选 AI | 在「AI 设置」填自己的 DeepSeek、通义千问、OpenAI 或 Claude 密钥，可分析匹配、起草英文摘要、点评面试回答。预览并确认的文本直接发送到服务商，可能收费。刷新或关页后密钥清除。 |
| 源码安装版 | 另有本机记录、可选 Google 连接和模型预算。邮件需单独授权，配置模型密钥不会开通邮箱读取权限。[本机配置](docs/setup.zh-CN.md) · [模型与预算](docs/ai.md#中文速览) |

**实战工具箱**　首页两栏分别根据最近的招聘项目和求职方向推荐。猎头可查寻访关键词、初筛问题和联系话术，求职者可看简历改写示例、练习面试案例。支持手动切换，无需 AI 密钥。推荐功能在当前浏览器、当前站点只记住两侧各一个方向，点「清除推荐记录」即可移除。[查看全部工具与资源](https://applymentor-web.pages.dev/?lang=zh#/library)

**[100 条社区经验](docs/field-notes.zh-CN.md)**　[求职练习](https://applymentor-web.pages.dev/?lang=zh#/community/seeker) · [猎头核实](https://applymentor-web.pages.dev/?lang=zh#/community/recruiter)。从工作台点「相关经验」，按 18 个专业方向和通用情境推荐。支持中英文搜索，缓存后离线可读。每条附原帖、求职练习和猎头核实建议。可复制带出处的经验卡、[免登录分享亲身结果](docs/feedback.zh-CN.md)或预览 GitHub 公开草稿。外部摘编不计入站内反馈。

## 交流与支持

[给项目加星](https://github.com/fangnster/applymentor) · [点赞或留言](https://github.com/fangnster/applymentor/discussions/1) · [分享求职经历](https://github.com/fangnster/applymentor/issues/new?template=experience.md) · [经验与反馈](https://applymentor-web.pages.dev/?lang=zh#/community)

GitHub 发帖会公开账号。请使用虚构示例，删去私信、客户资料、简历和密钥。[了解自愿反馈的工作方式](docs/feedback.zh-CN.md)

千里策社区版免费开源。欢迎[用支付宝赞助](https://applymentor-web.pages.dev/support-zh#alipay)项目维护。一次性自愿赞助，金额自定，不会自动续费。

## 在自己电脑上使用

**日常使用**　打开任一工作台，用右上角的[安装到桌面](https://applymentor-web.pages.dev/?lang=zh#/install)。浏览器支持时可直接安装。不安装也能离线使用，首次联网后请确认显示「两个工作台均已支持离线打开」。此后可断网重开、修改简历、练面试、管理岗位和跟进。联网后自动下载更新，保存工作后刷新当前页面即可使用新版。

**保留资料**　固定使用同一站点、浏览器和用户。主站、备用站、旧本地 HTML 和源码服务不自动同步。旧网页书签自动跳转。已下载的文件请先从原路径打开、导出备份，在空白工作台恢复核对，猎头备份会替换目标资料。清理网站数据可能丢失记录，建议定期备份。

**开发者与私有部署**　下载 [GitHub 源码](https://github.com/fangnster/applymentor/archive/refs/heads/main.zip) 并解压。项目未公开发布 EXE 或 DMG，请勿使用其他账号的安装包。

完整本机服务需要 Python 3.11+、Node.js 22.13+ 和 npm。解压官方源码后，Windows 双击 `ApplyMentor.cmd`，Mac 双击 `ApplyMentor.command`。macOS 和 Linux 也可运行 `bash start.sh`。首次启动需要联网下载依赖。升级前保存草稿、导出备份并停止旧服务。

也可直接从 GitHub 安装。

在本机自行构建时，先执行 `python3 scripts/jobs.py`，再运行 `bash start.sh` 即可启用企业目录。[目录更新说明](docs/setup.zh-CN.md)

```sh
git clone https://github.com/fangnster/applymentor.git
cd applymentor
bash start.sh
```

启动后在浏览器输入 `http://127.0.0.1:8765/?lang=zh#/start`。网页版与本机服务各自保存记录。

- **国内职位**。进入「职位 → 添加职位」，粘贴有权使用的招聘内容。把职位、公司、工作地点和链接各写一行，点击「从描述补全空栏」，核对后再保存。无需提供招聘平台密码。
- **海外职位**。「找新职位」支持按需查询 [公开来源列表（英文）](docs/sources.md)。暂不自动登录国内招聘平台或代投。
- **搜索与设置**。按 ⌘K 或 Ctrl+K 查找本机记录。在「模型与预算」配置可选模型及限额。模型服务商可能收费。

[本地配置](docs/setup.zh-CN.md) · [中文资源库](https://applymentor-web.pages.dev/?lang=zh#/library)

## 隐私边界

主站和备用站的[使用统计](analytics/README.md)默认关闭。同意后仅按天汇总来源、访问、搜索、保存和支持按钮点击等类别。统计不传搜索词、简历或人选资料。可在各站「互动 → 使用统计隐私」关闭。Cloudflare 会处理网络连接信息。本机部署不参与。 广场统计按求职和猎头视角分别汇总阅读、复制、使用建议和反馈提交等动作。岗位方向由公开卡号归类。统计不传本机岗位、笔记、分享内容、反馈选项或撤回码。旧版同意范围不会自动扩大。

另经同意，本机会按天判断从进入工作台、主动搜索、获得新结果到收藏职位或加入候选名单的顺序。同意渠道统计后，两侧按当天首次来源（如 GitHub）分组。转化统计只附加固定计数标签，不生成访客编号。

仅在可信的单用户电脑上使用，保持服务绑定本机回环地址。应用没有账户登录或数据库加密，本机其他进程可能访问接口。保护设备、导出文件和备份，避免多标签页同时修改。

扫描会访问招聘网站。选用模型时，提示内容会发送至配置的服务。可选 Google 连接能读取邮件数据、创建草稿、发信和修改日历，令牌默认存入操作系统原生凭据库。凭据库不可用时授权失败。仅在 POSIX 上显式设置 `APPLYTRELLIS_TOKEN_STORAGE=file` 才启用明文文件存储。切换前请先断开连接。辅助填表需另装浏览器，仅支持部分站点。表单提交前网站就可能收到字段。请先查看[连接权限与撤销](docs/setup.zh-CN.md)和[安全说明（英文）](SECURITY.md)。

## 测试与打包

[查看最新自动检查](https://github.com/fangnster/applymentor/actions/workflows/ci.yml)。在已安装 `requirements.txt` 的 Python 环境中运行以下命令。

```sh
npm ci && npm test && npm run build
python -m pytest -q
npx playwright install chromium
npm run e2e
python scripts/release.py
```

如需生成新的源码压缩包，可在仓库外准备 UTF-8 私密词表，每行一项。省略 `--deny-file` 时仅执行内置检查。

```sh
python scripts/release.py --deny-file ../private-terms.txt --archive ../ApplyMentor.zip
```

压缩包仅收录[白名单](scripts/release-files.txt)内的文件。检查会拦截缺失项、符号链接、清单外已跟踪文件及部分密钥、邮箱和本机路径。清单外未跟踪文件不会打包。推送前务必在本机检查私密词表，并人工核对暂存内容、历史、元数据、截图和动图每一帧。自动检测无法识别所有个人信息或画面文字。持续集成仅使用公开规则。

## 托管网页版

在仓库 Pages 设置中选择 GitHub Actions，核对分支后手动运行 **Static demo**。工作流检查输入，将仓库地址写入构建，仅部署 `dist`。部署后分别打开 `?lang=zh#/web-recruit` 和 `?lang=zh#/web-seeker`，检查中英文切换。网页版会显示仓库地址。请保持 Python 服务私有，勿把密钥写入 Vite 环境变量。

[参与贡献（英文）](CONTRIBUTING.md) · [更新记录（英文）](CHANGELOG.md) · [发布清单（英文）](docs/launch.md) · [Career-Ops 对比测试计划（英文）](docs/benchmark.md) · [MIT 许可](LICENSE)

[历史测试与限制（英文）](docs/verification.md)

随附的 Noto Sans SC 字体按 [SIL OFL 1.1](server/fonts/OFL.txt) 分发。

</details>
