# ApplyMentor Pro and SkillLens Pro

[简体中文](README.zh-CN.md) · [Pro benchmarks](https://fangnster.pages.dev/projects/applymentor/#compare) · [Ask about the Pro pilot](https://fangnster.pages.dev/opportunities/)

**Two paid products in private testing.** ApplyMentor Pro helps job seekers find roles, tailor résumés and practise interviews. SkillLens Pro helps recruiters check what someone contributed to code and papers before deciding what to ask.

## Recruiting · Who wrote code relevant to the role?

I searched once for each of the same 12 engineering roles. SkillLens Pro and [DINQ](https://dinq.me/)’s GitHub search each returned 60 results. I checked the changes attributed to each author and counted each account once.

| Top five per role | SkillLens Pro | DINQ |
| --- | ---: | ---: |
| Accounts with relevant code | **19** | 3 |
| Roles with a match | **9/12** | 3/12 |
| Median time to return five results | 13.62 s | **3.57 s** |

SkillLens found more accounts with relevant code. DINQ returned results faster. Excluding every account in earlier pools and all previous top fives left one new match for SkillLens and none for DINQ.

In an **earlier 72-role test**, SkillLens Pro and [Autumn](https://www.autumn.ai/) each found a new code contributor for **49/72 roles**. They surfaced 71 and 73 distinct qualifying accounts respectively. The 12 roles above are a subset. Both tests were internal in December 2026. Test dates and interfaces varied. We did not check job interest or hiring outcomes.

## Job search · When does the first listing appear?

With ApplyMentor Pro already open, the first listing appeared in **0.47–1.13 seconds** across three fresh local searches and **1.79–2.29 seconds** in three separate remote searches. Other sources continued loading. All 12 filter changes for the same role and city worked without another network request.

The [Teal](https://www.tealhq.com/) and [Doubao](https://www.doubao.com/) comparison covers workflows only.

[Results, methodology and product comparisons](https://fangnster.pages.dev/projects/applymentor/#compare) · [Enquire about Pro](https://fangnster.pages.dev/opportunities/)

---

## Community source archive

This repository contains only the Community edition. Its licenses remain in force. No further feature or security updates are planned here. Pro is maintained separately and its source is private. Back up existing records in your original browser on the original site.

<details>
<summary>Community archive, data backup and local setup</summary>

[Original site](https://applymentor-web.pages.dev/?lang=en&utm_source=github) · [Installation](https://applymentor-web.pages.dev/?lang=en#/install) · [Community support](https://applymentor-web.pages.dev/support-en)

| Workspace | Open online | User guide | Backup site |
| --- | --- | --- | --- |
| Recruiter | [Find candidates](https://applymentor-web.pages.dev/?lang=en&utm_source=github#/web-recruit) | [Recruiter guide](https://applymentor-web.pages.dev/recruiting-en?utm_source=github) | [GitHub Pages](https://fangnster.github.io/applymentor/?lang=en&utm_source=github#/web-recruit) |
| Job seeker | [Find jobs](https://applymentor-web.pages.dev/?lang=en&utm_source=github#/web-seeker) | [Job search guide](https://applymentor-web.pages.dev/job-search-en?utm_source=github) | [GitHub Pages](https://fangnster.github.io/applymentor/?lang=en&utm_source=github#/web-seeker) |

**Returning user?** Open your original bookmark in the same browser profile. The two sites store records separately. Export a backup before switching.

Screenshots show the **0.3.0-preview.27** browser interface. The examples use fictional people, contributions, employers, postings and résumé excerpts. Live results will differ.

## Recruiters · from a contribution to a conversation

1. Open **Find talent** and choose **Try an example**. Review the public search terms for an LLM inference engineer. Leave the location blank and select **Find people** to search GitHub and Crossref together. Setting a location limits the search to GitHub.
2. Open the original pull request or paper. **For a paper, select an author** before clicking **Shortlist**. The first save creates a local project. Use **Edit search** to refine the query or **New search** to clear the last location.

![A worldwide search returns a GitHub contributor and a paper with an author selector](docs/sourcing-en.png)

3. Open **View shortlist** and select a person. Review the source and record what you still need to ask. A merged change identifies its submitter. It leaves open who designed the benchmark or ran it in production.
4. Choose **Prepare draft and review plan**, edit the message, set **Next follow-up** and select **Save outreach**. Find the date under **Follow-ups**. You decide whether to send the message outside ApplyMentor.

> I saw your change to how inference requests reuse the KV cache. How did you measure time to first token when short and long requests ran together?

![A fictional candidate record with a merged contribution, a recruiter’s question and verification tools](public/recruiter-en.png)

<details>
<summary>Return to a project, check earlier contacts or compare candidates</summary>

In **Projects**, filter by role or client alias. Use **Due now** for follow-ups due today or overdue. To add people to the same shortlist, choose **Find more people** under **Continue a project**. In **Talent pool**, check earlier conversations across projects.

![A saved recruiting project showing a client alias, one shortlisted person and the next follow-up](docs/projects-en.png)

Already have a list? Under **Screening terms & existing profiles**, enter one GitHub or LinkedIn profile URL per line. Check unlisted profiles manually and compare two or three people side by side. The list stays local and is included in backups under **Settings**.

For a regional search, enter *LLM inference optimization engineer, Shanghai* and choose **Find near Shanghai**. Check the person’s current location and willingness to move separately. **Check site & CV** connects to the displayed host, which can see your IP address. If GitHub limits access, review the original page or import a saved public profile HTML file. [Profile checks](https://applymentor-web.pages.dev/recruiting-en?utm_source=github#profiles)

</details>

## Job seekers · from a posting to an interview

1. Select **Hong Kong · Credit analyst** and **Search jobs**. Open the original LinkedIn or JobsDB posting, then choose **Save job**. Already have a link, screenshot or description? Choose **Add a posting**, check the title and select **Save & prepare**.

![Hong Kong credit analyst results from JobsDB and LinkedIn with posting links and Save job buttons](docs/discovery-en.png)

2. Save a master résumé in **Résumé & data**. In **My jobs**, open the role and choose **Application**. If you saved only a link, add the description under **Edit job**. Expand a duty under **Should I apply?** to compare the job description with your own words. Onshore bond research may be relevant to offshore credit analysis. Check what you actually did before adding that claim.

![The local comparison shows direct evidence for fixed income research and a gap in offshore credit experience](docs/preview.png)

3. Open a saved role under **My jobs**. Use **Tailor résumé** to edit a copy and print it to PDF. Apply on the employer’s site. Return to **Application** to record the stage and follow-up date manually.
4. In **Interview practice**, explain your decision and what evidence would change it. Try the question below without an AI key.

<details>
<summary>Sales are growing, but collections are slowing. Would you raise the credit limit?</summary>

![A candidate explains a credit decision and checks the reasoning before moving to the next question](docs/practice-en.png)

</details>

**Searching elsewhere?** Try **London · Data analyst** for public LinkedIn listings. Indeed opens separately. For Hong Kong and supported mainland Chinese cities, **Employer sites only** matches a public directory locally. If a board is blocked, check **Same title on employer site** and verify the team and job ID. Use **Reset filters** if a filter hides results.

[First application](docs/first-application.md) · [Search sources and privacy](docs/seeker.md)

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

The community edition is free and open source. [Support development via Alipay](https://applymentor-web.pages.dev/support-en#alipay) with a voluntary one-time contribution of any amount. There is no recurring charge.

## Install the app or run it from source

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

</details>
