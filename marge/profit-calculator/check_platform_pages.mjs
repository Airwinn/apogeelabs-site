// Run: node marge/profit-calculator/check_platform_pages.mjs
// Checks the 5 platform pages against fees.js: worked-example numbers, banned words, FAQ JSON-LD = visible FAQ,
// canonical, sitemap, tracked links, check dates, title length, main-page links, static freshness.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { feeParts } = require("./fees.js");
const root = fileURLToPath(new URL("../../", import.meta.url));
const rd = (p) => readFileSync(root + p, "utf8");
let pass = 0, fail = 0;
const eq = (n, g, w) => { if (g === w) pass++; else { fail++; console.log("FAIL", n, "got", g, "want", w); } };
const usd = (c) => (c / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const text = (h) => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&rsquo;/g, "'").trim();
const sitemap = rd("sitemap.xml"), main = rd("marge/profit-calculator/index.html");
const checked = { poshmark: "6 Dec 2026", whatnot: "19 Dec 2026", mercari: "8 Dec 2026", stockx: "8 Dec 2026", depop: "11 Dec 2026" };
// Depop cites its own loaded pages (checked 11 Dec 2026), not the main page's older Depop line
const depopSrc = ["https://depophelp.zendesk.com/hc/en-us/articles/360001791127", "https://depophelp.zendesk.com/hc/en-gb/articles/360012516318-State-Sales-Tax-in-the-US", "https://depophelp.zendesk.com/hc/en-gb/articles/9253129255569-Boosted-Listings-Policy", "https://news.depop.com/depop-removes-selling-fees-in-the-united-states-evolves-fee-structure/"];
for (const key of Object.keys(checked)) {
  const slug = key + "-fee-calculator", html = rd(`marge/${slug}/index.html`), url = `https://apogeelabs.org/marge/${slug}/`;
  eq(key + " canonical", html.includes(`<link rel="canonical" href="${url}">`), true);
  eq(key + " sitemap", sitemap.includes(`<loc>${url}</loc>`), true);
  eq(key + " linked from main", main.includes(`href="/marge/${slug}/"`), true);
  eq(key + " title <=60", html.match(/<title>([^<]*)<\/title>/)[1].length <= 60, true);
  eq(key + " loads shared fees.js", html.includes('<script src="../profit-calculator/fees.js"></script>'), true);
  eq(key + " back link", html.includes('href="/marge/profit-calculator/"'), true);
  eq(key + " ct", html.includes(`?ct=marge_us_${key}_calc"`) && html.includes(`utm_campaign%3Dmarge_us_${key}_calc`), true);
  eq(key + " plans line", html.includes("Pro and Expert plans inside the app."), true);
  eq(key + " how items get in", html.includes("How items get in:"), true);
  eq(key + " store buttons", html.includes("Download on the App Store") && html.includes("Get it on Google Play"), true);
  eq(key + " checked date", html.includes(`checked ${checked[key]}`) && !html.includes("6 to 19 Dec"), true);
  // sources: exact URL + date line must exist on the main page too
  const srcs = [...html.matchAll(/<li>([^<]*): <a href="([^"]+)" rel="nofollow noopener">([^<]*)<\/a>, checked ([^<]*)<\/li>/g)];
  if (key === "depop") eq("depop sources = vetted list", JSON.stringify(srcs.map((m) => [m[2], m[3], m[4]])), JSON.stringify(depopSrc.map((u) => [u, u, checked.depop])));
  else for (const m of srcs)
    eq(key + " source on main " + m[2], main.includes(`<li>${m[1]}: <a href="${m[2]}" rel="nofollow noopener">${m[2]}</a>, checked ${m[4]}</li>`), true);
  // worked examples
  const rows = [...html.matchAll(/<tr data-platform="(\w+)" data-sale="(\d+)" data-ship="(\d+)"(?: data-level="(\d)")?>([\s\S]*?)<\/tr>/g)];
  eq(key + " 3 or 6 example rows", rows.length, key === "stockx" ? 6 : 3);
  for (const r of rows) {
    const [, pl, sale, ship, level] = r, cells = [...r[5].matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) => text(c[1]));
    const p = feeParts(pl, +sale, null, +ship, { stockxLevel: level });
    const left = pl === "stockx" ? +sale - p.fee - 500 : pl === "poshmark" ? +sale - p.fee : +sale + p.ship - p.fee;
    eq(`${key} ${sale} fee cell`, cells.includes(usd(p.fee)), true);
    eq(`${key} ${sale} left cell`, cells[cells.length - 1], usd(left));
    eq(`${key} ${sale} sale cell`, cells[0], usd(+sale));
    if (pl === "stockx") eq(`${key} ${sale} L${level} min cell`, cells[3].startsWith(p.minApplied ? "Yes" : "No"), true);
  }
  // FAQ JSON-LD equals visible FAQ
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j["@type"] === "FAQPage");
  const faqHtml = html.slice(html.indexOf('<h2 id="faq">'), html.indexOf("</p>", html.indexOf("Selling on more than")));
  const vis = [...faqHtml.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [text(m[1]), text(m[2])]);
  eq(key + " faq count 3-4", ld.mainEntity.length >= 3 && ld.mainEntity.length <= 4, true);
  eq(key + " faq = visible", JSON.stringify(ld.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])), JSON.stringify(vis));
  // banned words in visible text
  const visible = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
  for (const w of [/free/i, /trial/i, /gratuit/i, /flipfolio/i]) eq(`${key} banned ${w}`, w.test(visible), false);
  if (key === "depop") {
    eq("depop names 12% boost", /Boosted listings cost 12% on top/.test(visible) && /12% for listings created from 23 March 2026 \(8% on older listings\)/.test(visible), true);
    eq("depop tax note", visible.includes("leaves sales tax out, so the real fee is slightly higher, by 3.3% of the tax"), true);
  }
  if (key === "whatnot") eq("whatnot coins and tax", visible.includes("coins pay a 4% commission instead of 8%") && visible.includes("by 2.9% of the tax"), true);
  eq(key + " no fake social proof", /review|rated|stars?\b|users|testimonial/i.test(visible), false);
}
eq("main banned (platform section)", /free|trial|gratuit/i.test(main.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ")), false);
eq("static pages fresh", spawnSync("node", [fileURLToPath(new URL("./build_static.mjs", import.meta.url)), "--check"]).status, 0);
console.log(`pass ${pass}, fail ${fail}`);
process.exit(fail ? 1 : 0);
