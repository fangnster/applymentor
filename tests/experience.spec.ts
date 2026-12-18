import { test, expect } from "@playwright/test";

test("one local example updates saved and pasted roles without rewriting the résumé", async ({
  page: p,
}) => {
  const requests: string[] = [];
  p.on("request", (r) => {
    if (r.method() !== "GET" || r.url().startsWith("https://"))
      requests.push(r.url());
  });
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  const key = "applymentor.web.jobseeker.v1";
  const read = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
  const master =
    "负责境内信用债研究，跟踪发行人偿债能力。\n研究计划\n拟开展离岸信用研究。";
  const note = "负责境外中资美元债券研究，跟踪发行人流动性风险。";
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("./?lang=zh#/web-seeker");
  await button("简历与数据").click();
  await p.getByLabel("简历底稿", { exact: true }).fill(master);
  await button("保存底稿").click();
  const posting = async (title: string) => {
    await button("找工作").click();
    await button("粘贴职位").click();
    await p
      .getByLabel("岗位描述")
      .fill(
        title +
          "\nExample Investment Limited\nHong Kong\nConduct fixed income research. Offshore credit research is required.",
      );
    await p.getByLabel("职位名称", { exact: true }).fill(title);
    await p
      .getByLabel("公司", { exact: true })
      .fill("Example Investment Limited");
  };
  await posting("Bond analyst");
  await button("收藏并准备").click();
  await button("修改简历").click();
  await p.getByLabel("编辑正文").fill("Existing draft");
  await posting("Credit analyst");
  const fit = p.getByLabel("投递建议");
  const duty = fit.locator(".ws-duty").filter({ hasText: "离岸或外币债研究" });
  await duty.locator("summary").click();
  await duty.getByRole("button", { name: "补充经历" }).click();
  const field = duty.getByRole("textbox");
  await field.fill("计划开展境外美元债研究。");
  await expect(button("保存并更新匹配")).toBeDisabled();
  await field.fill(note);
  await expect(duty).toContainText("保存后 · 离岸或外币债研究 · 有直接依据");
  expect((await read()).experience).toBeUndefined();
  await button("保存并更新匹配").click();
  await expect(duty).toContainText("补充经历原文");
  await expect(fit).not.toContainText("仍未找到依据 · 离岸");
  expect((await read()).jobs).toHaveLength(1);
  await button("收藏并准备").click();
  await p.reload();
  const saved = p.locator("nav button").filter({ hasText: "我的职位" });
  await saved.click();
  await expect(p.locator(".ws-match-count")).toHaveText([/2\/2/, /2\/2/]);
  await p.locator(".ws-saved").first().click();
  await fit.getByText("查看、修改或删除").click();
  await button("修改").click();
  await fit.getByRole("textbox").fill("负责境内信用债研究以及违约风险预警。");
  await button("保存并更新匹配").click();
  await expect(duty.locator("summary")).toContainText("仅有相关经验");
  await saved.click();
  await expect(p.locator(".ws-match-count")).toHaveText([/1\/2/, /1\/2/]);
  await button("简历与数据").click();
  await p.getByText("查看、修改或删除").click();
  p.once("dialog", (d) => d.accept());
  await button("删除").click();
  await expect(p.getByText("我的补充经历 · 0")).toBeVisible();
  const last = await read();
  expect(last.experience).toEqual([]);
  expect(last.resume).toBe(master);
  expect(last.jobs[1].cv).toBe("Existing draft");
  expect(requests).toEqual([]);
});

test("backup restores the notes but a job merge never mixes two profiles", async ({
  page: p,
}) => {
  const key = "applymentor.web.jobseeker.v1";
  const read = () =>
    p.evaluate((k) => JSON.parse(localStorage.getItem(k)!), key);
  const note = "我研究过中资美元债，开展评级工作。";
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  await p.goto("./?lang=zh#/web-seeker");
  await button("简历与数据").click();
  await button("补充经历").click();
  await p.getByLabel("补充一段真实经历").fill(note);
  await button("保存并更新匹配").click();
  await p.getByText(/备份、恢复与清除/).click();
  p.on("dialog", (d) => d.accept());
  const upload = (data: unknown, field = "恢复备份") =>
    p
      .getByLabel(field)
      .setInputFiles({
        name: "notes.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({ workspace: "applymentor.seeker.v1", data }),
        ),
      });
  const original = await read();
  expect(original.experience).toEqual([note]);
  await upload(
    { resume: "Other user", jobs: [], experience: ["Another experience"] },
    "合并导入新职位",
  );
  await expect(p.locator(".ws-flash")).toContainText("没有新增");
  expect(await read()).toEqual(original);
  await upload({ ...original, experience: [42] });
  await expect(p.getByText(/求职备份无效/)).toBeVisible();
  expect(await read()).toEqual(original);
  await upload({ resume: "Legacy résumé", jobs: [] });
  await expect(p.getByText("我的补充经历 · 0")).toBeVisible();
  await upload(original);
  await expect(p.getByText("我的补充经历 · 1")).toBeVisible();
  expect(await read()).toEqual(original);
});
