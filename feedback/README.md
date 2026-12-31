# Operating the optional feedback service

The bundled client contacts the official endpoint only on an explicit request. Set VITE_FEEDBACK_URL to your HTTPS origin before building, or to the empty string to disable the default. A reader can select a trusted service for the current tab. Never put a Cloudflare token in a client build. Forks should set their own origin and operator notice. Adjust the exact Pages origin allowlist in worker.mjs for your site. Local clients use loopback HTTP.

For a self-hosted copy, deploy this Worker first. If you also deploy the Pages project from `analytics/`, configure its `FEEDBACK` service binding and the four paths in `routes.json`. Point the browser client at your own trusted endpoint before building. The three feedback paths use the same Worker and D1 records as the direct workers.dev endpoint. Keep the Worker origin allowlist exact. Local builds still default to the direct endpoint. Set VITE_FEEDBACK_URL explicitly on forks.

## Deploy on a free account

From this directory, use the official Wrangler CLI. Check the account plan before deployment. Choose your own Worker and database names for a fork. Keep wrangler.live.json private. Copy wrangler.json to that file and replace the all-zero database ID with the one returned on creation. On a fresh account, follow Cloudflare's workers.dev subdomain setup.

```sh
npx wrangler login
npx wrangler d1 create applymentor-feedback --update-config=false
# Prepare wrangler.live.json as described above.
npx wrangler d1 execute DB --remote --config wrangler.live.json --file schema.sql
npx wrangler deploy --config wrangler.live.json
```

For upgrades, reapply the idempotent schema.sql to the **feedback** database before switching Worker versions. It seeds report_totals from existing rows and maintains each week on insertion, withdrawal or expiry. Existing clients and the prior Worker can keep using reports. Verify the following query returns no rows. The usage database needs no migration.

```sql
SELECT week,count(*) AS actual FROM reports GROUP BY week
EXCEPT SELECT week,n FROM report_totals;
```

The client shares concurrent summary reads. It caches empty weeks in memory for at most one minute and never reuses a populated summary from that cache. Submissions and withdrawals invalidate it. Keep withdrawal available even when pausing submissions. If the platform itself rejects requests, preserve the code and retry after service returns.

升级前请先在反馈库重新执行 schema.sql，确认周计数与明细一致，再切换 Worker。统计库无需迁移。若平台整体拒绝请求，撤回也可能暂时不可用，请保存撤回码，恢复后再试。

For isolated testing, use the included placeholder config with local storage.

```sh
npx wrangler d1 execute DB --local --file schema.sql
npx wrangler dev --local --test-scheduled
```

## Review recruiter demo feedback privately

Deploy the Worker before publishing the demo pages. The trial uses the same schema as the rest of feedback. Keep this voluntary survey separate from job reports. Use only grouped results for internal improvements. A response is neither a unique visitor nor proof of a real placement. Never submit verification data to production.

```sql
SELECT week, outcome, count(*) AS responses
FROM reports
WHERE policy = 'recruit-demo-v1' AND scenario = 'recruit-demo'
GROUP BY week, outcome ORDER BY week DESC, outcome;
```

The three choices are worth contacting (`found`), more evidence needed (`insufficient`) and unable to complete the demo (`stuck`). No employer, candidate, locale or campaign is collected. Do not derive conversion rates without a reliable denominator.

## Operations

- GET /v1/summary returns only coarse groups. POST /v1/report accepts exactly scenario, outcome, consent and receipt. POST /v1/withdraw accepts receipt only. Never put codes in URLs or logs. Both writes require JSON. Requests with foreign fields, oversize payloads or unapproved browser origins are rejected. Origin checks do not authenticate non-browser clients.
- The Worker allows up to 30 reads and 8 submissions per minute per transient network key, with withdrawal in a separate bucket. Edge limits are approximate. A database check caps current-week submissions at 1,500. The cap protects a small pilot and does not stop distributed abuse or guarantee availability. Review quotas and report anomalies. Never assume distinct receipts are distinct people.
- The scheduled handler runs daily at 00:12 UTC. Check the trigger and cleanup weekly, including the oldest retained week. Treat missing or skewed results as unknown. Keep editorial changes, counterexamples and tests under version control. Avoid publishing raw rows, digest lists or small subgroups. Review [the consent scope](../docs/feedback.md) before changing the schema.
- During abuse set PAUSED to 1 in the live config vars and redeploy. This keeps withdrawal available. Suppress suspect groups and investigate before resuming. For disaster recovery keep the endpoint offline during restore. Reconcile deletions, expiry and withdrawal digests against the most recent state. Discard uncertain restored rows if reconciliation is impossible. Never restore older reports into publication unchecked.
- No paid services, analytics SDKs or model calls are needed. Free quotas are account-wide. At verification the [Worker limit](https://developers.cloudflare.com/workers/platform/limits/) was 100,000 requests per day. [Free D1](https://developers.cloudflare.com/d1/platform/pricing/) allows 5 million rows read and 100,000 rows written per day. Exhaustion can interrupt submission, removal and cleanup. Keep the account on Free, review current limits and do not enable paid upgrades automatically.
