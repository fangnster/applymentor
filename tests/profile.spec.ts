import { test, expect, type Page } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";

const button = (p: Page, name: string | RegExp) =>
  (name === "Profile" ? p.locator(".rail") : p).getByRole("button", {
    name,
    exact: typeof name === "string",
  });

test.beforeEach(async ({ context, baseURL, page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await context.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (u.origin === baseURL && !/\/api\/v1\/(ask|providers)$/.test(u.pathname))
      return route.continue();
    return route.abort();
  });
  page.on("crash", () => errors.push("Page crashed"));
  failures.set(page, errors);
});
const failures = new WeakMap<Page, string[]>();
test.afterEach(async ({ page }) => expect(failures.get(page)).toEqual([]));

test("demo examples switch profiles and link to installation", async ({
  page: p,
}) => {
  await p.goto("/#/demo/settings");
  for (const [example, name] of [
    ["Sam · Frontend", "Sam Vale"],
    ["Mika · Data", "Mika Reed"],
    ["Alex · Backend", "Alex Rowan"],
  ]) {
    await button(p, example).click();
    await button(p, "Profile").click();
    await expect(p.getByLabel("Name", { exact: true })).toHaveValue(name);
    await button(p, /Find my first opportunity/).click();
    await expect(p).toHaveURL(/demo\/jobs$/);
    await button(p, "Settings").click();
  }
  await p.getByRole("link", { name: "Install locally" }).click();
  await expect(p).toHaveURL(/#\/install$/);
});

test("profile review, growth, assistant and trusted backup round trip", async ({
  page: p,
  request,
}, info) => {
  test.setTimeout(90000);
  p.setDefaultTimeout(4500);
  const click = (name: string | RegExp) => button(p, name).click(),
    field = (name: string | RegExp) =>
      p.getByLabel(name, { exact: typeof name === "string" });
  const saved = () =>
    expect(p.getByText("Saved locally", { exact: true })).toBeVisible();
  const calls: string[] = [];
  await p.route("**/api/v1/providers", (r) =>
    r.fulfill({
      json: {
        default: "test",
        providers: [
          {
            id: "test",
            revision: 1,
            base: "https://example.invalid",
            model: "fixture",
          },
        ],
      },
    }),
  );
  await p.route("**/api/v1/ask", (r) => {
    const { category, prompt } = r.request().postDataJSON();
    calls.push(category + ":" + prompt);
    return r.fulfill({
      json: {
        text: (
          {
            profile: "Built APIs\nBuilt APIs\nRemove me",
            growth: "Check the logs",
            assistant: "Explain the logs",
          } as Record<string, string>
        )[category],
      },
    });
  });
  const ask = async (name: string, expected: RegExp) => {
    await click(name);
    await expect(field(/Outgoing text/)).toHaveValue(expected);
    await field(/Outgoing text/).fill("Reviewed");
    await click("Send to model");
  };
  await p.goto("/#/app/profile");
  const resume = field(/Import résumé/),
    review = field(/Check extraction/);
  const file = info.outputPath("resume.txt");

  await writeFile(
    file,
    "Taylor Example\ntaylor@example.invalid\nPrivate detail",
  );
  await resume.setInputFiles(file);
  await click("Discard");
  await expect(review).toHaveCount(0);
  await resume.setInputFiles(file);
  await review.fill("Taylor Example\ntaylor@example.invalid\nBuilt APIs");
  await click("Append to profile");
  await expect(field("Name")).toHaveValue("Taylor Example");
  await expect(field("Email")).toHaveValue("taylor@example.invalid");
  await field("Name").fill("Test Example");
  await field("Email").fill("test@example.invalid");
  await field("Country and city").fill("Canada");
  await field(/Pay, timezone/).fill("Remote");
  await field(/Target tracks/).fill("Engineering");
  await field(/Default sponsorship/).selectOption("no");
  const consent = field(/I confirm these facts/);
  await consent.check();
  await field(/Résumé facts/).fill("Built APIs in Python");
  await expect(consent).not.toBeChecked();
  await consent.check();
  await click("Extract evidence from résumé");
  await click("Cancel");
  expect(calls).toEqual([]);
  await ask("Extract evidence from résumé", /Built APIs in Python/);
  await expect(field(/Review each line/)).toHaveValue(/Remove me/);
  await field(/Review each line/).fill("Built APIs\nBuilt APIs");
  await click("Add as unconfirmed evidence");
  await click("Confirm for drafts");
  await click("Confirmed · revoke");
  await click("Remove");
  for (const [key, value] of [
    ["Site", "Example"],
    ["Login URL", "https://example.invalid/"],
    ["Account label / sign-in method", "SSO"],
    ["Registration & profile status", "Ready"],
    ["Uploaded résumé version", "v1"],
    ["Next action", "Review"],
  ])
    await field(key).fill(value);
  await click("Save site");
  await expect(p.getByRole("link", { name: "Example" })).toHaveAttribute(
    "href",
    "https://example.invalid/",
  );
  const link = p.getByRole("link", { name: "Example" });
  await p
    .context()
    .route("https://example.invalid/", (r) =>
      r.fulfill({ body: "Fixture sign-in" }),
    );
  const popup = p.waitForEvent("popup");
  await link.click();
  const login = await popup;
  await expect(login.getByText("Fixture sign-in")).toBeVisible();
  await login.close();
  await click("Edit");
  await field("Next action").fill("Updated");
  await click("Save site");
  await saved();
  await p.reload();
  await expect(p.getByText(/Updated ·/)).toBeVisible();
  await expect(field(/Default sponsorship/)).toHaveValue("no");
  await click("Edit");
  await click("Remove");
  await expect(field("Site")).toHaveValue("");
  await expect(button(p, "Save site")).toBeDisabled();
  await expect(button(p, "Edit")).toHaveCount(0);
  await click(/Find my first opportunity/);
  await field("Job title").fill("Engineer");
  await field("Company").fill("Local Fixture");
  await field("Description").fill("Worldwide remote Docker");
  await click("Analyze job");
  await click("Growth");
  await click("Plan practice");
  const task = field(/Practice task/);
  await expect(task).toHaveValue(/Demonstrate Docker/);
  await ask("Suggest a practice plan", /Docker/);
  await expect(task).toHaveValue(/Demonstrate Docker[\s\S]*Check the logs/);
  await task.fill("Practice Docker");
  await click("Add task");
  await field("Practice Docker").check();
  await saved();
  await p.reload();
  await expect(field("Practice Docker")).toBeChecked();
  await field("Practice Docker").uncheck();
  await click("Add evidence");
  await field(/Describe your own work/).fill("Used Docker");
  await field(/Source · project/).fill("Lab");
  await click("Add for review");
  await click("Confirm for drafts");
  await click("Growth");
  await expect(p.getByText(/No uncovered/)).toBeVisible();
  for (const [label, path] of [
    ["Interviews", "applications"],
    ["Question bank & plans", "library"],
  ]) {
    await click(label);
    await expect(p).toHaveURL(new RegExp("/" + path + "$"));
    await click("Growth");
  }
  for (const [q, path] of [
    ["练习", "growth"],
    ["mail", "connections"],
    ["scan", "sources"],
    ["档案", "profile"],
    ["follow up", "applications"],
    ["roles", "jobs"],
  ]) {
    await click("Ask");
    await field(/What would you/).fill(q);
    await click(/Open suggested tool/);
    await expect(p).toHaveURL(new RegExp("/" + path + "$"));
  }
  await click("Ask");
  await click(/Local Fixture/);
  await expect(p).toHaveURL(/\/job\//);
  await click("Ask");
  await field(/What would you/).fill("Practice logs");
  await click("Add as practice task");
  await expect(field("Practice logs")).toBeVisible();
  await click("Ask");
  await field(/What would you/).fill("Help");
  await ask("Ask configured model", /Local Fixture/);
  await click("Save answer as a task");
  await expect(field("Explain the logs")).toBeVisible();
  expect(calls).toEqual([
    "profile:Reviewed",
    "growth:Reviewed",
    "assistant:Reviewed",
  ]);
  await click("Settings");
  await click("Switch theme");
  await click("English / 中文");
  await p.reload();
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(p.getByRole("heading", { name: "设置与隐私" })).toBeVisible();
  await click("English / 中文");
  await click("AI providers & usage");
  await expect(p).toHaveURL(/\/ai$/);
  await click("Settings");
  await click("Google / Playwright");
  await expect(p).toHaveURL(/\/connections$/);
  await click("Settings");
  const download = p.waitForEvent("download");
  await click("Export workspace");
  const backup = info.outputPath("backup.json");
  await (await download).saveAs(backup);
  const original = JSON.parse(await readFile(backup, "utf8")).state;
  await click("Profile");
  await field("Name").fill("Temporary");
  await saved();
  await click("Settings");
  const restore = field("Restore trusted backup");
  await restore.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(p.getByText(/Invalid backup/)).toBeVisible();
  const messages: string[] = [];
  p.on("dialog", async (d) => {
    messages.push(d.message());
    if (messages.length === 1) await d.dismiss();
    else await d.accept();
  });
  await restore.setInputFiles(backup);
  await expect.poll(() => messages.length).toBe(1);
  const state = async () => (await request.get("/api/v1/state")).json();
  expect((await state()).profile.name).toBe("Temporary");
  await restore.setInputFiles(backup);
  await expect.poll(() => messages[2]).toMatch(/Restored/);
  expect(await state()).toEqual(original);
  await p.reload();
  await click("Profile");
  await expect(field("Name")).toHaveValue("Test Example");
  await click("Settings");
  await click("Clear local records");
  await expect(button(p, "Build my profile")).toBeVisible();
  expect(await state()).toEqual({});
});
