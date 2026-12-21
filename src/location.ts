export type Place = { country: string; city: string };
export const anywhere: Place = { country: "", city: "" };
export const activePlace = (p: Place) => !!(p.country || p.city.trim());
export const countries =
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW".split(
    " ",
  );
const en = new Intl.DisplayNames(["en"], { type: "region" });
const zh = new Intl.DisplayNames(["zh"], { type: "region" });
export const countryName = (code: string, chinese = false) =>
  code ? (chinese ? zh : en).of(code) || code : "";
const extras: Record<string, string[]> = {
  AE: ["UAE", "U.A.E.", "الإمارات", "الإمارات العربية المتحدة"],
  SA: ["KSA", "السعودية", "المملكة العربية السعودية"],
  GB: ["UK", "Britain", "England", "Scotland", "Wales", "Northern Ireland"],
  US: ["USA", "U.S.A."],
  CN: ["PRC"],
  DE: ["Deutschland"],
  JP: ["日本"],
  KR: ["대한민국"],
  BR: ["Brasil"],
  IN: ["भारत"],
  ES: ["España"],
};
export const clean = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
const names = (c: string) => [
  countryName(c),
  countryName(c, true),
  ...(extras[c] || []),
];
const codes = new Map(
  countries.flatMap((c) => names(c).map((n) => [clean(n), c] as const)),
);
export type Cities = Record<string, string[]>;
let pending: Promise<Cities> | undefined;
export function cities() {
  return (pending ??= fetch("./cities.json", {
    credentials: "omit",
    referrerPolicy: "no-referrer",
  })
    .then((r) => {
      if (!r.ok) throw Error();
      return r.json();
    })
    .catch((e) => {
      pending = undefined;
      throw e;
    }));
}
const split = (s: string) => s.split("|");
const index = new WeakMap<Cities, Map<string, string>>();
function owners(data: Cities) {
  let map = index.get(data);
  if (!map) {
    map = new Map();
    for (const [cc, rows] of Object.entries(data))
      for (const row of rows)
        for (const n of split(row)) {
          const key = clean(n);
          if (!map.has(key)) map.set(key, cc);
          else if (map.get(key) !== cc) map.set(key, "");
        }
    index.set(data, map);
  }
  return map;
}
export function placeMatcher(p: Place, data: Cities) {
  const city = clean(p.city);
  const cc = p.country;
  const rows = data[cc] || [];
  const aliases = rows
    .find((row) => split(row).some((n) => clean(n) === city))
    ?.split("|")
    .map(clean) || [city];
  const countryCities = cc ? owners(data) : null;
  return (value?: string) => {
    if (!activePlace(p)) return true;
    if (
      !value ||
      /\b(?:relocat\w*|moving|formerly|from|open to|previously)\b|意向|搬迁|曾居/i.test(
        value,
      )
    )
      return false;
    const parts = value
      .split(/[,，;；/|·،\n]+|\s+[-–—]\s+/)
      .map((v) => v.trim())
      .filter(Boolean);
    const terms = parts.map(clean);
    if (city && !terms.some((x) => aliases.includes(x))) return false;
    if (!cc) return true;
    const last = parts.at(-1) || "";
    const explicit =
      codes.get(clean(last)) ||
      (countries.includes(last) &&
      !(
        parts.length === 2 &&
        /^(CA|IN|GA|IL|AL|AR|CO|DE|LA|MA|MD|ME|MN|MO|MS|MT|NE|PA|SC|SD|TN|VA|KY|ID|AZ|NC|NJ|NY|TX|WA|FL)$/.test(
          last,
        )
      )
        ? last
        : "");
    if (explicit) return explicit === cc;
    const matches = countryCities?.get(terms[0]);
    return matches === cc;
  };
}
export function searchPlace(p: Place, data: Cities) {
  const selected = p.city.trim();
  const row = data[p.country]?.find((r) =>
    split(r).some((n) => clean(n) === clean(selected)),
  );
  return row?.split("|")[0] || selected || countryName(p.country);
}
