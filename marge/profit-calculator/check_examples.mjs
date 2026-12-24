// Run: node marge/profit-calculator/check_examples.mjs
// The worked examples the marketplaces print on their own help pages (read 23 Dec 2026), run through our fee code,
// then the eBay page's own claims. Mercari and StockX print no worked example: check_fees.mjs covers their rules.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { feeCents, feeParts } = require("./fees.js");
const { EBAY_CATS, EBAY_STORES, ebayFee, ebayAdFee, ebayOut } = require("./ebay_fees.js");
let pass = 0, fail = 0;
const eq = (n, g, w) => { if (g === w) pass++; else { fail++; console.log("FAIL", n, "got", g, "want", w); } };

// eBay, Selling fees (id=4822): a $400 smartphone and a $9,500 trading card, 6% sales tax
eq("eBay smartphone $58.06", ebayFee("electronics", "none", 40000, 0, 6).fee, 5806);
eq("eBay trading card $1,054.55", ebayFee("cards", "none", 950000, 0, 6).fee, 105455);
// eBay, Store selling fees (id=4809): a $400 handbag with a Basic Store, a $65 ski jacket with a Starter Store, 6% sales tax
eq("eBay handbag $55.52", ebayFee("handbags", "basic", 40000, 0, 6).fee, 5552);
eq("eBay ski jacket $9.77", ebayFee("most", "starter", 6500, 0, 6).fee, 977);
// Poshmark, Texas Seller Fee Tax: $20 fee on a $100 sale
eq("Poshmark $20.00", feeCents("poshmark", 10000), 2000);
// Whatnot: 8% of a $10 item is $0.80 (Seller fees); processing on a $100 order is $3.20 (Taxes on fees)
eq("Whatnot $0.80 + processing", feeCents("whatnot", 1000), 80 + 29 + 30);
eq("Whatnot processing $3.20", feeCents("whatnot", 10000) - 800, 320);
// Depop, Boosted Listings Policy: processing of 3.3% + 0.45 on a 50.00 sale is 2.10, the 12% boost is 6.00
eq("Depop processing 2.10", feeCents("depop", 5000), 210);

// eBay edges: each rule changes where eBay says it does
const f = (...a) => ebayFee(...a).fee;
eq("$10.00 order pays $0.30", f("most", "none", 1000, 0, 0), 136 + 30);
eq("$10.01 order pays $0.40", f("most", "none", 1001, 0, 0), 136 + 40);
eq("sneakers at $150: 8%, no order fee", f("sneakers", "none", 15000, 1495, 0), 1200);
eq("sneakers at $149.99: 13.6% + $0.40", f("sneakers", "none", 14999, 0, 0), 2040 + 40);
eq("sneakers: tax counts toward $150", f("sneakers", "none", 14200, 0, 6), Math.round(15052 * 0.08));
eq("sneakers, Basic Store: 7%", f("sneakers", "basic", 20000, 0, 0), 1400);
// eBay leaves the shipping out only for a pair that goes through Authenticity Guarantee
eq("$60 pair + $12 shipping, authenticated", f("sneakers", "none", 6000, 1200, 6), 905);
eq("$60 pair + $12 shipping, not authenticated", f("sneakersPlain", "none", 6000, 1200, 6), 1078);
eq("not authenticated: shipping counts toward $150", f("sneakersPlain", "none", 14200, 1000, 0), 1216);
eq("$500 graphics card, Basic Store: 9.35%", f("electronics", "basic", 50000, 0, 6), 4996);
eq("handbag at $2,000: 15%", f("handbags", "none", 200000, 0, 0), 30040);
eq("handbag at $2,000.01: 9% of all", f("handbags", "none", 200001, 0, 0), 18040);
eq("watch $9,000: three slices", f("watches", "none", 900000, 0, 0), 15000 + 42250 + 4500 + 40);
eq("bullion $2,000, Basic: 5% of all", f("bullion", "basic", 200000, 0, 0), 10040);
eq("most over $7,500", f("most", "none", 1000000, 0, 0), 102000 + 5875 + 40);
eq("most over $2,500, Anchor", f("most", "anchor", 300000, 0, 0), 31750 + 1175 + 40);
eq("shipping is in the base", f("most", "none", 10000, 1000, 0), 1496 + 40);
eq("nothing sold, no fee", f("most", "none", 0, 500, 6), 0);
eq("ad fee on tax and shipping", ebayAdFee(10000, 1000, 6, 5), 583);
// the plain eBay preset of the main calculator and this table agree below $7,500 without tax
for (const s of [900, 1000, 1001, 4500, 20000, 749999]) eq("same as main preset " + s, f("most", "none", s, 0, 0), feeParts("ebay", s, null, 0).fee);
for (const [k, c] of Object.entries(EBAY_CATS)) for (const g of ["base", "store"]) {
  const t = c[g].tiers;
  eq(`${k} ${g} ends open and rises`, t[t.length - 1][0] === 0 && t.slice(0, -1).every((x, i) => i === 0 || x[0] > t[i - 1][0]), true);
}

// the page itself
const html = readFileSync(new URL("../ebay-fee-calculator/index.html", import.meta.url), "utf8");
eq("every category in the select", Object.keys(EBAY_CATS).every((k) => html.includes(`<option value="${k}"`)), true);
eq("every Store in the select", Object.keys(EBAY_STORES).every((k) => html.includes(`<option value="${k}"`)), true);
const o = ebayOut({ cat: "most", store: "none", sale: 10000, ship: 0, tax: 6, cost: 3000, label: 800, supplies: 50, ad: 0 });
eq("$100 example", [o.fee, o.other, o.profit].join(), "$14.82,$13.86,$46.68");
for (const [k, v] of Object.entries(o)) if (k !== "how") eq("static output " + k, html.includes(`id="e-${k}">${v}<`), true);
eq("Basic Store pays for itself", html.includes("about $3,106 of") && html.includes("about $2,439."), true);
eq("no category picker claimed for the app", html.includes("The app has no category or Store picker"), true);
eq("one table row for athletic shoes", html.split("<td>Athletic shoes").length - 1, 1);
eq("graphics cards have a row", html.includes("graphics cards and other computer parts"), true);

// how each page reads a typed number: the function is taken from the built page itself
for (const p of ["profit", "ebay-fee", "poshmark-fee", "mercari-fee", "depop-fee", "stockx-fee", "whatnot-fee"]) {
  const src = readFileSync(new URL(`../${p}-calculator/index.html`, import.meta.url), "utf8").match(/function num\(name\) \{[\s\S]*?\n  \}/)[0];
  const read = (value) => new Function("f", src + "; return num('x');")({ elements: { x: { value } } });
  for (const [typed, want] of [["1,250", 1250], ["$1,250.00", 1250], ["1,250,000", 1250000], ["$45", 45], [" 45.50 ", 45.5], ["12,50", 12.5], ["1250", 1250], ["", 0], ["abc", 0]])
    eq(`${p} page reads "${typed}"`, read(typed), want);
}
console.log(`pass ${pass}, fail ${fail}`);
process.exit(fail ? 1 : 0);
