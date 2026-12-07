# ApplyTrellis

[中文产品介绍](README.zh-CN.md) · [中文在线体验](https://fangnster.github.io/applytrellis/?lang=zh#/demo) · [English and Chinese résumé examples](https://fangnster.github.io/applytrellis/?lang=en#/examples)

Shortlist roles, write an application you can defend and practice from the version you sent. The local app embeds fonts in PDFs and keeps Word exports editable. See the [English sample](public/examples/resume-en.png) or [Chinese sample](public/examples/resume-zh.png). The bundled font uses the [SIL OFL](server/fonts/OFL.txt).

[Try the fictional demo](https://fangnster.github.io/applytrellis/#/demo) · [AI setup and budgets](docs/ai.md) · [中文视频](docs/demo-zh.mp4)

**Source only.** Download from this repository. We do not distribute or endorse desktop installers from other accounts.

## [Try one application from search to interview](https://fangnster.github.io/applytrellis/#/demo/discover)

1. Search for `backend Python -intern`. Add the fictional Maple Harbor role and open it.
2. Review requirements against your projects. Choose supporting examples, edit the résumé and save a version.
3. Rehearse a decision you made, answer a follow-up and save what you want to improve.

The local app searches [34 public sources](docs/sources.md) on demand. Start with four or choose your own. Search, matching, writing and practice work without a model key. The videos below show an earlier version.

![Sample job search with project evidence](docs/discovery-en.png)

For developers comparing remote roles, start with one question. Can you work there, and which project proves you meet the requirements? Keep the exact materials you sent for your next interview. Optional AI uses your endpoint and key. Review up to five jobs per batch with local token and spending limits. Provider charges apply.

[90-second walkthrough](docs/demo.mp4) · [GIF](docs/tour.gif) · [MIT](LICENSE)

[简体中文](README.zh-CN.md) · [Animated tour](docs/tour.gif) · [Local setup](docs/local.md) · [Resource library](docs/resources.md)

Organize a job search on your own computer. Compare openings against work you can substantiate, prepare application materials, and keep the next interview or follow-up in view. The core workflow runs without a model key.

## After upgrading

Run `bash start.sh`, save any drafts in older tabs and refresh. Open [AI & budget](http://127.0.0.1:8765/#/app/ai) locally. Press Cmd/Ctrl+K for workspace search. To search outside your saved jobs, use [Find live jobs](http://127.0.0.1:8765/#/app/discover). Choose public company boards, filter locally and save individual results. Add jobs also supports pasted descriptions, whole-board imports and daily watches.

![ApplyTrellis workspace with fictional job-search data](docs/preview.png)

## Try a fictional search

With Node.js 22.13+ and npm, run the following from the project directory.

```sh
npm ci
npm run dev
```

Open the printed address and choose the demo, or append `#/demo`. Open the location-restricted role. Check why it needs attention, compare another role with your evidence, then review a draft. Use the reset control to start again. The static demo keeps fictional edits in browser session storage. Keep real data out of it. Some terminology and templates remain in English.

## Start a private workspace

Install Python 3.11+ as well. On macOS or Linux, run `./start.sh` and open [the local workspace](http://127.0.0.1:8765/#/app). Initial setup downloads dependencies. After frontend changes, rebuild with `npm ci && npm run build`. See [manual setup, backups and removal](docs/local.md).

1. Add a profile and confirm evidence you can defend. Review extracted text, especially multi-column resumes.
2. Paste a posting or scan a supported public source. Verify location, sponsorship and whether the job is still open. Scheduled checks require a running server.
3. Inspect matches and gaps. Grades use a limited skill vocabulary and location rules. They can miss synonyms, context and exceptions. They do not predict hiring outcomes.
4. Edit the assembled resume, letter and answers. Replace placeholders, verify claims and submit yourself. Track progress and practice with the [239-entry library](docs/resources.md).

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
python scripts/release.py --deny-file ../private-terms.txt --archive ../ApplyTrellis.zip
```

The [allowlist](scripts/release-files.txt) controls archive contents. The check rejects missing files, symlinks, unexpected tracked files and some common secrets, addresses and machine paths. Unlisted untracked files stay out of the ZIP. Review every frame of the [tour](docs/tour.gif), screenshot, metadata, staged files and Git history before sharing. Automated checks cannot recognize all personal data or read text in pixels. Run the private check **before** pushing. CI sees only the public rules.

## Hosting the demo

Select GitHub Actions in the repository's Pages settings. After reviewing the intended branch, manually run **Static demo**. The workflow checks inputs, builds with the repository URL and deploys only `dist`. Use the resulting Pages address with `#/demo`. Hosting exposes the public repository address. Keep the Python service private. Never put credentials in Vite environment variables.

[Contribute](CONTRIBUTING.md) · [Release notes](CHANGELOG.md) · [Launch checklist](docs/launch.md) · [Proposed Career-Ops comparison](docs/benchmark.md) · [MIT license](LICENSE)

[Verification](docs/verification.md) · [Commercial experiments (Chinese)](docs/commercial.md)
