// Run: node marge/profit-calculator/check_platform_pages.mjs
// Checks the 6 platform pages against fees.js and ebay_fees.js: worked-example numbers, banned words, FAQ JSON-LD = visible FAQ,
// canonical, sitemap, tracked links, check dates, title length, main-page links, static freshness.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { feeParts } = require("./fees.js");
const { ebayFee } = require("./ebay_fees.js");
const root = fileURLToPath(new URL("../../", import.meta.url));
const rd = (p) => readFileSync(root + p, "utf8");
let pass = 0, fail = 0;
const eq = (n, g, w) => { if (g === w) pass++; else { fail++; console.log("FAIL", n, "got", g, "want", w); } };
const usd = (c) => (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const text = (h) => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&rsquo;/g, "'").trim();
const sitemap = rd("sitemap.xml"), main = rd("marge/profit-calculator/index.html");
const keys = ["ebay", "poshmark", "whatnot", "mercari", "stockx", "depop"], checked = "24 Dec 2026";
// Depop cites its own loaded pages, under another URL than the main page's Depop line
const depopSrc = ["https://depophelp.zendesk.com/hc/en-us/articles/360001791127", "https://depophelp.zendesk.com/hc/en-gb/articles/360012516318-State-Sales-Tax-in-the-US", "https://depophelp.zendesk.com/hc/en-gb/articles/9253129255569-Boosted-Listings-Policy", "https://news.depop.com/depop-removes-selling-fees-in-the-united-states-evolves-fee-structure/"];
for (const key of keys) {
  const slug = key + "-fee-calculator", html = rd(`marge/${slug}/index.html`), url = `https://apogeelabs.org/marge/${slug}/`;
  eq(key + " canonical", html.includes(`<link rel="canonical" href="${url}">`), true);
  eq(key + " sitemap", sitemap.includes(`<loc>${url}</loc>`), true);
  eq(key + " linked from main", main.includes(`href="/marge/${slug}/"`), true);
  eq(key + " title <=60", html.match(/<title>([^<]*)<\/title>/)[1].length <= 60, true);
  eq(key + " loads shared fees.js", html.includes(`<script src="../profit-calculator/${key === "ebay" ? "ebay_fees" : "fees"}.js"></script>`), true);
  eq(key + " back link", html.includes('href="/marge/profit-calculator/"'), true);
  eq(key + " ct", html.includes(`?ct=marge_us_${key}_calc"`) && html.includes(`utm_campaign%3Dmarge_us_${key}_calc`), true);
  eq(key + " plans line", html.includes("Pro and Expert plans inside the app."), true);
  eq(key + " how items get in", html.includes("How items get in:"), true);
  eq(key + " store buttons", html.includes("Download on the App Store") && html.includes("Get it on Google Play"), true);
  eq(key + " checked date", html.includes(`checked ${checked}`) && !/(6|8|11|19|23) Dec 2026/.test(html), true);
  // sources: the first one, the fee page, must be on the main page with the same date
  const srcs = [...html.matchAll(/<li>([^<]*): <a href="([^"]+)" rel="nofollow noopener">([^<]*)<\/a>, checked ([^<]*)<\/li>/g)];
  if (key === "depop") eq("depop sources = vetted list", JSON.stringify(srcs.map((m) => [m[2], m[3], m[4]])), JSON.stringify(depopSrc.map((u) => [u, u, checked])));
  else for (const m of srcs.slice(0, 1))
    eq(key + " source on main " + m[2], main.includes(`<li>${m[1]}: <a href="${m[2]}" rel="nofollow noopener">${m[2]}</a>, checked ${m[4]}</li>`), true);
  // worked examples
  const rows = [...html.matchAll(/<tr data-platform="(\w+)" data-sale="(\d+)" data-ship="(\d+)"(?: data-level="(\d)")?>([\s\S]*?)<\/tr>/g)];
  eq(key + " example rows", rows.length, { stockx: 6, ebay: 4 }[key] || 3);
  for (const r of rows) {
    const [, pl, sale, ship, level] = r, cells = [...r[5].matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) => text(c[1]));
    if (pl === "ebay") {
      const a = ebayFee("most", "none", +sale, 0, 6).fee, b = ebayFee("most", "basic", +sale, 0, 6).fee;
      eq(`ebay ${sale} row`, cells.join(), [+sale, a, sale - a, b, sale - b].map(usd).join());
      continue;
    }
    const p = feeParts(pl, +sale, null, +ship, { stockxLevel: level });
    const left = pl === "stockx" ? +sale - p.fee - 500 : pl === "poshmark" ? +sale - p.fee : +sale + p.ship - p.fee;
    eq(`${key} ${sale} fee cell`, cells.includes(usd(p.fee)), true);
    eq(`${key} ${sale} left cell`, cells[cells.length - 1], usd(left));
    eq(`${key} ${sale} sale cell`, cells[0], usd(+sale));
    if (pl === "stockx") eq(`${key} ${sale} L${level} min cell`, cells[3].startsWith(p.minApplied ? "Yes" : "No"), true);
  }
  // FAQ JSON-LD equals visible FAQ
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j["@type"] === "FAQPage");
  const faqHtml = html.slice(html.indexOf('<h2 id="faq">'), html.indexOf('<h2 id="more">'));
  const vis = [...faqHtml.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [text(m[1]), text(m[2])]);
  eq(key + " faq count", ld.mainEntity.length, key === "ebay" ? 5 : 4);
  for (const k of keys) if (k !== key) eq(`${key} links ${k}`, html.includes(`href="/marge/${k}-fee-calculator/"`), true);
  eq(key + " links tax pages", html.includes('href="/marge/1099-k-checker/"') && html.includes('href="/marge/reseller-spreadsheet/"'), true);
  eq(key + " description <=160", html.match(/<meta name="description" content="([^"]*)">/)[1].length <= 160, true);
  eq(key + " faq = visible", JSON.stringify(ld.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])), JSON.stringify(vis));
  // banned words in visible text
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
  for (const w of [/free/i, /trial/i, /gratuit/i, /flipfolio/i]) eq(`${key} banned ${w}`, w.test(visible), false);
  if (key === "depop") {
    eq("depop names 12% boost", /Boosted listings cost 12% on top/.test(visible) && /12% for listings created from 23 March 2026,/.test(visible) && !/8% on older/.test(visible), true);
    eq("depop tax note", visible.includes("leaves sales tax out, so the real fee is slightly higher, by 3.3% of the tax"), true);
  }
  if (key === "whatnot") eq("whatnot half commission, both fees", visible.includes("the same sale pays $3.26") && visible.includes("On a $50.00 sale the fee is $3.75 instead of $5.75"), true);
  if (key === "stockx") eq("stockx Live: half fee said, no column of full rates", visible.includes("pay half of it until 31 January 2027") && visible.includes("those who start from 1 January 2027 pay it in full") && !visible.includes("StockX Live transaction fee"), true);
  if (key === "whatnot") eq("whatnot tier is all categories", visible.includes("Your tier is your total sales in all categories over four weeks"), true);
  if (key === "whatnot") eq("whatnot coins and tax", visible.includes("coins pay a 4% commission instead of 8%") && visible.includes("by 2.9% of the tax"), true);
  eq(key + " no fake social proof", /review|rated|stars?\b|users|testimonial/i.test(visible.replace(/top.rated/gi, "")), false);
}
// every calculator answers first: title, price and cost, result; everything else comes after
const formOf = (p) => { const h = rd(p); return h.slice(h.indexOf("<h1>"), h.indexOf("</form>")); };
for (const p of ["marge/profit-calculator/index.html", ...keys.map((k) => `marge/${k}-fee-calculator/index.html`), "marge/fr/calculer-benefice-vinted/index.html"]) {
  const before = formOf(p).split('<dl class="result"')[0].replace(/<label id="stockx-level-wrap" hidden[\s\S]*?<\/label>/, "");
  eq(p + " result right under price and cost", /name="sale"[\s\S]*name="(cost|buy)"/.test(before) && !/<h2|class="(answer|lead)"|name="(ship|label|supplies|pack)"/.test(before), true);
}
eq("main banned (platform section)", /free|trial|gratuit/i.test(main.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ")), false);
eq("static pages fresh", spawnSync("node", [fileURLToPath(new URL("./build_static.mjs", import.meta.url)), "--check"]).status, 0);
console.log(`pass ${pass}, fail ${fail}`);
process.exit(fail ? 1 : 0);
