# ApplyMentor

Find technical candidates through papers and code, or find a job and prepare for the interview. Both workspaces are free and open source. Start in a browser without an ApplyMentor account, a résumé upload or an AI key.

| Workspace | Open in your browser | Instructions |
| --- | --- | --- |
| Recruiters | [Find candidates](https://applymentor-web.pages.dev/?lang=en&utm_source=github#/web-recruit) | [User guide](https://applymentor-web.pages.dev/recruiting-en?utm_source=github) |
| Job seekers | [Find jobs](https://applymentor-web.pages.dev/?lang=en&utm_source=github#/web-seeker) | [User guide](https://applymentor-web.pages.dev/job-search-en?utm_source=github) |

Use [Cloudflare](https://applymentor-web.pages.dev/?lang=en&utm_source=github) for new visits. To see existing records, use the original browser and bookmark or installed app. Each site has separate storage. Export before switching.

GitHub Pages remains available for [job seekers](https://fangnster.github.io/applymentor/?lang=en&utm_source=github#/web-seeker) and [recruiters](https://fangnster.github.io/applymentor/?lang=en&utm_source=github#/web-recruit). On a first visit, its home and guides can suggest Cloudflare when reachable. Choose “Stay on this site” to keep the current address. Direct workspace links stay on the original site.

The app uses the first verified offline files to arrive from either site. The address and local records stay on the site you opened. Once offline access is ready, reopen the same bookmark or desktop icon even during an outage. Keep your site data.

[Product home](https://applymentor-web.pages.dev/?lang=en&utm_source=github) · [Simplified Chinese](README.zh-CN.md) · [Install app](https://applymentor-web.pages.dev/?lang=en#/install) · [Support the project](https://applymentor-web.pages.dev/support-en)

The screenshots show the current browser workspaces with fictional employers, candidates, search results and résumé excerpts. Your first visit starts with an empty workspace. Your own records stay in the same browser.

## Recruiters · from a contribution to a conversation

**Find talent** searches public work. **Projects** groups shortlists and follow-ups by role and client. Open **Talent pool** to revisit a person’s work across projects and **Follow-ups** to see scheduled conversations. Back up under **Settings**.

1. Choose **Try an example** or enter a technical role. Review the public terms and select **Find people** to search GitHub and Crossref worldwide. Adding a location limits results to GitHub. To start over without the old location, choose **New search**.
2. Open the original work and check the author. For GitHub results, choose **Check location, experience & contact**. For **LLM inference optimization engineer, Shanghai**, select **Find near Shanghai**. **Find GitHub Pages sites** can uncover a portfolio missing from the profile.
3. Choose **Check site & CV** on the candidate card. Compare the link back to GitHub, location, work excerpts and public contact links. A school or employer name alone cannot establish availability. Ask whether the person would consider the location.
4. Click **Shortlist** to create the local project on the first save. Open **View shortlist** to review evidence, edit an outreach draft and schedule a follow-up. The app sends no messages.

**No AI key is needed.** Checking a site connects directly to the displayed host, which can see your IP address. If access is blocked, review the source manually. During GitHub limits you can also check a saved public profile HTML file locally. [Recruiter guide](https://applymentor-web.pages.dev/recruiting-en?utm_source=github#profiles)

**Returning to a project?** Select its name under **Continue a project** to open the shortlist. Use **Find more people** to search for the same role. In **Projects**, filter by title or client and use **Due now** to see follow-ups due today or overdue.

![Recruiting projects with a role, client alias and shortlist count](docs/projects-en.png)

**Already have a shortlist?** Add GitHub or LinkedIn profile URLs under **Screening terms & existing profiles**. Hide known accounts and compare evidence for two or three people. A missing profile is not proof of a new person. Review other assignments before making contact. The original list stays local and is included in backups.

![The recruiter workspace shows an example PR, the recruiter’s note and the three verification checks.](public/recruiter-en.png)

<details>
<summary>See the search terms and matching GitHub contribution</summary>

![Searching merged GitHub contributions for an inference platform engineer](docs/sourcing-en.png)

</details>

## Job seekers · from a posting to an interview

**Search and save.** Enter a job title and city, or start with **London · Data analyst**. Select **Search jobs**, then **Save job**. For London, the workspace searches public LinkedIn listings. Indeed opens separately. Bring a link back with **Add a posting**.

**Regional searches.** Choose **Hong Kong · Credit analyst** or **Shanghai · Data analyst**. Popular searches can show scheduled checks of third-party listings while live results load. Confirm availability on the original site. Search across employer sites and job boards, or select **Employer sites only** for local matching without a key. The directory focuses on these two markets. Check the original posting before applying.

If a job board is blocked, look for **Same title on employer site**. ApplyMentor checks the employer, city and title locally. Verify the job ID and team. Similar roles and careers pages are leads only. Some employers are not covered.

**Other ways to save.** Drop a supported job link into the workspace or use the **Save to ApplyMentor** bookmark. Optional Tavily search uses your own key and credits. [Search and privacy guide](docs/seeker.md)

![Hong Kong search with fictional LinkedIn and JobsDB results and Save job actions](docs/discovery-en.png)

**Compare your experience.** Already have a posting? Choose **Add a posting** and paste text, a screenshot or a supported public link. Save a master résumé under **Résumé & data**. Open a duty under **Should I apply?** to compare it with your own words. **Add experience** records an example without changing the master.

![A fixed income example shows where the résumé supports a duty and where offshore experience still needs verification.](docs/preview.png)

**Prepare and follow up.** In **My jobs**, use **Tailor résumé** to edit a copy and print it to PDF. Apply on the employer's site, then update **Application** and the follow-up date yourself. In **Interview practice**, answer a role-specific question and review your reasoning.

<details>
<summary>See an interview question about a bond issuer’s cash flow</summary>

![Practising a credit analyst interview with a fictional answer](docs/practice-en.png)

</details>

[Quick start](docs/seeker.md) · [English résumé example](https://applymentor-web.pages.dev/examples/resume-en.pdf) · [Editable Word example](https://applymentor-web.pages.dev/examples/resume-en.docx)

## What stays local and when you need a key

On GitHub Pages the three public OCR files load from Cloudflare first, with integrity checks and same-site fallback. Screenshots stay in the browser.

| Task | What happens |
| --- | --- |
| Browser records | Job search uses local storage. Recruiting uses IndexedDB. Records do not sync between browsers, the website and local copies. Export a backup before switching or clearing site data. Keep unencrypted files private. |
| Last search | This browser keeps the latest successful job search and the latest result for each of up to five recruiting assignments in localStorage for up to 7 days. By default, it shows saved results first and refreshes the public query with the selected sources. Recruiter results reopen only under the original assignment. Contact checks stay out of the cache. Uncheck automatic refresh or choose **Forget search**. |
| Public search | The directory matches locally. Manual all-source searches can check employers directly. Cloudflare reads fixed Hong Kong finance job lists without search terms. Job board searches send the role, location and sites to Parallel. For manual searches across sites or on one supported board, optional keyless backups use Exa and Tavily with the role, city and target site. Exa can also read public Liepin job links and Hong Kong results pages. Selecting your own Tavily key uses your quota only. Reading a link sends the URL. Recruiter queries use public terms and references. Sites may limit access or require sign-in. Remove confidential details before searching. |
| Without AI | Save jobs, compare evidence, draft outreach, track progress and practise answers. Screenshot OCR runs locally after its first download. Live search needs a connection. |
| Optional job seeker AI | In **AI settings**, use your own DeepSeek, Qwen, OpenAI or Claude key for fit analysis, an English profile or interview feedback. Review the text before sending it directly to the provider. Calls may cost money. Refreshing or closing the page clears the key. |
| Installed workspace | Running from source adds local records, optional Google integrations and model budgets. Connecting email requires separate authorization. Adding an AI key does not grant inbox access. [Setup](docs/integrations.md) · [Model configuration](docs/ai.md) |

**Practical toolkit**　The two columns follow your recent recruiting and job search activity separately. Pick a focus to preview prompts, outreach, résumé examples and interview cases. Only the broad category for each side is remembered for recommendations in this browser on this site. Use **Forget focus** to remove it. No AI key is needed. [Browse all resources](https://applymentor-web.pages.dev/?lang=en#/library)

**[100 field notes](docs/field-notes.md)** · [Practise as a job seeker](https://applymentor-web.pages.dev/?lang=en#/community/seeker) or [screen as a recruiter](https://applymentor-web.pages.dev/?lang=en#/community/recruiter). Search in English or Chinese across 18 specialties and a general track. Each public discussion links to the original and includes a practice step and a screening question. Once cached, the notes work offline. Copy a note with its source, [share a first-hand outcome without an account](docs/feedback.md) or preview a public GitHub draft. Only submitted responses count toward feedback.

## Community and support

[Star on GitHub](https://github.com/fangnster/applymentor) · [React or comment](https://github.com/fangnster/applymentor/discussions/1) · [Share an experience](https://github.com/fangnster/applymentor/issues/new?template=experience-en.md) · [Experiences & feedback](https://applymentor-web.pages.dev/?lang=en#/community)

GitHub posts are public. Use fictional details and leave out private messages, client information, résumés and keys. [How optional feedback works](docs/feedback.md)

ApplyMentor is free and open source. [Support development via Alipay](https://applymentor-web.pages.dev/support-en#alipay) with a voluntary one-time contribution of any amount. There is no recurring charge.

## Start a private workspace

**Everyday use**　Open either workspace and choose [Install app](https://applymentor-web.pages.dev/?lang=en#/install) in the header where supported. Installation is optional. Wait for “Both workspaces are ready offline” during the first online visit. Reopen offline to edit résumés, practise, manage jobs and follow up. Updates download in the background. Save your work and refresh the tab to load the latest version.

**Protect your records**　Keep the same site and browser profile. The primary site, mirror, old downloaded files and local server do not sync. Old web bookmarks redirect. For a previously downloaded file, export a backup from its original path and restore in an empty workspace. Restoring a recruiter backup replaces the destination records. Back up before clearing site data.

**Developers and self-hosting**　Extract the [GitHub source](https://github.com/fangnster/applymentor/archive/refs/heads/main.zip). We do not distribute EXE or DMG installers. Avoid unofficial packages.

For the full local service, install Python 3.11+, Node.js 22.13+ and npm. Extract the official ZIP and double-click `ApplyMentor.cmd` on Windows or `ApplyMentor.command` on Mac. On macOS or Linux you can also run `bash start.sh`. Setup downloads dependencies. Before upgrading, save drafts, export a backup and stop the old service.

To enable the employer directory in a self-hosted build, run `python3 scripts/jobs.py` before `bash start.sh`. See [local setup](docs/local.md) for refresh details.

Alternatively, clone the repository.

```sh
git clone https://github.com/fangnster/applymentor.git
cd applymentor
bash start.sh
```

Once the server starts, enter `http://127.0.0.1:8765/?lang=en#/start` in your browser. Refresh older tabs after upgrading.

- Add a profile and confirm examples you can explain. Verify imported text, especially multi-column résumés.
- In Jobs, paste a posting and fill empty fields from labelled lines. Discover also searches [the documented sources](docs/sources.md). Check eligibility and availability yourself. Matching is heuristic.
- Use Cmd/Ctrl+K to search your workspace. Configure optional models under AI & budget. Save the version you actually submit and return to the same job for practice.

[Local setup](docs/local.md) · [Model costs and limits](docs/ai.md) · [Resources](https://applymentor-web.pages.dev/?lang=en#/library) · [Bundled font license](server/fonts/OFL.txt)

## What leaves the computer

On the two official sites, [optional usage counts](analytics/README.md) are off by default. If you agree, only categories such as source, visits, searches, saves and support clicks are counted. The counter sends no search text, résumés or candidate details. Turn it off under **Community → Usage privacy**. Cloudflare processes network metadata. Local builds do not participate. Community totals separate job seekers from recruiters. Reads, copies and plan additions use public catalogue numbers. Feedback counts only successful submissions by perspective. No private role, notes, shared content, feedback choice or withdrawal code goes to analytics. Older consent does not automatically extend to community usage.

With permission, each browser checks the daily path from entry to search, fresh results and saving a job or shortlisting a candidate on this device. With source grouping enabled, the first channel of the day (for example GitHub) applies to both workspaces. Only fixed counter labels leave the device for this measurement. No visitor ID is created.

Keep the single-user service on loopback. There is no account login or built-in database encryption. Protect the machine, exported files and backups. Other local processes may access the API. Avoid concurrent edits from multiple tabs.

Optional [no-login feedback](docs/feedback.md) contacts the feedback service only when you load summaries, submit or withdraw. Public scans contact job sites. An optional compatible model receives prompts you send. Optional Google connections can read mailbox data, create drafts, send mail and change calendar events. Google tokens use the native OS credential store by default. If it is unavailable, authorization fails. On POSIX only, explicitly setting `APPLYTRELLIS_TOKEN_STORAGE=file` opts into plaintext files. Disconnect before switching modes. Assisted form filling requires a separate browser installation and supports selected hosts. A site may receive fields before submission. Review [connection permissions and revocation](docs/integrations.md) and [security guidance](SECURITY.md) first.

## Check and package

[See the latest automated checks](https://github.com/fangnster/applymentor/actions/workflows/ci.yml). From a Python environment with `requirements.txt` installed, run

```sh
npm ci && npm test && npm run build
python -m pytest -q
npx playwright install chromium
npm run e2e
python scripts/release.py
```

For a fresh source ZIP, run the following with a private UTF-8 file containing one sensitive literal per line. Keep both files outside the project. Omit `--deny-file` to run only built-in checks.

```sh
python scripts/release.py --deny-file ../private-terms.txt --archive ../ApplyMentor.zip
```

The [allowlist](scripts/release-files.txt) controls archive contents. The check rejects missing files, symlinks, unexpected tracked files and some common secrets, addresses and machine paths. Unlisted untracked files stay out of the ZIP. Review every frame of the tour, screenshot, metadata, staged files and Git history before sharing. Automated checks cannot recognize all personal data or read text in pixels. Run the private check **before** pushing. CI sees only the public rules.

## Hosting the browser workspaces

Select GitHub Actions in the repository's Pages settings. After reviewing the intended branch, manually run **Static demo**. The workflow checks inputs, builds with the repository URL and deploys only `dist`. Open `?lang=en#/web-recruit` and `?lang=en#/web-seeker` on the published site and test both language switches. Hosting exposes the public repository address. Keep the Python service private. Never put credentials in Vite environment variables.

[Contribute](CONTRIBUTING.md) · [Release notes](CHANGELOG.md) · [Launch checklist](docs/launch.md) · [Proposed Career-Ops comparison](docs/benchmark.md) · [MIT license](LICENSE)

[Historical test notes](docs/verification.md) · [Feedback service operations](feedback/README.md)
