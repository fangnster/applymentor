# ApplyMentor · 千里策

**[简体中文 · 做自己的伯乐](README.zh-CN.md)** · [中文在线体验](https://fangnster.github.io/applytrellis/?lang=zh&case=retail#/demo/discover)

Shortlist jobs, tailor a résumé to a real posting and rehearse from the version you sent. The core workflow runs locally without an AI key.

**Free and open source. If it helped, support the project on GitHub.**

[⭐ Star the repository](https://github.com/fangnster/applytrellis)　[👍 Like the project](https://github.com/fangnster/applytrellis/discussions/1#discussion-11494747)　[💬 Leave feedback](https://github.com/fangnster/applytrellis/discussions/1#issue-comment-box)

Sign in to select **Star**, react to the feedback post or leave a comment. All three are optional and public. Please keep personal documents and keys private.

Try one fictional role, then revisit decisions, submissions and practice in Today. Formerly ApplyTrellis. The repository URL and local data directory stay the same.

[Community](https://fangnster.github.io/applytrellis/?lang=en#/community) · [Share a redacted story](https://github.com/fangnster/applytrellis/issues/new?template=experience.md) · [Vote on future services](https://github.com/fangnster/applytrellis/discussions/2)

**[Watch the English walkthrough](https://fangnster.github.io/applytrellis/tours/en.html) · [Try the English demo](https://fangnster.github.io/applytrellis/?lang=en&case=tech#/demo/discover) · [中文介绍](README.zh-CN.md) · [中文视频](https://fangnster.github.io/applytrellis/tours/zh.html)**

The video and animation predate the rename. The 49-second silent video has English captions, a downloadable MP4 and seven illustrated steps. You can also [view the English animation on GitHub](docs/tour.gif). All demo records are fictional.

![Alex’s job search dashboard with upcoming actions and application stages](docs/preview.png)

## Prepare one application with Alex

1. Search for `backend Python -intern`. Open the saved Orbit Grove role and trace each skill to its source.
2. Choose relevant work, edit the résumé and check for placeholders before saving a version. Keep real details out of the demo.
3. Try answering with “We tested two simultaneous reservations.” Explain your own decision in the follow-up, save the attempt and rehearse again.

![Search results for backend roles with Python evidence](docs/discovery-en.png)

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

You never need to upload your résumé to us. A remote model receives the text you approve, which can include the full résumé. Review it first. Add a compatible endpoint, model ID and credentials under AI & budget. Some local models need no key. Tokens measure usage. Tests and calls may cost money. Set limits and check provider invoices. [Compare features](https://fangnster.github.io/applytrellis/?lang=en#/capabilities).

**To control usage**, shortlist locally first. Screening 30 roles locally and asking the model once about each of three finalists means three analysis requests. Token totals depend on input and output length. Long résumés, repeated drafts and batches add up. Saving settings, previewing prompts, using templates and confirming stages use zero model tokens. Testing a model can cost money.

### Turn a story into practice

[Load public stories](https://fangnster.github.io/applytrellis/?lang=en#/community) on request. Browse recent or much discussed posts, react and ask follow-ups on GitHub. Keep `[Experience]` in the title. Describe the context, action, result and limitations without identifying details. Your GitHub account is public.

In Growth, turn an idea into a private practice task. Return to the original thread to share what happened. Nothing is posted automatically. Starter exercises work without GitHub. Stories never automatically change rankings or train models.

## Résumé examples

[English image](https://fangnster.github.io/applytrellis/examples/resume-en.png) · [PDF](https://fangnster.github.io/applytrellis/examples/resume-en.pdf) · [Editable Word document](https://fangnster.github.io/applytrellis/examples/resume-en.docx) · [Compare languages](https://fangnster.github.io/applytrellis/?lang=en#/examples)

## Start a private workspace

Download and extract the [source release](https://github.com/fangnster/applytrellis/releases). We publish source only and do not endorse installers from other accounts.

On macOS or Linux, install Python 3.11+, Node.js 22.13+ and npm. Run `bash start.sh` in the extracted folder. Setup downloads dependencies. Before upgrading, save drafts, export a backup and stop the old service.

Once the server starts, enter `http://127.0.0.1:8765/?lang=en#/app` in your browser. Refresh older tabs after upgrading.

- Add a profile and confirm examples you can explain. Verify imported text, especially multi-column résumés.
- In Jobs, paste a posting and fill empty fields from labelled lines. Discover also searches [34 public sources](docs/sources.md). Check eligibility and availability yourself. Matching is heuristic.
- Use Cmd/Ctrl+K to search your workspace. Configure optional models under AI & budget. Save the version you actually submit and return to the same job for practice.

[Local setup](docs/local.md) · [Model costs and limits](docs/ai.md) · [Resources](https://fangnster.github.io/applytrellis/?lang=en#/library) · [Bundled font license](server/fonts/OFL.txt)

## What leaves the computer

Keep the single-user service on loopback. There is no account login or built-in database encryption. Protect the machine, exported files and backups. Other local processes may access the API. Avoid concurrent edits from multiple tabs.

Public scans contact job sites. An optional compatible model receives prompts you send. Optional Google connections can read mailbox data, create drafts, send mail and change calendar events. Google tokens use the native OS credential store by default. If it is unavailable, authorization fails. On POSIX only, explicitly setting `APPLYTRELLIS_TOKEN_STORAGE=file` opts into plaintext files. Disconnect before switching modes. Assisted form filling requires a separate browser installation and supports selected hosts. A site may receive fields before submission. Review [connection permissions and revocation](docs/integrations.md) and [security guidance](SECURITY.md) first.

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

[Verification](docs/verification.md) · [Commercial experiments (Chinese)](docs/commercial.md)
