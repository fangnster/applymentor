# Community feedback and public discussions

[Community overview](../README.md) · [Field notes](field-notes.md) · [简体中文](feedback.zh-CN.md)

> Reading and practice can stay on your device. Before posting publicly, remove names, contact details and client information.

## Experiences by role

Choose **Related experiences** in a workspace or **Practical toolkit → Experiences & feedback** on the home page. Switch between **Job seeker** for practice and **Recruiter** for screening questions and evidence. Each side follows its own recent focus in this browser on this site. Choose from 18 specialties and a general track. Editorial previews leave your records unchanged. Shared question links take priority until you select **Use suggested situation**.

- **[100 field notes](field-notes.md)** cover public posts and replies. Search in English or Chinese, then select **This focus only** to narrow results. Search runs locally. Read the source or add the suggestion to your private plan. Save the plan before leaving. These unverified accounts never count as site feedback.
- **Share this note with a friend** previews a fixed note, source and suggestion. Copy and send it yourself. It excludes your search and private plan.
- **Choose a question · no account** if you have asked one of the seven questions. Get advice locally. To contribute, generate a withdrawal code and save it privately with the service address as a text file. Anyone with the code can withdraw. Confirm you saved it, consent, then submit.
- **Public GitHub draft** lets you choose what worked or a setback. Opening GitHub puts the displayed template, focus and perspective in the URL. Edit and remove personal details there. Publishing makes your account visible.
- **Load public stories** reads up to 20 GitHub issues per page. Your browser checks titles, excerpts and public tags for related posts. You can restore the original order or filter locally. Posting and replying reveal your GitHub account.
- **What keeps coming up?** separately reviews public GitHub observations from the last 90 days. An opted-in tag combination needs at least three accounts to appear.
- Optional feedback groups answers by question across roles and employers. Check the service address on screen. Save the address with your withdrawal code. Return to the original service to withdraw.

[Optional usage counts](../analytics/README.md) · Community totals separate job seekers from recruiters. Reads, copies and plan additions use public catalogue numbers. Feedback counts only successful submissions by perspective. No private role, notes, shared content, feedback choice or withdrawal code goes to analytics. Older consent does not automatically extend to community usage.

## Recruiting exercise and feedback

<a name="inference"></a>

### Inference platform engineer

You need an engineer who can reduce inference latency. Pick a specific change in a public project. Record what you can verify and one question to ask the contributor. A repository name alone cannot establish who built the system.

After [starting the local service](local.md), open `http://127.0.0.1:8765/?lang=en#/demo-recruit/role/inference` to practise with fictional data. **Copy sample link** shares this section without your records. Expand **How did the search go?** to indicate whether you found someone worth contacting, needed more evidence or got stuck. Selecting or skipping sends nothing.

**Agree and send feedback** sends only the choice, the fixed demo tag, consent version and a random withdrawal code to the displayed host. No candidate details, notes or outreach are included. The service can see network metadata, including your IP. The official service keeps the code digest, categories and UTC week for the retention period below. Only internal evaluation of the demo is authorized. These results stay out of public job summaries, training and sales.

The tab remembers the choice, delivery status and code per host. Save the code privately before closing. If delivery is uncertain, retry using the same code. Use **Withdraw feedback** in this tab or enter your saved code on the original service under **Withdraw an earlier response** under **Practical toolkit → Experiences & feedback**.

## Get help without contributing

Open a saved job and expand **What to verify for this job**. The app picks a question locally from the job description, location and safety cues. Switch questions if needed. Pick the outcome you experienced to see a follow-up. You can save it as a private task. No account, AI key or submission is required.

For example, if a recruiter changes the remote policy, compare the new terms with the posting. Ask which entity signs the contract and where you may live long term. Do this before spending a weekend on a take-home.

**Load all topic summaries** requests the same small public file for everyone. Your browser selects the relevant group. The request excludes your job, employer, choice and résumé. A local task stays in your workspace and backups. Nothing adjusts rankings, sends email or submits applications. When the service is unreachable, local checks still work.

## Contribute without posting on GitHub

Use **Practical toolkit → Experiences & feedback** or a real local job. The fictional job seeker workspace does not accept job reports. Select a first-hand outcome, prepare a random withdrawal code, save it and the service address privately, review the categories, then opt in and submit. Retry an uncertain delivery with the same code. Leaving the page can lose the code. GitHub posts are a separate public channel that shows your account.

The default operator is the ApplyMentor project. The endpoint is hosted on Cloudflare Workers and D1. No login is required. Network metadata can identify you. Cloudflare processes connections including IP and timing, and data may cross borders. The project disables Worker observability and uses a minute-specific hash of the connecting IP for short rate limits. No IP, user agent, exact submission timestamp, cookies, account, free text or job identifiers are stored in the report table. Infrastructure, local devices and third-party hosts can have separate logs. Review the displayed host before sending. See [Cloudflare privacy](https://www.cloudflare.com/privacypolicy/).

| Sent on submission | Stored in the active database |
| --- | --- |
| One of seven question IDs, one of four outcomes and consent version checks-v1 | Same categories and UTC week |
| Random 256-bit withdrawal code in the HTTPS body | SHA-256 digest only |

Consent permits temporary storage, grouped public results and improvements to these checks. Individual reports are outside the code license. No sale of individual records or model training is authorized. New purposes require separate permission. For operational issues use [project support](https://github.com/fangnster/applymentor/discussions/1) without posting your code, identity or evidence.

## Withdraw and understand the limits

Open any question, expand feedback and **Withdraw an earlier response**. Use the original service. Anyone holding the code can remove the response. The service returns the same acknowledgement for an unknown code to avoid exposing membership. Lost codes cannot be recovered by email. A matching active row is deleted immediately and the affected summary is suppressed until recalculation. Its digest and week remain until expiry to prevent retrying the same submission. Refresh any open view. Previously copied summaries cannot be recalled.

Daily cleanup keeps the current UTC week and twelve completed weeks, up to 91 days plus the next successful cleanup. Outages can delay cleanup. [Free D1 recovery history](https://developers.cloudflare.com/d1/reference/time-travel/) can retain prior states for another seven days. A restore requires reapplying withdrawals and expiry before reopening.

Results cover the previous twelve complete weeks starting Monday UTC. Publication requires at least ten submissions per question. Only count ranges are shown. An outcome needs at least ten responses and at least half the group. Ties prioritize safety, changed terms, uncertainty, then clarity. Otherwise the signal is mixed. New weeks may show no results until the scheduled refresh. Reports are self-selected and can repeat. No employer is identified. Never interpret these results as prevalence, a safety certification or a hiring probability. GitHub observations have different consent and counting rules and are kept separate.

[Self-hosting and maintenance](../feedback/README.md) · [Public GitHub observations](community.md#how-observations-work)

## Seven questions to ask about a role

Pick one question to start. For interactive practice, start the local service and open `http://127.0.0.1:8765/?lang=en#/community`. Sharing a prompt leaves out your notes.

<a name="question-remote"></a>

### Remote, but can they hire me?

> Before we schedule, can you hire someone based in my country? Which entity signs, and what hours must overlap?

Remote can mean anywhere within one country. Ask for the arrangement in writing before investing in a take-home.

<a name="question-headcount"></a>

### Is this opening active?

> Is there an approved opening now, or are you building a future pipeline? What is the next decision date?

A repost or a slow reply proves little. If there is no timeline, keep other options moving.

<a name="question-rag"></a>

### AI engineering or mainly labeling?

> What did the team ship last month? In my first month, how would I split time between labeling, retrieval, evaluation and deployment?

Labeling can be part of engineering. Check ownership of an evaluation set and who decides whether a change ships.

<a name="question-gpu"></a>

### Model systems or API integration?

> Which performance metric would I own? Could I profile kernels and change batching, or would I mainly integrate a hosted API?

Both roles can matter. Ask about hardware access, latency targets and the last bottleneck the team fixed.

<a name="question-data"></a>

### Analytics or recurring reports?

> Could you describe a recent decision changed by analysis? Who defined the metric and checked whether the change worked?

Recurring reports can support decisions. Ask how requests are prioritized and how much time goes to investigation.

<a name="question-exercise"></a>

### Is this take-home too large?

> Can we agree on a time limit, use fictional data and review a small prototype together? Will the submission be used outside evaluation?

A large task alone does not prove abuse. Clarify reuse, ownership and compensation before producing anything deployable.

<a name="question-repo"></a>

### Asked to run unfamiliar interview code?

> Could we review the code together first, or use a supervised environment with fictional credentials?

Verify the recruiter independently. Avoid running unknown code on a machine with credentials. Never provide a wallet phrase or real key.
