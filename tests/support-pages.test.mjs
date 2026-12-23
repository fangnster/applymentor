import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { supportPage } from "../scripts/support-pages.mjs";
for (const lang of ["zh", "en"]) {
  test(
    "hosted card tips are opt-in and separate from the Alipay QR " + lang,
    () => {
      const page = readFileSync("public/support-" + lang + ".html", "utf8");
      assert.equal(supportPage(page, lang, undefined), page);
      assert.match(
        page,
        lang === "zh"
          ? /一次性赞助.*不会自动续费/
          : /one-time contribution[\s\S]*no recurring charge/,
      );
      assert.deepEqual(page.match(/<section\b[^>]*>/g), [
        '<section id="alipay">',
      ]);
      assert.doesNotMatch(
        page,
        /buy\.stripe\.com|\/checkout\/|<form|<script|<iframe/i,
      );
      const url = "https://buy.stripe.com/placeholder1234";
      const result = supportPage(page, lang, url);
      assert.ok(
        result.includes('href="' + url + '" rel="noopener noreferrer"'),
      );
      assert.match(result, /alipay\.png/);
      assert.doesNotMatch(result, /<(form|script|iframe|input)\b/i);
      for (const invalid of [
        url + "?email=123",
        url + "#section",
        url + "\n",
        url + '"><iframe>',
        url.replace("buy.", "buy.evil."),
        url.replace("https", "http"),
        url.replace("placeholder", "test_"),
        "secret",
        "https://buy.stripe.com@invalid.invalid/abcdef123456",
      ])
        assert.throws(() => supportPage(page, lang, invalid));
    },
  );
}
