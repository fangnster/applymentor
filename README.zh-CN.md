# ApplyTrellis

[免注册体验虚构案例](https://fangnster.github.io/applytrellis/#/demo) · [AI 设置与预算](docs/ai.md) · [商业化验证计划](docs/commercial.md)

**本项目仅提供源码，请从本仓库下载。我们不为其他账号发布的桌面安装包背书。**

## [从找职位到练面试，试一次完整流程](https://fangnster.github.io/applytrellis/#/demo/discover)

1. 搜 `后端 Python -实习`，把虚构的 Maple Harbor 岗位加入我的职位并打开。
2. 对照岗位要求挑选能说明能力的项目，修改简历，保存这一版。
3. 练习解释一次技术决策，回答追问，记下下次要补充的细节。

本机版可按需查询 [34 个公开来源](docs/sources.md)，默认选中 4 个。搜索、匹配、简历和练习都无需模型密钥。下方视频展示早期版本。

![虚构职位搜索与项目证据](docs/discovery-zh.png)

同时申请多个远程技术岗位时，先核实地域限制，再用项目经历逐条对照要求。投递时记录材料版本，面试时就能找回当时的说法。可选 AI 使用自己的接口和密钥，每批最多审核五个岗位，可设置 token 和费用限额。模型费用由服务商收取。

[90 秒演示](docs/demo-zh.mp4) · [GIF](docs/tour.gif) · [MIT](LICENSE)

[English](README.md) · [操作动图](docs/tour.gif) · [本地配置](docs/local.md) · [求职资料库](docs/resources.md)

在自己的电脑上管理求职。用能核实的经历对照岗位要求，准备申请材料，跟踪面试和后续沟通。核心流程无需模型密钥。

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
