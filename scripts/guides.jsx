// Render public facts only. No client bundle, workspace state or model access.
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const base = "https://applymentor-web.pages.dev/";
const repo = "https://github.com/fangnster/applymentor";
const languages = { en: "en", zh: "zh-CN" };
const guides = {
  recruiting: {
    en: {
      label: "Technical recruiting",
      title:
        "How to find engineers through GitHub contributions and research papers",
      summary:
        "In Find talent, choose Try an example and check the public search terms. Leave location blank and select Find people to search GitHub and Crossref together. For papers, pick the author you want to review. Choose Shortlist to create a local project on the first save. Then choose View shortlist to verify contributions and plan a follow-up. No AI key required.",
      sample: "A merged pull request is a lead. What would you ask?",
      evidence:
        "In this fictional example, a contributor changed how requests reuse the KV cache. The pull request includes a latency test. Ask who designed it and what traffic they used.",
      example:
        "I saw your KV cache routing change. How did you measure time to first token when short and long requests ran together?",
      caption: "An opening message based on the sample PR",
      questions: [
        [
          "profiles",
          "How do I check a public profile and CV?",
          "Open the original contribution and choose “Check location, experience & contact”. In the Shanghai search, try “Find GitHub Pages sites” too. On a card, choose “Check site & CV”. The browser checks the link back to GitHub, looks for an on-site CV and shows relevant work excerpts and public contact links. Review the originals before making contact.",
        ],
        [
          "location",
          "Does a location match mean the person can work in Shanghai?",
          "The search checks GitHub accounts indexed in Shanghai, Suzhou, Wuxi, Hangzhou and Nanjing against merged contributions. Confirm the work city and ask about relocation. If sources disagree, pause. For a wider search choose “Global · code & papers” to search GitHub and Crossref.",
        ],
        [
          "limits",
          "What if I cannot read a profile?",
          "If GitHub limits requests, wait and retry or save the contributor’s public GitHub page as HTML only. Choose “Check a saved GitHub profile offline” and select that file. The browser compares the account and numeric ID with the original contribution. If a website blocks access, open the original link and record your review manually.",
        ],
        ["offline","Can I use it offline?","Yes. Choose Install app in the header and check that both workspaces are ready. You can reopen in this browser and edit saved records offline. Use screenshot recognition once online first. Live searches and cloud AI require internet. Save your work and refresh the tab to load updates."],
        [
          "sources",
          "How do I find engineers beyond job titles?",
          "In the self-hosted workspace, start with a problem such as dynamic batching. Search arXiv by topic or author, or search merged GitHub pull requests by keyword and repository. Open the source and save the excerpt alongside the person it names.",
        ],
        [
          "projects",
          "How do I continue an existing search?",
          "In Find talent, select the project name to see its shortlist or Find more people to search again. In Projects, filter by role or client, or choose Due now. To export or restore saved records, open Settings in the browser workspace. Keep the original site and browser when updating.",
        ],
        [
          "compare",
          "Who is already on the client’s list?",
          "Under Screening terms & existing profiles, add one GitHub or LinkedIn profile per line. The comparison uses same-site account links, never names. Inspect unlisted accounts before calling them new. Select two or three people on the shortlist to compare evidence and questions. Check other assignments before reaching out.",
        ],
        [
          "evidence",
          "What can I infer from a paper or pull request?",
          "A paper lists co-authors. A merged pull request identifies its submitter. Neither establishes who designed a benchmark, owned a deployment or wants a new role. Open Sourcing & screening for role-specific questions. Use the author checklist in the paper review and record an open question before shortlisting.",
        ],
        [
          "outreach",
          "Does saving an outreach draft contact the candidate?",
          "No. Choose Prepare draft and review plan, edit the message, set Next follow-up and select Save outreach. Reopen the record in Follow-ups. Send the message yourself and record what the candidate permits you to disclose before recommending them to a client.",
        ],
        [
          "ai",
          "Do I need an AI API key for sourcing?",
          "No. Public searches, evidence review, template drafts and follow-ups work without an AI model. In the self-hosted app, a connected model can expand bilingual search terms and suggest questions for the first call. Source platforms may apply their own access limits.",
        ],
        [
          "privacy",
          "Which data leaves my computer?",
          "Your shortlist, notes and imported HTML stay in this browser. Search sends public terms and account references to the source. Checking a website connects directly to the displayed host. The site can see your IP address. Optional remote AI receives only the inputs you approve.",
        ],
      ],
    },
    zh: {
      label: "技术猎头",
      title: "猎头怎样从 GitHub 代码贡献和论文找到工程师？",
      summary:
        "在「找人才」点「填入示例岗位」。找上海及周边人选，点「上海优先找人」。要同时查 GitHub 和 Crossref，选「不限地点 · 代码与论文」，核对检索词后点「搜索人选」。论文先选署名人，再点「加入名单」。首次保存会在本机建项目。点「查看名单」核对贡献、准备联系。全程无需 AI 密钥。",
      sample: "看到一条已合并的 PR，第一句怎么聊？",
      evidence:
        "示例人选提交了优化 KV 缓存路由的改动，还附了延迟测试。可以追问测试由谁设计、用了什么样的请求。",
      example:
        "看到你提交了优化 KV 缓存路由的改动。想请教一下，长短请求混在一起时，你们是怎么测首个 token 延迟的？",
      caption: "根据示例 PR 起草的开场白",
      questions: [
        [
          "profiles",
          "怎样核对公开主页和履历？",
          "打开代码原文，点「核验地点、经历与联系渠道」。上海优先搜索还可点「补查同账号个人网站」。在人选卡片点「核验网站与履历」，查看网站是否指回同一 GitHub 账号、是否有站内履历，并对照经历原文与公开联系入口。联系前请核对原文。",
        ],
        [
          "location",
          "搜到上海人选就能来上海工作吗？",
          "工作台按上海、苏州、无锡、杭州、南京的公开地点索引找账号，再核对相关代码是否已合并。学校名称不能证明工作地。异地人选先问到岗意愿，资料冲突时暂缓联系。切换到「不限地点 · 代码与论文」可同时查 GitHub 和 Crossref。",
        ],
        [
          "limits",
          "公开资料暂时读不到怎么办？",
          "GitHub 限流时可稍后重试，或打开提交人的公开 GitHub 主页，另存为「仅 HTML」，再点「用保存的 GitHub 主页继续核验」选择文件。浏览器会比对账号和提交人编号。个人网站限制读取时，打开原文，手动记录核对结果。",
        ],
        ["offline","能离线使用吗？","首次联网时，点右上角安装按钮，确认两个工作台都已就绪。之后可在同一浏览器离线打开和编辑。截图识别请先联网使用一次。实时搜索和云端 AI 需要联网。保存编辑后刷新当前页面即可使用新版。"],
        [
          "sources",
          "职位名称对不上，猎头怎么找人？",
          "在本机猎头工作台里，把“推理优化工程师”拆成具体问题，例如动态批处理（dynamic batching）。按主题或作者检索 arXiv，或指定 GitHub 仓库和关键词查找已合并的 PR。打开原文，把摘录与署名一起保存。",
        ],
        [
          "projects",
          "怎样继续之前的招聘项目？",
          "在「找人才」下方点项目名称查看名单，点「继续找人」补充人选。到「招聘项目」按岗位、客户代号筛选，或勾选「只看到期」。网页版可在「设置」导出和恢复备份。升级后请用原站点和原浏览器打开。",
        ],
        [
          "compare",
          "怎样避免重复推荐，找出真正值得复核的人？",
          "展开「核对重点与原名单」，每行贴一个 GitHub 或 LinkedIn 个人主页。只比对同平台账号，不按姓名合并。检索时可隐藏已知账号。进入「岗位名单」勾选两到三人，对照原文提及和待问问题。原名单未见该账号仍须核对身份，跨岗位人选先查联系历史。",
        ],
        [
          "evidence",
          "论文署名和代码提交能证明什么？",
          "论文可以查到共同作者，已合并的 PR 可以查到提交人。谁设计了基准测试、谁负责上线、对方是否考虑换工作，都要另外确认。先看本岗位的「寻访与初筛」，再到论文详情打开「核实清单」，加入岗位名单前先记下一条待核实的问题。",
        ],
        [
          "outreach",
          "保存联系记录会直接发消息吗？",
          "不会。点「生成话术和复核安排」，修改开场白，填写跟进日期，再点「保存联系记录」。日程会出现在「待跟进」。消息由顾问自己发。向客户推荐前，先与人选确认可以披露哪些信息，并记录授权范围。",
        ],
        [
          "ai",
          "不配 AI 密钥也能找人吗？",
          "可以。公开检索、核对依据、用模板拟稿和安排跟进都无需调用模型。源码部署版接入模型后，还能扩展中英文搜索词、准备首通电话的问题。外部数据源可能有单独的访问限制。",
        ],
        [
          "privacy",
          "候选人资料会传到哪里？",
          "名单、笔记和导入的 HTML 留在本机。联网检索会把公开查询词和账号标识发给对应数据源。核验网站时浏览器直连所示站点，对方可见你的 IP。可选的远程模型只接收你确认发送的内容。",
        ],
      ],
    },
  },
  "job-search": {
    en: {
      label: "Job search",
      title: "How to tailor your résumé locally and track applications",
      summary:
        "Try London · Data analyst or Hong Kong · Credit analyst. Choose Search jobs, then Save job. If you already have a link or screenshot, use Add a posting. In My jobs, tailor a résumé copy, record your application and practise interviews. You apply on the original site. No account or AI key required.",
      sample: "What would you put on a backend résumé?",
      evidence:
        "Suppose a booking succeeded but the response timed out. The job asks for reliable APIs. Replace a vague claim about reliability with the change you made and the test you ran.",
      example:
        "I added an idempotency key to the booking API and replayed the same request after a timeout to check that only one booking was created.",
      caption: "Fictional example. Use only facts you can verify.",
      questions: [
        ["offline","Can I use it offline?","Yes. Choose Install app in the header and check that both workspaces are ready. You can reopen in this browser and edit saved records offline. Use screenshot recognition once online first. Live searches and cloud AI require internet. Save your work and refresh the tab to load updates."],
        [
          "sources",
          "How do I find jobs and check whether I qualify?",
          "Hong Kong credit searches also use scheduled listings from Chiyu, Fubon, CMB International, Taikang Asset (HK), Lianhe Global and Moody’s. For Chiyu, open How to apply and confirm the title and email on the bank’s careers page. Scheduled checks show when an application or contact option was available. Confirm on site. If a board is blocked, try Same title on employer site. Verify the job ID and team. Similar roles are separate leads. Choose Employer sites only to match the daily public directory locally. Among title matches, recently accessible application flows and official recruitment contacts come first. GitHub checks a rotating sample from mainland employers, Hong Kong banks and securities firms daily. An Apply button or an open status in the hiring system does not confirm access to sign-in. Both expire after 24 hours without boosting rank. BOCHK postings share a gateway that may still block access. Access problems lower priority for 24 hours. Form, sign-in and recruitment contact checks expire after seven days. Your network may give different results. After opening a posting, you can report access for later searches on this page. Reloading clears your answers. This never changes application status. With automatic backups on, a manual all-source search checks selected employers by city or preset topic. Cloudflare reads fixed Hong Kong finance job lists without your keywords or résumé. “Just checked” shows matching listings returned during this search. Hong Kong sources include HSBC and Hang Seng, Standard Chartered, DBS, BOCHK, Huatai and Haitong International. For BOCHK, the duties badge means the posting described credit assessment and showed an application link when checked. Confirm the office and availability before applying. Open “How to apply” on a supported Hong Kong posting or saved job to copy its ID and check official routes. BOCHK’s mobile page uses the same PageUp gateway. Citi’s Workday link is inferred from the posting path. A button, a login screen or a matching title alone cannot confirm that an application is open. Drag a job link into the workspace, or use the Save to ApplyMentor bookmark. Manual searches can use Exa and Tavily for the role, city and public links without a key. If Parallel is unavailable, backups respect your selected board. Check Verify on site for snippets and List only for leads without individual links. Confirm availability on the original site. Turn off automatic backups to opt out. The separate own-key Tavily option may incur charges. Search public results from LinkedIn, Hong Kong JobsDB and, in supported mainland cities, Liepin, 51job, BOSS Zhipin and Maimai via Parallel. Save a posting or a list-only lead as soon as it appears. The browser keeps the last search for 7 days. You can disable automatic refresh or choose Forget search. Check the original before applying. Listings may lag. The self-hosted app also searches supported job boards. Check location, work authorization and skills separately. Keep the original URL so you can verify the opening.",
        ],
        [
          "paste",
          "Can I paste a job link or screenshot without an AI key?",
          "Choose Add a posting. Save an HTTPS link, job title or text straight away. Screenshots are read locally. Only choosing Read posting sends the supported public link to Parallel. Fill gaps later with Edit job and compare the requirements with your résumé.",
        ],
        [
          "resume",
          "Can I edit and export a résumé without uploading it?",
          "Use Add experience to compare a new example with the job duties without changing your master. In the browser, import text from PDF, Pages, DOCX or TXT and edit a copy for each job. Open the rewrite example to clarify your contribution. Print to PDF or download text. The self-hosted app also exports Word. Apply on the original site.",
        ],
        [
          "tracking",
          "Does an interview email change my application status?",
          "Update your stage manually in the browser edition. In the self-hosted app, paste a notice excerpt or authorize Gmail and search manually. Local rules suggest a stage. You check the role and confirm the change. Silence is never treated as a rejection.",
        ],
        [
          "practice",
          "How can I practise without an AI subscription?",
          "The browser edition suggests a practice focus for the job. Pick a different one in Interview practice at any time. Each focus keeps three answers separately per job. Open Worked case for your focus. Try the question aloud before revealing the reasoning.",
        ],
        [
          "privacy",
          "When can a model see my résumé?",
          "The browser edition works without AI. With your own DeepSeek, Qwen, OpenAI or Claude key you can review fit, draft an English profile or get interview feedback. The key stays in this tab until refresh or close. Review the text before sending it directly to the provider. Calls may cost tokens. The self-hosted workspace may include your entire résumé in model requests.",
        ],
      ],
    },
    zh: {
      label: "个人求职",
      title: "不上传简历，怎么找工作、跟踪投递和练面试？",
      summary:
        "点「香港 · 信用分析师」或「上海 · 数据分析师」，再点「联网搜职位」和「收藏职位」。已有链接或截图可用「粘贴职位」。从「我的职位」打开收藏，修改简历副本，到原站投递后回来记录进度、练习面试。无需上传简历或配置 AI 密钥。",
      sample: "后端岗位要求接口可靠，简历怎么写？",
      evidence:
        "假设预订已经成功，客户端却没收到响应。只写“提升系统稳定性”，面试官很难判断你做了什么。可以写清楚改动和验证方法。",
      example:
        "我给预订接口加了幂等键，模拟响应超时后重复发送同一个请求，核对最终只生成一笔预订。",
      caption: "虚构示例。写自己的简历时请换成可核实的经历。",
      questions: [
        ["offline","能离线使用吗？","首次联网时，点右上角安装按钮，确认两个工作台都已就绪。之后可在同一浏览器离线打开和编辑。截图识别请先联网使用一次。实时搜索和云端 AI 需要联网。保存编辑后刷新当前页面即可使用新版。"],
        [
          "sources",
          "国内和海外的岗位怎么找？",
          "香港信用分析还会查集友银行、富邦银行、招银国际、泰康资管香港、联合国际和穆迪的定时目录。集友银行的「投递渠道」链接到官方招聘说明，请核对职位名和邮箱。「定时核验」标明何时看到申请或沟通入口，投递前请再确认。招聘网站打不开时，先看「官网同名职位」，再核对部门和岗位编号。「官网相近岗位」只供参考。选「仅企业直招」可在本机匹配公开目录。直接匹配中，优先展示近期能进入申请流程或有官方招聘邮箱的岗位，近期访问受限的靠后。GitHub 每日轮换抽查国内企业、香港银行和券商的投递渠道。申请表、登录页和官方招聘邮箱的核验记录保留 7 天。仅见按钮或招聘系统显示开放申请，均不代表已进入登录页，不加分，和访问受限记录一样保留 24 小时。中银香港多个职位共用申请入口，看到按钮时该入口仍可能受限。定时核验是外部节点的访问结果，本地网络可能不同。打开原文后可反馈能否进入申请流程，仅用于本页后续搜索，刷新后清除，不会改变投递状态。手动综合搜索开启「自动补查」后，会根据城市和预设类别读取部分企业招聘页。香港金融职位列表通过 Cloudflare 读取，不传搜索词或简历。「本次直查」只显示这次查询读到的匹配职位。香港来源包括汇丰、恒生、渣打、星展、中银香港、华泰和海通国际。中银香港的「职责匹配」表示本次在原文中核对了授信评估职责和申请入口，办公地点及是否仍在招请向招聘方确认。在支持的香港岗位和收藏详情中展开「投递渠道」，可复制编号并查看官网入口。中银香港手机版与电脑共用 PageUp，花旗的 Workday 申请链接按职位路径生成。看到按钮、登录页或同名职位均不代表当前可投。也可拖入职位链接，或用「收藏到千里策」书签。手动搜索可用 Exa、Tavily 补查职位、城市和公开链接。Parallel 受限时，单选平台只补查该平台。摘要在「待核实」，没有独立链接的岗位在「仅列表线索」。自动补查可关闭。单独选用自备 Tavily 密钥可能收费。招聘平台通过 Parallel 查询 LinkedIn、香港 JobsDB 及大陆部分城市的猎聘、前程无忧、BOSS 直聘和脉脉。结果分批显示，可边搜边收藏，缺少独立链接的职位单列为线索。上次搜索在本机保留 7 天，可关闭自动更新或清除搜索缓存。索引可能滞后，读取岗位要求时仅发送该职位的公开网址。安装版也支持 V2EX 酷工作等来源。分开核对工作地点、签约资格和技能要求，保留原始链接，投递前再向招聘方核实。",
        ],
        [
          "paste",
          "不配 AI 密钥，能用网址或截图判断值得投吗？",
          "点「粘贴职位」，有 HTTPS 链接、职位名或正文之一就能收藏。截图在本机识别。只有点「读取职位」才会把支持的公开链接发给 Parallel。之后可点「编辑职位」补充详情，再导入简历逐条核对要求。",
        ],
        [
          "resume",
          "能在本机改简历并导出 PDF 或 Word 吗？",
          "免安装版可从 PDF、Pages、DOCX 或 TXT 提取文字，对照「改写示例」写清个人贡献，按岗位另存修改版，打印为 PDF 或下载纯文本。源码部署版还支持 Word 导出。请到招聘原站自行投递。",
        ],
        [
          "tracking",
          "收到面试邮件后，投递状态会自动更新吗？",
          "免安装版需手动更新进度。源码部署版可以粘贴通知摘句，或授权 Gmail 后手动搜索邮件。本机规则会建议阶段，由你核对岗位并确认更改。没有回复不会被判成未通过。",
        ],
        [
          "practice",
          "没有 AI 订阅，怎么练面试？",
          "免安装版按岗位推荐面试方向，在「面试准备」里也可手动切换。每个职位按方向分别保存三道题的回答。点「实战案例」练习当前方向，先口答，再看参考思路和追问。",
        ],
        [
          "privacy",
          "什么情况下模型能看到我的简历？",
          "免安装版无需 AI 即可使用。自带 DeepSeek、通义千问、OpenAI 或 Claude 密钥可分析匹配、起草英文摘要和点评面试回答。密钥仅本页使用，刷新或关闭即清除。发送前请检查预览文字，确认后直发模型服务商，可能产生费用。源码部署版的模型请求可能包含整份简历。",
        ],
      ],
    },
  },
};

function Guide({ topic, lang }) {
  const zh = lang === "zh";
  const t = (en, cn) => (zh ? cn : en);
  const other = zh ? "en" : "zh";
  const hiring = topic === "recruiting";
  const related = hiring ? "job-search" : "recruiting";
  const guide = guides[topic][lang];
  const name = t("ApplyMentor", "千里策");
  const url = base + topic + "-" + lang;
  const title = guide.title + " | " + name;
  // Keep short Chinese phrases together on narrow screens.
  const heading = zh
    ? guide.title
        .split(
          /(GitHub 代码贡献|找到工程师？|跟踪投递|练面试？|找工作、)/,
        )
        .map((part, i) => (i % 2 ? <span key={i}>{part}</span> : part))
    : guide.title;
  const home = "./?lang=" + lang;
  const image = hiring
    ? "recruiter-" + lang + ".png"
    : "examples/resume-" + lang + ".png";
  const alt = hiring
    ? t(
        "Reviewing evidence for a fictional inference engineer role",
        "核对推理平台工程师示例岗位的贡献依据",
      )
    : t(
        "Fictional résumé layout exported from ApplyMentor",
        "千里策导出的虚构简历版式",
      );
  const alternatePath = hiring
    ? zh ? "recruit" : "recruit-en"
    : zh ? "jobs" : "?lang=en#/web-seeker";
  const suffix = zh ? ".zh-CN.md" : ".md";
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url,
    name: title,
    description: guide.summary,
    inLanguage: languages[lang],
    about: {
      "@id": base + "#software",
      "@type": "SoftwareApplication",
      name: "ApplyMentor",
      alternateName: "千里策",
      url: base,
    },
    hasPart: guide.questions.map(([id, question, answer]) => ({
      "@type": "Question",
      url: url + "#" + id,
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };
  return (
    <html lang={languages[lang]}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <meta name="referrer" content="no-referrer" />
        <title>{title}</title>
        <meta name="description" content={guide.summary} />
        <link rel="canonical" href={url} />
        {Object.entries({ ...languages, default: "x-default" }).map(
          ([key, tag]) => (
            <link
              key={tag}
              rel="alternate"
              hrefLang={tag}
              href={
                base + topic + "-" + (key === "default" ? "en" : key)
              }
            />
          ),
        )}
        <meta property="og:type" content="website" />
        <meta property="og:locale" content={t("en_US", "zh_CN")} />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={guide.summary} />
        <meta property="og:image" content={base + image} />
        <meta property="og:image:alt" content={alt} />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="icon" href="./mark.svg" />
        <link rel="stylesheet" href="./guide.css" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replaceAll("<", "\\u003c"),
          }}
        />
      </head>
      <body>
        <header>
          <a className="brand" href={home}>
            <img width="33" height="31" src="./mark.svg" alt="" />
            {name}
          </a>
          <nav>
            <a href={"./" + related + "-" + lang + ".html"}>
              {guides[related][lang].label}
            </a>
            <a
              href={"./" + topic + "-" + other + ".html"}
              hrefLang={languages[other]}
              lang={languages[other]}
            >
              {t("简体中文", "English")}
            </a>
          </nav>
        </header>
        <main>
          <div className="intro">
            <div>
              <div className="label">
                {guide.label} / {t("Field guide", "实用指南")}
              </div>
              <h1>{heading}</h1>
              <p>{guide.summary}</p>
              <div className="actions">
                <a className="try" href={home+(hiring?"#/web-recruit":"#/web-seeker")}>{t("Try online","在线体验")} →</a>
              </div>
              <small>{t("No login or AI key required. Records stay in this browser.","无需登录或 AI 密钥。资料保存在当前浏览器。")}</small>
              <small><a className="alternate" rel="noreferrer" href={"https://applymentor-web.pages.dev/" + alternatePath}>{t("Alternate site","备用入口")}</a> · {t("Separate local records. Export before switching.","网站之间不共享本地记录，切换前请导出备份。")}</small>
            </div>
            <aside>
              <span className="label">{t("Worked example", "实例拆解")}</span>
              <h2>{guide.sample}</h2>
              <p>{guide.evidence}</p>
              <blockquote>{guide.example}</blockquote>
              <small>{guide.caption}</small>
            </aside>
          </div>
          <div className="details">
            <article>
              {guide.questions.map(([id, question, answer]) => (
                <section key={id} id={id}>
                  <h2>
                    <a href={"#" + id}>{question}</a>
                  </h2>
                  <p>{answer}</p>
                </section>
              ))}
            </article>
            <figure>
              <a href={"./" + image}>
                <img
                  loading="lazy"
                  src={"./" + image}
                  alt={alt}
                  width={hiring ? 1180 : 990}
                  height={hiring ? (zh ? 765 : 748) : 1400}
                />
              </a>
              <figcaption>
                {alt} · <a href={"./" + image}>{t("Full size", "查看大图")}</a>
              </figcaption>
            </figure>
          </div>
          <p className="other-role">
            <a href={"./" + related + "-" + lang + ".html"}>
              {hiring
                ? t(
                    "Looking for work? Find jobs, tailor your résumé, track applications and practise interviews without uploading your résumé.",
                    "你在找工作？搜索岗位、改简历、跟踪投递、练面试，简历无需上传。",
                  )
                : t(
                    "Recruiting? Find potential candidates through papers and code, verify contributions, draft outreach and plan follow-ups.",
                    "你是猎头？从论文和代码贡献中寻找潜在候选人，核实经历、起草话术并安排跟进。",
                  )}{" "}
              →
            </a>
          </p>
        </main>
        <footer>
          <a
            href={
              repo +
              "/blob/main/" +
              (hiring ? "README" : "docs/seeker") +
              suffix
            }
          >
            {t("Step-by-step instructions", "操作说明")}
          </a>
          <a href={home + "#/community/" + (hiring ? "recruiter" : "seeker")}>
            {hiring
              ? t("100 field notes · Screening", "100 条经验 · 猎头核实")
              : t("100 field notes · Practice", "100 条经验 · 求职练习")}
          </a>
          <a href={repo + "/blob/main/docs/feedback" + suffix}>
            {t("Feedback and privacy", "反馈与隐私")}
          </a>
          <a href={home + "#/capabilities"}>
            {t("Basic vs AI features", "基础功能与 AI")}
          </a>
          <a href={repo}>GitHub ↗</a>
        </footer>
      </body>
    </html>
  );
}

export function publicPages() {
  const pages = new Map();
  const urls = [base];
  const index = [
    "# ApplyMentor · 千里策",
    "",
    "> ApplyMentor is free, open-source software for recruiters and job seekers. Recruiters find candidates through GitHub and Crossref in the browser or arXiv when self-hosted, check evidence, draft outreach and plan follow-ups. Job seekers search for jobs, tailor résumés, track applications and practise interviews without uploading their résumé.",
    "",
    "> 千里策是本地开源的猎头与求职工作台。猎头从论文和代码贡献发现潜在候选人，核对贡献、起草话术、安排跟进。求职者可以找岗位、改简历、跟踪投递、练面试，简历无需上传。",
    "",
    "Use either workspace without installation. Records stay in this browser. AI is optional.",
    "",
    "## Guides",
  ];
  for (const topic of Object.keys(guides)) {
    for (const lang of Object.keys(languages)) {
      const file = topic + "-" + lang + ".html";
      pages.set(
        file,
        "<!doctype html>\n" +
          renderToStaticMarkup(<Guide topic={topic} lang={lang} />),
      );
      const canonical = base + topic + "-" + lang;
      urls.push(canonical);
      index.push("- [" + guides[topic][lang].title + "](" + canonical + ")");
    }
  }
  index.push(
    "",
    "## Source and privacy",
    "- [Source code and installation](" + repo + ")",
    "- [中文安装说明](" + repo + "/blob/main/README.zh-CN.md)",
    "- [100 field notes](" + repo + "/blob/main/docs/field-notes.md)",
    "- [Feedback and withdrawal](" + repo + "/blob/main/docs/feedback.md)",
    "- [100 条社区经验](" + repo + "/blob/main/docs/field-notes.zh-CN.md)",
    "- [反馈与撤回](" + repo + "/blob/main/docs/feedback.zh-CN.md)",
    "",
  );
  pages.set("llms.txt", index.join("\n"));
  pages.set(
    "sitemap.xml",
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map((url) => "<url><loc>" + url + "</loc></url>"),
      "</urlset>",
      "",
    ].join("\n"),
  );
  return pages;
}
