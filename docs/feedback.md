# Private feedback and job decisions

[English home](https://applymentor-web.pages.dev/?lang=en) · [Field notes](field-notes.md) · [简体中文](feedback.zh-CN.md)

> This page describes the archived Community edition. To contact support in Pro, use Feedback in the product.

## Experiences by role

Choose **Related experiences** in a workspace or **Practical toolkit → Experiences & feedback** on the home page. Switch between **Job seeker** for practice and **Recruiter** for screening questions and evidence. Each side follows its own recent focus in this browser on this site. Choose from 18 specialties and a general track. Editorial previews leave your records unchanged. Shared question links take priority until you select **Use suggested situation**.

- **[100 field notes](field-notes.md)** cover public posts and replies. Search in English or Chinese, then select **This focus only** to narrow results. Search runs locally. Read the source or add the suggestion to your private plan. Save the plan before leaving. These unverified accounts never count as site feedback.
- **Share this note with a friend** previews a fixed note, source and suggestion. Copy and send it yourself. It excludes your search and private plan.
- **Choose a question · no account** if you have asked one of the seven questions. Get advice locally. To contribute, generate a withdrawal code and save it privately with the service address as a text file. Anyone with the code can withdraw. Confirm you saved it, consent, then submit.
- **Public GitHub draft** lets you choose what worked or a setback. Opening GitHub puts the displayed template, focus and perspective in the URL. Edit and remove personal details there. Publishing makes your account visible.
- **Load public stories** reads up to 20 GitHub issues per page. Your browser checks titles, excerpts and public tags for related posts. You can restore the original order or filter locally. Posting and replying reveal your GitHub account.
- **What keeps coming up?** separately reviews public GitHub observations from the last 90 days. An opted-in tag combination needs at least three accounts to appear.
- The optional sign-in-free service groups personal responses by question across jobs and employers. The community client uses `https://applymentor-web.pages.dev` to reach the same Cloudflare Worker and D1 database. Earlier official Worker withdrawal codes still work. The legacy address only redirects and does not copy local records. Withdraw reports sent to a custom service at the original service.

[Optional usage counts](../analytics/README.md) · Community totals separate job seekers from recruiters. Reads, copies and plan additions use public catalogue numbers. Feedback counts only successful submissions by perspective. No private role, notes, shared content, feedback choice or withdrawal code goes to analytics. Older consent does not automatically extend to community usage.

## Recruiter demo feedback

In the [sample search](https://applymentor-web.pages.dev/recruit-en), expand **How did the search go?** Choose whether you found someone worth contacting, needed more evidence or got stuck. Opening, selecting, copying the sample link and skipping send no feedback. The link always points to the public sample role and never includes the current record.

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
