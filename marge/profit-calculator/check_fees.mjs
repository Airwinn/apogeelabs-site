// Run: node marge/profit-calculator/check_fees.mjs
// 13 US cases from flipfolio test/marketplace_fees_us_test.dart (branch fix/marge-us-fee-presets),
// plus ad-rate and StockX-level cases, plus a scan of index.html for banned words.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url);
const { feeCents, adFeeCents, STOCKX_LEVELS, whatnotHalfPrice } = require("./fees.js");
const { ebayFee } = require("./ebay_fees.js");
let pass = 0, fail = 0;
const eq = (name, got, want) => {
  if (got === want) pass++; else { fail++; console.log("FAIL", name, "got", got, "want", want); }
};
// the 13 app cases
eq("stockx 100", feeCents("stockx", 10000), 1200);
eq("stockx 20 min", feeCents("stockx", 2000), 500);
eq("posh 14.99", feeCents("poshmark", 1499), 295);
eq("posh 15", feeCents("poshmark", 1500), 300);
eq("posh 40", feeCents("poshmark", 4000), 800);
eq("ebay 10", feeCents("ebay", 1000), 166);
eq("ebay 10.01", feeCents("ebay", 1001), 176);
eq("ebay 50", feeCents("ebay", 5000), 720);
eq("whatnot 50", feeCents("whatnot", 5000), 575);
eq("fb 5", feeCents("facebook", 500), 80);
eq("fb 20", feeCents("facebook", 2000), 200);
eq("mercari 50", feeCents("mercari", 5000), 500);
eq("depop 100", feeCents("depop", 10000), 375);
// StockX levels (3% processing + 9/8.5/8/7.5/7% transaction), $5.00 minimum
const want = { 1: 1200, 2: 1150, 3: 1100, 4: 1050, 5: 1000 };
for (const l of [1, 2, 3, 4, 5]) eq("stockx L" + l, feeCents("stockx", 10000, null, 0, { stockxLevel: l }), want[l]);
eq("stockx L5 min", feeCents("stockx", 4000, null, 0, { stockxLevel: 5 }), 500);
eq("stockx bad level -> L1", feeCents("stockx", 10000, null, 0, { stockxLevel: 9 }), 1200);
eq("stockx 5 levels only", Object.keys(STOCKX_LEVELS).length, 5);
// Whatnot: half commission from 24 to 26 December 2026, processing unchanged. By hand on $50: 4% = $2.00, 2.9% = $1.45, + $0.30 = $3.75
const wn = (sale, ship, whatnotCommission) => feeCents("whatnot", sale, null, ship, { whatnotCommission });
eq("whatnot 50 half", wn(5000, 0, 4), 375);
eq("whatnot 500 half", wn(50000, 0, 4), 3480);
eq("whatnot 40+7 half", wn(4000, 700, "4"), 326);
eq("whatnot coins half", wn(5000, 0, 2), 275);
eq("whatnot bad commission -> 8%", wn(5000, 0, 0), 575);
for (const [when, on] of [[[2026, 11, 23, 23, 59, 59], false], [[2026, 11, 24], true], [[2026, 11, 26, 23, 59, 59], true], [[2026, 11, 27], false], [[2027, 11, 25], false]])
  eq("whatnot half price on " + when, whatnotHalfPrice(new Date(...when)), on);
// ad rate: eBay only, on item + buyer shipping, default 0
eq("ad default", adFeeCents("ebay", 4000, 0, 0), 0);
eq("ad 5% on 40", adFeeCents("ebay", 4000, 0, 5), 200);
eq("ad 5% on 40+8 ship", adFeeCents("ebay", 4000, 800, 5), 240);
eq("ad ebay sneakers 10%", adFeeCents("ebay_sneakers", 20000, 0, 10), 2000);
for (const p of ["poshmark", "mercari", "depop", "stockx", "whatnot", "facebook", "facebook_local", "custom"])
  eq("no ad on " + p, adFeeCents(p, 4000, 0, 10), 0);
eq("ad rate clamp", adFeeCents("ebay", 4000, 0, 500), 4000);
eq("ad NaN", adFeeCents("ebay", 4000, 0, NaN), 0);
// eBay sneakers: no fee on the buyer's shipping (Authenticity Guarantee) and the $150 line is the item
eq("sneakers 140+14.95 ship -> standard on item", feeCents("ebay_sneakers", 14000, null, 1495), 1944);
eq("sneakers 140+9.99 ship -> standard on item", feeCents("ebay_sneakers", 14000, null, 999), 1944);
eq("sneakers 149.99 no ship -> standard", feeCents("ebay_sneakers", 14999, null, 0), 2080);
eq("sneakers 150 -> 8%", feeCents("ebay_sneakers", 15000, null, 0), 1200);
eq("sneakers 100+50 ship -> standard on item", feeCents("ebay_sneakers", 10000, null, 5000), 1400);
eq("sneakers 200+14.95 ship -> 8% on item", feeCents("ebay_sneakers", 20000, null, 1495), 1600);
// page text
const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
// the first lines of the page: every figure is the fee code's
eq("answer line", html.match(/<p id="answer">([^<]*)<\/p>/)[1].startsWith("On a $45.00 sale, before sales tax, " + [["eBay takes", "ebay"], ["Poshmark", "poshmark"], ["Mercari", "mercari"], ["Depop", "depop"]].map(([n, k]) => `${n} $${(feeCents(k, 4500) / 100).toFixed(2)}`).join(", ") + ` and Whatnot $${(feeCents("whatnot", 4500) / 100).toFixed(2)} at its usual 8% commission.`), true);
// default example: $45 eBay clothing flip, $12 cost, $6 label, $0.50 supplies
eq("default fee", feeCents("ebay", 4500), 652);
eq("$20 with 6% tax, the eBay page's figure", ebayFee("most", "none", 2000, 0, 6).fee, 328);
eq("/marge/ example says before sales tax", readFileSync(new URL("../index.html", import.meta.url), "utf8").includes("Before sales tax the fee is $6.52"), true);
eq("default profit", 4500 - 652 - 1200 - 600 - 50, 1998);
eq("whatnot item+ship", feeCents("whatnot", 5000, null, 1000), 575 + 29);
for (const t of ["$6.52 platform fee", "$25.02", "$19.98", "44% margin", "167% ROI", "8% commission", "Verified Marketplace", "$7,500", "2.35%", "15.3%", "vinyl", "ct=marge_us_calc", "utm_campaign%3Dmarge_us_calc", "does not connect to your eBay", "Coins pay 4%, not 8%", 'f.elements.ship.value = { poshmark: "0", stockx: "5.00" }[platform] || "6"', "$50.00 sale: $5.75 fee ($44.25 left). December 24 to 26, 2026: $3.75 ($46.25 left).", "For a pair under $150.00 not sold", 'href="/marge/ebay-fee-calculator/"', "Texas sellers still pay tax on Whatnot's processing fee and on eBay Store subscriptions", "with 6% tax the fee is $3.28", "last read 6 Dec 2026", "could not confirm the local pickup rule on a Meta page", "(CSV or Excel)", "Depop's and Whatnot's processing fees", 'under "Shipping the buyer paid"', "This page works out one sale and forgets it", "on the Expert plan, a yearly tax summary", "Pro and Expert plans inside the app."])
  eq("text has " + t, html.includes(t), true);
for (const u of ["https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822", "https://www.ebay.com/help/selling/ebay-advertising/promoted-listings/general-campaign-strategy?id=4164", "https://support.poshmark.com/s/article/297755057", "https://www.mercari.com/us/help_center/article/169/", "https://depophelp.zendesk.com/hc/en-us/articles/360001791127-Seller-fees-and-charges", "https://stockx.com/help/articles/what-are-stockxs-fees-for-sellers", "https://stockx.com/help/articles/how-much-does-shipping-cost-for-sellers", "https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees", "https://www.facebook.com/legal/merchant_policies"])
  eq("source " + u, html.includes('href="' + u + '"'), true);
eq("title <= 60", html.match(/<title>([^<]*)<\/title>/)[1].replace("&amp;", "&").length <= 60, true);
eq("description <= 160", html.match(/<meta name="description" content="([^"]*)">/)[1].length <= 160, true);
eq("no stale dates", /December [0-9], 2026|checked December|checked (6|8|11|19|23) Dec 2026/.test(html), false);
eq("no stale whatnot", /Whatnot \(standard\)|Whatnot standard/.test(html), false);
eq("static fallback fresh", spawnSync("node", [fileURLToPath(new URL("./build_static.mjs", import.meta.url)), "--check"]).status, 0);
const visible = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
for (const w of [/free/i, /trial/i, /gratuit/i, /flipfolio/i])
  eq("banned " + w, w.test(visible), false);
console.log(`pass ${pass}, fail ${fail}`);
process.exit(fail ? 1 : 0);
