// node ribh/src/check.mjs   Fails when the sums, the numbers, the sources or the pages are wrong. No network.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { COUNTRIES, EXAMPLE, pages } from "./build.mjs";

const cod = createRequire(import.meta.url)("../cod.js");
const root = fileURLToPath(new URL("..", import.meta.url));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
const sum = (o) => cod.codProfit({ sell: 0, buy: 0, delivery: 0, fee: 0, pct: 0, back: 0, ads: 0, refused: 0, ...o });

// 1. The sums, worked out by hand.
near(sum({ sell: 150, buy: 60, delivery: 22, pct: 2.5, ads: 10 }).left, 100 * (150 - 60 - 22 - 3.75 - 10));
near(sum(EXAMPLE).left, 5425);
near(sum({ ...EXAMPLE, refused: 20 }).left, 80 * (150 - 60 - 3.75) - 100 * (22 + 10) - 20 * 22);
near(sum({ ...EXAMPLE, refused: 20 }).perDelivered, 40.75);
near(sum({ ...EXAMPLE, refused: 20, back: 0 }).left, 3700);
near(sum({ ...cod.COD_COUNTRIES.QA.ex, refused: 20 }).perDelivered, 34.25);
// Same answer as the older calculator (ribh-web pull request 63): 10 sent, 2 refused, 250 / 90 / 35 + 45 leaves 480.
near(sum({ sell: 250, buy: 90, delivery: 35, ads: 45, refused: 20 }).left / 10, 480);
// Everything refused: delivery, ads and returns are still paid, and there is no delivered order to divide by.
near(sum({ ...EXAMPLE, refused: 100, back: 5 }).left, -100 * (22 + 10 + 5));
assert.equal(sum({ ...EXAMPLE, refused: 100 }).perDelivered, null);
// The lines shown add up to what is left.
const l = sum({ sell: 12.345, buy: 4.5, delivery: 1.25, fee: 0.3, pct: 1.5, back: 0.75, ads: 0.6, refused: 13 });
near(l.collected - l.goods - l.delivery - l.collection - l.ads, l.left);

// 2. Decimals and digits of each country.
const decimals = { SAR: 2, AED: 2, QAR: 2, EGP: 2, KWD: 3, BHD: 3, OMR: 3, JOD: 3, IQD: 0 };
for (const [cur, d] of Object.entries(decimals)) assert.equal(cod.codDecimals(cur), d, cur);
assert.deepEqual(Object.values(cod.COD_COUNTRIES).map((c) => c.cur).sort(), Object.keys(decimals).sort());
for (const [cur, d] of [["TND", 3], ["LBP", 0], ["YER", 0], ["JPY", 0], ["USD", 2], ["EUR", 2]]) assert.equal(cod.codDecimals(cur), d, cur);
assert.match(cod.codMoney(4.4375, "KWD", "en"), /4\.438/);
assert.match(cod.codMoney(12.5, "KWD", "en"), /12\.500/);
for (const iso of ["SA", "AE"]) assert.match(cod.codMoney(44.99, "USD", cod.codLocale("ar", iso)), /(٤٤٫٩٩|44\.99)\s\$$/);
assert.match(cod.codMoney(4.4375, "KWD", cod.codLocale("ar", "KW")), /٤٫٤٣٨/);
assert.match(cod.codMoney(11250.4, "IQD", cod.codLocale("ar", "IQ")), /١١٬٢٥٠(?!٫)/);
assert.match(cod.codMoney(46.25, "AED", cod.codLocale("ar", "AE")), /46\.25/);
assert.doesNotMatch(cod.codMoney(-0.0001, "KWD", "en"), /-/);
for (const [typed, value] of [["12.5", 12.5], ["12,5", 12.5], ["١٢٫٥", 12.5], ["۱۲٫۵", 12.5], ["١٬٥٠٠", 1500], ["1,500", 1500], ["1,234,567.25", 1234567.25], [" 7 ", 7], [".5", 0.5], ["0", 0], ["", null], ["-3", null], ["abc", null], ["1.2.3", null]])
  assert.equal(cod.codParse(typed), value, typed);
// The same typing gives the app's amount in each currency (parseToMinor in lib/core/utils/money.dart).
for (const [typed, cur, value] of [
  ["12,500", "KWD", 12.5], ["12.500", "KWD", 12.5], ["١٢٫٥٠٠", "KWD", 12.5], ["١،٥٠٠", "KWD", 1.5], ["1,234.500", "KWD", 1234.5], ["1,234,500", "KWD", 1234500],
  ["45.000", "IQD", 45000], ["45,000", "IQD", 45000], ["٤٥٫٠٠٠", "IQD", 45000], ["٤٥٬٠٠٠", "IQD", 45000], ["1.250.000", "IQD", 1250000],
  ["1.500", "SAR", 1500], ["1.500,75", "SAR", 1500.75], ["0,125", "SAR", 0.125], ["12,", "SAR", 12], ["1234,567", "SAR", null], [",", "SAR", null], ["1,23,456", "SAR", null]])
  assert.equal(cod.codParse(typed, cod.codDecimals(cur)), value, typed + " " + cur);

// 3. The pages.
assert.equal(Object.keys(pages).length, 6);
const map = readFileSync(root + "../sitemap.xml", "utf8");
for (const [file, html] of Object.entries(pages)) {
  assert.equal(readFileSync(root + file, "utf8"), html, file + " is old: run node ribh/src/build.mjs");
  const ar = !file.startsWith("en/"), seen = html.replace(/<(script|style)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ");
  assert.ok(html.includes(ar ? '<html lang="ar" dir="rtl">' : '<html lang="en" dir="ltr">'), file);
  assert.doesNotMatch(seen, /undefined|NaN|[{}#]/, file + ": unfilled text");
  assert.doesNotMatch(html, /ChatGPT/, file + ": working note in a public page");
  assert.doesNotMatch(seen, /\b(free|gratis|gratuit|trial|morocco|maroc|darija|dirhams? marocain|MAD)\b|مجان|تجرب|تجريب|بلا مقابل|المغرب|الدارجة/i, file + ": banned word");
  assert.ok(html.includes(`<a href="https://privacy.ribh.ma/${ar ? "ar.html" : ""}">`), file + ": privacy policy in another language");
  if (ar && !file.includes("costs")) assert.doesNotMatch(seen, /\d/, file + ": 0123 in an Arabic page");
  assert.ok(html.includes(`<title>`) && html.match(/<title>(.*?)<\/title>/)[1].length <= 60, file + ": title");
  assert.ok(html.match(/name="description" content="(.*?)"/)[1].length <= 160, file + ": description");
  assert.ok(map.includes(html.match(/rel="canonical" href="(.*?)"/)[1] + "</loc>"), file + ": not in the sitemap");
  for (const [, url] of html.matchAll(/(?:href|src)="\/ribh\/([^"?#]*)/g)) assert.ok(existsSync(root + url + (url === "" || url.endsWith("/") ? "index.html" : "")), file + " links to " + url);
}
assert.ok(pages["index.html"].includes('id="support"'), "the App Store support address is /ribh/#support");

// 4. The guide: every number that is not in the text of a source line has a source, and a card without a source shows no number.
for (const [iso, c] of Object.entries(COUNTRIES)) {
  const texts = ["delivery", "collection", "back", "share"].filter((k) => c[k]);
  if (!Object.keys(c.sources).length) assert.equal(texts.length, 0, iso + " has a text but no source");
  for (const url of Object.values(c.sources)) assert.match(url, /^https:\/\//);
}
const en = JSON.parse(readFileSync(root + "src/en.json", "utf8")), ar = JSON.parse(readFileSync(root + "src/ar.json", "utf8"));
const flat = (d, p = "") => Object.entries(d).flatMap(([k, v]) => (typeof v === "object" ? flat(v, p + k + ".") : [[p + k, v]]));
const nums = (s) => [...s.matchAll(/#([^#]+)#/g)].map((m) => m[1]).sort();
const A = Object.fromEntries(flat(ar)), E = Object.fromEntries(flat(en));
assert.deepEqual(Object.keys(A).sort(), Object.keys(E).sort());
for (const [k, v] of Object.entries(E)) {
  assert.doesNotMatch(A[k].replace(/#[^#]+#/g, ""), /\d/, "bare digit in " + k);
  if (nums(v).length) assert.deepEqual(nums(A[k]), nums(v), "numbers differ in " + k);
  if (k.startsWith("upd_")) assert.deepEqual(nums(A[k]), (v.match(/\d+/g) ?? []).sort(), "date differs in " + k);
}
// The calculator starts from the prices the guide quotes.
const has = (key, n) => assert.ok(nums(E[key]).includes(String(n)), key + " does not quote " + n);
const X = Object.fromEntries(Object.entries(cod.COD_COUNTRIES).map(([k, c]) => [k, c.ex]));
has("sa_delivery", X.SA.delivery); has("sa_collection", X.SA.fee); has("sa_collection", X.SA.pct + "%");
has("ae_delivery", X.AE.delivery); has("ae_collection", X.AE.pct + "%"); has("ae_delivery", X.AE.back);
has("qa_delivery", X.QA.delivery); has("qa_collection", X.QA.fee); has("qa_back", X.QA.back); has("eg_delivery", X.EG.delivery); has("eg_back", X.EG.back);
has("jo_delivery", X.JO.delivery); has("iq_delivery", X.IQ.delivery.toLocaleString("en"));
// The worked example says what the sums say.
for (const n of [EXAMPLE.sell, EXAMPLE.buy, EXAMPLE.delivery, EXAMPLE.back, EXAMPLE.ads, EXAMPLE.pct + "%"]) has("example_p", n);
has("example_end", (sum(EXAMPLE).left - sum({ ...EXAMPLE, refused: 20 }).left).toLocaleString("en"));
assert.ok(pages["en/cod-costs/index.html"].includes("5,425") && pages["en/cod-costs/index.html"].includes("3,260"));
assert.deepEqual({ ...EXAMPLE }, X.AE);

// "Courier prices in six countries": as many as have a source and a named courier or paper.
assert.equal(Object.keys(en.names).length, 6);
assert.match(en.app_costs_p, /six countries/);
assert.match(readFileSync(root + "../_config.yml", "utf8"), /^  - ribh\/src$/m, "ribh/src would be served to everybody");

// 5. One icon file.
assert.deepEqual(readdirSync(root).filter((f) => /icon/.test(f)), ["icon.png"]);
console.log("ribh pages: ok");
