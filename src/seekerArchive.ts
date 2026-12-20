import { type Listing, type Topic, searchTerm, origin } from "./webJobs";

export const checked = "2026-12-18";
const jd = "https://hk.jobsdb.com/job/",
  li = "https://hk.linkedin.com/jobs/view/";
function listing(
  title: string,
  company: string,
  url: string,
  topic: Topic,
  summary: string,
  english: string,
): Listing {
  return {
    title,
    company,
    url: url.startsWith(jd) ? url + "?origin=cardTitle&type=standard" : url,
    topic,
    summary,
    english,
    city: "Hong Kong",
  };
}
export const listings = [
  listing(
    "Credit/Fixed Income Analyst (Asset Management)",
    "Sunshine Asset Management (HK) Limited",
    jd + "96395001",
    "bonds",
    "固收信用研究、交易对手与发行人名单、评级体系维护。要求相关硕士、3–5 年信用分析经验。关注离岸信用、普通话和英语。",
    "Fixed income research, counterparty and issuer lists, rating systems. Relevant master's and 3–5 years of credit analysis. Check offshore coverage, Mandarin and English.",
  ),
  listing(
    "Credit Analyst – Asian High Yield",
    "CTF Life",
    li + "credit-analyst-asian-high-yield-at-ctf-life-4465005122",
    "bonds",
    "保险投资方向。亚洲高收益债、困境债务、现金流压力测试及违约回收。要求 5–7 年相关专项研究经验、英语及普通话。",
    "Insurance investing. Asian high yield and stressed debt, cash flow stress testing and recovery. Check 5–7 years of specialist experience, English and Mandarin.",
  ),
  listing(
    "Credit Analyst (Institutional Credit)",
    "Industrial and Commercial Bank of China (Asia) Limited",
    jd + "96061831",
    "institutions",
    "金融机构和交易对手信用风险、场外交易及债务工具分析。至少 5 年相关信用风险管理经验。",
    "Financial institutions and counterparty risk, OTC and debt instruments. At least 5 years in credit risk management.",
  ),
  listing(
    "Associate / Analyst, Credit Research – Bonds / Fixed Income",
    "DBS Bank (Hong Kong) Limited",
    jd + "96258397",
    "bonds",
    "亚洲美元及新元债发行人研究、财务模型和专题报告。关注 2–5 年固收或股票研究经验、Excel 和 Bloomberg。",
    "Asian USD and SGD issuers, financial models and thematic reports. Check 2–5 years of fixed income or equity research, Excel and Bloomberg.",
  ),
  listing(
    "Credit Analyst 信用分析师",
    "SDIC Securities International Financial Holdings Limited",
    jd + "96452949",
    "bonds",
    "中环。信用债发行人、国别风险与投资建议。2–5 年宏观或信用分析经验，中英文写作，香港永久居民或持有效非旅游签证。",
    "Central. Bond issuers, country risk and investment recommendations. 2–5 years in macro or credit, Chinese and English writing, HK permanent resident or valid non-tourist visa.",
  ),
  listing(
    "Public Credits Investment Analyst",
    "Lote and Partners",
    li + "public-credits-investment-analyst-at-lote-and-partners-4494320327",
    "bonds",
    "债券条款、偿付顺位与金融机构资本工具。关注 2–4 年投行建模、普通话与英语。",
    "Bond terms, ranking and financial institution capital instruments. Check 2–4 years in investment banking, financial modelling, Mandarin and English.",
  ),
  listing(
    "Credit Analyst Associate, Corporate Banking",
    "ALL-STAR AGENCY",
    li +
      "credit-analyst-associate-corporate-banking-at-all-star-agency-4499497770",
    "loans",
    "企业银行授信分析、贷前尽调与定期审查。关注 4 年公司银行信用分析经验，以及英语、粤语和普通话。",
    "Corporate lending, due diligence and periodic reviews. Check 4 years in corporate banking credit analysis, English, Cantonese and Mandarin.",
  ),
  listing(
    "AVP/VP, Credit Analyst, Blue-Chips Conglomerates",
    "Robert Half Hong Kong Limited",
    jd + "96355777",
    "loans",
    "大型企业信贷审批材料、跨境融资与贷后监控。关注 4–8 年公司银行经验和复杂集团分析。",
    "Corporate credit proposals, cross-border financing and monitoring. Check 4–8 years of corporate banking and conglomerate analysis.",
  ),
];
const names: Partial<Record<Topic, string>> = {
  bonds:
    "信用分析师 信用分析 信用研究 信用債 债券 债券研究 固定收益 固收 信用債券 信用分析師 credit analyst fixed income research credit research bond bonds",
  institutions:
    "信用分析师 信用分析師 金融机构 金融機構 交易对手 交易對手 信用风险 信用風險 credit analyst institutional credit counterparty",
  loans:
    "信用分析师 信用分析師 信贷 信貸 授信 银行 銀行 信用风险 credit analyst corporate banking loan",
  other: "",
};
export function searchListings(
  query: string,
  location: string,
  site: string,
  topic: string,
) {
  const city = location.trim().toLowerCase();
  const tokens = searchTerm(query).toLowerCase().split(/\s+/).filter(Boolean);
  return listings.filter((j) => {
    const hay = [
      j.company,
      j.title,
      j.summary,
      j.english,
      names[j.topic],
      j.city,
    ]
      .join(" ")
      .toLowerCase();
    return (
      (!site || site === origin(j.url)) &&
      (!topic || topic === j.topic) &&
      (!city ||
        ["hk", "香港", "hong kong sar"].includes(city) ||
        j.city.toLowerCase().includes(city)) &&
      tokens.every((term) => hay.includes(term))
    );
  });
}
