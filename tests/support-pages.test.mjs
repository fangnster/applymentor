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
      assert.doesNotMatch(page, /buy\.stripe\.com/);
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
import { patreonPage } from "../scripts/support-pages.mjs";
test("verified one-time shop overrides replace only the live Patreon destination", () => {
  for (const lang of ["zh", "en"]) {
    const page = readFileSync("public/support-" + lang + ".html", "utf8");
    assert.equal(patreonPage(page, lang, ""), page);
    assert.equal(page.match(/www\.patreon\.com/g)?.length, 1);
    assert.match(page, /US\$4\.99/);
    const link = "https://www.patreon.com/shop/example-123";
    const html = patreonPage(page, lang, link);
    assert.ok(
      html.includes(link) &&
        html.match(/www\.patreon\.com/g)?.length === 1 &&
        html.includes("4.99") &&
        html.includes("alipay.png"),
    );
    assert.doesNotMatch(html, /仅供预览|only the preview|<script|<form/);
    for (const bad of [
      link + "?abc",
      link + "\n",
      link.replace("com/", "com.fake/"),
      "https://www.patreon.com/c/applymentor",
      "https://www.patreon.com/join/applymentor",
    ])
      assert.throws(() => patreonPage(page, lang, bad));
  }
});
