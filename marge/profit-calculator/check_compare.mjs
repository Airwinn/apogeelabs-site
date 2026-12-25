// Run: node marge/profit-calculator/check_compare.mjs
// The US comparison page: our prices as on the Marge page, the worked sale as in fees.js, FAQ JSON-LD = visible FAQ,
// one read date, banned words, tracked links, sitemap and links to it.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const { feeParts } = createRequire(import.meta.url)("./fees.js");
const rd = (p) => readFileSync(new URL("../../" + p, import.meta.url), "utf8");
const text = (h) => h.replace(/<[^>]+>/g, "").trim();
const main = rd("marge/index.html"), css = rd("assets/css/style.css"), html = rd("marge/reseller-profit-tracker-apps/index.html"), url = "https://apogeelabs.org/marge/reseller-profit-tracker-apps/";

assert.ok(main.includes('href="reseller-profit-tracker-apps/"') && rd("sitemap.xml").includes(`<loc>${url}</loc>`) && html.includes(`rel="canonical" href="${url}"`));
assert.ok(html.match(/<title>(.*?)<\/title>/)[1].length <= 60 && html.match(/name="description" content="(.*?)"/)[1].length <= 160);
const price = (h, plan) => h.match(new RegExp(plan + "(?: is)? (\\$[\\d.]+\\d)"))[1], us = html.match(/<tr class="us">[\s\S]*?<\/tr>/)[0];
for (const plan of ["Pro", "Expert"]) assert.equal(price(us, plan), price(main, plan), plan + " price");
assert.ok(us.includes("up to 15 unsold items") && main.includes("up to 15 unsold items"));
const [, sale, cost, says] = html.match(/data-sale="(\d+)" data-cost="(\d+)">(.*?)<\/p>/), fee = feeParts("poshmark", +sale, null, 0, {}).fee;
assert.ok(says.includes(`fee, $${fee / 100}.`) && says.endsWith(`Net profit: $${(sale - cost - fee) / 100}.`), "worked sale");
const ld = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j["@type"] === "FAQPage");
const faq = html.slice(html.indexOf('<h2 id="faq">'), html.indexOf('<h2 id="more">'));
assert.deepEqual(ld.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), [...faq.matchAll(/<h3>(.*?)<\/h3>\s*<p>(.*?)<\/p>/g)].map((m) => [text(m[1]), text(m[2])]));
assert.deepEqual([...new Set(html.match(/\d+ Dec 2026/g))], ["24 Dec 2026"], "read dates");
assert.doesNotMatch(text(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "")), /free|trial|gratuit|flipfolio/i);
assert.ok(html.includes("?ct=marge_us_compare") && html.includes("utm_campaign%3Dmarge_us_compare"));
// The ring of a focused store button: its text is white, and so is the page.
assert.match(css, /\.btn:focus-visible \{ outline-color: var\(--ink\); \}/);
console.log("comparison page: ok");
