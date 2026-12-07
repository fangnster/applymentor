import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
const click = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" }).click();
const pdf = {
  name: "sample.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-test"),
};
async function download(p: Page, name: string) {
  const pending = p.waitForEvent("download");
  await click(p, name);
  return readFile(await (await pending).path());
}
const violations = new WeakMap<Page, string[]>();
test.afterEach(({ page }) => {
  expect(violations.get(page)).toEqual([]);
});
test.beforeEach(async ({ page: p, baseURL }) => {
  let state = {
    started: true,
    jobs: ["First", "Second"].map((id) => ({
      id,
      title: "Designer",
      company: id,
      status: "New",
      jd: "Design systems",
      url: "https://jobs.lever.co/example/" + id,
    })),
  };
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.context().route("**/*", async (route) => {
    const req = route.request(),
      url = new URL(req.url());
    if (url.origin === baseURL) {
      if (url.pathname === "/api/v1/state") {
        if (req.method() === "PUT") state = req.postDataJSON();
        return route.fulfill({ json: state });
      }
      if (url.pathname === "/api/v1/inbox")
        return route.fulfill({ json: { items: [] } });
      if (
        !url.pathname.startsWith("/api/") ||
        url.pathname === "/api/v1/export"
      )
        return route.continue();
    }
    errors.push(req.url());
    await route.abort();
  });
  violations.set(p, errors);
  await p.goto("/#/app/job/Second");
});
test("materials, submission receipt, messages and interview practice", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByText("Trace each skill to its source").click();
  await p.getByLabel("Posting status").selectOption("open");
  await p.getByLabel("Location and work authorization").selectOption("yes");
  await p.getByLabel("Track stage").selectOption("Preparing");
  for (const [i, name] of [
    "Create résumé",
    "Cover letter",
    "Short answers",
  ].entries()) {
    await click(p, name);
    await p.getByLabel(/Editable draft/).fill("Document " + i);
    await click(p, /Save version/);
  }
  expect((await download(p, "DOCX")).subarray(0, 2).toString()).toBe("PK");
  expect((await download(p, "TXT ↓")).toString()).toBe("Document 2");
  await p.getByLabel(/v2 · Letter/).check();
  await p.getByLabel(/Record attachment/).setInputFiles(pdf);
  await p.getByLabel(/Receipt or/).fill("ref-789");
  await click(p, "Result uncertain");
  await expect(p.getByLabel("Track stage")).toHaveValue("Uncertain");
  p.once("dialog", (d) => d.dismiss());
  await click(p, "Record confirmed submission");
  p.on("dialog", (d) => d.accept());
  await click(p, "Record confirmed submission");
  await p.getByText("Draft a message").click();
  for (const name of ["Ask about eligibility", "Follow up", "Thank you"]) {
    await click(p, name);
    await expect(p.getByLabel("Message draft")).not.toHaveValue("");
  }
  await p.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (value: string) => (document.body.dataset.copied = value),
      },
    }),
  );
  await click(p, "Copy");
  await expect(p.locator("body")).toHaveAttribute(
    "data-copied",
    await p.getByLabel("Message draft").inputValue(),
  );
  await p.getByLabel(/Next reminder/).fill("2032-01-01T15:00");
  await p.getByLabel(/Pause the default/).check();
  await p.getByLabel(/Paste a message/).fill("Invite 2032-02-01T10:00:00Z");
  await expect(p.getByText(/Suggested local time/)).toBeVisible();
  await click(p, "Add to timeline");
  await p.getByLabel("Your answer").fill("Practice example");
  await click(p, "Save practice");
  await expect(
    p.getByText("Saved locally", { exact: true }).first(),
  ).toBeAttached();
  await p.reload();
  await p.getByText(/^Submitted snapshot/).click();
  await expect(p.getByText("Included documents · 2")).toBeVisible();
  await expect(p.getByText("ref-789")).toBeVisible();
  await expect(p.getByText(/sample.pdf · SHA-256 [a-f0-9]{64}/)).toBeVisible();
  await expect(p.getByText(/· Practice example/)).toBeVisible();
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
  await p.getByText("30-minute interview packet").click();
  await expect(
    p.locator("details").filter({ hasText: "30-minute interview packet" }),
  ).toContainText("Document 0");
  const packet = p.waitForEvent("download");
  await p
    .locator("details")
    .filter({ hasText: "30-minute interview packet" })
    .getByRole("button", { name: "TXT ↓" })
    .click();
  expect(await readFile(await (await packet).path(), "utf8")).toContain(
    "Document 0",
  );
});
test("interview edits, ICS and reviewed calendar changes", async ({
  page: p,
}) => {
  let remote: any;
  await p.route("**/connections/*", async (route) => {
    const path = route.request().url().split("/").pop(),
      { payload } = route.request().postDataJSON();
    if (path === "confirm")
      remote = { ...payload, id: payload.event, etag: "v2" };
    await route.fulfill({
      json: path === "preview" ? { token: "test" } : remote,
    });
  });
  await p.getByLabel(/Confirmed interview/).fill("2032-01-01T08:00");
  await click(p, "Save interview locally");
  await click(p, "Edit round");
  await p.getByLabel(/Round title/).fill("Changed round");
  await click(p, "Save interview locally");
  await expect(p.getByText("Changed round", { exact: true })).toBeVisible();
  await click(p, "Remove local time");
  await expect(p.getByText("Changed round", { exact: true })).toHaveCount(0);
  await p.getByLabel(/Round title/).fill("Portfolio");
  await p.getByLabel(/Time zone, e.g./).fill("Asia/Shanghai");
  await p.getByLabel(/Confirmed interview/).fill("2032-01-02T10:00");
  await p.getByLabel("Duration in minutes").fill("0");
  await click(p, "Save interview locally");
  await expect(p.getByText(/Use 1–1440/)).toBeVisible();
  await p.getByLabel("Duration in minutes").fill("60");
  await click(p, "Save interview locally");
  expect((await download(p, "ICS ↓")).toString()).toContain(
    "DTEND:20320102T030000Z",
  );
  await click(p, "Edit round");
  await click(p, "Stop editing");
  await click(p, /Create Google event/);
  await click(p, "Cancel");
  expect(remote).toBeUndefined();
  await click(p, /Create Google event/);
  await click(p, "Confirm Google Calendar change");
  await click(p, "Check Google event");
  await expect(p.getByText("Calendar matches.")).toBeVisible();
  await click(p, "Edit round");
  await p.getByLabel("Duration in minutes").fill("30");
  await click(p, /Review Google move/);
  await click(p, "Confirm Google Calendar change");
  await expect(p.getByText(/2032-01-02T02:30:00.000Z/).first()).toBeVisible();
  p.on("dialog", (d) =>
    d.accept(d.type() === "prompt" ? remote.id : undefined),
  );
  await click(p, /Unlink Google event/);
  await click(p, /Link existing event/);
  await click(p, /Cancel Google event/);
  await click(p, "Confirm Google Calendar change");
  await expect(p.getByRole("button", { name: "Edit round" })).toHaveCount(0);
});
test("connections retain the related job and clear temporary account data", async ({
  page: p,
}) => {
  const info = {
    enabled: { gmail: true, calendar: true, browser: true },
    gmail: true,
    calendar: true,
  };
  const writes: any[] = [];
  await p.route("**/api/v1/connections**", async (route) => {
    const req = route.request(),
      path = req.url().split("/connections")[1],
      data = req.postDataJSON();
    let json: unknown = info;
    if (path === "/search")
      json = [
        {
          id: "msg",
          subject: "Interview invitation",
          sender: "Team",
          replyTo: "test@example.invalid",
          threadId: "thread",
          messageId: "<test>",
        },
      ];
    else if (path === "/body") json = { text: "Temporary body" };
    else if (path === "/preview" || path === "/assist/preview")
      json = { token: "preview", target: "example.invalid" };
    else if (path === "/confirm" || path === "/assist") {
      writes.push(data.payload);
      json = { id: "receipt", filled: 3, attached: true };
    } else if (path === "/busy") json = [];
    else if (path === "/disconnect/gmail") info.gmail = false;
    else if (path === "/connect/gmail")
      json = { url: "https://example.invalid/oauth" };
    else if (path === "/enable/browser") info.enabled.browser = data.enabled;
    else if (path) throw Error(path);
    await route.fulfill({ json });
  });
  await p
    .locator(".interviews")
    .getByRole("button", { name: "Connections" })
    .click();
  await expect(p.getByLabel("Related job")).toHaveValue("Second");
  p.on("dialog", (d) => d.accept());
  await click(p, "Search headers");
  await click(p, /Read body/);
  await expect(p.getByText("Temporary body")).toBeVisible();
  await click(p, "Hide");
  await click(p, /Confirm contact and link/);
  await click(p, /Confirm stage.*New → Interview/);
  await expect(p.getByText("Already at this stage.")).toBeVisible();
  await click(p, "Reply in thread below");
  await p.getByLabel("Message", { exact: true }).fill("Thanks");
  await p.getByLabel(/^PDF ≤/).setInputFiles(pdf);
  await p.getByLabel("Message", { exact: true }).fill("Send us your password");
  await click(p, /Create Gmail draft/);
  await expect(
    p.getByRole("button", { name: /Confirm · Create Gmail draft/ }),
  ).toBeDisabled();
  await p.getByLabel(/I independently checked/).check();
  await expect(
    p.getByRole("button", { name: /Confirm · Create Gmail draft/ }),
  ).toBeEnabled();
  await p.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await p.getByLabel("Message", { exact: true }).fill("Thanks");
  await click(p, /Create Gmail draft/);
  await expect(p.getByRole("dialog")).toContainText("sample.pdf");
  await click(p, /Confirm · Create Gmail draft/);
  await expect(p.getByText(/Completed · receipt/)).toBeVisible();
  expect(writes[0]).toMatchObject({ threadId: "thread", filename: pdf.name });
  await click(p, "Start separate message");
  await p.getByText("Compose in Gmail").click();
  await p.getByLabel("Recipient").fill("other@example.invalid");
  await p.getByLabel("Subject", { exact: true }).fill("New subject");
  await p.getByLabel("Message", { exact: true }).fill("Separate draft");
  await click(p, "Clear local matches");
  await expect(p.getByLabel("Recipient")).toHaveValue("other@example.invalid");
  await click(p, /Send email/);
  await click(p, "Cancel");
  expect(writes).toHaveLength(1);
  await click(p, /Send email/);
  await click(p, /Confirm · Send email/);
  await click(p, /Read body/);
  await click(p, "Disconnect Gmail");
  await expect(p.getByText("Temporary body")).toHaveCount(0);
  await click(p, "Connect Gmail");
  await expect(p.getByText("Open Google authorization")).toHaveAttribute(
    "href",
    "https://example.invalid/oauth",
  );
  await click(p, "Refresh");
  await p.getByText("Primary calendar", { exact: true }).click();
  await p.getByLabel("Start", { exact: true }).fill("2032-01-01T10:00");
  await p.getByLabel("End", { exact: true }).fill("2032-01-01T11:00");
  await click(p, "Check availability");
  await expect(p.getByText("No busy intervals returned.")).toBeVisible();
  await p.getByText("Greenhouse and Lever form assistance").click();
  const toggle = p.getByLabel("Enable browser form assistance");
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(p.getByRole("button", { name: /Open and fill/ })).toBeDisabled();
  await toggle.click();
  await expect(toggle).toBeChecked();
  await p.getByLabel(/Optional résumé PDF/).setInputFiles(pdf);
  await click(p, /Open and fill/);
  await click(p, /Confirm · Share fields/);
  await expect(p.getByText(/3 fields filled/)).toBeVisible();
  expect(writes[2].url).toContain("/Second");
  await p.getByLabel("Related job").selectOption("First");
  await expect(p.getByLabel("Recipient")).toHaveValue("");
});
test("job model actions send only reviewed text and keep suggestions editable", async ({
  page: p,
}) => {
  const prompts: string[] = [];
  await p.route("**/api/v1/providers", (r) =>
    r.fulfill({
      json: {
        default: "mock",
        providers: [
          {
            id: "mock",
            base: "https://example.invalid",
            model: "mock",
            revision: 1,
          },
        ],
      },
    }),
  );
  await p.route("**/api/v1/ask", (r) => {
    const { category, prompt } = r.request().postDataJSON();
    prompts.push(prompt);
    return r.fulfill({ json: { text: "Suggested " + category } });
  });
  await click(p, "Analyze with my model");
  await click(p, "Cancel");
  expect(prompts).toEqual([]);
  await click(p, "Create résumé");
  await p.getByLabel(/Editable draft/).fill("Original");
  await p.getByText("Draft a message").click();
  p.on("dialog", (d) => d.accept());
  for (const [name, category] of [
    ["Analyze with my model", "analysis"],
    ["Tailor with model", "Resume"],
    ["Draft with model", "reply"],
    ["Get coaching", "interview"],
  ]) {
    await click(p, name);
    await p.getByLabel("Outgoing text").fill("Reviewed " + category);
    await click(p, "Send to model");
    await expect(
      p.getByText("Suggested " + category, { exact: true }),
    ).toBeVisible();
    expect(prompts.at(-1)).toBe("Reviewed " + category);
    await click(p, "Use suggestion");
    await click(p, "Dismiss");
    if (category === "Resume" || category === "reply")
      await expect(
        p.getByLabel(
          category === "Resume" ? /Editable draft/ : "Message draft",
        ),
      ).toHaveValue("Suggested " + category);
    else
      await expect(
        p.getByText("Suggested " + category, { exact: true }),
      ).toBeVisible();
  }
});
test("local notice needs confirmation and saves no excerpt or submission", async ({
  page: p,
}) => {
  await p.locator(".notice-review summary").click();
  const input = p.getByLabel("Notice excerpt"),
    stage = p.getByLabel("Track stage");
  await input.fill("Application received");
  await expect(p.getByText(/Possible receipt/)).toBeVisible();
  await expect(stage).toHaveValue("New");
  await input.fill("Interview invitation private-unique-detail");
  await expect(stage).toHaveValue("New");
  await click(p, /Confirm stage/);
  await expect(stage).toHaveValue("Interview");
  await expect
    .poll(async () =>
      p.evaluate(async () => await (await fetch("/api/v1/state")).text()),
    )
    .toContain("Confirmed from notice");
  const saved = await p.evaluate(
    async () => await (await fetch("/api/v1/state")).json(),
  );
  expect(JSON.stringify(saved)).not.toContain("private-unique-detail");
  expect(saved.jobs[1].submitted).toBeUndefined();
  await input.fill("Formal job offer");
  await click(p, /Confirm stage/);
  await expect(stage).toHaveValue("Offer");
  await input.fill("Interview invitation");
  await expect(p.getByRole("button", { name: /Confirm stage/ })).toHaveCount(0);
  await p.reload();
  await expect(stage).toHaveValue("Offer");
});
test("private job reaction persists but only approved tags reach the optional public URL", async ({
  page: p,
}) => {
  await p.getByText(/Jot a private reaction/).click();
  await p.getByLabel("Private note").fill("private-canary");
  await p.getByLabel("Role family").selectOption("apps");
  await p.getByLabel("What stood out?").selectOption("unclear");
  await p.getByLabel("How do you know?").selectOption("impression");
  await click(p, "Preview public tags");
  const link = p.getByRole("link", { name: /Review on GitHub/ });
  expect(await link.getAttribute("href")).not.toMatch(
    /private-canary|Second|count-ok/,
  );
  await p.getByLabel(/Optional. Include these tags/).check();
  await click(p, "Preview public tags");
  expect(await link.getAttribute("href")).toContain("count-ok");
  const saved = p.waitForResponse(
    (r) =>
      r.request().method() === "PUT" &&
      r.request().postData()?.includes('"safetyHold":true') === true,
  );
  await p.getByLabel(/Pause Gmail sending/).check();
  await saved;
  await p.reload();
  await expect(p.getByLabel(/Pause Gmail sending/)).toBeChecked();
  await p.getByText(/Jot a private reaction/).click();
  await expect(p.getByLabel("Private note")).toHaveValue("private-canary");
  await expect(p.getByLabel(/Optional. Include these tags/)).not.toBeChecked();
});
test("safety pause disables sending and filling even with integrations enabled", async ({
  page: p,
}) => {
  await p.route("**/api/v1/connections**", (r) =>
    r.fulfill({
      json: { enabled: { gmail: true, browser: true }, gmail: true },
    }),
  );
  await p.getByLabel(/Pause Gmail sending/).check();
  await p
    .locator(".interviews")
    .getByRole("button", { name: "Connections" })
    .click();
  await expect(p.getByText(/Sending and filling paused/)).toBeVisible();
  await expect(
    p.locator("button").filter({ hasText: /^Send email/ }),
  ).toBeDisabled();
  await expect(
    p.locator("button").filter({ hasText: /Open and fill/ }),
  ).toBeDisabled();
});
