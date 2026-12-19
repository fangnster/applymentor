import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const btn = (p, name) => p.getByRole("button", { name, exact: true });
async function shot(p, id) {
  const dir = process.env.APPLYMENTOR_SCREEN_DIR;
  if (dir) await p.screenshot({ path: dir + "/pro-" + id + ".png" });
}
test("installation offers both portable files, full launchers and cancellable browser install", async ({
  page: p,
}) => {
  await p.goto("/?lang=zh#/install");
  await expect(p.getByText(/ApplyMentor.cmd/)).toBeVisible();
  await expect(p.getByRole("link", { name: "下载猎头版" })).toHaveAttribute(
    "download",
    "ApplyMentor-Recruiter.html",
  );
  await expect(p.getByRole("link", { name: "下载求职版" })).toHaveAttribute(
    "download",
    "ApplyMentor.html",
  );
  await p.evaluate(() => {
    const e: any = new Event("beforeinstallprompt");
    e.prompt = () => Promise.resolve();
    e.userChoice = Promise.resolve({ outcome: "dismissed" });
    window.dispatchEvent(e);
  });
  await btn(p, "一键安装到桌面").click();
  await expect(p.getByText(/Chrome 地址栏/)).toBeVisible();
  await shot(p, "install");
});
for (const mode of ["web", "file"]) {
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
          : pathToFileURL(resolve("dist/ApplyMentor-Recruiter.html")).href +
            "?lang=zh";
      await p.goto(url);
      await p.getByRole("link", { name: "新建寻访岗位" }).click();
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
      await btn(p, "创建寻访岗位").click();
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
      await p.getByRole("link", { name: "外部寻访", exact: true }).click();
      await p.getByRole("link", { name: /推理优化工程师.*Acme/ }).click();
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
