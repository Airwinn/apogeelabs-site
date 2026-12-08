// Run: node marge/profit-calculator/check_fees.mjs
// 13 US cases from flipfolio test/marketplace_fees_us_test.dart (branch fix/marge-us-fee-presets),
// plus ad-rate and StockX-level cases, plus a scan of index.html for banned words.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { feeCents, adFeeCents, STOCKX_LEVELS } = require("./fees.js");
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
// ad rate: eBay only, on item + buyer shipping, default 0
eq("ad default", adFeeCents("ebay", 4000, 0, 0), 0);
eq("ad 5% on 40", adFeeCents("ebay", 4000, 0, 5), 200);
eq("ad 5% on 40+8 ship", adFeeCents("ebay", 4000, 800, 5), 240);
eq("ad ebay sneakers 10%", adFeeCents("ebay_sneakers", 20000, 0, 10), 2000);
for (const p of ["poshmark", "mercari", "depop", "stockx", "whatnot", "facebook", "facebook_local", "custom"])
  eq("no ad on " + p, adFeeCents(p, 4000, 0, 10), 0);
eq("ad rate clamp", adFeeCents("ebay", 4000, 0, 500), 4000);
eq("ad NaN", adFeeCents("ebay", 4000, 0, NaN), 0);
// page text
const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
const visible = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
for (const w of [/free/i, /trial/i, /gratuit/i, /flipfolio/i])
  eq("banned " + w, w.test(visible), false);
console.log(`pass ${pass}, fail ${fail}`);
process.exit(fail ? 1 : 0);
