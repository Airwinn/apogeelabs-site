// Run from the repo root: node marge/profit-calculator/check_sheet.mjs
// Checks marge/reseller-spreadsheet/: head tags, the CSV template against the page table and fees.js,
// FAQ JSON-LD = visible FAQ, internal links and anchors resolve to files, IRS sources, banned words, sitemap.
import { createRequire } from "node:module";
import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { feeCents } = require("./fees.js");
const root = fileURLToPath(new URL("../../", import.meta.url));
const rd = (p) => readFileSync(root + p, "utf8");
const slug = "reseller-spreadsheet", dir = `marge/${slug}/`, url = `https://apogeelabs.org/${dir}`;
const html = rd(dir + "index.html"), csv = rd(dir + "reseller-spreadsheet.csv");
let pass = 0, fail = 0;
const eq = (n, g, w) => { if (g === w) pass++; else { fail++; console.log("FAIL", n, "got", g, "want", w); } };
const dec = (s) => s.replace(/&amp;/g, "&").replace(/&rsquo;/g, "'").replace(/&quot;/g, '"');
const text = (h) => dec(h.replace(/<[^>]+>/g, "")).trim();
const money = (c) => (c / 100).toFixed(2);

// head
const title = html.match(/<title>([^<]*)<\/title>/)[1];
const desc = html.match(/<meta name="description" content="([^"]*)">/)[1];
eq("title", title, "Reseller Spreadsheet Template for Google Sheets and Excel");
eq("title 45-60", title.length >= 45 && title.length <= 60, true);
eq("description < 155", desc.length < 155, true);
eq("og/twitter title", html.includes(`<meta property="og:title" content="${title}">`) && html.includes(`<meta name="twitter:title" content="${title}">`), true);
eq("og/twitter description", html.includes(`<meta property="og:description" content="${desc}">`) && html.includes(`<meta name="twitter:description" content="${desc}">`), true);
eq("canonical", html.includes(`<link rel="canonical" href="${url}">`), true);
eq("og:url", html.includes(`<meta property="og:url" content="${url}">`), true);
eq("one h1", (html.match(/<h1>/g) || []).length, 1);
const others = readdirSync(root + "marge", { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== slug && existsSync(`${root}marge/${d.name}/index.html`));
eq("title unique", others.every((d) => !rd(`marge/${d.name}/index.html`).includes(`<title>${title}</title>`)), true);
eq("works without JS (no inline script but the js class)", [...html.matchAll(/<script(?![^>]*ld\+json)(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join(), 'document.documentElement.classList.add("js");');

// CSV: header + one example row, same as the page table, numbers from fees.js
eq("csv no quotes", csv.includes('"'), false);
const lines = csv.split(/\r?\n/).filter(Boolean).map((l) => l.split(","));
eq("csv 2 lines", lines.length, 2);
eq("csv 13 fields", lines.every((l) => l.length === 13), true);
const rows = [...html.match(/<tbody id="sheet-columns">([\s\S]*?)<\/tbody>/)[1].matchAll(/<tr><td><strong>([^<]+)<\/strong><\/td><td>[\s\S]*?<\/td><td>([^<]*)<\/td><\/tr>/g)];
eq("csv header = page columns", lines[0].join("|"), rows.map((r) => dec(r[1])).join("|"));
eq("csv example = page example", lines[1].join("|"), rows.map((r) => r[2]).join("|"));
const col = Object.fromEntries(lines[0].map((h, i) => [h, lines[1][i]]));
const c = (k) => Math.round(Number(col[k]) * 100);
const fee = feeCents("ebay", c("Sold price"), null, c("Buyer-paid shipping"));
// Marge 1.5.9 maps "Cost" and "Shipping cost" by exact header; "Cost (with tax)" and "Shipping label you paid" import wrongly
eq("headers the app import reads", lines[0].includes("Cost") && lines[0].includes("Shipping cost") && !/label you paid/i.test(csv), true);
eq("platform is eBay", col["Platform"], "eBay");
eq("fee from fees.js", col["Platform fees"], money(fee));
const profit = c("Sold price") + c("Buyer-paid shipping") - fee - c("Cost") - c("Shipping cost") - c("Other costs");
eq("profit", col["Profit"], money(profit));
eq("days to sell", Number(col["Days to sell"]), (Date.parse(col["Date sold"]) - Date.parse(col["Date bought"])) / 864e5);
for (const t of [`$${money(fee)}</strong> before sales tax.`, "Got a Form 1099-K? It shows the gross amount, not your profit.", "as plain values. Paste the two <a href=\"#formula\">formulas below</a>", "Facebook Marketplace local pickup:</strong> no fee and no shipping", "sold items are never limited", "Most columns of the sheet have a place in Marge", "<td>Shipping the buyer paid, on the sale screen for eBay, Mercari, Depop, Whatnot and Facebook Marketplace.", "add Buyer-paid shipping to Sold price on each sold row ($53.00 in the example)", `$${money(profit)}</strong>`, "$53.00 &times; 13.6% = $7.21, plus $0.40", "eBay fee rule checked 23 Dec 2026", "IRS pages and eBay fee rule checked 23 Dec 2026", '=IF(E2="","",G2+H2-I2-D2-J2-K2)', 'href="reseller-spreadsheet.csv" download'])
  eq("text has " + t, html.includes(t), true);

// FAQ JSON-LD = visible FAQ, with the question wording from the AI-answer baseline (q07, q08, q10)
const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const faq = lds.find((j) => j["@type"] === "FAQPage");
const faqHtml = html.slice(html.indexOf('<h2 id="faq">'), html.indexOf('<h2 id="sources">'));
const vis = [...faqHtml.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [text(m[1]), text(m[2])]);
eq("faq 3-4", faq.mainEntity.length >= 3 && faq.mainEntity.length <= 4, true);
eq("faq = visible", JSON.stringify(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])), JSON.stringify(vis));
for (const q of ["Should I track my reselling business in a spreadsheet or use an app?", "How do I keep track of cost of goods and profit for my reselling side hustle?", "I flip thrift store finds part time. What's the easiest way to know my real profit for taxes?"])
  eq("faq has " + q.slice(0, 30), faq.mainEntity.some((e) => e.name === q), true);
eq("breadcrumb ends here", lds.find((j) => j["@type"] === "BreadcrumbList").itemListElement.at(-1).item, url);

// every internal href/src resolves to a file on this branch, every #anchor to an id
const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
for (const [, ref] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (/^(https?:|mailto:)/.test(ref)) continue;
  if (ref.startsWith("#")) { eq("anchor " + ref, ids.has(ref.slice(1)), true); continue; }
  let p = ref.split("#")[0];
  p = p.startsWith("/") ? root + p.slice(1) : fileURLToPath(new URL(p, "file://" + root + dir));
  if (existsSync(p) && statSync(p).isDirectory()) p += (p.endsWith("/") ? "" : "/") + "index.html";
  eq("resolves " + ref, existsSync(p), true);
}
for (const s of ["profit-calculator", "ebay-fee-calculator", "poshmark-fee-calculator", "mercari-fee-calculator", "depop-fee-calculator", "stockx-fee-calculator", "whatnot-fee-calculator", "1099-k-checker"])
  eq("links " + s, html.includes(`href="/marge/${s}/"`), true);

// taxes: each IRS link is irs.gov and listed in Sources; the 1099-K point links our checker; one disclaimer
const taxes = html.slice(html.indexOf('<h2 id="taxes">'), html.indexOf('<h2 id="spreadsheet-or-app">'));
const srcList = html.slice(html.indexOf('<h2 id="sources">'));
const irs = [...taxes.matchAll(/href="(https:[^"]+)"/g)].map((m) => m[1]);
eq("taxes cites 6 IRS pages", new Set(irs).size, 6);
for (const u of new Set(irs)) {
  eq("irs.gov " + u, u.startsWith("https://www.irs.gov/"), true);
  eq("in Sources " + u, srcList.includes(`href="${u}"`), true);
}
// the start-plus-purchases-minus-end formula is cited to Publication 334 (the Schedule C instructions do not spell it out)
eq("COGS formula cites Pub 334", /lines 35 to 42; <a href="https:\/\/www\.irs\.gov\/publications\/p334"/.test(taxes), true);
eq("1099-K point links checker", taxes.includes('href="/marge/1099-k-checker/"'), true);
eq("not tax advice once", (html.match(/not tax advice/gi) || []).length, 1);
eq("check with a tax pro once", (html.match(/check with a tax pro/gi) || []).length, 1);

// Marge block: store links as on the other US pages, honest import line
eq("App Store ct", html.includes('href="https://apps.apple.com/app/id6776045609?ct=marge_us_sheet"'), true);
eq("Play utm", html.includes('href="https://play.google.com/store/apps/details?id=com.flipfolio.flipfolio&referrer=utm_source%3Dapogeelabs%26utm_medium%3Dweb%26utm_campaign%3Dmarge_us_sheet"'), true);
eq("no account connection", html.includes("Marge does not connect to your eBay, Poshmark or other marketplace accounts."), true);
eq("Expert said paid", html.includes("Expert, a paid plan") && html.includes("Pro and Expert are paid plans inside the app."), true);

// banned words anywhere a reader or a crawler can see them; the Play package id is exempt
const scan = html.replace(/com\.flipfolio\.flipfolio/g, "") + csv;
for (const w of [/free/i, /trial/i, /no credit card/i, /gratuit/i, /flipfolio/i, /\bAI\b/, /seller ?ledger|vendoo|flipwise|3dsellers|list ?perfectly|reseller genie|crosslist|resellerfeecalculator/i])
  eq("banned " + w, w.test(scan), false);

// sitemap, and the profit calculator links here once
eq("sitemap has URL", rd("sitemap.xml").includes(`<loc>${url}</loc>`), true);
eq("calculator links here once", rd("marge/profit-calculator/index.html").split(`href="/marge/${slug}/"`).length - 1, 1);
console.log(`pass ${pass}, fail ${fail}`);
process.exit(fail ? 1 : 0);
