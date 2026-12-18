// Render public facts only. No client bundle, workspace state or model access.
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const base = "https://fangnster.github.io/applymentor/";
const repo = "https://github.com/fangnster/applymentor";
const languages = { en: "en", zh: "zh-CN" };
const guides = {
  recruiting: {
    en: {
      label: "Technical recruiting",
      title:
        "How to source engineers from arXiv papers and GitHub pull requests",
      summary:
        "ApplyMentor is a free, open-source workspace for recruiters and job seekers. Recruiters can use the installed app to search arXiv and GitHub, verify contributions and plan outreach.",
      action: "Try the inference engineer role",
      sample: "A merged pull request is a lead. What would you ask?",
      evidence:
        "In the fictional inference-runtime PR #42, the patch batches short requests. The benchmark measures latency on synthetic traffic. It says nothing about production performance.",
      example:
        "I saw your change to how the scheduler groups short requests. Did you test it with live traffic? I’d love to hear how you balanced throughput and tail latency.",
      caption: "An opening message based on the sample PR",
      questions: [
        [
          "sources",
          "How do I find engineers beyond job titles?",
          "In the installed workspace, start with a problem such as dynamic batching. Search arXiv by topic or author, or search merged GitHub pull requests by keyword and repository. Open the source and save the excerpt alongside the person it names.",
        ],
        [
          "evidence",
          "What can I infer from a paper or pull request?",
          "A paper lists co-authors. A merged pull request identifies its submitter. Neither establishes who designed a benchmark, owned a deployment or wants a new role. Record an open question before adding someone to the shortlist.",
        ],
        [
          "outreach",
          "Does saving an outreach draft contact the candidate?",
          "No. Edit the draft, choose a follow-up date and save it. Reopen the record in Follow-ups. Send the message yourself and record what the candidate permits you to disclose before recommending them to a client.",
        ],
        [
          "ai",
          "Do I need an AI API key for sourcing?",
          "No. Public searches, evidence review, template drafts and follow-ups work without an AI model. A connected model can expand bilingual search terms and suggest questions for the first call. Source platforms may apply their own access limits.",
        ],
        [
          "privacy",
          "Which data leaves my computer?",
          "The shortlist and notes are stored locally. Live searches send queries to the relevant source. A remote model receives the inputs you approve. Optional demo feedback sends a choice and withdrawal information, without candidate notes or messages.",
        ],
      ],
    },
    zh: {
      label: "技术猎头",
      title: "猎头怎样从 arXiv 论文和 GitHub 代码贡献找到工程师？",
      summary:
        "千里策（ApplyMentor）是面向猎头和求职者的免费开源工作台。安装到本机后，可以从论文和已合并的 GitHub 拉取请求（PR）查找署名人，核对贡献、起草联系话术、安排跟进。",
      action: "试用推理工程师岗位",
      sample: "看到一条已合并的 PR，第一句怎么聊？",
      evidence:
        "虚构项目 inference-runtime 的第 42 号 PR 把短请求合并调度。基准测试只记录了模拟流量下的延迟，还无法判断线上表现。",
      example:
        "看到你提交了短请求合并调度的改动，想请教一下，你们后来用真实流量测过吗？当时怎么权衡吞吐量和长尾延迟？",
      caption: "根据示例 PR 起草的开场白",
      questions: [
        [
          "sources",
          "职位名称对不上，猎头怎么找人？",
          "在本机猎头工作台里，把“推理优化工程师”拆成具体问题，例如动态批处理（dynamic batching）。按主题或作者检索 arXiv，或指定 GitHub 仓库和关键词查找已合并的 PR。打开原文，把摘录与署名一起保存。",
        ],
        [
          "evidence",
          "论文署名和代码提交能证明什么？",
          "论文可以查到共同作者，已合并的 PR 可以查到提交人。谁设计了基准测试、谁负责上线、对方是否考虑换工作，都要另外确认。加入岗位名单前，先记下一条待核实的问题。",
        ],
        [
          "outreach",
          "保存联系记录会直接发消息吗？",
          "不会。修改开场白、设定跟进日期并保存后，可以在「待跟进」找回记录。消息由顾问自己发。向客户推荐前，先与人选确认可以披露哪些信息，并记录授权范围。",
        ],
        [
          "ai",
          "不配 AI 密钥也能找人吗？",
          "可以。公开检索、核对依据、用模板拟稿和安排跟进都无需调用模型。接入模型后，还能扩展中英文搜索词、准备首通电话的问题。外部数据源可能有单独的访问限制。",
        ],
        [
          "privacy",
          "候选人资料会传到哪里？",
          "名单和笔记保存在本机。联网检索会把查询词发给对应的数据源，远程模型会收到你确认发送的内容。演示反馈自愿提交，只含选项及授权、撤回等信息，不含人选笔记或话术。",
        ],
      ],
    },
  },
  "job-search": {
    en: {
      label: "Job search",
      title: "How to tailor your résumé locally and track applications",
      summary:
        "ApplyMentor is a free, open-source workspace for job seekers and recruiters. Find jobs, edit a résumé for each role, track the version you submitted and practise interviews on your computer.",
      action: "Try a sample job search",
      sample: "What would you put on a backend résumé?",
      evidence:
        "Suppose a booking succeeded but the response timed out. The job asks for reliable APIs. Replace a vague claim about reliability with the change you made and the test you ran.",
      example:
        "I added an idempotency key to the booking API and replayed the same request after a timeout to check that only one booking was created.",
      caption: "Fictional example. Use only facts you can verify.",
      questions: [
        [
          "sources",
          "How do I find jobs and check whether I qualify?",
          "Search public results from LinkedIn, Hong Kong JobsDB and, in supported mainland cities, Liepin, 51job and BOSS Zhipin via Parallel. Save a posting or a list-only lead. Check the original before applying. Listings may lag. The installed app also searches supported job boards. Check location, work authorization and skills separately. Keep the original URL so you can verify the opening.",
        ],
        [
          "paste",
          "Can I paste a job link or screenshot without an AI key?",
          "Choose Add a posting. Paste a supported public URL and choose Read posting to send that link to Parallel. If it fails, paste text or a screenshot. Check the employer and title, save a master résumé and compare your experience locally before saving the job. Verify experience and eligibility yourself.",
        ],
        [
          "resume",
          "Can I edit and export a résumé without uploading it?",
          "In the browser, import text from PDF, Pages, DOCX or TXT and edit a copy for each job. Print to PDF or download text. The installed app also exports Word. Apply on the original site.",
        ],
        [
          "tracking",
          "Does an interview email change my application status?",
          "Update your stage manually in the browser edition. In the installed app, paste a notice excerpt or authorize Gmail and search manually. Local rules suggest a stage. You check the role and confirm the change. Silence is never treated as a rejection.",
        ],
        [
          "practice",
          "How can I practise without an AI subscription?",
          "The browser edition saves three answers per job. The installed app also offers rule-based follow-ups. For the booking example, explain what would happen if two retries arrived at once. Save your answer and compare it with your next attempt.",
        ],
        [
          "privacy",
          "When can a model see my résumé?",
          "The browser edition works without AI. With your own DeepSeek, Qwen, OpenAI or Claude key you can review fit, draft an English profile or get interview feedback. The key stays in this tab until refresh or close. Review the text before sending it directly to the provider. Calls may cost tokens. The full desktop workspace may include your entire résumé in model requests.",
        ],
      ],
    },
    zh: {
      label: "个人求职",
      title: "不上传简历，怎么找工作、跟踪投递和练面试？",
      summary:
        "千里策（ApplyMentor）是面向求职者和猎头的免费开源工作台。在自己的电脑上搜索岗位、按职位修改简历、记录投递版本，再用同一份材料练面试。基础流程不用 AI 密钥。",
      action: "试用求职工作台",
      sample: "后端岗位要求接口可靠，简历怎么写？",
      evidence:
        "假设预订已经成功，客户端却没收到响应。只写“提升系统稳定性”，面试官很难判断你做了什么。可以写清楚改动和验证方法。",
      example:
        "我给预订接口加了幂等键，模拟响应超时后重复发送同一个请求，核对最终只生成一笔预订。",
      caption: "虚构示例。写自己的简历时请换成可核实的经历。",
      questions: [
        [
          "sources",
          "国内和海外的岗位怎么找？",
          "免安装版通过 Parallel 查询 LinkedIn、香港 JobsDB 及大陆部分城市的猎聘、前程无忧和 BOSS 直聘。可直接收藏，缺少独立链接的职位单列为线索。索引可能滞后，读取岗位要求时仅发送该职位的公开网址。安装版也支持 V2EX 酷工作等来源。分开核对工作地点、签约资格和技能要求，保留原始链接，投递前再向招聘方核实。",
        ],
        [
          "paste",
          "不配 AI 密钥，能用网址或截图判断值得投吗？",
          "点「粘贴职位」。贴入公开职位详情网址并点「读取职位」，该链接会发给 Parallel。读不到时可贴正文或截图。核对职位和公司，导入简历并保存底稿，即可在本机对照相关经历和缺口。请自行核实工作年限和资格。",
        ],
        [
          "resume",
          "能在本机改简历并导出 PDF 或 Word 吗？",
          "免安装版可从 PDF、Pages、DOCX 或 TXT 提取文字，按岗位另存修改版，打印为 PDF 或下载纯文本。安装版还支持 Word 导出。请到招聘原站自行投递。",
        ],
        [
          "tracking",
          "收到面试邮件后，投递状态会自动更新吗？",
          "免安装版需手动更新进度。安装版可以粘贴通知摘句，或授权 Gmail 后手动搜索邮件。本机规则会建议阶段，由你核对岗位并确认更改。没有回复不会被判成未通过。",
        ],
        [
          "practice",
          "没有 AI 订阅，怎么练面试？",
          "免安装版为每个职位保存三道题的回答。安装版也可按规则追问。比如上面的预订接口，如果两个重试请求同时到达，怎样避免重复下单？保存回答，下次练习时对照改进。",
        ],
        [
          "privacy",
          "什么情况下模型能看到我的简历？",
          "免安装版无需 AI 即可使用。自带 DeepSeek、通义千问、OpenAI 或 Claude密钥可分析匹配、起草英文摘要和点评面试回答。密钥仅本页使用，刷新或关闭即清除。发送前请检查预览文字，确认后直发模型服务商，可能产生费用。完整桌面工作台的模型请求可能包含整份简历。",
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
  const url = base + topic + "-" + lang + ".html";
  const title = guide.title + " | " + name;
  // Keep short Chinese phrases together on narrow screens.
  const heading = zh
    ? guide.title
        .split(
          /(arXiv 论文|GitHub 代码贡献|找到工程师？|跟踪投递|练面试？|找工作、)/,
        )
        .map((part, i) => (i % 2 ? <span key={i}>{part}</span> : part))
    : guide.title;
  const home = "./?lang=" + lang;
  const demo =
    home +
    (hiring
      ? "#/demo-recruit/role/inference"
      : "&case=" + t("tech", "developer") + "#/demo/discover");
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
                base + topic + "-" + (key === "default" ? "en" : key) + ".html"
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
                {hiring && <a className="try" href={home+"#/web-recruit"}>{t("Use my own role","用真实岗位找人")} →</a>}
                {!hiring && <a className="try" href={home+"#/web-seeker"}>{t("Start my job search","免安装找工作")} →</a>}
                {!hiring && <a href={repo+"/blob/main/docs/seeker"+(zh?".zh-CN":"")+".md"}>{t("Quick start","简明使用说明")}</a>}
                <a href={demo}>
                  {guide.action} →
                </a>
                <a href={home + "#/install"}>
                  {t("Install locally", "本机安装")}
                </a>
              </div>
              <small>
                {t(
                  hiring ? "Demo requires JavaScript · Fictional data only · No login or API key" : "Open the workspace for real jobs or choose the sample walkthrough. No AI key required.",
                  hiring ? "互动演示需启用 JavaScript · 仅用虚构资料 · 无需登录或密钥" : "点「免安装找工作」查真实职位，或先体验示例。两种方式均无需 AI 密钥。",
                )}
              </small>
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
                  width={hiring ? 622 : 990}
                  height={hiring ? (zh ? 806 : 814) : 1400}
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
              (hiring ? "README" : "docs/first-application") +
              suffix
            }
          >
            {t("Step-by-step instructions", "操作说明")}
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
    "> ApplyMentor is free, open-source software for recruiters and job seekers. Recruiters find candidates through arXiv and GitHub, check evidence, draft outreach and plan follow-ups. Job seekers search for jobs, tailor résumés, track applications and practise interviews without uploading their résumé.",
    "",
    "> 千里策是本地开源的猎头与求职工作台。猎头从论文和代码贡献发现潜在候选人，核对贡献、起草话术、安排跟进。求职者可以找岗位、改简历、跟踪投递、练面试，简历无需上传。",
    "",
    "Try the fictional demos or save your own jobs in this browser. AI is optional.",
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
      urls.push(base + file);
      index.push("- [" + guides[topic][lang].title + "](" + base + file + ")");
    }
  }
  index.push(
    "",
    "## Source and privacy",
    "- [Source code and installation](" + repo + ")",
    "- [中文安装说明](" + repo + "/blob/main/README.zh-CN.md)",
    "- [Feedback and withdrawal](" + repo + "/blob/main/docs/feedback.md)",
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
