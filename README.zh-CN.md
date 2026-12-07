# ApplyTrellis 开源求职工作台

**选好岗位，讲清你的经历。** 把招聘要求和自己的经历放在一起看，按岗位写简历，面试前找回实际投递的版本。资料保存在本机，核心流程免费，不需要模型密钥。

[中文在线体验](https://fangnster.github.io/applytrellis/?lang=zh#/demo) · [第一次使用](docs/first-application.zh-CN.md) · [本地安装](#更新后从哪里开始) · [English](README.md)

本项目仅提供源码，不为其他账号发布的安装包背书。在线演示只用虚构资料。

## 先看一份完整简历

[中文高清图](public/examples/resume-zh.png) · [中文 PDF](public/examples/resume-zh.pdf) · [中文 Word](public/examples/resume-zh.docx) · [中英文对照与下载](https://fangnster.github.io/applytrellis/?lang=zh#/examples)

同一段电商运营经历，分别用中文和英文写成一页。示例展示怎样交代问题、行动和结果，以及哪些结论还需要核实。所有人物、机构和数字均为虚构。

## 从一条招聘信息开始

1. **筛岗位**。在中文演示里搜「运营 -实习」，地点填「杭州」。已经有目标职位时，可直接打开「白榆家居」。
2. **写简历**。挑选与岗位有关的经历，补齐时间和个人贡献，核对后保存版本。
3. **练面试**。解释退货占比为什么变化。试着回答追问，保存后再练一次。

如果看到的是早先的英文案例，可在演示设置中选择「林晓 · 电商运营」。切换案例会重置本次演示。

本机版可查询 [34 个来源](docs/sources.md)，主要覆盖海外职位。国内招聘平台的职位可通过「职位 → 添加职位」手动粘贴。暂不提供国内平台自动登录、全站搜索或代投。

[可选 AI 与预算](docs/ai.md) · [早期版本演示视频](docs/demo-zh.mp4) · [求职资料库](docs/resources.md) · [商业化验证计划](docs/commercial.md)

## 更新后从哪里开始

下载新版并运行 `bash start.sh`。先保存旧标签页的草稿，再刷新页面。

- [模型与预算](http://127.0.0.1:8765/#/app/ai) 可配置接口、密钥、模型和限额。公开演示不接收密钥。
- [工作台搜索](http://127.0.0.1:8765/#/app/search) 支持 ⌘K 或 Ctrl+K。试试「模型 预算」或「远程 后端」。
- [在线找职位](http://127.0.0.1:8765/#/app/discover) 从勾选的公司招聘板读取职位，也可加入一个自选招聘板。先看结果，再决定加入哪些职位。筛选词留在本机。另一个入口「添加职位」支持粘贴、整板导入和定时关注。

![使用虚构数据的 ApplyTrellis 工作台](docs/preview.png)

## 先体验虚构案例

安装 Node.js 22.13 或更高版本和 npm，在项目目录运行以下命令。

```sh
npm ci
npm run dev
```

打开终端显示的地址，进入演示，也可在地址后加 `#/demo`。先看一个限制工作地点的远程岗位，再比较其他岗位的证据和缺口，检查申请草稿。可随时重置。演示数据保存在浏览器会话中，请勿填入真实信息。部分术语和模板保留英文。

## 在本机开始求职

另需 Python 3.11 或更高版本。macOS 或 Linux 用户运行 `./start.sh`，打开[本地工作台](http://127.0.0.1:8765/#/app)。首次启动需联网下载依赖。更新前端后运行 `npm ci && npm run build`。手动安装、备份和清除数据见[本地指南](docs/local.md)。

1. 建立档案，核对简历提取结果，确认能举证的经历。
2. 粘贴职位或扫描支持的公开来源。自行确认地点、签证和招聘状态。定时检查需要保持本地服务运行。
3. 查看匹配项和缺口。评级依据有限的技能词表和地区规则，可能遗漏同义词、语境和例外，无法预测录用结果。
4. 修改简历、求职信和问答，替换占位符，核实后自行提交。跟踪进度，用 [239 条求职资料](docs/resources.md)练习。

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
python scripts/release.py --deny-file ../private-terms.txt --archive ../ApplyTrellis.zip
```

压缩包仅收录[白名单](scripts/release-files.txt)内的文件。检查会拦截缺失项、符号链接、清单外已跟踪文件及部分密钥、邮箱和本机路径。清单外未跟踪文件不会打包。推送前务必在本机检查私密词表，并人工核对暂存内容、历史、元数据、截图和[动图](docs/tour.gif)每一帧。自动检测无法识别所有个人信息或画面文字。持续集成仅使用公开规则。

## 托管公开演示

在仓库 Pages 设置中选择 GitHub Actions，核对分支后手动运行 **Static demo**。工作流检查输入，将仓库地址写入构建，仅部署 `dist`。在生成的网址后添加 `#/demo` 即可体验。公开演示会显示仓库地址。请保持 Python 服务私有，勿把密钥写入 Vite 环境变量。

[参与贡献](CONTRIBUTING.md) · [更新记录](CHANGELOG.md) · [发布清单](docs/launch.md) · [Career-Ops 对比测试计划](docs/benchmark.md) · [MIT 许可](LICENSE)

[测试范围与限制](docs/verification.md) · [发布推广素材](docs/launch.md)

随附的 Noto Sans SC 字体按 [SIL OFL 1.1](server/fonts/OFL.txt) 分发。
