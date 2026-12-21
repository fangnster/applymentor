import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { placeMatcher, searchPlace, countries } from "../src/location.ts";
const data = JSON.parse(
  readFileSync(new URL("../public/cities.json", import.meta.url)),
);
test("location catalog and regional aliases", () => {
  assert.equal(countries.length, 250);
  assert.equal(new Set(countries).size, 250);
  assert.ok(Object.keys(data).every((code) => countries.includes(code)));
  for (const [country, city, value] of [
    ["AE", "Dubai", "دبي، الإمارات"],
    ["SA", "利雅得", "Riyadh, KSA"],
    ["BR", "Sao Paulo", "São Paulo, Brasil"],
    ["JP", "Tokyo", "東京,日本"],
    ["CN", "", "上海"],
    ["DE", "Munchen", "München, Germany"],
    ["AE", "迪拜", "Dubai, UAE"],
    ["", "New York", "New York, NY"],
    ["AU", "Example Town", "Example Town, Australia"],
  ]) {
    assert.ok(placeMatcher({ country, city }, data)(value), value);
  }
  assert.equal(searchPlace({ country: "SA", city: "利雅得" }, data), "Riyadh");
});
test("reject ambiguous, stale, unknown or mismatched locations", () => {
  const isDubai = placeMatcher({ country: "AE", city: "Dubai" }, data);
  for (const v of [
    "Dubai",
    "Dubai, India",
    "Abu Dhabi, UAE",
    "Relocating to Dubai, UAE",
    "Dubai Office, UAE",
    undefined,
    "",
  ])
    assert.ok(!isDubai(v), v);
  assert.ok(
    !placeMatcher({ country: "CA", city: "" }, data)("San Francisco, CA"),
  );
});
