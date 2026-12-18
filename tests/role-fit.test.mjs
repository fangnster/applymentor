import { test } from "node:test";
import assert from "node:assert/strict";
import { reviewDuties } from "../src/roleFit.ts";

const compare = (jd, ...history) => reviewDuties(jd, history, (en) => en);
const delegated =
  "Approve loan applications independently within delegated authority.";
const trade = "Hands-on experience in fixed income trading and execution.";
const hy =
  "5-7 years of dedicated credit research experience in Asian High Yield / Stressed Debt.";
const bonds = "Conduct fixed income research on corporate issuers.";
const offshore = "Experience covering offshore credit is highly desirable.";

test("loan approval requires authority over loans, not supporting an investment", () => {
  const result = compare(
    delegated,
    "撰写信托投资建议，提供审批支持。",
    "独立审批基金投资。",
    "参与企业贷款材料准备。",
  );
  assert.equal(result.level, "weak");
  assert.equal(result.items[0].status, "related");
  assert.equal(result.items[0].requirement, delegated);
  assert.equal(
    compare(delegated, "在授权范围内独立审批企业贷款。").items[0].status,
    "direct",
  );
  assert.equal(
    compare("维护交易对手名单", "独立审批企业贷款。").items.some((i) =>
      i.name.includes("Delegated"),
    ),
    false,
  );
  assert.equal(
    compare("Maintain approved counterparty lists.", "独立审批企业贷款。")
      .level,
    "weak",
  );
});
test("do not mistake exchange research or simulated trades for execution", () => {
  for (const s of [
    "负责交易所债券覆盖并完成交易所报告。",
    "研究债券交易执行，未负责下单。",
    "模拟执行债券交易。",
    "Supported the team as it executed bond trades.",
  ]) {
    assert.notEqual(compare(trade, s).level, "aligned");
  }
  assert.equal(
    compare(trade, "Executed fixed income trades across two portfolios.").level,
    "aligned",
  );
  assert.equal(compare(trade, "负责执行债券交易及下单。").level, "aligned");
});
test("do not splice different mandates, negations, or plans into Asian HY credentials", () => {
  const x = compare(
    hy,
    "长期研究境内高收益债。",
    "亚洲股票研究。",
    "没有亚洲高收益债研究经验。",
    "计划开展亚洲高收益债研究。",
  );
  assert.equal(x.items[0].status, "related");
  assert.equal(compare(hy, "覆盖亚洲投资级债和境内高收益债。").level, "weak");
  assert.equal(compare(hy, "研究亚洲高收益债发行人。").level, "aligned");
  assert.equal(compare(hy, "Covered Asian high-yield bonds.").level, "aligned");
});
test("optional offshore coverage does not veto relevant domestic research", () => {
  const x = compare(bonds + " " + offshore, "负责境内信用债研究。");
  assert.equal(x.level, "aligned");
  assert.equal(x.items.find((i) => i.optional).status, "related");
  assert.equal(
    compare("Offshore credit experience required.", "负责境内信用债研究。")
      .level,
    "weak",
  );
  assert.equal(
    compare("Offshore credit experience required.", "独立分析境外美元债券。")
      .level,
    "aligned",
  );
  assert.equal(
    compare("Offshore credit experience not required.", "负责境内信用债研究。")
      .level,
    "unknown",
  );
});
test("counterparty rating is not evidence of OTC experience", () => {
  const x = compare(
    "Assess counterparty risk. Review OTC derivatives agreements.",
    "负责交易对手信用评级。",
  );
  assert.equal(x.level, "check");
  assert.equal(x.items[0].status, "related");
  assert.equal(
    compare(
      "Review OTC derivatives agreements.",
      "监控场外衍生品交易对手风险敞口。",
    ).level,
    "aligned",
  );
});
test("data roles distinguish reporting, experimentation and production pipelines", () => {
  const x = compare(
    "Build dashboards. Design experiments. Build ETL data pipelines.",
    "搭建销售看板，使用SQL分析数据。",
  );
  assert.equal(x.level, "check");
  assert.deepEqual(
    x.items.filter((i) => i.status === "direct").map((i) => i.name),
    ["Dashboard development"],
  );
  assert.equal(
    compare("招聘数据分析师，福利优厚。", "有数据分析经验。").level,
    "unknown",
  );
});
test("do not treat a skills list or job title as a completed responsibility", () => {
  assert.equal(compare(hy, "技能：亚洲高收益债研究、财务分析").level, "weak");
  assert.equal(compare(bonds, "Fixed Income Research Analyst").level, "weak");
  assert.equal(
    compare(bonds, "Conducted credit research on corporate bonds.").level,
    "aligned",
  );
  assert.equal(
    compare("独立审批投资计划", "负责贷款授信研究。").level,
    "unknown",
  );
});
