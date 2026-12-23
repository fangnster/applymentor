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

// Optional override for a verified one-time shop product. Keep a single checkout.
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
  const checkout = /(<a\s[^>]*?id="patreon"[^>]*?href=")[^"]+"/;
  if (!checkout.test(html)) throw Error("Missing Patreon link for " + lang);
  return html.replace(checkout, (_, start) => start + url + '"');
}
