# 千里策 · 做自己的伯乐

**千里策（ApplyMentor）是你的私人求职助手。** 简历留在自己的电脑上，无需上传给我们。找职位、准备投递、跟踪进度、面试陪练，都在一处。你决定把哪一版简历投给谁。

**免费开源，无需 AI 密钥即可开始。如果千里策帮到了你，欢迎在 GitHub 支持我们。**

[⭐ 给项目加星](https://github.com/fangnster/applytrellis)　[👍 点赞](https://github.com/fangnster/applytrellis/discussions/1#discussion-11494747)　[💬 留言反馈](https://github.com/fangnster/applytrellis/discussions/1#issue-comment-box)

登录后点击仓库右上角 **Star**，或在反馈帖点赞、留言。互动完全自愿，内容公开，请勿上传个人简历或密钥。

先用虚构岗位做一次判断，再到「今天」看筛选、投递和练习记录。原名 ApplyTrellis，仓库地址和本机数据目录沿用旧名。

[社区与计划](https://fangnster.github.io/applytrellis/?lang=zh#/community) · [分享脱敏经历](https://github.com/fangnster/applytrellis/issues/new?template=experience.md) · [选择最想省下的工作](https://github.com/fangnster/applytrellis/discussions/2)

**[观看中文视频](https://fangnster.github.io/applytrellis/tours/zh.html) · [试用中文演示](https://fangnster.github.io/applytrellis/?lang=zh&case=retail#/demo/discover) · [第一次使用](docs/first-application.zh-CN.md) · [English](README.md)**

视频和动图录制于更名前，部分界面与当前版本略有不同。视频长 49 秒，无声，配中文字幕。播放页提供 MP4 下载和七步图文。也可以直接在 GitHub [看中文动图](docs/tour-zh.gif)。所有演示资料均为虚构。

![林晓的求职工作台，显示待核实岗位和申请进度](docs/preview-zh.png)

## 跟林晓准备一次电商运营面试

1. **筛岗位**。在演示中搜「运营 -实习」，地点填「杭州」。打开白榆家居，展开技能依据。
2. **写简历**。选择订单核对和退货分析经历，编辑草稿，查看投递前提醒并保存版本。演示中请保留虚构信息。
3. **练追问**。试着回答「我们重新标注了商品尺寸」。系统会追问你本人做了什么。保存后再练一次，补上判断依据。

![搜索杭州运营岗位，排除实习](docs/discovery-zh.png)

## 不配密钥能做什么？接入 AI 后有什么不同？

| 环节 | 免费基础功能，无需模型 | 接入自己的模型后增加 |
| --- | --- | --- |
| 找职位 | 粘贴国内岗位、查询支持的公开招聘板、按规则核对经历和限制 | 分析匹配理由、风险和待确认问题，每批最多审核五个岗位 |
| 准备投递 | 本机导入简历、勾选经历、编辑申请材料、检查遗漏、导出 PDF 和 Word | 提取简历要点，按岗位改写简历、求职信和申请短答 |
| 跟踪进度 | 自行在招聘方网站提交，记录投递版本、状态、面试和下一步 | 按你提供的上下文起草回复和跟进邮件 |
| 面试陪练 | 按投递材料练习、规则追问、自评、保存并对照上一次回答 | 点评具体回答，提出改进建议和追问 |

**API 密钥用于授权，token 是用量单位。** 在本机「模型与预算」填写兼容 OpenAI 的接口地址、模型名称和所需密钥。部分本地模型不需要密钥。

保存配置不会发送简历。选择远程模型后，服务商会收到你确认发送的内容，可能包含完整简历，请先预览、删减。测试连接和实际调用都可能收费。可设日、月用量或费用限额，批量任务需先设限额。实际费用以服务商账单为准。

[查看功能对照](https://fangnster.github.io/applytrellis/?lang=zh#/capabilities) · [密钥与预算中文说明](docs/ai.md#中文速览)

## 简历样例

[查看中文简历大图](https://fangnster.github.io/applytrellis/examples/resume-zh.png) · [打开 PDF](https://fangnster.github.io/applytrellis/examples/resume-zh.pdf) · [下载 Word](https://fangnster.github.io/applytrellis/examples/resume-zh.docx) · [切换中英文样例](https://fangnster.github.io/applytrellis/?lang=zh#/examples)

## 在自己电脑上使用

从 [GitHub 发布页](https://github.com/fangnster/applytrellis/releases) 下载源码并解压。本项目仅提供源码，不为其他账号发布的安装包背书。

在 macOS 或 Linux 上准备 Python 3.11+、Node.js 22.13+ 和 npm。在解压目录打开终端，运行 `bash start.sh`。首次启动需要联网下载依赖。升级前保存草稿、导出备份并停止旧服务。

启动后在浏览器输入 `http://127.0.0.1:8765/?lang=zh#/app`。公开演示不能访问你的本机工作台。

- **国内职位**。进入「职位 → 添加职位」，粘贴有权使用的招聘内容。把职位、公司、工作地点和链接各写一行，点击「从描述补全空栏」，核对后再保存。无需提供招聘平台密码。
- **海外职位**。「找新职位」支持按需查询 [34 个公开来源（英文说明）](docs/sources.md)。暂不自动登录国内招聘平台或代投。
- **搜索与设置**。按 ⌘K 或 Ctrl+K 查找本机记录。在「模型与预算」配置可选模型及限额。模型服务商可能收费。

[本地配置（英文）](docs/local.md) · [中文资源库](https://fangnster.github.io/applytrellis/?lang=zh#/library)

## 隐私边界

仅在可信的单用户电脑上使用，保持服务绑定本机回环地址。应用没有账户登录或数据库加密，本机其他进程可能访问接口。保护设备、导出文件和备份，避免多标签页同时修改。

扫描会访问招聘网站。选用模型时，提示内容会发送至配置的服务。可选 Google 连接能读取邮件数据、创建草稿、发信和修改日历，令牌默认存入操作系统原生凭据库。凭据库不可用时授权失败。仅在 POSIX 上显式设置 `APPLYTRELLIS_TOKEN_STORAGE=file` 才启用明文文件存储。切换前请先断开连接。辅助填表需另装浏览器，仅支持部分站点。表单提交前网站就可能收到字段。请先查看[连接权限与撤销](docs/integrations.md)和[安全说明](SECURITY.md)。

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

[参与贡献](CONTRIBUTING.md) · [更新记录](CHANGELOG.md) · [发布清单](docs/launch.md) · [Career-Ops 对比测试计划](docs/benchmark.md) · [MIT 许可](LICENSE)

[测试范围与限制](docs/verification.md)

随附的 Noto Sans SC 字体按 [SIL OFL 1.1](server/fonts/OFL.txt) 分发。
