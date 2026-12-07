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
const fields = {
  data: /数据分析|商业分析|商业智能|分析工程师|数据科学|\b(?:analytics analyst|data analyst|data analytics|analytics engineer|business intelligence|bi analyst|product analyst|data scientist|product analytics|power bi|tableau|looker)\b/i,
  apps: /人工智能应用|AI\s*(?:应用|智能体|产品)|智能体开发|大模型应用|检索增强|向量检索|\b(?:applied ai|ai application[s]?|ai product|ai agents?|agent infrastructure|agentic|llm applications?|rag|retrieval[ -]augmented|langchain|llamaindex|prompt engineer(?:ing)?|tool calling|function calling)\b/i,
  core: /预训练|微调|推理(?:加速|优化|引擎|平台|部署)|分布式训练|算子优化|模型训练|AI底层|大模型底层|机器学习平台|\b(?:pre[ -]?training|post[ -]?training|fine[ -]?tuning|distributed training|model training|inference|gpu kernels?|cuda|triton|vllm|tensorrt|ai infrastructure|machine learning infrastructure|ml infrastructure|mlops|rlhf|model serving|training infrastructure)\b/i,
};
export function trackMatch(track, j) {
  if (!Object.hasOwn(fields, track)) return "";
  const re = fields[track];

  const title = String(j.title || "").normalize("NFKC");
  const direct = title.match(re)?.[0];
  if (direct) return direct;
  // A company description often advertises the same AI product on every vacancy.
  const eligible =
    track === "data"
      ? /分析|数据|商业智能|\b(analytics|analyst|scientist|data|bi)\b/i
      : /开发|工程|算法|研究|架构|科学家|技术|产品经理|\b(engineer(?:ing)?|developer|research(?:er)?|scientist|architect|technical|product manager|swe|ml|ai)\b/i;
  if (
    !eligible.test(title) ||
    /销售|招聘专员|\b(sales|recruiting|recruiter|account executive|marketing|data cent(?:er|re))\b/i.test(
      title,
    )
  )
    return "";
  const body = String(j.jd || "").normalize("NFKC");
  const escaped = String(j.company || "").replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&",
  );
  const clean = escaped ? body.replace(new RegExp(escaped, "gi"), " ") : body;
  return clean.match(re)?.[0] || "";
}
