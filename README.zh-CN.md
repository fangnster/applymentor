# 千里策社区版 · ApplyMentor

[English](README.md) · [下载源码](https://github.com/fangnster/applymentor/archive/refs/heads/main.zip) · [本机安装指南](docs/setup.zh-CN.md) · [MIT 许可](LICENSE)

在自己的电脑上管理求职和招聘。**找工作**时，把职位要求、简历修改和面试练习放在一起。**找人才**时，从代码或论文找到作者，记下看中了哪段贡献、下一次要问什么。

无需注册，也不必配置 AI 密钥。社区版保留源码和使用说明，后续不再安排功能或安全更新。请在可信的个人电脑上使用，服务只监听本机地址。

## 在电脑上启动

准备 Python 3.11 及以上、Node.js 22.13 及以上和 npm。解压源码后，Windows 双击 `ApplyMentor.cmd`，macOS 双击 `ApplyMentor.command`。在 macOS 或 Linux 上，也可以用终端启动。

```sh
git clone https://github.com/fangnster/applymentor.git
cd applymentor
bash start.sh
```

首次启动需要联网下载依赖。保持终端打开。要跟着下图操作，用浏览器访问 `http://127.0.0.1:8765/?lang=zh`，在「我在找工作」或「我是猎头」下点「在线体验」。启动器自动打开的 `#/start` 是[完整本机服务](docs/setup.zh-CN.md)的入口。本仓库只提供源码。

| 手头有什么 | 从哪里开始 | 第一次能做完什么 |
| --- | --- | --- |
| 一条招聘信息、链接或截图 | [找工作](#找工作) | 收藏职位，改一份简历，定好跟进日期 |
| 一个技术岗位 | [找人才](#找人才) | 整理一份有出处、有待核实问题的名单 |

以下截图来自 0.3.0-preview.27 的浏览器工作台，使用虚构案例。真实结果随岗位、地点和来源变化。

## 找工作

1. 点「联网搜职位」，或用「粘贴职位」添加已有信息。招聘网站打不开时，可以直接粘贴正文或导入截图。核对职位名称、公司和原文链接，再点「收藏并准备」。
2. 在「简历与数据」保存底稿。到「我的职位 → 投递跟踪」，展开「值得投吗？」，把岗位要求和自己做过的事逐项对照。例如，研究过境内信用债，可以说明信用分析经历。是否做过离岸债，还要单独核实。
3. 点「修改简历」编辑副本，去原站投递，再回来记录进度和下次跟进日期。打开「面试准备」，练习解释一次判断，以及什么证据会让你改变主意。

![信用分析岗与简历原文对照，标出固收研究经历和待核实的离岸债经验](docs/preview-zh.png)

<details>
<summary>查看职位搜索和面试练习截图</summary>

![两条虚构的香港信用分析师职位，可查看原文或收藏](docs/discovery-zh.png)

![回款变慢时，练习向面试官解释是否提高信用额度](docs/practice-zh.png)

</details>

[第一次投递](docs/first-application.zh-CN.md) · [职位来源与筛选](docs/seeker.zh-CN.md) · [100 条求职与招聘经验](docs/field-notes.zh-CN.md)

## 找人才

1. 写清希望对方做过什么，例如优化推理延迟。选「不限地点 · 代码与论文」可同时查 GitHub 和 Crossref。指定当前所在地时只查 GitHub。
2. 打开代码改动或论文原文，多人合著时先选署名人。点「加入名单」，首次保存会在本机创建招聘项目。
3. 在「查看名单」里分开写下已核实的贡献和待问问题。点「生成话术和复核安排」，修改开场白，设好「下次跟进日期」，再点「保存联系记录」。消息由你决定是否发送。

> 看到你改过推理请求的 KV 缓存复用逻辑。长短请求混在一起时，你们是怎么测首个 token 延迟的？

![从代码和论文查找贡献者，可以选择论文署名人](docs/sourcing-zh.png)

<details>
<summary>查看贡献核实和招聘项目截图</summary>

![候选人详情中保留代码原文和需要向本人确认的问题](public/recruiter-zh.png)

![招聘项目显示岗位名单和下一次跟进日期](docs/projects-zh.png)

</details>

代码合入记录可以帮助定位提交账号。推荐前仍要向本人确认身份、实际分工、地点和求职意愿。[查看招聘核实案例](docs/field-notes.zh-CN.md)

## 数据和可选服务

| 操作 | 需要知道的事 |
| --- | --- |
| 保存与恢复 | 两个浏览器工作台分别在当前浏览器保存资料，本机服务另有数据目录。换浏览器或恢复前请分别备份。恢复可能替换原记录，导出文件请妥善保管。 |
| 联网搜索 | 外部来源可能收到职位、地点、检索词或网址。请先删掉客户名称和保密信息。截图识别首次下载识别资源后在本机运行。 |
| 使用 AI 或连接 Google | 按需配置。发送前核对所选内容，服务商可能收费。邮箱和日历需要单独授权。[模型设置](docs/ai.md#中文速览) · [连接与撤销](docs/setup.zh-CN.md) |
| 分享经验 | 在 GitHub 发帖会公开账号。请使用虚构示例，删去简历、密钥、私信和联系方式。[反馈与撤回](docs/feedback.zh-CN.md) |

## 社区交流

[给项目加星](https://github.com/fangnster/applymentor) · [点赞或留言](https://github.com/fangnster/applymentor/discussions/1) · [分享一条经验](https://github.com/fangnster/applymentor/issues/new?template=experience.md) · [自愿赞助](docs/funding.md#支付宝)

[贡献说明（英文）](CONTRIBUTING.md) · [测试与打包](docs/launch.md#测试与打包) · [安全说明（英文）](SECURITY.md) · [更新记录（英文）](CHANGELOG.md) · [字体许可](server/fonts/OFL.txt)
