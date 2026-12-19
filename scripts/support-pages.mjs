// Host checkout on Stripe. Never accept a key, user input, arbitrary host or redirect parameters.
export function supportPage(html, lang, link) {
  if (!link) return html;
  if (
    typeof link !== "string" ||
    !/^https:\/\/buy\.stripe\.com\/[A-Za-z0-9]{10,100}$/.test(link) ||
    link.includes("\n") ||
    link.includes("\r")
  )
    throw Error(
      "Expected an approved live Stripe Payment Link without query parameters.",
    );
  const zh = lang === "zh";
  const heading = zh ? "<h2>支付宝</h2>" : "<h2>Alipay</h2>";
  if (!html.includes(heading)) throw Error("Missing support page section");
  const copy = zh
    ? [
        "国际银行卡",
        "仅限已使用千里策的用户自愿给小费。请在 Stripe 页面核对收款人、币种和金额。",
        "前往 Stripe",
      ]
    : [
        "Pay by card",
        "If you have used ApplyMentor, you can leave an optional tip for the service you received. Check the recipient, currency and amount on Stripe.",
        "Open Stripe",
      ];
  return html.replace(
    heading,
    `<h2>${copy[0]}</h2><p>${copy[1]}</p><a class="button" href="${link}" rel="noopener noreferrer" target="_blank">${copy[2]} ↗</a>${heading}`,
  );
}

// Only set after a live one-time product and delivery have been verified.
export function patreonPage(html, lang, url) {
  if (!url) return html;
  if (
    typeof url !== "string" ||
    !/^https:\/\/www\.patreon\.com\/shop\/[a-z0-9-]+-[1-9][0-9]{1,14}$/.test(
      url,
    ) ||
    /\s/.test(url)
  )
    throw Error(
      "Expected a public Patreon shop product, without tracking parameters",
    );
  const notice = /<p class="notice">[\s\S]*?<\/p>/;
  if (!notice.test(html)) throw Error("Missing thank-you gift notice");
  const zh = lang === "zh";
  return html.replace(
    notice,
    '<p class="notice">' +
      (zh
        ? "自愿一次性赞助 4.99 美元。Patreon 将按数字商品结账，并提供完整版 PDF 作为感谢礼。无需订阅，税费和实际金额以结账页为准。"
        : "Optional one-time support of US$4.99. Patreon processes this as a digital product and delivers the full PDF as a thank-you. No subscription. Check taxes and the total at checkout.") +
      '</p><a class="button" href="' +
      url +
      '" target="_blank" rel="noopener noreferrer">' +
      (zh ? "通过 Patreon 一次性赞助" : "Support once on Patreon") +
      " ↗</a>",
  );
}
