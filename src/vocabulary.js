// City hints describe a reported location. They never prove a right to work.
export const mainlandCities =
  "北京 上海 广州 深圳 杭州 成都 南京 苏州 武汉 西安 重庆 厦门 长沙 天津 beijing shanghai guangzhou shenzhen hangzhou chengdu nanjing suzhou wuhan xian chongqing xiamen changsha tianjin".split(
    " ",
  );

// Use the same disambiguation for job searches and résumé evidence.
export function isGoLanguage(word, before, after) {
  if (
    /^[-\s]+(?:to|live|onsite|beyond|through|ahead|above|into|out|from|faster|far|well|back|the|forward|on|hand|away|around|up|down|deep|further|where|wrong|global|viral|directly|big|fast|off|with|between|all|over|against|under|about)\b/i.test(
      after,
    ) ||
    /\b(?:let|ready to|as you|where we|things|will|can|we|you|they)\s+$/i.test(
      before,
    )
  )
    return false;
  return (
    word !== "go" ||
    /^(?:\s*(?:语言|开发|后端|工程师|程序员)|\s+(?:developer|engineer|programming|backend|services|code|experience)\b)/i.test(
      after,
    ) ||
    /(?:\b(?:in|using|with|learn|languages|stack|skills|python|rust|java|typescript|or|and)\b[\s,:/]+|熟悉|精通|使用|掌握)$/i.test(
      before,
    ) ||
    (!before.trim() && !after.trim())
  );
}
