# ApplyMentor

**[Recruiter demo](https://fangnster.github.io/applymentor/?lang=en#/demo-recruit/role/inference) · [Job seeker demo](https://fangnster.github.io/applymentor/?lang=en&case=tech#/demo/discover) · [Workflows](#workflows) · [Architecture](#architecture) · [Verification](#validation) · [简体中文](README.zh-CN.md)**

ApplyMentor is a free, open-source workspace for hiring and job search. It helps both sides connect job requirements to examples of actual work.

- **Recruiters** can find people through papers and merged GitHub pull requests, check who did what, and draft a message that asks about a specific contribution.
- **Job seekers** can compare openings with their experience, spot missing qualifications, tailor a résumé, track applications and rehearse interviews.

Core features work without an AI key. Try either demo with fictional data, or [source candidates](https://fangnster.github.io/applymentor/?lang=en#/web-recruit), [find jobs](https://fangnster.github.io/applymentor/?lang=en#/web-seeker) or [install locally](https://fangnster.github.io/applymentor/?lang=en#/install).

<a id="workflows"></a>

## Two workflows

### Recruiters · From a code change to an interview question

1. Start with a role and search for related papers or merged pull requests.
2. Check the author and record what the source establishes. In the demo, a scheduler change batches short requests, but the benchmark covers only synthetic traffic.
3. Draft a question for the author, such as “How did batching affect latency in production?” Review the message, contact the candidate yourself and schedule a follow-up.

### Job seekers · From an opening to interview practice

1. Search for roles and check where a remote employer can hire.
2. Match each requirement to a project, identify missing evidence and tailor a copy of your résumé.
3. Track the application and practise with the submitted version. For a booking service, explain how you would retry a failed request without creating a second reservation.

<a id="architecture"></a>

## Architecture

Both workspaces process records in the browser and store them in IndexedDB. External searches and optional model calls follow separate data paths.

| Browser component | How it works |
|---|---|
| Discovery | Recruiters choose public terms for Crossref and GitHub. Job searches send terms, location and selected sites to Parallel. Opening details sends the public job URL. |
| Evidence review | Keep source excerpts and recruiter notes separate. Local OCR reads job screenshots. Match results show supporting experience and flag location conflicts for review. |
| Storage | Records stay in the browser without cloud sync. Export a JSON backup before clearing site data. Neither browser records nor backups have extra encryption. |
| Optional AI | Preview and confirm the text sent directly to DeepSeek, Qwen, OpenAI or Claude with your own key. Calls may incur charges. Saving outreach does not send it. |

<a id="validation"></a>

## Verification

[Recorded local checks for 0.3.0-preview.8](docs/verification.md) cover language routing, consent, retries, duplicate receipts and feedback withdrawal.

| Python tests | Node tests | Chrome scenarios |
|---:|---:|---:|
| 96 | 56 | 51 |

An isolated Workers/D1 test published a group of ten synthetic responses. After withdrawal reduced the group below the reporting threshold, the summary was suppressed. These checks measure software behaviour, not hiring outcomes.

## Getting started


**Job seekers** — Paste a job link, screenshot or description. Compare the requirements with your résumé on your device, then tailor a copy, track applications and practise interviews. No AI key needed. [Quick start](docs/seeker.md) · [Single-file edition](https://fangnster.github.io/applymentor/ApplyMentor.html?lang=en)

Search LinkedIn, Hong Kong JobsDB and, in supported mainland cities, Liepin, 51job and BOSS Zhipin. Search sends the role, location and sites to Parallel. Reading a posting sends its public URL. Screenshots are processed locally. Records stay in this browser. Optional AI uses your own DeepSeek, Qwen, OpenAI or Claude key. Confirmed text goes directly to the provider and calls may cost tokens.

**Recruiter workspace** — Paste a redacted job brief, choose public terms and search Crossref papers or merged GitHub pull requests. Check attribution, import contacts, save evidence, draft an opener and schedule follow-up. Nothing is sent to candidates automatically.

Records stay in this browser's IndexedDB, without cloud sync. Only explicit searches share queries with the selected site. Use a trusted device, avoid private browsing and export JSON from Data & backup before clearing site data. Browser records and backups have no additional encryption.

[Sourcing engineers from papers and code](https://fangnster.github.io/applymentor/recruiting-en.html) · [Local job search guide](https://fangnster.github.io/applymentor/job-search-en.html)

[Share the English demo](https://fangnster.github.io/applymentor/recruit-en.html) · [Optional demo feedback and withdrawal](docs/feedback.md)

### How recruiters find and follow up with candidates

1. Under **Find people by their work**, open the sample paper or choose **Merged GitHub contributions** for the sample PR. Select **Review attribution** to see the paper’s co-authors or the PR submitter.
2. Choose an author and read the excerpt. In **Recruiter assessment and open questions**, record what you want to verify. For the paper, try “Who designed the benchmark?” For the PR, try “How did batching change latency on real traffic?” Select **Confirm person and add to role** to keep the source and your note together.
3. On the candidate card, select **Prepare draft and review plan**. Edit the opener to include your question, set a date and select **Save outreach**. Open **Follow-ups** to find the person again. Saving a draft sends no message.

**Optional** · Use **Copy sample link** to share the English example without your records. Open **How did the search go?** to preview a single choice. Only **Agree and send feedback** submits it. No notes or candidate details are sent. You can skip or withdraw.

The public demo uses fictional records. It needs no account or AI key and sends no messages. Install locally to search live arXiv papers and GitHub contributions, review existing contacts and keep a shortlist per role. Drafts, disclosure records and follow-ups stay in your workspace. An optional model key adds bilingual search terms and first-call questions.

[English product home](https://fangnster.github.io/applymentor/?lang=en) · [Choose another demo](https://fangnster.github.io/applymentor/?lang=en#/try) · [Download source](https://github.com/fangnster/applymentor/releases/download/v0.3.0-preview.15/ApplyMentor-0.3.0-preview.15.zip) · [Support the project](https://fangnster.github.io/applymentor/support-en.html)

<details open>
<summary>Job seeker guide · Find roles, tailor résumés, track applications and practise interviews</summary>

**Find jobs, tailor your résumé, track applications and practice interviews in one place on your computer. Free and open source. No résumé upload required. AI is optional.**

[Data analytics](https://fangnster.github.io/applymentor/?lang=en&case=tech&focus=data#/demo/discover) · [AI apps and safety drill](https://fangnster.github.io/applymentor/?lang=en&case=tech&focus=apps#/demo/discover) · [Training and inference](https://fangnster.github.io/applymentor/?lang=en&case=tech&focus=core#/demo/discover)

Save a fictional opening and rehearse one requirement. Install locally and select AI and data teams for live search. Check the actual responsibilities when only the description matches.

**[Try a backend search](https://fangnster.github.io/applymentor/?lang=en&case=tech#/demo/discover)** · **[Take the retry interview challenge](https://fangnster.github.io/applymentor/?lang=en&case=tech&exercise=retry#/demo/job/demo0)**

The browser demo uses fictional records. Install locally for live searches. Keep personal details out of the demo.

## Your first five minutes

[Follow the English walkthrough](docs/first-application.md) or [open setup instructions](https://fangnster.github.io/applymentor/?lang=en#/install). The public demo uses fictional jobs. Live discovery, your own documents and optional integrations run in your local workspace. The interface language and the language you choose for interview practice can differ.

## Try one application with Alex

1. Search for `backend Python -intern`. Compare the evidence behind each result. A remote job can still require local residence.
2. Open Orbit Grove. Select the reservation project and explain how you tested simultaneous requests. Check every claim before saving a résumé version.
3. In Rehearse, choose APIs. Explain what happens if a client retries after a timeout. Save your attempt and compare your next answer.

## Where you can search

| Source | What happens |
| --- | --- |
| Employer boards | Search 43 built-in company boards or supply another supported Greenhouse, Lever or Ashby board. Arbeitnow adds a first page of European listings |
| V2EX | Load recent Chinese community threads on demand. A thread may cover multiple roles. Verify the employer, location and date in the original |
| LinkedIn, Remote OK, BOSS 直聘, Liepin and Eleduck | Open the site separately, sign in there if needed and paste an authorized description and link |

Source shortcuts replace your selection. Run the search after choosing sources. Save one search to repeat later. Try `frontend React`, `后端 Go -实习` or a location such as `Singapore`. Confirm hiring country, work authorization and overlap hours. [Coverage and search checks](docs/sources.md)

## Optional community feedback

**[Is this opening active?](https://fangnster.github.io/applymentor/?lang=en&check=headcount#/community)** Try seven editorial scenarios. Get a question to ask a recruiter, or share the question alone without publishing your story. No login needed.

**Get a second opinion without a public profile.** Open a saved job, select **What to verify for this job** and pick the question that matters. Try an answer privately or request grouped results. Matching stays on your computer. You can contribute a first-hand outcome without signing in and withdraw it with a private code. Network metadata can identify you. GitHub posts remain public and separate. No AI tokens needed. [What is sent and how to withdraw](docs/feedback.md)

## Practice with a peer

Copy the fixed exercise link in Rehearse. It opens a fictional project without your answer or profile. Compare failure cases in [community stories](https://fangnster.github.io/applymentor/?lang=en#/community). A counterexample, a failed test or a reproducible search miss is useful.

[⭐ Star the repository](https://github.com/fangnster/applymentor)　[👍 Like the project](https://github.com/fangnster/applymentor/discussions/1#discussion-11494747)　[💬 Leave feedback](https://github.com/fangnster/applymentor/discussions/1#issue-comment-box)

GitHub interactions are public and optional. Remove identifying details. [Share a redacted story](https://github.com/fangnster/applymentor/issues/new?template=experience-en.md) · [Discuss priorities](https://github.com/fangnster/applymentor/discussions/2)

The [English walkthrough](https://fangnster.github.io/applymentor/tours/en.html) and [animation](docs/tour.gif) show the earlier interface. The player includes a download and illustrated steps. Formerly ApplyTrellis. The repository is now applymentor. Update bookmarks and upgrade older clients for community search. Local data paths remain unchanged.

## What does an API key add?

**Tracking can use zero AI tokens throughout.** Gmail authorization and model credentials are independent. Adding a model never turns on mailbox monitoring, submission or offer acceptance. Silence never counts as rejection.

1. Review local matches and choose where to apply. Submit yourself and record the exact version sent to mark Applied.
2. In a job, open **Check a notice locally** under Track stage. Paste one redacted sentence from any mailbox or job platform. The excerpt stays temporary. Check the wording, role and date before confirming a suggested stage. Set ambiguous cases manually.
3. Optionally [authorize Gmail](docs/integrations.md), select the job in Connections, search up to 15 headers and link the right message. Linking stores metadata and pauses default follow-ups. Review the subject suggestion separately. Bodies need separate approval. A receipt cannot identify the version you sent.
4. Enter interview times yourself. Saving a local round advances earlier stages. Confirm explicit rejections. Receiving an offer and accepting it are separate. Acceptance, withdrawal and archiving remain manual.

| Task | Free without a model | With your own model |
| --- | --- | --- |
| Find roles | Search supported boards, paste listings and check requirements locally | Review fit, risks and questions for up to five jobs per batch |
| Prepare applications | Choose evidence, edit drafts, check omissions and export PDF or Word | Extract facts for review and tailor résumés, letters and answers |
| Track progress | Submit yourself, then track versions, stages and interviews | Draft replies and follow-ups |
| Rehearse | Practice rule-based follow-ups and compare saved attempts | Get feedback and a suggested revision |

You never need to upload your résumé to us. A remote model receives the text you approve, which can include the full résumé. Review it first. Add a compatible endpoint, model ID and credentials under AI & budget. Some local models need no key. Tokens measure usage. Tests and calls may cost money. Set limits and check provider invoices. [Compare features](https://fangnster.github.io/applymentor/?lang=en#/capabilities).

**To control usage**, shortlist locally first. Screening 30 roles locally and asking the model once about each of three finalists means three analysis requests. Token totals depend on input and output length. Long résumés, repeated drafts and batches add up. Saving settings, previewing prompts, using templates and confirming stages use zero model tokens. Testing a model can cost money.

### Turn a story into practice

[Load public stories](https://fangnster.github.io/applymentor/?lang=en#/community) on request. Browse recent or much discussed posts, react and ask follow-ups on GitHub. Keep `[Experience]` in the title. Describe the context, action, result and limitations without identifying details. Your GitHub account is public.

In Growth, turn an idea into a private practice task. Return to the original thread to share what happened. Nothing is posted automatically. Starter exercises work without GitHub. Stories never automatically change rankings or train models.

## Résumé examples

[English image](https://fangnster.github.io/applymentor/examples/resume-en.png) · [PDF](https://fangnster.github.io/applymentor/examples/resume-en.pdf) · [Editable Word document](https://fangnster.github.io/applymentor/examples/resume-en.docx) · [Compare languages](https://fangnster.github.io/applymentor/?lang=en#/examples)

</details>

## Start a private workspace

After starting from source, choose **Online job search**. Running `npm run build` also generates a self-contained `dist/ApplyMentor.html`.

Download and extract the [source release](https://github.com/fangnster/applymentor/releases). This release provides source and a standalone HTML job workspace. There is no official desktop installer in this release.

On macOS or Linux, install Python 3.11+, Node.js 22.13+ and npm. Run `bash start.sh` in the extracted folder. Setup downloads dependencies. Before upgrading, save drafts, export a backup and stop the old service.

For existing clones, run `git remote set-url origin https://github.com/fangnster/applymentor.git`. Upgrade older clients for community search.

Alternatively, clone the repository.

```sh
git clone https://github.com/fangnster/applymentor.git
cd applymentor
bash start.sh
```

Once the server starts, enter `http://127.0.0.1:8765/?lang=en#/start` in your browser. Refresh older tabs after upgrading.

- Add a profile and confirm examples you can explain. Verify imported text, especially multi-column résumés.
- In Jobs, paste a posting and fill empty fields from labelled lines. Discover also searches [45 public sources](docs/sources.md). Check eligibility and availability yourself. Matching is heuristic.
- Use Cmd/Ctrl+K to search your workspace. Configure optional models under AI & budget. Save the version you actually submit and return to the same job for practice.

[Local setup](docs/local.md) · [Model costs and limits](docs/ai.md) · [Resources](https://fangnster.github.io/applymentor/?lang=en#/library) · [Bundled font license](server/fonts/OFL.txt)

## What leaves the computer

Keep the single-user service on loopback. There is no account login or built-in database encryption. Protect the machine, exported files and backups. Other local processes may access the API. Avoid concurrent edits from multiple tabs.

Optional [no-login feedback](docs/feedback.md) contacts the feedback service only when you load summaries, submit or withdraw. Public scans contact job sites. An optional compatible model receives prompts you send. Optional Google connections can read mailbox data, create drafts, send mail and change calendar events. Google tokens use the native OS credential store by default. If it is unavailable, authorization fails. On POSIX only, explicitly setting `APPLYTRELLIS_TOKEN_STORAGE=file` opts into plaintext files. Disconnect before switching modes. Assisted form filling requires a separate browser installation and supports selected hosts. A site may receive fields before submission. Review [connection permissions and revocation](docs/integrations.md) and [security guidance](SECURITY.md) first.

## Check and package

From a Python environment with `requirements.txt` installed, run

```sh
python -m pytest -q
npm ci && npm test && npm run build
npx playwright install chromium
npm run e2e
python scripts/release.py
```

For a fresh source ZIP, run the following with a private UTF-8 file containing one sensitive literal per line. Keep both files outside the project. Omit `--deny-file` to run only built-in checks.

```sh
python scripts/release.py --deny-file ../private-terms.txt --archive ../ApplyMentor.zip
```

The [allowlist](scripts/release-files.txt) controls archive contents. The check rejects missing files, symlinks, unexpected tracked files and some common secrets, addresses and machine paths. Unlisted untracked files stay out of the ZIP. Review every frame of the [tour](docs/tour.gif), screenshot, metadata, staged files and Git history before sharing. Automated checks cannot recognize all personal data or read text in pixels. Run the private check **before** pushing. CI sees only the public rules.

## Hosting the demo

Select GitHub Actions in the repository's Pages settings. After reviewing the intended branch, manually run **Static demo**. The workflow checks inputs, builds with the repository URL and deploys only `dist`. Use the resulting Pages address with `#/demo`. Hosting exposes the public repository address. Keep the Python service private. Never put credentials in Vite environment variables.

[Contribute](CONTRIBUTING.md) · [Release notes](CHANGELOG.md) · [Launch checklist](docs/launch.md) · [Proposed Career-Ops comparison](docs/benchmark.md) · [MIT license](LICENSE)

[Verification](docs/verification.md) · [Feedback service operations](feedback/README.md)
