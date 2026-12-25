import { test as base, expect } from "@playwright/test";
export { expect, type Page } from "@playwright/test";

// A privacy preference in storage would turn a first visit into a returning
// one. Set the browser signal instead, before any page or popup runs.
export const test = base.extend<{ noMetrics: void }>({
  noMetrics: [async ({ context }, use) => {
    if (!process.env.APPLYMENTOR_PUBLIC_DEMO) return use();
    let attempts = 0;
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
    });
    await context.route("**/v1/usage*", route => {
      attempts++;
      return route.abort();
    });
    await use();
    expect(attempts, "public checks must not attempt telemetry").toBe(0);
  }, { auto: true }],
});
