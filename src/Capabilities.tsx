import React from "react";

export function Capabilities({ t, compact = false }) {
  const rows = [
    [
      t("Recruit for a technical role", "技术岗位寻访"),
      t(
        "Record the brief, find paper authors and merged contributors, keep sources, draft locally and record candidate consent and follow-up.",
        "登记委托条件，查论文作者和已合并贡献，保留出处，本机拟稿并登记披露范围和跟进。",
      ),
      t(
        "Expand bilingual search terms, draft an opener or prepare private first-call questions from a selected excerpt.",
        "扩展中英文检索词，用选定摘录拟开场白或生成内部首通电话提纲。",
      ),
    ],
    [
      t("Find roles", "找职位"),
      t(
        "Paste a posting or search supported boards. Compare requirements, evidence and restrictions locally.",
        "粘贴国内职位或搜索支持的公开招聘板，在本机对照要求、经历和限制。",
      ),
      t(
        "Ask for a deeper fit review and questions for the recruiter. Review up to five roles per batch.",
        "分析匹配理由、风险和需要向招聘方确认的问题。一次最多审核五个职位。",
      ),
    ],
    [
      t("Prepare an application", "准备投递"),
      t(
        "Import a résumé locally, choose examples, edit drafts, check omissions and export PDF or Word.",
        "本机导入简历，挑选经历，编辑简历、求职信和申请短答，检查遗漏，导出 PDF 或 Word。",
      ),
      t(
        "Extract candidate facts for review and tailor wording to a posting.",
        "从简历中提取待核实的经历，按岗位改写材料。事实和数字由你确认。",
      ),
    ],
    [
      t("Track progress", "跟踪进度"),
      t(
        "Submit on the employer’s site yourself. Record the version sent, status, interview time and next step.",
        "在招聘网站自行确认提交，回来记录投递版本、进度、面试时间和下一步。",
      ),
      t(
        "Draft a reply or follow-up from context you review. You decide whether to send.",
        "根据你核对过的上下文起草回复或跟进邮件，是否发送由你决定。",
      ),
    ],
    [
      t("Mailbox and outcomes", "邮箱与结果"),
      t(
        "Paste a short notice from any channel or manually search authorized Gmail and link a header. Local rules suggest stages. Check the role and confirm. Record receipt versions, times, acceptance or withdrawal yourself. No reply is not a rejection.",
        "粘贴任意渠道的通知摘句，或授权 Gmail 后主动搜索、关联邮件。规则识别初筛、笔试、面试、录用、未通过，你核实后改阶段。自行核对投递版本、填写时间、确认接受或撤回。没回复不算失败。",
      ),
      t(
        "No extra automation here. A key never enables mailbox polling, automatic stage changes or automatic acceptance.",
        "此项不需要模型。配置密钥也不会后台读信、自动按邮件改阶段或替你接受录用。",
      ),
    ],
    [
      t("Experiences & feedback", "经验与反馈"),
      t(
        "Load public stories on request, react or reply on GitHub and turn a tip into a task in Growth.",
        "主动加载公开经验，在 GitHub 点赞或追问，到「成长」把方法保存为练习任务。",
      ),
      t(
        "No model needed. Stories do not train a model or change your ranking.",
        "无需模型。投稿不会自动训练模型或改变匹配排序。",
      ),
    ],
    [
      t("Practice", "面试陪练"),
      t(
        "Practice with the saved role and résumé. Answer rule-based follow-ups, self-review and compare attempts.",
        "按岗位和投递版本练习，回答规则生成的追问，自评并对照上次回答。",
      ),
      t(
        "Get feedback on a specific answer, a suggested revision and a follow-up question.",
        "针对具体回答获取点评、改进建议和进一步追问。",
      ),
    ],
  ];
  const body = (
    <>
      <p>
        {t(
          "Start without a key. No résumé upload to ApplyMentor is required. Live job searches contact the selected sites. Mail, calendar and assisted filling have separate permissions.",
          "可以先不配密钥。简历在自己的电脑上导入和保存，无需上传给我们。在线找职位会访问所选招聘网站。邮箱、日历和辅助填表需另行配置。",
        )}
      </p>
      <p>
        <b>
          {t(
            "Everyday tracking uses 0 AI tokens, even with a key.",
            "从找职位到记录结果，基础流程全程可以用 0 个 AI token，即使已配置密钥。",
          )}
        </b>{" "}
        {t(
          "Save the version actually sent to mark Applied. Saving a local interview advances earlier stages. Check other changes yourself. Gmail authorization is separate from AI. A model test, an approved request or each job in an approved batch can incur usage.",
          "登记实际投递版本会转为已申请，保存本机面试安排会把较早阶段推进到面试。其余进展请自行核实。邮箱授权和 AI 密钥相互独立。测试模型、确认调用、执行已批准的批量任务才可能产生模型用量。",
        )}
      </p>
      <table className="capabilities">
        <thead>
          <tr>
            <th>{t("Task", "环节")}</th>
            <th>{t("Without a model", "不接模型 · 免费基础功能")}</th>
            <th>{t("With your model", "接入自己的模型后增加")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, a, b]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>
                <strong>{t("Without a model", "基础功能")}</strong>
                {a}
              </td>
              <td>
                <strong>{t("With your model", "接入模型后")}</strong>
                {b}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>{t("Keys, usage and privacy", "密钥、用量和隐私")}</h3>
      <p>
        {t(
          "In the local workspace, open AI & budget. Enter an OpenAI-compatible endpoint, model ID and API key if required. A compatible local model can run without a key. An API key authorizes access. Tokens measure input and output.",
          "在本机「模型与预算」填写兼容 OpenAI 的接口地址、模型名称和服务商要求的 API 密钥。兼容的本地模型也可以免密钥。API 密钥用于授权，token 是计算输入和输出用量的单位。",
        )}
      </p>
      <p>
        {t(
          "Saving settings sends no résumé. Review and redact text before approving a request. A remote provider receives the approved text, which can include your full résumé. Testing and model calls can cost money. Set daily or monthly limits locally and at the provider. Batches require a limit. Provider invoices are authoritative.",
          "保存设置不会发送简历。调用远程模型时，服务商会收到你确认发送的内容，可能包含整份简历。请先预览并删去敏感信息。测试连接也可能收费。可设每日或每月 token 和费用限额，批量任务必须先设限额。建议同时设置服务商限额，实际费用以其账单为准。",
        )}
      </p>
    </>
  );
  return compact ? (
    <details className="cap-guide">
      <summary>
        {t(
          "What works without an API key?",
          "不配密钥能做什么？接入 AI 后有什么不同？",
        )}
      </summary>
      {body}
    </details>
  ) : (
    <section className="reading" id="capabilities">
      <h2>{t("Do I need an AI key?", "需要自己买 AI 服务吗？")}</h2>
      {body}
    </section>
  );
}
