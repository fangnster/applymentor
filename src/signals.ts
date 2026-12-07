// Only finite categories can cross the public feedback boundary.
export const tracks = {
  general: ["General / other", "通用或其他"],
  software: ["Software engineering", "软件开发"],
  data: ["Data analytics", "数据分析"],
  apps: ["AI applications", "AI 应用"],
  core: ["Model training & infrastructure", "模型训练与底层"],
};
export const topics = {
  unclear: [
    "Unclear or possibly inactive opening",
    "怀疑没有实际招聘需求",
    "Ask whether the team has an approved opening and a target start date.",
    "问清是否有已批准的名额、预计何时到岗。",
  ],
  mismatch: [
    "Work differs from the posting",
    "实际工作与 JD 不符",
    "Ask what the first month’s deliverable is and who owns it.",
    "问清首月交付物、由谁验收。",
  ],
  location: [
    "Remote or eligibility changed",
    "远程或签约条件有变化",
    "Check eligible locations, employment arrangement and overlap hours in writing.",
    "书面确认签约地、用工方式和时区要求。",
  ],
  pay: [
    "Pay terms changed or unclear",
    "薪酬口径不一致",
    "Separate guaranteed pay, variable pay, currency and working hours.",
    "分别核对固定薪资、浮动部分、币种和工时。",
  ],
  exercise: [
    "Large unpaid assignment",
    "试做工作量过大",
    "Agree on a time limit, fictional data and who may use the work.",
    "先约定时长、虚构数据、成果用途和归属。",
  ],
  silence: [
    "No follow-up yet",
    "流程没下文",
    "Ask for a response date. Silence alone cannot establish a fake opening.",
    "问清反馈时间。没有回复本身不能证明是假岗位。",
  ],
  safety: [
    "Request felt unsafe",
    "遇到可疑要求",
    "Pause. Verify independently before sending money, data or code.",
    "暂停操作，独立核实。不要向对方转账或提供敏感资料。",
  ],
  useful: [
    "Clear and useful process",
    "流程清楚，值得借鉴",
    "Ask which step helped and whether it applies to another role.",
    "记录哪一步有用、适用条件是什么。",
  ],
  other: [
    "Something else",
    "其他感受",
    "Separate what you observed from what you inferred.",
    "把亲眼见到的事实和自己的推测分开。",
  ],
};
export const bases = {
  direct: ["I took part", "亲身参与"],
  listing: ["I only read the posting", "只看过 JD"],
  impression: ["My impression or uncertain", "个人感受或尚未核实"],
};
export const repo = "https://github.com/fangnster/applytrellis";
const own = (obj, key) => typeof key === "string" && Object.hasOwn(obj, key);
export function publicDraft(value: any, consent: boolean) {
  const { topic, track, basis } = value;
  if (!own(topics, topic) || !own(tracks, track) || !own(bases, basis))
    return null;
  const label = (a: string[]) => a[1] + " / " + a[0];
  return {
    title: "[Experience] [Pulse] " + label(topics[topic]),
    body: [
      label(tracks[track]),
      label(bases[basis]),
      label(topics[topic]),
      consent
        ? "允许将这三个标签用于公开汇总和汇总导出。I allow public counts and aggregate exports of these three tags."
        : "仅公开讨论，不参与统计。Discussion only. Exclude from counts.",
      consent
        ? "ApplyMentor-v1 " + track + " " + topic + " " + basis + " count-ok"
        : "",
      "可在此补充一句已脱敏的观察。请勿写姓名、雇主、联系方式、链接或原始对话。Optional redacted observation. Omit names, employers, contacts, links and private messages.",
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}
// Recompute from current open posts. Never export account identifiers or prose.
export function aggregate(items: any[], now = Date.now()) {
  const groups = new Map<string, Set<number>>();
  for (const x of items) {
    const age = now - Date.parse(x?.created_at);
    if (
      !(age >= 0 && age <= 90 * 86400000) ||
      x.state !== "open" ||
      x.pull_request ||
      x.user?.type !== "User" ||
      !Number.isSafeInteger(x.user.id) ||
      typeof x.body !== "string" ||
      !x.title?.startsWith("[Experience] [Pulse]")
    )
      continue;
    const lines = x.body
      .replace(/\r/g, "")
      .split("\n")
      .filter((v: string) => v.startsWith("ApplyMentor-v1 "));
    if (lines.length !== 1) continue;
    const m = lines[0].match(
      /^ApplyMentor-v1 ([a-z]+) ([a-z]+) ([a-z]+) count-ok$/,
    );
    if (!m) continue;
    const [, track, topic, basis] = m;
    const draft = publicDraft({ track, topic, basis }, true);
    if (
      !draft ||
      !x.body
        .replace(/\r/g, "")
        .startsWith(draft.body.split("count-ok")[0] + "count-ok")
    )
      continue;
    const key = [track, topic, basis].join(" ");
    if (!groups.has(key)) groups.set(key, new Set());
    groups.get(key)!.add(x.user.id);
  }
  return [...groups]
    .filter(([, ids]) => ids.size >= 3)
    .map(([key, ids]) => {
      const [track, topic, basis] = key.split(" ");
      return { track, topic, basis, accounts: ids.size };
    })
    .sort((a, b) => b.accounts - a.accounts);
}

export { trackMatch } from "./vocabulary.js";
export const warnings = {
  money: [
    "Payment, equipment purchase or training loan",
    "要求付款、购买设备或办理培训贷",
    "Do not pay, cash a check for equipment or take a loan to secure a job.",
    "不要为获得岗位转账、代兑支票、垫付设备费或办理贷款。",
  ],
  tasks: [
    "Paid tasks or deposits to unlock earnings",
    "刷单、垫资或充值解锁收益",
    "Stop the task. Do not deposit more to release a balance.",
    "停止任务，不要为提现继续充值或转账。",
  ],
  secret: [
    "Request for credentials or codes",
    "索取验证码或密钥",
    "Never share passwords, verification codes, API keys or wallet recovery phrases.",
    "不要发送密码、验证码、API 密钥、私钥或助记词。",
  ],
  identity: [
    "Request for sensitive documents",
    "索取证件或金融资料",
    "Verify the employer, timing and secure channel before providing any documents.",
    "先核实主体、用途、办理阶段和正式渠道，勿向陌生人发送证件或银行卡照片。",
  ],
  access: [
    "Remote access or screen sharing request",
    "要求远控或共享屏幕",
    "Decline remote control. Never open banking or credential apps while sharing.",
    "拒绝陌生人远控。共享时不要打开银行、密码或密钥页面。",
  ],
  code: [
    "Untrusted software or interview code",
    "要求运行外部程序或面试代码",
    "Inspect the source and dependencies first. Never run unknown code on a machine containing keys or signed-in accounts.",
    "先审查来源、代码和依赖。不要在有密钥或登录会话的电脑上运行陌生程序。",
  ],
  link: [
    "Check the destination",
    "核实链接去向",
    "This link uses an unusual address, a shortener or plain HTTP. Find the employer’s site independently.",
    "地址含短链接、特殊域名、非加密连接或异常格式。请独立查找官网，勿直接登录。",
  ],
  manual: [
    "You marked this for a safety check",
    "你已标记需要核实",
    "Pause contact until you verify the request independently.",
    "独立核实之前先暂停联系。",
  ],
};
const rules = [
  [
    "money",
    /(?:先交|缴纳|交纳|支付|缴付|预付|垫付|收取|转账|交付|交).{0,12}(?:押金|保证金|培训费|报名费|手续费|认证费|设备费|入职费|定金|服装费)|培训贷|贷款.{0,8}培训|先转账|先缴费|先付款|先打款|(?:\bpay\b|send|wire|transfer|deposit).{0,22}\b(?:fees?\b|deposit|money|funds|crypto|usdt|bitcoin|gift cards?)|(?:buy|purchase).{0,15}(?:equipment|gift cards?)|cash (?:a|this|the) check|upfront (?:payment|fee)/i,
  ],
  [
    "tasks",
    /刷单|垫资返|充值.{0,15}(?:提现|解锁|返现|返佣|任务)|先垫付|(?:deposit|pay|top up|crypto).{0,30}(?:unlock|withdraw|release earnings)|task commissions?/i,
  ],
  [
    "secret",
    /(?:发|发送|提供|告诉|索取|提交|转发|发来|交出|交给|share|send|provide|paste|give|forward).{0,28}(?:验证码|动态码|密码|私钥|助记词|密钥|verification code|one.time (?:code|password)|otp\b|password|seed phrase|private key|api key)|(?:验证码|助记词|私钥|密码|密钥).{0,10}(?:发我|发给|告诉|提供给)/i,
  ],
  [
    "identity",
    /(?:发送|上传|提供|提交|发来|send|upload|provide).{0,24}(?:身份证|护照|银行卡|银行账户|passport|national id|bank details|social security number)|(?:身份证|银行卡|护照).{0,15}(?:发给|发到|上传|照片|正反面)/i,
  ],
  [
    "access",
    /共享屏幕|屏幕共享|anydesk|teamviewer|向日葵远控|远程控制你的|(?:开启|打开|安装|接受|启用|允许|下载).{0,10}(?:远控|远程控制|屏幕共享|共享屏幕)|(?:install|allow|enable).{0,16}remote (?:access|control|desktop)|share your screen/i,
  ],
  [
    "code",
    /(?:运行|执行|安装|下载).{0,20}(?:附件|脚本|安装包|面试软件|测试程序|陌生仓库|\.exe|\.apk)|(?:run|install|execute|download).{0,30}(?:attached|attachment|script|\.exe|\.apk|interview software|take.home repo)|curl\s+[^|]{1,150}\|\s*(?:ba)?sh/i,
  ],
] as const;
export function destination(value: string) {
  try {
    return new URL(value).host;
  } catch {
    return "";
  }
}
function suspect(value: string) {
  try {
    const u = new URL(value);
    return (
      u.protocol !== "https:" ||
      !!u.username ||
      !!u.password ||
      /(^|\.)xn--|^\[|^\d+(?:\.\d+){3}$|(^|\.)(bit\.ly|tinyurl\.com|t\.cn|t\.co|shorturl\.at)$/i.test(
        u.hostname,
      )
    );
  } catch {
    return true;
  }
}
export function riskCodes(text: string, manual = false) {
  const parts = text
    .normalize("NFKC")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .split(
      /[,，。！？!;；\n]|\.(?=\s)|(?:但是|但|不过|然而|\bbut\b|\bhowever\b|\band then\b)/i,
    );
  const codes: string[] = manual ? ["manual"] : [];
  if ((text.match(/https?:\/\/[^\s<>"，。；！？]+/gi) || []).some(suspect))
    codes.push("link");
  for (const [key, re] of rules) {
    if (
      parts.some((line) => {
        const m = re.exec(line);
        if (!m) return false;
        const before = line.slice(Math.max(0, m.index - 95), m.index);
        return !/(?:不要|不会|无需|不必|严禁|切勿|从不|不得|不要求|请勿|不|never|do not|don't|will not|won't|no need to)\s*(?:向.{0,8}|要求.{0,6}|ask you to (?:[^,]{0,50} or )?|request that you )?$/i.test(
          before,
        );
      })
    )
      codes.push(key);
  }
  return codes;
}
export function jobRisks(j: any, extra = "") {
  return riskCodes(
    [j?.title, j?.jd, j?.url, extra].filter(Boolean).join("\n"),
    !!j?.safetyHold,
  );
}
