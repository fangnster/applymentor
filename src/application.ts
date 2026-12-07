// Read only explicitly labelled lines. Ambiguous fields stay empty for review.
export function postingFields(text: string) {
  const labels = {
    title:
      /^(?:职位名称|岗位名称|招聘岗位|招聘职位|应聘岗位|岗位|职位|job title|position|role)$/i,
    company: /^(?:招聘公司|公司名称|企业名称|公司|用人单位|company|employer)$/i,
    location:
      /^(?:工作地点|工作城市|工作地址|办公地点|地点|城市|location|city)$/i,
    url: /^(?:职位链接|原文链接|投递链接|链接|url|link|job url)$/i,
  };
  const values = new Map<string, Set<string>>();
  for (const line of text.split(/\r?\n/)) {
    const m = line
      .trim()
      .match(/^(?:【([^】]+)】\s*[:：]?|([^:：]{1,24})[:：])\s*(.+)$/);
    if (!m) continue;
    const key = Object.keys(labels).find((k) =>
      labels[k].test((m[1] || m[2]).trim()),
    );
    const value = m[3].trim();
    if (!key || !value || value.length > (key === "url" ? 2048 : 160)) continue;
    if (key === "url") {
      try {
        const u = new URL(value);
        if (
          !/^https?:\/\//i.test(value) ||
          u.username ||
          u.password ||
          /\s/.test(value)
        )
          continue;
      } catch {
        continue;
      }
    }
    if (!values.has(key)) values.set(key, new Set());
    values.get(key)!.add(value);
  }
  return Object.fromEntries(
    [...values].filter(([, v]) => v.size === 1).map(([k, v]) => [k, [...v][0]]),
  );
}

export function draftWarnings(
  text: string,
  t: (en: string, zh: string) => string,
) {
  const notes: string[] = [];
  if (
    /待填写|待补充|请替换|示例大学|虚构|example\.(invalid|org|com)|\b(?:TODO|TBD|fictional)\b|\{\{.+?\}\}|\[(?:姓名|公司|日期|数字|name|company|date)\]/i.test(
      text,
    )
  )
    notes.push(
      t(
        "Replace example details and unfinished placeholders before sending.",
        "仍有示例或待填内容。请检查姓名、公司、数字和示例邮箱。",
      ),
    );
  if (!/[^\s@]+@[^\s@]+\.[^\s@]+|(?:\d[ ()-]*){10}/.test(text))
    notes.push(
      t(
        "No obvious email or phone number. Check how the recruiter can reach you.",
        "没有识别到邮箱或电话，请确认招聘方能联系到你。",
      ),
    );
  if (!/(?:19|20)\d{2}/.test(text))
    notes.push(
      t(
        "No year found. Add dates to relevant work, study or projects.",
        "没有看到年份。请补充工作、实习、在校或项目时间。",
      ),
    );
  if (/身份证|户口号码|银行卡|婚育情况|(?<!\d)\d{17}[\dXx](?!\d)/.test(text))
    notes.push(
      t(
        "Review sensitive personal information and remove anything unnecessary.",
        "可能含身份证号等敏感信息，请删除求职不需要的内容。",
      ),
    );
  return notes;
}

export function answerProbe(
  answer: string,
  t: (en: string, zh: string) => string,
) {
  if (
    /我们|团队|\bwe\b|our team/i.test(answer) &&
    !/(?:^|[^我])我(?!们)|\bI\b/i.test(answer)
  )
    return t(
      "You described the team’s work. Which decision did you personally own, and what did someone else do?",
      "你提到了团队。哪一步是你独立判断或推动的？同事又负责哪一部分？",
    );
  if (/\d\s*[%％]|百分点|翻倍|\bpercent\b/i.test(answer))
    return t(
      "What was the denominator, what periods did you compare, and what else could explain the change?",
      "这个数字的分母是什么？对比的是哪两个时间段？还有什么因素可能影响结果？",
    );
  if (/节省|缩短|提效|saved time|hours? to|faster/i.test(answer))
    return t(
      "How did you measure time before and after the change? Did speed come at a cost?",
      "前后两次耗时是怎么测的？提速后有没有增加出错或返工的风险？",
    );
  return "";
}

export function decisions(t: (en: string, zh: string) => string) {
  return {
    apply: t("Worth applying", "值得投"),
    verify: t("Check first", "先核实"),
    pass: t("Pass for now", "暂不投"),
  };
}
export const attempts = (j: any) =>
  j.practiceCount ?? (j.practice?.previous ? 1 : 0);
export function inGroup(j: any, group: string) {
  switch (group) {
    case "decided":
      return !!j.decision;
    case "undecided":
      return !j.decision;
    case "sent":
      return !!j.submitted;
    case "interviews":
      return j.status === "Interview" || !!j.interviews?.length || !!j.when;
    case "notes":
      return !!(j.fieldNote || j.noteTopic || j.noteTrack || j.noteBasis);
    case "held":
      return !!j.safetyHold;
    case "practiced":
      return attempts(j) > 0;
    default:
      return !group || j.decision === group;
  }
}
export function progressCounts(jobs: any[]) {
  const count = (group: string) => jobs.filter((j) => inGroup(j, group)).length;
  return {
    decided: count("decided"),
    apply: count("apply"),
    sent: count("sent"),
    interviews: count("interviews"),
    rounds: jobs.reduce((total, j) => total + attempts(j), 0),
  };
}
