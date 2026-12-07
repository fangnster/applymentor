# 0.3.0-preview.8 · No-login feedback and language routing

Local verification covered 94 Python tests, 56 Node tests and 51 Chrome scenarios. Checks include opposite browser language preferences, explicit setup and résumé links, offline next steps, consent, retry, withdrawal, strict payload shape, duplicate receipts, expiry and small-group suppression. An isolated Workers/D1 run published a synthetic ten-response group and suppressed it after withdrawal. A live single-response probe verified storage and deletion. Synthetic results are excluded from public summaries. No test establishes anonymity, regional availability or representative outcomes.

# 0.3.0-preview.6 · AI roles, community observations and recruitment safety

The [source snapshot](sources.md) covers 699 records. The first description-only approach surfaced account executives because of employer boilerplate. Adding title constraints to description matches reduced AI application candidates from 403 to 222 in that sample. There is no labeled accuracy estimate. Verify actual duties and location.

Local verification passed 94 Python tests, 52 Node tests and 46 Chrome scenarios. Tests use invented opt-ins, withdrawals, duplicate accounts, suspicious messages and connected actions. Live public counts can be empty. No real Gmail messages, applications or community posts are required. See [limits](community.md).

# 0.3.0-preview.5 · Developer search and interview practice

Local checks covered 94 Python tests, 45 Node tests and 42 Chrome scenarios. The new cases cover V2EX topic identity and source restrictions, bilingual developer queries, regional exclusions, an English rehearsal in a Chinese interface and an isolated public exercise link. [Source checks and sampling limits](sources.md) describe the live snapshot. The tests do not measure applicant retention, interview success or access across mainland networks.

# 0.3.0-preview.4 · Notices and community practice

Local coverage includes 93 Python tests, 42 Node tests and 40 Chrome scenarios. Gmail and model scenarios use fixtures. They check review and state transitions without real mail or model charges. The community test uses fictional posts, simulates a rate limit, and follows a private task back to its original thread. Local notice tests cover ambiguity, closed stages and temporary text. These checks do not establish accuracy on every employer message.

# 0.3.0-preview.3 · 千里策

Local checks covered 93 Python tests, 40 Node tests and 38 Chrome scenarios. The video test requires H.264 and skips on browser builds without that codec. We checked playback, seeking, completion, file downloads and all seven illustrated scenes in both languages. The README screenshots show the current brand. The captioned tours and animations were made before the rename.

The local app checks pasted labels, preserves manually entered fields, flags common draft omissions and keeps a follow-up fixed while its answer is being written. These are rules, not a hiring prediction. GitHub support links open public pages without transmitting workspace fields. No reaction or comment is submitted automatically.

# 0.3.0-preview.2 · Bilingual exports and first use

The old sample referenced a non-embedded Chinese font. It opened on the test Mac, so the exact viewer failure was not reproduced. New PDF exports embed TrueType subsets with Unicode maps. The regression suite checks multi-page embedding and explicit errors for unsupported characters.

We exported both fictional retail résumés through the local API, compared extracted text ignoring whitespace, and inspected macOS PDFKit and Poppler renders. Poppler used a font configuration with no system directories. Both Word documents rendered on one A4 page in LibreOffice. Other Word viewers can substitute fonts. Re-export previously downloaded PDFs to apply the fix.

The production build passed 91 Python tests, 36 Node tests and 33 browser scenarios locally. The new Chinese flow covers city filtering, résumé editing, interview follow-up and reopening a saved practice record. We also checked both languages at 320, 390 and 1280 pixels. [Real-world validation questions](first-application.zh-CN.md) still need feedback from applicants.

# 0.3.0-preview.1 verification · 搜索与申请准备

On 2026-12-07 the production build passed locally with 89 Python tests, 36 Node tests and 32 Chromium scenarios in isolated workspaces. Browser checks include navigation at desktop and mobile widths, settings, search recovery, evidence selection, saved versions and practice. External AI and account actions use fixtures. No paid calls or real applications were required.

A separate live check covered [34 sources](sources.md). For a controlled comparison, we kept the same 607 postings from the four default boards and searched for 工程师. The previous matcher returned 408. The new default returned 189 with matching titles. Full text recovered all 408. The 219 excluded results lacked a title hit. This measures a specific query on one snapshot. Human relevance, recall and hiring outcomes remain unmeasured.

We rendered fictional English and Chinese PDF and DOCX exports, checked text extraction and inspected the pages. Fonts and pagination can vary by viewer. Verify original listings, eligibility and every résumé claim before sending.

# Preview 2 verification · 第二版逐页验收

2026-12-07 · macOS · Chromium desktop and 390 px mobile layout · isolated local database. See the [browser tests](../tests), [Linux checks](../.github/workflows/ci.yml) and reproduction commands in the README.

82 Python tests, 24 Node tests and 26 browser scenarios passed locally. One scenario usually includes several actions and assertions. Counts describe automated checks, not the percentage of all possible interactions covered.

| 页面 | 实际操作与判定 |
| --- | --- |
| 官网、安装、演示 | 打开功能区和常见问题，进入演示，切换三个虚构档案，完成模拟申请、约面、重置。演示中的模型入口显示本地使用说明。 |
| 今天、申请、下一步 | 从进度卡进入对应阶段，再恢复全部阶段。打开待办、近期面试及成长练习。核对刷新后的记录。 |
| 模型与预算 | 分别从直达地址、设置、手机菜单和快捷键进入。模拟接口失败后重试。新增、修改、移除服务，切换默认模型、列出模型、测试调用、移除密钥。验证预算保存、超限拦截、失败核账、审核、暂停、继续、取消和结果。使用本机模拟模型。 |
| 工作台搜索 | 用多个词、全角英文、中文别名、项目经历及功能名查询。检查无结果提示、清除筛选、阶段筛选和浏览器返回。档案和任务命中后打开对应页面。 |
| 在线找职位 | 实测四个公开招聘板。按关键词筛选，展开描述，查看更多，选择一项加入，打开并刷新。另用模拟响应检查部分来源失败、自选招聘板和关键词不外发。 |
| 添加职位、订阅 | 手动添加，扫描真实招聘板，开启每日关注，暂停、继续、立即排队、刷新、再次导入和停止关注。用记录数核对去重。 |
| 职位详情 | 检查资格、阶段、证据、简历、求职信和问答。编辑、保存、重载版本，下载 PDF、DOCX、TXT，记录附件、回执和不确定状态。 |
| 邮件、面试、外部连接 | 切换关联职位、查看模拟来信、拟稿、审核、取消或确认，检查断开后的状态。增加和修改多轮面试，检查时区、无效夏令时、ICS 和模拟日历操作。表单辅助仅验证模拟授权流程。 |
| 档案、网站 | 上传 PDF、DOCX、TXT、Markdown，核对提取文本、放弃或追加。维护证据和网站记录，确认删除后不会由残留表单重新创建。 |
| 成长、助手 | 根据证据检查缺口，生成或手动添加练习，更新任务，检查助手跳转和模型建议审核。 |
| 资源库 | 切换分类、跨分类查找、展开、核对样例链接、复制并读取剪贴板、清空筛选。 |
| 设置与恢复 | 切换语言和主题，导出 JSON，尝试无效备份、取消和确认恢复，核对服务端数据。验证清空确认和多标签页冲突保护。 |

## Live source check

One run returned 607 postings across four selected boards. The Chinese query 工程师 matched 408 records including descriptions. After saving one result and importing the same 32-role board twice, the isolated workspace contained 33 records. Counts change with listings. Search covers selected sources and a small bilingual vocabulary. Check each original posting.

## Limits

No real paid model, OS credential vault, Google OAuth grant, outgoing email, remote calendar write, employer form fill or application submission was exercised. No comprehensive external link audit, Safari, Firefox or physical phone certification. Tests do not cover every combination of fields, failures and permissions. Use fictional examples in reports and never share keys, personal records or raw logs.
