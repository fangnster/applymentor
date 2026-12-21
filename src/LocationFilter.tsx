import { useEffect, useId, useMemo, useState } from "react";
import {
  activePlace,
  anywhere,
  cities,
  clean,
  countries,
  countryName,
  placeMatcher,
  type Cities,
  type Place,
} from "./location";
import { MapPin } from "lucide-react";
type T = (en: string, zh: string) => string;
export function useLocationFilter() {
  const [place, set] = useState(anywhere);
  const [data, load] = useState<Cities>({});
  const [unknown, toggle] = useState(false);
  useEffect(() => {
    if (!activePlace(place)) return;
    let live = true;
    cities()
      .then((rows) => {
        if (live) load(rows);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [!!activePlace(place)]);
  const matches = useMemo(
    () =>
      unknown ? (value?: string) => !value?.trim() : placeMatcher(place, data),
    [place, data, unknown],
  );
  return {
    place,
    matches,
    props: {
      place,
      data,
      unknown,
      onChange: (p: Place, u = false) => {
        set(p);
        toggle(u);
      },
    },
  };
}
export function LocationFilter({
  t,
  place,
  onChange,
  local = false,
  unknown = false,
  data: provided,
  linked = false,
}: {
  t: T;
  place: Place;
  onChange: (p: Place, unknown?: boolean) => void;
  local?: boolean;
  unknown?: boolean;
  data?: Cities;
  linked?: boolean;
}) {
  const id = useId();
  const [catalog, load] = useState<Cities>();
  const data = provided || catalog;
  const active = activePlace(place);
  const chinese = t("en", "zh") === "zh";
  const list = useMemo(
    () =>
      countries
        .map((c) => [c, countryName(c, chinese)])
        .sort((a, b) => a[1].localeCompare(b[1], chinese ? "zh" : "en")),
    [chinese],
  );
  useEffect(() => {
    if (provided || !place.country) return;
    let live = true;
    cities()
      .then((d) => {
        if (live) load(d);
      })
      .catch(() => {
        if (live) load({});
      });
    return () => {
      live = false;
    };
  }, [place.country, provided]);
  const suggestions = useMemo(() => {
    const items = new Set<string>();
    const q = clean(place.city);
    for (const row of data?.[place.country] || []) {
      const parts = row.split("|");
      if (!q || parts.some((n) => clean(n).startsWith(q)))
        items.add(
          chinese ? parts.find((n) => /[一-鿿]/.test(n)) || parts[0] : parts[0],
        );
      if (items.size >= 40) break;
    }
    return [...items];
  }, [place.country, place.city, chinese, data]);
  return (
    <div className="am-geo">
      <div className="geo-fields">
        <strong>
          <MapPin size={17} aria-hidden="true" />
          {t("Current location", "当前所在地")}
        </strong>
        <select
          aria-label={t("Country or region", "国家或地区")}
          value={unknown ? "?" : place.country}
          onChange={(e) => {
            const v = e.currentTarget.value;
            onChange(
              v === "?" ? anywhere : { country: v, city: "" },
              v === "?",
            );
          }}
        >
          <option value="">
            {t("Any country or region", "不限国家或地区")}
          </option>
          {local && (
            <option value="?">{t("Unknown location", "所在地未知")}</option>
          )}
          {list.map(([code, name]) => (
            <option key={code} value={code}>
              {name} ({code})
            </option>
          ))}
        </select>
        <input
          aria-label={t("City", "城市")}
          disabled={unknown}
          list={id}
          maxLength={80}
          value={place.city}
          placeholder={t("Any city", "不限城市")}
          onChange={(e) => onChange({ ...place, city: e.currentTarget.value })}
        />
        <datalist id={id}>
          {suggestions.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        {(active || unknown) && (
          <button
            className="plain"
            type="button"
            onClick={() => onChange(anywhere)}
          >
            {t("Clear location", "清除地点")}
          </button>
        )}
      </div>
      {active && (
        <small>
          {local
            ? t("Matches saved locations only.", "仅匹配已记录的所在地。")
            : linked
              ? t(
                  "Sent as LinkedIn keywords. Verify location on LinkedIn.",
                  "作为领英关键词发送，需在领英核实所在地。",
                )
              : t(
                  "GitHub only. Public terms and location go to GitHub. Matches self-reported profiles, excluding unknown locations. Confirm before outreach.",
                  "仅向 GitHub 发送公开检索词和地点。按个人主页自填所在地匹配，排除未知，联系前请核实。",
                )}{" "}
          {place.country && (
            <a
              href="https://www.geonames.org/"
              target="_blank"
              rel="noreferrer"
            >
              GeoNames
            </a>
          )}{" "}
          {place.country && (
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 4.0
            </a>
          )}
        </small>
      )}
    </div>
  );
}

import type { BioMatch } from "./webRecruit";
export function ProfileMatches({ bios, t }: { bios: BioMatch[]; t: T }) {
  if (!bios.length) return null;
  return (
    <section className="geo-bios">
      <h3>
        {t("Matching GitHub bios", "符合条件的 GitHub 简介")} · {bios.length}
      </h3>
      <small>
        {t(
          "Self-reported skills and location. Check contributions separately.",
          "技能与所在地来自本人简介，代码贡献需另行核实。",
        )}
      </small>
      {bios.map((b) => (
        <article key={b.login} className="rec-evidence">
          <a
            href={"https://github.com/" + b.login}
            target="_blank"
            rel="noreferrer"
          >
            @{b.login} ↗
          </a>{" "}
          · {b.location}
          <p>{b.bio}</p>
        </article>
      ))}
    </section>
  );
}
