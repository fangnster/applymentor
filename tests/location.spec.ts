import { test, expect } from "@playwright/test";
for (const width of [390, 1360])
  test(
    "current location search and shortlist " + width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 850 });
      const errors: string[] = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      const urls: string[] = [];
      const users = [
        "Dubai, UAE",
        "Dubai, India",
        null,
        "Riyadh, KSA",
        "Dubai, UAE",
      ].map((location, i) => ({
        type: "User",
        login: "dev-" + i,
        id: i + 1,
        location,
      }));
      await p.route("https://api.github.com/**", async (r) => {
        const u = new URL(r.request().url());
        urls.push(decodeURIComponent(u.href));
        if (u.pathname === "/search/users")
          return r.fulfill({ json: { items: users } });
        if (u.pathname === "/search/issues")
          return r.fulfill({
            json: {
              items: users.map((user, i) => ({
                user,
                title: "KV cache memory " + i,
                html_url:
                  "https://github.com/vllm-project/vllm/pull/" + (i + 1),
                pull_request: { merged_at: "2026-01-01T00:00:00Z" },
              })),
            },
          });
        const user = users.find(
          (a) => u.href === "https://api.github.com/users/" + a.login,
        );
        return r.fulfill({
          json: user?.id === 5 ? { ...user, id: 100 } : user,
        });
      });
      await p.goto("./?lang=en#/web-recruit");
      await p.locator("#qs-role").fill("LLM inference PrivateCanary");
      const geo = p.locator(".qs .am-geo");
      await geo.locator("select").selectOption("AE");
      await geo.locator("input").fill("Dubai");
      await expect(geo.locator("datalist option[value=Dubai]")).toHaveCount(1);
      expect(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBeTruthy();
      if (process.env.AM_GEO_SHOTS)
        await p.screenshot({
          path: process.env.AM_GEO_SHOTS + "/" + width + ".png",
        });
      await p.locator(".qs-input button").click();
      const cards = p.locator(".qs-person");
      await expect(cards).toHaveCount(1);
      await expect(cards).toContainText("Dubai, UAE");
      expect(urls.join()).toContain('location:"Dubai"');
      expect(urls.join()).not.toContain("PrivateCanary");
      await cards.locator(":scope > button").click();
      await expect(p.locator(".qs-saved")).toHaveCount(1);
      await geo.locator("select").selectOption("SA");
      await expect(cards).toHaveCount(0);
      await expect(geo.locator("input")).toHaveValue("");
      await p.locator(".qs-input button").click();
      await expect(cards).toHaveCount(1);
      await expect(cards).toContainText("Riyadh, KSA");
      await p.locator(".qs-results .qs-top a").click();
      const list = p.locator(".am-list");
      await expect(list).toContainText("Dubai, UAE");
      await list.locator(".geo-fields select").selectOption("SA");
      await expect(list).not.toContainText("Dubai, UAE");
      await list.locator(".geo-fields select").selectOption("AE");
      await expect(list).toContainText("Dubai, UAE");
      expect(errors).toEqual([]);
    },
  );

test("saved locations stay separate from evidence, relocation and missing data", async ({
  page: p,
}) => {
  await p.goto("./?lang=zh#/web-recruit/contacts");
  await p
    .locator('input[type=file][accept*="csv"]')
    .setInputFiles({
      name: "sample.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        'name,location,source,excerpt\nAlpha,"Riyadh, KSA",,\nBeta,"Dubai, UAE",,\nGamma,,notes,Riyadh',
      ),
    });
  const country = p.locator(".geo-fields select");
  await country.selectOption("SA");
  await expect(
    p.locator("details summary").filter({ hasText: /Alpha|Beta|Gamma/ }),
  ).toHaveCount(1);
  await expect(p.locator("summary").filter({ hasText: "Alpha" })).toBeVisible();
  await country.selectOption("?");
  await p.locator("summary").filter({ hasText: "Gamma" }).click();
  const record = p.locator("details").filter({ hasText: "Gamma" });
  await record.locator("[name=location]").fill("迪拜，阿联酋");
  await record.getByText("保存所在地").click();
  await expect(record).toHaveCount(0);
  await p.reload();
  await country.selectOption("AE");
  await p.locator(".geo-fields input").fill("Dubai");
  await expect(
    p.locator("details summary").filter({ hasText: /Beta|Gamma/ }),
  ).toHaveCount(2);
});
test("assignment checks GitHub bios separately and clears them on source change", async ({
  page: p,
}) => {
  const user = {
    id: 42,
    login: "testdev",
    type: "User",
    location: "Riyadh, KSA",
    bio: "Python tools",
  };
  await p.route("https://api.github.com/**", (r) =>
    r.fulfill({
      json: r.request().url().includes("search/users")
        ? { items: [user] }
        : r.request().url().includes("search/issues")
          ? { items: [] }
          : user,
    }),
  );
  await p.goto("./?lang=zh#/web-recruit/new");
  await p.getByLabel("岗位名称").fill("Python");
  await p.getByRole("button", { name: "创建寻访岗位" }).click();
  const form = p.locator(".web-research");
  await form.getByLabel("公开检索词", { exact: true }).fill("Python");
  await form.locator(".geo-fields select").selectOption("SA");
  await form.getByRole("button", { name: "检索真实成果" }).click();
  await expect(form.locator(".geo-bios")).toContainText("Riyadh, KSA");
  await form.getByLabel("寻访方式").selectOption("linkedin");
  await expect(form.locator(".geo-bios")).toHaveCount(0);
  await expect(form.locator('a[href*="linkedin.com/search"]')).toHaveAttribute(
    "href",
    /Saudi%20Arabia/,
  );
});
