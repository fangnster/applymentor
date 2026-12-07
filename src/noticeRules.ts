// Only explicit signals qualify. Never infer acceptance, withdrawal or a sent résumé.
const patterns = [
  [
    "Rejected",
    /未能?通过|不予通过|未入选|不予录用|暂不考虑|不再推进|无法进入下一轮|not (?:be )?(?:moving forward|proceeding|selected|successful)|decided (?:not to proceed|to pursue other)|unable to offer|will not (?:be )?(?:proceed|move forward|continuing)/i,
  ],
  [
    "Offer",
    /正式 offer|录用通知|聘用通知|正式录用|录用函|offer letter|formal job offer|pleased to offer you/i,
  ],
  [
    "Assessment",
    /笔试邀请|在线测评|请.{0,8}完成.{0,8}(?:笔试|测评)|assessment invitation|invited to (?:an? )?assessment|take.home assignment/i,
  ],
  [
    "Screen",
    /初筛邀请|电话初筛|phone screen invitation|recruiter screening call/i,
  ],
  [
    "Interview",
    /面试邀请|面试通知|面试安排|邀.{0,10}面试|interview (?:invitation|confirmation|scheduled|request)|(?:schedule|invite you (?:to|for)|invitation to).{0,24}interview/i,
  ],
  [
    "Receipt",
    /收到.{0,12}(?:投递|申请|简历)|投递成功|application received|received your application|thank you for applying/i,
  ],
] as const;
export function mailSignal(text: string) {
  const line = text.normalize("NFKC").trim();
  if (
    !line ||
    /^(re|fw|fwd|回复|转发)\s*:|未获|未被|不予发放|不能|不会发|未发|没有收到|暂缓|失效|拒绝录用|未录用|未正式|未安排|非正式|取消|撤销|撤回|延期|改期|模拟|模板|尚未|并非|未收到|是否|如果|提醒您投递|[?？]|not (?:a |an )?(?:formal |invited|offering|sending|scheduled)|declined|expired|cancel|reschedul|withdraw|rescinded|mock interview|sample offer|no offer|not an offer|\bif\b/i.test(
      line,
    )
  )
    return null;
  const hits = patterns.flatMap(([status, re]) => {
    const match = line.match(re);
    return match ? [{ status, phrase: match[0] }] : [];
  });
  return hits.length === 1 ? hits[0] : null;
}
export function canSuggest(current: string, target: string) {
  const order = [
    "New",
    "Saved",
    "Preparing",
    "Review",
    "Uncertain",
    "Applied",
    "Screen",
    "Assessment",
    "Interview",
    "Offer",
  ];
  return (
    order.includes(current) &&
    current !== "Offer" &&
    (target === "Rejected" || order.indexOf(target) > order.indexOf(current))
  );
}
