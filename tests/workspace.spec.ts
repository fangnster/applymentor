import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const button = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" });
const fits = async (p: Page) =>
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
const violations = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page, baseURL }, info) => {
  const errors: string[] = [];
  violations.set(page, errors);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.context().route("**/*", async (route) => {
    const request = route.request(),
      url = new URL(request.url());
    const allowed =
      url.origin === baseURL &&
      (!url.pathname.startsWith("/api/") ||
        (info.tags.includes("@local") &&
          [
            "GET /api/v1/state",
            "GET /api/v1/inbox",
            "PUT /api/v1/state",
            "DELETE /api/v1/state",
            "GET /api/v1/schedules",
            "POST /api/v1/export",
          ].includes(request.method() + " " + url.pathname)));
    if (allowed) return route.continue();
    errors.push(request.method() + " " + url.pathname);
    await route.abort();
  });
});
test.afterEach(async ({ page }) => expect(violations.get(page)).toEqual([]));

test("fictional tour stays in this tab and can be reset", async ({
  page: p,
}) => {
  await p.goto("/");
  await p
    .getByRole("link", { name: /Try live demo/ })
    .first()
    .click();
  await p.getByRole("link", { name: "Look for work", exact: true }).click();
  await button(p, /Start tour/).click();
  await expect(p.getByText(/US-only restriction detected/)).toBeVisible();
  await button(p, /Compare Orbit Grove/).click();
  await button(p, "Create résumé").click();
  await button(p, /Save version/).click();
  await button(p, "Simulate submission").click();
  await expect(p.getByText(/Fictional email/)).toBeVisible();
  await button(p, "Choose tomorrow").click();
  await button(p, "Simulate scheduling").click();
  await p.reload();
  await expect(button(p, /Remove local time/)).toBeVisible();
  await button(p, /Explore growth/).click();
  await expect(p.getByRole("heading", { name: "Growth" })).toBeVisible();
  await button(p, "Reset demo").click();
  await expect(button(p, /Start tour/)).toBeVisible();
});

test("mobile navigation, language and growth practice", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("/");
  await expect(
    p.getByRole("link", { name: /Try live demo/ }).first(),
  ).toBeVisible();
  await fits(p);
  await p.goto("/#/demo");
  await expect(button(p, /Start tour/)).toBeVisible();
  await fits(p);
  await button(p, "Menu").click();
  await button(p, "Growth").click();
  await p
    .getByLabel("Practice task and success criteria")
    .fill("Explain one design decision");
  await button(p, "Add task").click();
  const task = p.getByRole("checkbox", { name: /Explain one design decision/ });
  await task.check();
  await p.reload();
  await expect(task).toBeChecked();
  await fits(p);
  await button(p, "中").click();
  await expect(p.getByRole("heading", { name: "成长" })).toBeVisible();
});

test(
  "local profile and versions persist, PDF downloads, clearing requires consent",
  { tag: "@local" },
  async ({ page: p, request }) => {
    await p.goto("/#/app");
    await button(p, "Build my profile").click();
    await p.getByLabel("Name", { exact: true }).fill("Test Candidate");
    await p
      .getByLabel(/Résumé facts safe/)
      .fill("Built a searchable design library.");
    await p.getByLabel(/I confirm these facts/).check();
    await button(p, /Find my first opportunity/).click();
    await p.getByLabel("Job title", { exact: true }).fill("Product designer");
    await p.getByLabel("Company", { exact: true }).fill("Example Studio");
    await p
      .getByLabel("Description", { exact: true })
      .fill("Remote design systems role");
    await button(p, "Analyze job").click();
    await button(p, "Create résumé").click();
    const draft = p.getByLabel(/Editable draft/);
    await expect(draft).toHaveValue(/searchable design library/);
    await button(p, /Save version/).click();
    await draft.fill("Test Candidate — revised résumé");
    await button(p, /Save version/).click();
    await expect(p.getByText("Saved locally", { exact: true })).toBeVisible();
    await p.reload();
    await expect(draft).toHaveValue(/revised résumé/);
    await p.getByText(/^v1 · Resume/).click();
    await button(p, "Load into editor").click();
    await expect(draft).toHaveValue(/searchable design library/);
    const download = p.waitForEvent("download");
    await button(p, "PDF").click();
    expect(
      (await readFile(await (await download).path())).subarray(0, 5).toString(),
    ).toBe("%PDF-");
    await button(p, "Settings").click();
    p.once("dialog", (d) => d.dismiss());
    await button(p, "Clear local records").click();
    const state = async () => (await request.get("/api/v1/state")).json();
    const before = await state();
    expect(before.profile.name).toBe("Test Candidate");
    expect(before.jobs[0].company).toBe("Example Studio");
    expect(before.jobs[0].versions).toHaveLength(2);
    const backup = p.waitForEvent("download");
    await button(p, "Export workspace").click();
    const file = await (await backup).path();
    expect(JSON.parse(await readFile(file, "utf8"))).toEqual({
      version: 1,
      state: before,
    });
    p.once("dialog", (d) => d.accept());
    await button(p, "Clear local records").click();
    await expect(button(p, "Build my profile")).toBeVisible();
    expect(await state()).toEqual({});
  },
);

test(
  "stale tab cannot overwrite newer records",
  { tag: "@local" },
  async ({ page: p, request }) => {
    await p.goto("/#/app/profile");
    await expect(p.getByLabel("Name", { exact: true })).toBeVisible();
    const old = await request.get("/api/v1/state");
    const fresh = await request.put("/api/v1/state", {
      headers: { "If-Match": old.headers().etag },
      data: { marker: "newer" },
    });
    expect(fresh.ok()).toBeTruthy();
    await p.getByLabel("Name", { exact: true }).fill("Stale edit");
    await expect(p.getByRole("alert")).toContainText("Another tab");
    expect(await (await request.get("/api/v1/state")).json()).toEqual({
      marker: "newer",
    });
    await request.delete("/api/v1/state", {
      headers: { "If-Match": fresh.headers().etag },
    });
  },
);

test("only selected materials are recorded across reload", async ({
  page: p,
}) => {
  await p.goto("/#/demo/job/demo0");
  await button(p, "Create résumé").click();
  await button(p, /Save version/).click();
  await button(p, "Cover letter").click();
  await button(p, /Save version/).click();
  await button(p, "Simulate submission").click();
  await p.reload();
  await p.getByText(/Submitted snapshot/).click();
  await expect(p.getByText("Included documents · 1")).toBeVisible();
});

test("two distinct rounds survive navigation and invalid DST is rejected", async ({
  page: p,
}) => {
  await p.goto("/#/demo/job/demo0");
  const zone = p.getByLabel(/Time zone, e.g./),
    time = p.getByLabel(/Confirmed interview · local date/);
  await zone.fill("America/New_York");
  await time.fill("2030-03-10T02:30");
  await button(p, "Simulate scheduling").click();
  await expect(button(p, "Remove local time")).toHaveCount(0);
  for (const day of ["11", "12"]) {
    await zone.fill("UTC");
    await time.fill("2030-03-" + day + "T10:00");
    await button(p, "Simulate scheduling").click();
  }
  await p.reload();
  await expect(button(p, "Remove local time")).toHaveCount(2);
});
test("local assistant creates only a reviewed practice task", async ({
  page: p,
}) => {
  await p.goto("/#/demo/assistant");
  await p
    .getByLabel("What would you like to do?")
    .fill("Practice explaining a migration");
  await button(p, "Add as practice task").click();
  await expect(
    p.getByRole("checkbox", { name: "Practice explaining a migration" }),
  ).toBeVisible();
});
