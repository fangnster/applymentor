# ApplyMentor

ApplyMentor is an open-source workspace that runs on your computer. Technical recruiters can trace a paper or code change to the person behind it and take a shortlist through outreach and follow-up. Job seekers have a free workspace to find roles, tailor résumés, track applications and practise interviews. Your résumé stays on your computer. AI is optional.

**Choose a workspace:** [Job seeker demo](https://fangnster.github.io/applymentor/?lang=en#/demo) · [Recruiter demo](https://fangnster.github.io/applymentor/?lang=en#/demo-recruit). After installation open `/#/start`. Recruiters can search local evidence, draft outreach and track follow-ups without a model key. The two workspaces keep separate records and backups. Both public demos use fictional data.

## How a recruiter would use it

Suppose a client needs an engineer who has reduced inference costs. Open the role locally and search arXiv for a relevant paper or a project's merged GitHub pull requests for a change to its attention backend. Select a listed author or the PR contributor and save the original source with the role. That gives you a specific first question: “Which part did you implement, and how did you measure the cost reduction?” Review the draft, contact the person through your usual channel and set a follow-up date.

We prioritized the recruiter workspace because boutique firms already spend consultant time on these hard searches. Our commercial hypothesis is that a firm will pay a fixed fee per assignment if it reaches qualified people sooner. We plan to test that on live roles and see whether the firm pays for a second search.

At intake, record must-haves, location, compensation and off-limits employers. After a reply, confirm the recipient, role, material version and consent date before recording a client presentation. Track client interviews, offers and placements locally. With your own model, request bilingual search terms, a candidate-facing opener, or private first-call questions. Preview each input. Your credentials for mail and search are separate.

In the recruiter workspace, use **External search** to try `inference` on Hacker News job-seeker posts or a skill on the V2EX job-seeker feed. Save only selected results to a contact or shortlist. A Brave Search key enables indexed LinkedIn and Liepin profiles. Channels supports separate read-only Gmail OAuth, WeCom external contacts and approved WhatsApp Business templates. Personal WhatsApp, WeChat and email hand off to your client. Optional model calls propose search terms and outreach after input review.

[Try in English](https://fangnster.github.io/applymentor/?lang=en#/try) · [English home](https://fangnster.github.io/applymentor/?lang=en) · [简体中文](README.zh-CN.md) · [Download source](https://github.com/fangnster/applymentor/releases) · [Local setup](#start-a-private-workspace) · [Support via Alipay](https://fangnster.github.io/applymentor/support-en.html)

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

![Backend results with Python evidence](docs/discovery-en.png)

## Where you can search

| Source | What happens |
| --- | --- |
| Employer boards | Search 43 built-in company boards or supply another supported Greenhouse, Lever or Ashby board. Arbeitnow adds a first page of European listings |
| V2EX | Load recent Chinese community threads on demand. A thread may cover multiple roles. Verify the employer, location and date in the original |
| LinkedIn, Remote OK, BOSS 直聘, Liepin and Eleduck | Open the site separately, sign in there if needed and paste an authorized description and link |

Source shortcuts replace your selection. Run the search after choosing sources. Save one search to repeat later. Try `frontend React`, `后端 Go -实习` or a location such as `Singapore`. Confirm hiring country, work authorization and overlap hours. [Coverage and search checks](docs/sources.md)

![Alex’s local progress and next actions](docs/preview.png)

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

## Start a private workspace

Download and extract the [source release](https://github.com/fangnster/applymentor/releases). We publish source only and do not endorse installers from other accounts.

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
