# Optional usage counts · 自愿使用统计

Only the official home, browser seeker and recruiter workspaces can opt in. Local builds, downloads and forks do not send counts. Refusing has no effect on features. Choose **Community → Usage privacy** to change your choice separately on each site. Browser Do Not Track and Global Privacy Control override opt-in. Use **互动 → 使用统计隐私** to stop counting and clear local dates.

The browser sends fixed labels only after opt-in. It omits cookies and referrers. No ID, fingerprint, raw URL, text, user profile, CV, job, candidate, message, API key or model prompt is part of this protocol. Cloudflare handles network metadata such as IP addresses and may process it overseas. Do not enable request logging or record payloads. D1 keeps counters for 90 calendar days, trimmed at the next active date. Merged counts cannot be withdrawn individually.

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

The main site remains static. For the backup Pages project create an isolated D1 database, apply schema.sql once, copy wrangler.example.toml to the ignored wrangler.toml and set the binding ID locally. Use only a verified public build in dist. From this directory, copy routes.json to ../dist/_routes.json and run `wrangler pages deploy ../dist --project-name applymentor-web --branch main`. Deploy from this directory on future updates so the function and binding remain attached. Verify the production route and both sites in QA mode. Do not upload Wrangler config, snapshots or desktop builds.

The usage route `/v1/usage` only accepts increments. Three exact paths, `/v1/summary`, `/v1/report` and `/v1/withdraw`, use the FEEDBACK service binding to reach the separately deployed feedback Worker. Keep that binding when updating an existing production configuration. The relay does not use the usage database. Without the binding it returns 503. Set DISABLE_USAGE=1 on the production function to stop accepting counts. The shared free quotas also cover other projects. A ceiling of 20,000 counter increments per day plus 1,500 for QA limits database writes, not total requests. Failures drop counts without retries or queues. Keep the account on free plans.

### Recruiter trials · 猎头试用

看板按北京时间统计每天主动搜索、成功加入名单的浏览器数。中英文合并，每个站点单独去重。不同设备可能重复计数，两个数字不代表同一批人。

The private dashboard shows daily browsers that actively searched or successfully added a candidate, across both languages. A consenting browser flags each first action with a fixed fourth field, `daily`, once per site and Beijing day. The same request increments the action total and its `search_browser` or `save_browser` counter. Background refreshes do not count. Only dates are kept locally for deduplication. Clearing storage or using another site or browser can increase counts. These independent totals cannot identify people or measure individual conversion.
