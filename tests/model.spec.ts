import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { once } from "node:events";
import { seed } from "../src/domain";

test("local model settings, reviewed calls, spending limits and batch controls", async ({
  page: p,
  request,
}) => {
  test.setTimeout(90000);
  p.setDefaultTimeout(6500);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const calls: string[] = [];
  let fail = false,
    release: (() => void) | undefined,
    hold = false;
  const server = createServer(async (req, res) => {
    if (req.url === "/v1/models")
      return res.end(JSON.stringify({ data: [{ id: "listed-model" }] }));
    if (
      req.url !== "/v1/chat/completions" ||
      req.headers.authorization !== "Bearer fictional-key"
    )
      return res.writeHead(401).end();
    let body = "";
    for await (const chunk of req) body += chunk;
    calls.push(JSON.parse(body).messages[0].content);
    if (hold)
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    if (fail) return res.writeHead(503).end("private provider error");
    res.end(
      JSON.stringify({
        choices: [{ message: { content: "Fictional suggestion" } }],
        usage: { prompt_tokens: 10, completion_tokens: 4 },
      }),
    );
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base =
    "http://127.0.0.1:" +
    (server.address() as import("node:net").AddressInfo).port +
    "/v1";
  const state = "/api/v1/state",
    headers = async () => ({
      "If-Match": (await request.get(state)).headers().etag,
    });
  const b = (name: string) => p.getByRole("button", { name, exact: true });
  const f = (name: string) => p.getByLabel(name, { exact: true });
  const click = (name: string) => b(name).click({ timeout: 6000 });
  const save = async (name: string, path: string) => {
    const done = p.waitForResponse(
      (r) =>
        r.url().endsWith("/api/v1/" + path) && r.request().method() !== "GET",
    );
    await click(name);
    expect((await done).ok()).toBeTruthy();
  };
  const probe = async () => {
    p.once("dialog", (d) => d.accept());
    await click("Test (may cost money)");
  };
  try {
    expect(
      (
        await request.put(state, { headers: await headers(), data: seed() })
      ).ok(),
    ).toBeTruthy();
    await p.goto("/#/app");
    await click("AI & budget");
    await expect(
      p.getByRole("heading", { name: "Model providers" }),
    ).toBeVisible();
    await f("Provider name").fill("Local");
    await f("Base URL including API version").fill(base);
    await f("Model ID").fill("initial");
    await f("Maximum output tokens").fill("100");
    await f("Your API key (optional)").fill("fictional-key");
    await f("Input USD / 1M tokens").fill("1");
    await f("Output USD / 1M tokens").fill("2");
    await save("Save provider", "providers");
    await click("List models");
    await f("Available models").selectOption("listed-model");
    await save("Save provider", "providers");
    await expect(
      p.getByText("Local · listed-model", { exact: true }),
    ).toBeVisible();
    await click("Edit");
    await expect(f("Your API key (optional)")).toHaveValue("");
    await click("List models");
    await expect(f("Available models")).toBeVisible();
    await f("Base URL including API version").fill(base + "/other");
    await expect(f("Available models")).toHaveCount(0);
    await click("New provider");
    await f("Provider name").fill("Alternate");
    await f("Base URL including API version").fill(base);
    await f("Model ID").fill("alternate");
    await save("Save provider", "providers");
    await save("Make default", "providers/default");
    const alternate = p
      .locator(".spaced")
      .filter({ hasText: "Alternate · alternate" });
    p.once("dialog", (d) => d.accept());
    await alternate.getByRole("button", { name: "Remove" }).click();
    await expect(alternate).toHaveCount(0);
    await f("Daily limit (USD)").fill("10");
    await f("Monthly limit (USD)").fill("20");
    await f("Daily token limit").fill("1");
    await f("Monthly token limit").fill("100000");
    await save("Save limits", "budgets");
    await probe();
    await expect(p.getByText(/daily token limit would/)).toBeVisible();
    expect(calls).toHaveLength(0);
    await f("Daily token limit").fill("50000");
    await f("Monthly limit (USD)").fill("0.000001");
    await save("Save limits", "budgets");
    await probe();
    await expect(p.getByText(/monthly budget would/)).toBeVisible();
    expect(calls).toHaveLength(0);
    await f("Monthly limit (USD)").fill("20");
    await save("Save limits", "budgets");
    await probe();
    await expect(p.getByText(/Model responded/)).toBeVisible();
    expect(calls).toEqual(["Reply OK."]);
    fail = true;
    await probe();
    await expect(p.getByText(/Provider request failed/)).toBeVisible();
    fail = false;
    await probe();
    await expect(p.getByText(/Verify uncertain usage/)).toBeVisible();
    expect(calls).toHaveLength(2);
    await p.getByText("Request history", { exact: true }).click();
    await p.getByText("Verify against provider records").click();
    await f("Actual input tokens").fill("0");
    await f("Actual output tokens").fill("0");
    await f("Billed USD (optional)").fill("0");
    await click("Confirm verified usage");
    await expect(p.getByText("Manually verified")).toBeVisible();
    await click("Select first 3");
    await click("Clear selection");
    const preview = "Preview prompts & estimate",
      approve = "Approve and send these prompts";
    await expect(b(preview)).toBeDisabled();
    await click("Select first 3");
    await click(preview);
    await expect(p.locator("pre").first()).not.toContainText(
      "Independent software projects",
    );
    await f("Include saved résumé text with every job").check();
    await expect(b(approve)).toHaveCount(0);
    await p.getByRole("textbox", { name: "Instructions" }).fill("Summarize");
    await click(preview);
    await expect(p.locator("pre").first()).toContainText(
      "Independent software projects",
    );
    hold = true;
    await click(approve);
    await expect.poll(() => calls.length).toBe(3);
    await click("Pause");
    await click("Resume");
    await click("Cancel");
    hold = false;
    release?.();
    await expect(
      p.locator("summary").filter({ hasText: /· completed/ }),
    ).toHaveCount(1);
    expect(calls).toHaveLength(3);
    await p
      .locator("summary")
      .filter({ hasText: /· completed/ })
      .click();
    await p.getByText("Reviewed prompt", { exact: true }).first().click();
    await expect(
      p.getByText("Fictional suggestion", { exact: true }),
    ).toBeVisible();
    await click(preview);
    await click(approve);
    await expect(p.getByText("Local · listed-model · completed")).toBeVisible({
      timeout: 10000,
    });
    expect(calls).toHaveLength(6);
    await b("Profile").first().click();
    await click("Extract evidence from résumé");
    await click("Cancel");
    expect(calls).toHaveLength(6);
    await click("Extract evidence from résumé");
    await p.getByRole("textbox", { name: "Outgoing text" }).fill("");
    await expect(b("Send to model")).toBeDisabled();
    await p
      .getByRole("textbox", { name: "Outgoing text" })
      .fill("Edited input");
    await click("Send to model");
    await click("Add as unconfirmed evidence");
    expect(calls.at(-1)).toBe("Edited input");
    await click("Growth");
    await click("Suggest a practice plan");
    await click("Send to model");
    await expect(
      p.getByRole("textbox", { name: "Practice task and success criteria" }),
    ).toHaveValue("Fictional suggestion");
    await click("Ask");
    await p
      .getByRole("textbox", { name: "What would you like to do?" })
      .fill("Suggest practice");
    await click("Ask configured model");
    await click("Send to model");
    await click("Save answer as a task");
    await click("AI & budget");
    await expect(
      p.getByRole("heading", { name: "Model providers" }),
    ).toBeVisible();
    await click("Edit");
    await f("Forget saved key").check();
    await save("Save provider", "providers");
    await expect(p.getByText(/· none/).first()).toBeVisible();
    p.once("dialog", (d) => d.accept());
    await click("Remove");
    await expect(b("Edit")).toHaveCount(0);
    expect(errors).toEqual([]);
  } finally {
    hold = false;
    release?.();
    server.close();
    expect(
      (await request.delete(state, { headers: await headers() })).ok(),
    ).toBeTruthy();
  }
});

test("an incomplete budget cannot silently remove the saved cap", async ({
  page: p,
  request,
}) => {
  const url = "/api/v1/budgets";
  const prior = await (await request.get(url)).json();
  try {
    await request.put(url, { data: { daily: 10 } });
    await p.goto("/#/app");
    await p.getByRole("button", { name: "AI & budget" }).click();
    const daily = p.getByLabel("Daily limit (USD)");
    await expect(daily).toHaveValue("10");
    await daily.fill("");
    await daily.pressSequentially("1e");
    await p.getByRole("button", { name: "Save limits" }).click();
    await expect(daily).toBeFocused();
    await p.reload();
    expect((await (await request.get(url)).json()).daily).toBe(10);
  } finally {
    await request.put(url, { data: prior });
  }
});
