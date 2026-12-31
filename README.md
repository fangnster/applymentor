# ApplyMentor Community Edition

[简体中文](README.zh-CN.md) · [Download source](https://github.com/fangnster/applymentor/archive/refs/heads/main.zip) · [Local setup](docs/local.md) · [MIT license](LICENSE)

Keep a job search or a recruiting project on your own computer. **Job seekers** can turn a posting into a tailored résumé and a practice interview. **Recruiters** can follow a code change or paper back to its author and save the question they want to ask.

No account or AI key is required. This is a source archive. No ongoing feature or security updates are planned. Use a trusted computer and keep the service on the loopback address.

## Run it locally

You need Python 3.11+, Node.js 22.13+ and npm. Extract the source ZIP and open `ApplyMentor.cmd` on Windows or `ApplyMentor.command` on macOS. On macOS or Linux you can also run the following commands.

```sh
git clone https://github.com/fangnster/applymentor.git
cd applymentor
bash start.sh
```

The first launch downloads dependencies. Keep the terminal open. For the browser workflows below, visit `http://127.0.0.1:8765/?lang=en` and select **Find jobs** or **Find candidates**. The launcher may open a separate [local service workspace](docs/local.md) at `#/start`. This repository distributes source code only.

| Start with | Choose | First useful result |
| --- | --- | --- |
| A job posting, link or screenshot | [Find jobs](#find-jobs) | A saved role, a résumé draft and a follow-up date |
| A technical role | [Find talent](#find-talent) | A shortlist with source links and questions to check |

The screenshots below use fictional examples from the 0.3.0-preview.27 browser workspaces. Live results depend on the source and location.

## Find jobs

1. Choose **Search jobs** or use **Add a posting**. If a job board is unavailable, paste the description or add a screenshot. Check the title, employer and original link before saving.
2. Save a master résumé in **Résumé & data**. Open **My jobs → Application** and compare a requirement with your own experience. Researching domestic bonds may show credit analysis skills. It does not establish that you covered offshore markets.
3. Use **Tailor résumé** to edit a copy. Apply on the employer’s site, then record the stage and next follow-up. In **Interview practice**, explain one decision you made and what would have changed your mind.

![A fictional credit analyst role compared with the original résumé, including a gap in offshore experience](docs/preview.png)

<details>
<summary>See the search and practice screens</summary>

![Two sample Hong Kong openings with links to the source and an option to save each job](docs/discovery-en.png)

![Practising a credit decision when revenue grows but customer payments slow down](docs/practice-en.png)

</details>

[First application](docs/first-application.md) · [Search sources and filters](docs/seeker.md) · [100 field notes for job seekers and recruiters](docs/field-notes.md)

## Find talent

1. Describe a technical task, such as improving inference latency. Leave location blank to search GitHub and Crossref together. Adding a location narrows the search to GitHub.
2. Open a pull request or a paper. Check the change or select an author, then choose **Shortlist**. The first save creates a local project.
3. Under **View shortlist**, record what the source supports and what you still need to ask. **Prepare draft and review plan** lets you edit an opener and set **Next follow-up**. Save the draft and send it yourself if you choose.

> “I saw your change to how requests share the KV cache. How did you measure time to first token when short and long requests ran together?”

![A sample code contribution and a paper with an author selector](docs/sourcing-en.png)

<details>
<summary>See the evidence check and follow-up list</summary>

![A recruiter's notes separate a merged change from questions about the contributor's role](public/recruiter-en.png)

![A saved project with a shortlist and a next follow-up date](docs/projects-en.png)

</details>

A merged change identifies an account. Verify identity, individual responsibility, location and interest before making a referral. [What to verify](docs/field-notes.md) · [Practice cases](docs/resources.md)

## Data and optional services

| Action | What to expect |
| --- | --- |
| Save or restore work | The two browser workspaces store records in the current browser profile. The local service uses a separate data folder. Back up each workspace before switching browsers or restoring. A restore may replace records. Keep exports private. |
| Search online | Public sources may see the role, location, search terms or URL. Availability varies. Remove client names and confidential details. Screenshot recognition runs locally after the initial download. |
| Use AI or connect Google | Optional. Preview what you send to your provider. Its charges may apply. Mail and calendar access require separate permission. [Model setup](docs/ai.md) · [Integrations](docs/integrations.md) |
| Share feedback | A GitHub post is public. Use fictional examples and omit résumés, keys, private messages and contact details. [Feedback and withdrawal](docs/feedback.md) |

## Community

[Star the repository](https://github.com/fangnster/applymentor) · [Discuss the project](https://github.com/fangnster/applymentor/discussions/1) · [Share a field note](https://github.com/fangnster/applymentor/issues/new?template=experience-en.md) · [Optional support](docs/funding.md#alipay)

[Contributing](CONTRIBUTING.md) · [Testing and packaging](docs/launch.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md) · [Bundled font license](server/fonts/OFL.txt)
