import { test, expect } from "@playwright/test";
const btn = (p, name) => p.getByRole("button", { name, exact: true });
async function shot(p, id) {
  const dir = process.env.APPLYMENTOR_SCREEN_DIR;
  if (dir) await p.screenshot({ path: dir + "/pro-" + id + ".png" });
}
test("one cancellable browser install and GitHub setup guide", async ({
  page: p,
}) => {
  await p.goto("/?lang=zh#/install");
  await expect(p.getByRole("button", { name: "一键安装到桌面" })).toBeVisible();
  await expect(
    p.locator(
      'a[href*="ApplyMentor.html"],a[href*="ApplyMentor-Recruiter.html"],a[href$=".zip"]',
    ),
  ).toHaveCount(0);
  await expect(p.locator('main a[href*="blob/main/README"]')).toBeVisible();
  await p.evaluate(() => {
    const e: any = new Event("beforeinstallprompt");
    e.prompt = () => Promise.resolve();
    e.userChoice = Promise.resolve({ outcome: "dismissed" });
    window.dispatchEvent(e);
  });
  await btn(p, "一键安装到桌面").click();
  await expect(p.getByText(/Chrome.*地址栏/)).toBeVisible();
  await shot(p, "install");
});
for (const mode of ["web", "legacy bookmark"]) {
  test(
    "role baseline, exact account dedup, shortlist comparison, due dates and saved edits " +
      mode,
    async ({ page: p }) => {
      const errors: string[] = [],
        sent: string[] = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("request", (r) => {
        if (r.url().startsWith("https:")) sent.push(r.url());
      });
      await p.route("https://api.github.com/**", (r) =>
        r.fulfill({
          json: {
            items: ["casey-qa", "alex-qa"].map((login, i) => ({
              title: i ? "Faster vLLM scheduling" : "Optimize ROCm for vLLM",
              body: "GPU inference",
              html_url: "https://github.com/example/qa/pull/" + (5 + i),
              user: { login, type: "User" },
              pull_request: { merged_at: "2026-01-04T16:00:00Z" },
            })),
          },
        }),
      );
      const url =
        mode === "web"
          ? "/?lang=zh#/web-recruit"
          : "/ApplyMentor-Recruiter.html?lang=zh";
      await p.goto(url);
      await p.getByRole("link", { name: "新建项目" }).click();
      await p.getByLabel("岗位名称").fill("推理优化工程师");
      await p.getByLabel("职位描述或核心要求").fill("vLLM ROCm 推理服务");
      await p.getByLabel("客户代号").fill("Acme QA");
      await p.locator(".am-calibrate summary").click();
      await p.getByLabel("重点核对词").fill("vLLM, ROCm, KV cache");
      await p
        .getByLabel("原名单 · 每行")
        .fill(
          "https://github.com/Casey-QA?x=private\nhttps://github.com/SecretMarker",
        );
      await btn(p, "创建项目").click();
      await p.getByLabel("寻访方式").selectOption("pr");
      await p.getByLabel("公开检索词").fill("vLLM");
      await btn(p, "检索真实成果").click();
      await expect(p.getByText("原名单已有", { exact: true })).toBeVisible();
      await btn(p, "隐藏已知账号 · 1").click();
      await expect(btn(p, "查看署名和依据")).toHaveCount(1);
      await btn(p, "恢复已知账号 · 1").click();
      await btn(p, "查看署名和依据").first().click();
      await btn(p, "确认人选并加入本岗位").click();
      await p.getByLabel("下次跟进日期").fill("2020-01-01");
      await btn(p, "保存联系记录").click();
      await expect(
        p.getByText("已保存到此浏览器", { exact: true }),
      ).toBeVisible();
      await p.getByRole("link", { name: "找人才", exact: true }).click();
      await p.locator(".rec-row").filter({ hasText: "Acme" }).getByText("继续找人").click();
      await expect(p.getByLabel("寻访方式")).toBeVisible();
      await btn(p, "查看署名和依据").last().click();
      await btn(p, "确认人选并加入本岗位").click();
      await p.getByRole("link", { name: /← 推理优化工程师/ }).click();
      await p.reload();
      await btn(p, "到期 · 1").click();
      await expect(p.locator(".am-list article")).toHaveCount(1);
      await btn(p, "全部 · 2").click();
      await p.getByLabel("对比 casey-qa").check();
      await p.getByLabel("对比 alex-qa").click();
      await expect(p.locator(".am-compare article")).toHaveCount(2);
      await expect(p.locator(".am-compare")).toContainText("原名单未见该账号");
      await expect(p.locator(".am-compare")).toContainText("KV cache");
      await expect(p.locator(".am-compare")).toContainText("跟进到期");
      await p.setViewportSize({ width: 1360, height: 930 });
      await p
        .locator(".am-list")
        .evaluate((el) => el.scrollIntoView({ block: "start" }));
      await shot(p, mode);
      await p.setViewportSize({ width: 390, height: 844 });
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await btn(p, "清空选择").click();
      await p.getByLabel("搜索岗位名单").fill("alex-qa");
      await expect(p.locator(".am-list article")).toHaveCount(1);
      expect(
        sent.every(
          (u) =>
            u.startsWith("https://api.github.com/search/issues?") &&
            !/secretmarker|private|casey|acme/i.test(u),
        ),
      ).toBe(true);
      expect(errors).toEqual([]);
    },
  );
}

test("project navigation separates talent search, assignments, contact history and dated follow-ups", async ({ page: p }) => {
  const base = "/?lang=zh#/web-recruit";
  const tabs = p.getByRole("navigation", { name: "工作台导航" });
  const go = async (name: string) => {
    const target = tabs.getByRole("link", { name, exact: true });
    await target.click();
    await expect(target).toHaveAttribute("aria-current", "page");
  };
  await p.goto(base);
  await expect(tabs.locator('[aria-current="page"]')).toHaveText("找人才");
  await expect(p.locator("#qs-role")).toBeVisible();
  await go("招聘项目");
  await expect(p.locator("#qs-role")).toHaveCount(0);
  await expect(p.getByText("还没有招聘项目")).toBeVisible();
  await p.getByRole("link", { name: "新建项目" }).click();
  await p.getByLabel("岗位名称").fill("Compiler engineer QA");
  await p.getByLabel("客户代号").fill("Atlas QA");
  await btn(p, "创建项目").click();
  await p.getByText("凭已有依据直接加入名单").click();
  await p.getByLabel("姓名或代号").fill("Taylor QA");
  await p.getByLabel("来源或公开链接").fill("QA talk");
  await p.getByLabel("经历原文摘录").fill("Test compiler project");
  await btn(p, "保存并准备联系").click();
  await p.getByLabel("下次跟进日期").fill("2020-01-01");
  await p.getByLabel("沟通记录").fill("Review the talk before contacting");
  await btn(p, "保存联系记录").click();
  await expect(p.getByText("联系记录已保存，未发送消息。")).toBeVisible();
  const lead = p.url();
  await go("招聘项目");
  await p.getByLabel("筛选招聘项目").fill("atlas");
  await btn(p, "只看到期").click();
  await expect(p.locator(".rec-project")).toContainText("今日及逾期 · 1");
  await p.getByLabel("筛选招聘项目").fill("different");
  await btn(p, "清除筛选").click();
  await p.locator(".rec-project").click();
  await expect(btn(p, "岗位名单 · 1")).toHaveAttribute("aria-pressed", "true");
  await go("人才库");
  await p.getByText("Taylor QA", { exact: true }).click();
  await p.locator("details a.rec-row").click();
  await expect(p).toHaveURL(lead);
  await expect(p.getByLabel("沟通记录")).toHaveValue("Review the talk before contacting");
  await go("待跟进");
  await p.locator(".rec-row").click();
  await expect(p).toHaveURL(lead);
  await p.getByLabel("本岗位联系状态").selectOption("closed");
  await btn(p, "保存联系记录").click();
  await expect(p.getByText("联系记录已保存，未发送消息。")).toBeVisible();
  await go("待跟进");
  await expect(p.locator(".rec-row")).toHaveCount(0);
  await go("招聘项目");
  await btn(p, "只看到期").click();
  await expect(p.locator(".rec-project")).toHaveCount(0);
  await go("设置");
  await expect(btn(p, "导出猎头资料")).toBeVisible();
  await p.goto(base + "/sourcing");
  await expect(p.locator("#qs-role")).toBeVisible();
  await p.goto(base + "/roles");
  await expect(p.locator(".rec-project")).toHaveCount(1);
});
