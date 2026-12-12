# 千里策 · 做自己的伯乐

千里策是一款在自己电脑上运行的开源工作台。技术猎头可以从一篇论文、一次代码改动找到背后的人，把寻访、联系和跟进放在同一个岗位里。求职者有独立的免费入口，可以找岗位、改简历、跟踪投递和练面试。简历无需上传，AI 可选。

**选择工作台** · [我在找工作](https://fangnster.github.io/applymentor/?lang=zh#/demo) · [我是猎头](https://fangnster.github.io/applymentor/?lang=zh#/demo-recruit)。安装后从 `/#/start` 进入。猎头可在本机查找有依据的人选、起草联系话术、登记跟进，全程无需模型密钥。两个工作台的资料和备份独立，公开演示仅供虚构资料试用。

## 猎头怎么用

假设客户要找做过大模型推理降本的工程师。在本机打开岗位，去 arXiv 找相关论文，或在 GitHub 仓库已合并的代码里查谁改过注意力计算。选中论文署名人或代码提交人，把原文和岗位放在一起。第一通电话就有了具体问题：“这部分是你负责的吗？当时怎么量出成本降了多少？”顾问可以核对话术，用熟悉的渠道联系，再定下次跟进日期。

我们优先补齐猎头工作台，因为精品猎头已经在为难招岗位投入顾问工时。我们的判断是，如果能更快约到合适的人，工作室就可能愿意按岗位付固定费用。下一步会用真实岗位验证，尤其看顾问会不会为第二单付费。

接单时可登记硬条件、地点、薪酬和避访企业。候选人回复后，先与本人确认接收方、岗位、材料版本并登记日期，再记为已推荐；后续可跟到客户面试、录用意向和入职。自备模型可扩展双语检索词，按选定依据拟开场白或准备内部首通电话提纲。每次调用可预览和删改输入；邮箱及搜索渠道单独授权。

在猎头工作台点「外部寻访」，输入 `inference` 搜 Hacker News 公开求职帖，或输入「后端」搜 V2EX 求职订阅。选中的人选才进入联系人或岗位名单。LinkedIn、猎聘的公开主页索引需自备 Brave Search 密钥。渠道连接支持猎头专用的 Gmail 只读授权、企业微信客户联系和 WhatsApp Business 已批准模板；个人 WhatsApp、微信和邮件通过客户端完成发送。可选 AI 用于生成检索词、核对依据和拟稿，调用前可编辑待发送内容。

[中文在线体验](https://fangnster.github.io/applymentor/?lang=zh#/try) · [中文主页](https://fangnster.github.io/applymentor/?lang=zh) · [English](README.md) · [源码下载](https://github.com/fangnster/applymentor/releases) · [本机安装](#在自己电脑上使用) · [支付宝支持项目](https://fangnster.github.io/applymentor/support-zh.html)

**找岗位、改简历、跟踪投递、练面试，在自己的电脑上就能搞定。免费开源，简历无需上传，AI 可选。**

[数据分析](https://fangnster.github.io/applymentor/?lang=zh&case=developer&focus=data#/demo/discover) · [AI 应用与防骗演练](https://fangnster.github.io/applymentor/?lang=zh&case=developer&focus=apps#/demo/discover) · [模型训练与推理优化](https://fangnster.github.io/applymentor/?lang=zh&case=developer&focus=core#/demo/discover)

点开一条虚构职位，加入自己的职位，再选一道技术问题练习。安装后可选「人工智能与数据团队」搜索真实岗位。方向命中可能只来自公司介绍，请核对职责。

**[试搜 Go 后端岗位](https://fangnster.github.io/applymentor/?lang=zh&case=developer#/demo/discover)**　**[直接练一道技术面试题](https://fangnster.github.io/applymentor/?lang=zh&case=developer&exercise=retry#/demo/job/demo0)**

公开演示使用虚构数据。真实搜索需安装本机版。请勿在演示中填写私人资料。

## 三分钟，帮住在深圳的陈屿选一个岗位

1. 搜 `Go 后端 -实习`。对比深圳混合办公、全球远程和仅限美国的岗位。再核实签约地、工作许可和时区。
2. 打开 Orbit Grove。用预约服务的并发测试说明你做过什么。没有 Kubernetes 的实际经验，就保留为待补项。
3. 点「模拟面试」，将提问语言切到 English。回答请求超时后如何安全重试，再解释数据库已提交时怎么办。保存后可以对照上次回答。

![中文开发岗搜索，比较技术依据与地域限制](docs/discovery-zh.png)

## 安装后能搜到哪里

| 渠道 | 实际用法 |
| --- | --- |
| V2EX 酷工作 | 在「找新职位」点中文开发岗快捷按钮，再点搜索。读取近期公开帖，打开原帖核实雇主、地点和时效。多岗帖子可改用全文搜索 |
| BOSS 直聘、猎聘、电鸭 | 在产品中打开原站，自行筛选，粘贴有权使用的描述和链接。需要时在原站登录 |
| 海外雇主 | 内置 43 个公司招聘板，可增填受支持的 Greenhouse、Lever、Ashby 招聘板。另有 Arbeitnow 首页 |
| LinkedIn、Remote OK | 打开原站搜索，手动带回岗位 |

搜索范围取决于选中的来源。切换快捷按钮会替换来源选择。可保存一组常用筛选，下次重新查询。试试 `前端开发 React`、`后端 Go -实习`，或在地点栏填 `新加坡`。远程不保证能在中国大陆签约。[中文来源、安装与连接指南](docs/setup.zh-CN.md)

![陈屿的本机求职进度示例](docs/preview-zh.png)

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

## 在自己电脑上使用

从 [GitHub 发布页](https://github.com/fangnster/applymentor/releases) 下载源码并解压。本项目仅提供源码，不为其他账号发布的安装包背书。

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
