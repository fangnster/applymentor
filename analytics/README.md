# Optional usage counts · 自愿使用统计

Only the official home, community page and browser workspaces can opt in. Local builds, downloads and forks do not send counts. Refusing has no effect on features. Choose **Community → Usage privacy** to change your choice separately on each site. Browser Do Not Track and Global Privacy Control override opt-in. Use **互动 → 使用统计隐私** to stop counting and clear local dates.

After opt-in, each delivery contains fixed labels, the Beijing calendar day and a random single-batch receipt. It omits cookies and referrers. No user ID, fingerprint, raw URL, text, user profile, CV, job, candidate, message, API key or model prompt is part of this protocol. Cloudflare handles network metadata such as IP addresses and may process it overseas. Do not enable request logging or record payloads. D1 keeps counters for 90 calendar days, trimmed at the next active date. Merged counts cannot be withdrawn individually.

- Browser days count the first successful open per site, local browser storage and Beijing date. D7 means an open exactly seven calendar days after the first counted day. Clearing storage resets this. No cross-site or cross-device deduplication.
- Daily source uses a fixed channel label or the referring domain category. Use `?lang=zh&utm_source=class#/web-seeker` for classmates and `?lang=zh&utm_source=phd#/web-seeker` for a doctoral group. Never put personal identifiers in links.
- Opens, manual searches, nonempty results, saves, Star clicks and sponsor clicks are counts, not individual conversions. No payments or actual GitHub stars are tracked. Background refreshes are excluded. Totals can be incomplete or spoofed. Origin checks cannot authenticate anonymous clients.
- QA links use `?lang=zh&am_test=1#/web-recruit` **before the hash**, separate local preferences and separate counters. QA is excluded from the daily view. Use an isolated browser and fictional inputs.

## Private reporting

Only the operator with Cloudflare access can query the database. From outside the project run `python3 /path/to/project/analytics/dashboard.py report.html` with an authenticated Wrangler CLI on PATH or set WRANGLER to its path. Keep snapshots private. Alternatively open D1 → applymentor-usage → Console and run:

```sql
SELECT * FROM daily ORDER BY day DESC, site LIMIT 28;
```

## Maintainer deployment

Cloudflare Pages is the main public site. GitHub Pages only forwards old bookmarks. The current site hosts all daily listings in `/live/`. The historical counter keys remain `backup` for Cloudflare and `main` for GitHub Pages, so the dashboard can compare both hosts across the switch.

For a new installation, create an isolated D1 database, apply schema.sql, copy wrangler.example.toml to the ignored wrangler.toml and set the binding ID locally. Use the verified GitHub Pages artifact from the same release for both sites. Copy routes.json to the artifact as _routes.json, then deploy that folder from the matching analytics directory with the existing bindings. Keep credentials outside the public folder. Verify both sites and all six API routes after deployment. Never rebuild the mirror locally.

The usage route `/v1/usage` only accepts increments. Three exact paths, `/v1/summary`, `/v1/report` and `/v1/withdraw`, use the FEEDBACK service binding to reach the separately deployed feedback Worker. Keep that binding when updating an existing production configuration. The relay does not use the usage database. Without the binding it returns 503. Set DISABLE_USAGE=1 on the production function to stop accepting counts. The shared free quotas also cover other projects. A ceiling of 20,000 counter increments per day plus 1,500 for QA limits database writes, not total requests. Short-lived delivery receipts prevent duplicate credits when an acknowledgement is lost. Keep the account on free plans.

### Quota protection · 免费额度保护

Apply the additive schema first, then deploy the usage function before new browser assets. The function still accepts legacy tuples without retries. New clients send up to 12 events with one random UUID per batch. A D1 transaction reserves that receipt and increments the counters together. A retry reuses the receipt, including across tabs or a lost HTTP response. It spends no additional counter budget. Receipt storage and cleanup still cost database writes. The receipt table holds no actions or visitor keys. Active days purge receipts older than yesterday.

Saving a job or adding a candidate flushes pending counts immediately. Other events normally wait up to 900 ms. Hiding a page also flushes. The browser stores at most 24 unconfirmed batches per site and test mode, removing them on acknowledgement or withdrawal. It retries on reopening and while active through the following Beijing day. Expired batches are discarded on the next check. Network errors pause sending for 15 minutes. At 70% of the daily counter allowance the current tab prioritizes opens, searches, results and saves. At 85% or HTTP 429 counting pauses until Beijing midnight. Quota, restrictive storage, eviction, abrupt process termination or a browser that never reconnects can leave gaps.

两站共用北京时间每日统计预算。收藏职位或加入候选名单会立即安排上报，页面隐藏也会触发。每站最多暂存 24 批未确认的计数，重开页面或网络恢复后可补发，最迟到北京次日结束。每批只有固定类别、统计日和随机的一次性回执号，重试沿用原号，后台通过同一事务核销回执和计数。收到确认或关闭统计后清除本机待发批次。后台在活跃日清理前天及更早的回执。回执不含操作内容，也不用于识别个人。

达到 70% 后优先保留打开、搜索、结果和保存。达到 85% 或收到限流后暂停到北京次日零点。网络异常暂停发送 15 分钟。设备清理存储、长时间断网、统计超额或未再次打开仍可能少计。工作台搜索、收藏、入选不依赖统计服务。

Keep routes.json limited to the four optional feedback/usage paths and two fixed public reads. The hosted `/v1/board-jobs` endpoint reads the primary catalogue. Daily updates run independently of the redirect pages. To run the existing workflow manually, choose `links` for bookmark redirects or `listings` to refresh the primary catalogue. A run updates only one target. Scheduled runs always update listings. The browser checks each listing’s expiry. GET /v1/hk-openings reads fixed public lists (banking, securities, asset management, ratings and corporate credit) including the shared HSBC / Hang Seng feed, Standard Chartered, DBS, BOCHK and Hong Kong brokers, plus a fixed Citi Careers fallback on eligible manual searches. It follows at most five current BOCHK detail paths on one tenant, checks the requisition ID, duties and matching Apply link, and never opens the application form. The BOCHK office remains unconfirmed. It accepts no parameters, streams only Hong Kong job IDs, titles, optional age, brand and application flags, source, source status and read time, and uses no cache or database. It shares the free request quota. If the quota is exhausted, direct browser checks and local matching remain independent. Never forward visitor credentials, custom searches or saved records through either route. When the provider itself rejects requests, feedback and withdrawals can also be unavailable. Retain receipts and try again later.

### Recruiter trials · 猎头试用

看板按北京时间统计每天主动搜索、成功加入名单的浏览器数。中英文合并，每个站点单独去重。不同设备可能重复计数，两个数字不代表同一批人。

The private dashboard shows daily browsers that actively searched or successfully added a candidate, across both languages. A consenting browser flags each first action with a fixed fourth field, `daily`, once per site and Beijing day. The same request increments the action total and its `search_browser` or `save_browser` counter. Background refreshes do not count. The daily marker is a date. Clearing storage or using another site or browser can increase counts. These independent totals cannot identify people or measure individual conversion.

### Community reading and contributions · 经验广场

过去只同意工作台统计的用户，首次进入广场时可以选择「仅保留原统计」。未明确同意不发送广场计数。通过各站「互动 → 使用统计隐私」关闭统计。两站按北京时间、站点、求职或猎头视角和固定动作合计。卡片动作只附[公开目录](../docs/field-notes.zh-CN.md)编号，岗位榜按卡片主分类计算。不会上传本机岗位、所选方向、搜索词、笔记、分享内容、反馈选项或撤回码。提交反馈本身使用独立的[反馈服务](../docs/feedback.zh-CN.md)。

- 正文至少 60% 在前台连续可见 4 秒才计阅读。查看原帖计点击，复制经验只计复制成功，写入计划须实际写入。每个页面生命周期内，每个视角、卡号、动作至多一次，刷新会重计。
- 复制固定问题、打开 GitHub 草稿、收到提交成功确认分别计次，只按视角统计。无法得知是否真正转发或在 GitHub 发布。反馈撤回不调整已合并的使用统计。
- 私人看板按近 7 天阅读量展示两侧各自的岗位和经验前十。至少 3 次阅读才上榜。计数不是独立人数，默认推荐位置也会影响阅读量。测试区单列，旧数据不回填。

Existing workspace consent alone never enables community counts. Users can retain their original scope. Only consenting visits on the two official sites participate. The [public catalogue](../docs/field-notes.md) number identifies a note, never a person. Topic rankings use the note’s primary category. No selected role, search, private plan, clipboard content, outcome or withdrawal code goes to analytics. The [feedback service](../docs/feedback.md) is independent.

- A read requires at least 60% of the summary visible in the foreground for four consecutive seconds. A source click, successful copy and completed plan insertion are distinct. Each card action counts at most once per perspective and note during a page load. Refreshing can count again.
- Question copies, GitHub draft clicks and confirmed feedback submissions are counted by perspective only. These do not prove sharing, posting or unique participation. Withdrawing feedback does not decrement aggregate counters.
- The private report ranks up to ten topics and notes per perspective across both sites for seven days, with a minimum of three reads. Default ordering can affect rankings. QA is excluded. No past activity is reconstructed.

The internal `_budget` row tracks the daily increment allowance for each site and mode in the same atomic statement. Omit it from manual totals. No paid analytics service is needed.

### Ordered conversion · 顺序转化

Older choices do not authorize new counters. Opt in separately for daily steps, or keep the previous scope. The browser checks each side independently within a site and Beijing day. The first workspace entrance sets its group. A same-tab homepage link after a counted homepage open qualifies for the home group. Other entries, including bookmarks and unconfirmed referrals, have no homepage denominator. Both sides can share the same homepage visit. Count each step at most once, even on repeated searches. Only a new successful save of an object returned by a foreground search on that day completes the path. The object mark lives only in memory and disappears on reload. Manual additions, duplicates, old cache, background updates and snippets do not complete the path.

The first-search table compares ordered workspace entries with ordered manual searches. Repeated opens are shown separately. An entry with no recorded search is not an exit. Local job previews, external links, sample fills and activity before opt-in do not start this path. While the counter module loads, an already opted-in browser can hold up to 12 action labels in memory. They are checked again on the same day and discarded on withdrawal. Unloaded pages and a module that never loads can still lose counts. No new event type or identifier is needed.

Each qualifying event appends one fixed label to the existing batch. D1 adds one increment to the existing daily budget using the same statement. Daily steps need no additional request or visitor ID. Use only `flow_home_open` in area `home` as the shared denominator. For area `seeker` or `recruit`, compare successive `flow_{home|other}_{open|search|result|save}` totals within one group. Sum the two groups before dividing for all workspace entries. Never join people or divide unrelated raw counts. Old versions do not backfill. Interrupted requests, missing storage, clock skew, browser privacy choices, open tabs crossing midnight without a new entry and browsers without cross-tab locks can skew totals.

旧授权不自动扩展。每站按北京时间、浏览器和工作台，在本机保留最近一个统计日、首页是否打开、首次入口和最远一步。只有当日从首页同标签点击进入才归入首页组，其他入口单列。两侧独立，从本次主动搜索得到的新结果中成功新增收藏或入选才算完成。缓存、手动添加、重复保存、后台刷新不算。仅在原批次附固定标签，沿用现有保留期与每日预算。按相同范围的逐步计数相除，勿与旧操作次数混算。跨日未重新进入、跨设备、撤回、网络和限流会影响统计。不识别个人，不回填。关闭统计会清除本站进度，不改动工作台内容。

### Conversion by channel · 按渠道看实际使用

The first counted visit on each site and Beijing day sets one fixed source for both workspaces. Use a public channel tag before the hash, such as `?lang=en&utm_source=linkedin#/web-recruit`. A single recognized tag takes priority over a recognized referring site. Tags include `github`, `profile`, `linkedin`, `class`, `phd`, `maimai`, `reddit` `v2ex`, `devto`, `juejin`, `eleduck`, `x`, `2ai`, `ai55` and `atb`. No names, group IDs, click IDs or free text. Missing or ambiguous referrers cannot identify a campaign. Forwarding a tagged link may carry its source to another audience.

Grouping is optional. Existing path consent stays ungrouped until a new grant and a new counted day. Only the channel label is added to local progress and the existing ordered marker. One atomic batch adds a shared daily visit counter in area `site` and up to four workspace increments per side under the existing cap. No additional network requests, service or analytics identifiers. Notes, feedback, manual saves and unlinked actions are never broken down by channel.

Compare `channel_<source>_visit` to `channel_<source>_{open,search,result,save}` separately for each side. Do not divide by older `src_*` counters, which include different consent scopes. A direct workspace landing counts as a visit. Combine sites by summing matching counts before computing rates. Never add the two sides together. The private seven-day report hides channels below five browser-days and suppresses the breakdown below five workspace entries. This display threshold does not make traffic anonymous by itself. Operators can see daily aggregates. QA is separate.

按北京时间每站每天首次成功计数的访问归因，两个工作台沿用同一来源。旧授权不会自动扩展。已计数后才同意的浏览器从下一个统计日开始分渠道。只保留固定渠道类别，不按人、具体群、帖子或个人链接细分。缺少来源时不猜测。带标签的链接转发后仍可能计入原渠道。

| 渠道 | 首页示例 |
| --- | --- |
| GitHub | `?lang=en&utm_source=github` |
| 个人主页 | `?lang=zh&utm_source=profile` |
| LinkedIn | `?lang=en&utm_source=linkedin` |
| 同学群 | `?lang=zh&utm_source=class` |
| 博士群 | `?lang=zh&utm_source=phd` |

以同样授权范围内的渠道访问为分母，含首页和直接进入工作台。求职、猎头分别计算主动搜索和成功保存的比例。两侧可能重叠。近七天该渠道访问不足 5 人次不展示，该侧进入不足 5 人次不展开。仅限制私人看板的展示，数据库仍按日存合计。沿用现有批次和每日上限，每个浏览器每站每天最多多计 1 次渠道访问和每侧 4 个阶段。测试与正式分开。
