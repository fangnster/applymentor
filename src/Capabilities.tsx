import React from "react";

export function Capabilities({ t, compact = false }) {
  const rows = [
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
          "Start without a key. No résumé upload to ApplyTrellis is required. Live job searches contact the selected sites. Mail, calendar and assisted filling have separate permissions.",
          "可以先不配密钥。简历在自己的电脑上导入和保存，无需上传给我们。在线找职位会访问所选招聘网站。邮箱、日历和辅助填表需另行配置。",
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
