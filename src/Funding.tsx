import React from "react";
import entries from "./funding.json";
type Channel = { name: string; url: string };
export const channels = (entries as Channel[]).filter(({ name, url }) => {
  try {
    const u = new URL(url);
    return (
      !!name.trim() &&
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      [
        "github.com",
        "ko-fi.com",
        "buymeacoffee.com",
        "www.buymeacoffee.com",
        "paypal.me",
        "www.paypal.me",
        "afdian.com",
        "qr.alipay.com",
        new URL("https://fangnster.github.io/applymentor/").hostname,
      ].includes(u.hostname)
    );
  } catch {
    return false;
  }
});
export function Funding({ t }) {
  if (!channels.length) return null;
  return (
    <section className="funding">
      <h3>{t("Support development", "支持项目开发")}</h3>
      <p>
        {t(
          "Tips are optional. Check the recipient and amount on the payment service. It may show your identity. Payment has no effect on job rankings or access.",
          "自愿支持。请在支付平台核实收款人和金额，平台可能显示双方身份。付款不影响职位排序或功能使用。",
        )}
      </p>
      {channels.map((c) => (
        <a
          key={c.url}
          className="btn"
          target="_blank"
          rel="noopener noreferrer"
          href={
            c.name === "Alipay"
              ? t("./support-en.html", "./support-zh.html")
              : c.url
          }
        >
          {c.name === "Alipay" ? t("Alipay", "支付宝收款码") : c.name} ↗
        </a>
      ))}
    </section>
  );
}
