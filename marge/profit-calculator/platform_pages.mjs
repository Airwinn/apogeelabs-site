// Renders the 6 platform calculator pages (marge/<platform>-fee-calculator/index.html) from fees.js.
// The form and script are copied from profit-calculator/index.html at build time (no second copy to maintain);
// eBay has its own form, by category and Store level, in ebay_page.mjs.
// Used by build_static.mjs (write / --check) so the numbers on the pages cannot go stale.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { ebayPage } from "./ebay_page.mjs";
const require = createRequire(import.meta.url);
const { MARGE_FEES, STOCKX_LEVELS, feeParts } = require("./fees.js");
const main = readFileSync(new URL("./index.html", import.meta.url), "utf8");

export const usd = (c) => ((c === 0 ? 0 : c) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const pct = (r) => { const x = Math.round(Math.abs(r) * 100); return x === 0 ? "0%" : (r < 0 ? "-" : "") + x + "%"; };
const trim = (n) => String(Math.round(n * 100) / 100);
const fee = (key, sale, ship = 0, level, commission) => feeParts(key, sale, null, ship, { stockxLevel: level, whatnotCommission: commission });
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// The day each source was last read. The first source of each platform is on the main calculator page too.
const READ = "24 Dec 2026", ISO = "2026-12-24";
const SRC = {
  ebay: [
    ["eBay, Selling fees", "https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822"],
    ["eBay, Store selling fees", "https://www.ebay.com/help/selling/fees-credits-invoices/store-selling-fees?id=4809"],
    ["eBay, Promoted Listings general campaign strategy", "https://www.ebay.com/help/selling/ebay-advertising/promoted-listings/general-campaign-strategy?id=4164"],
    ["eBay, Top Rated Seller Program", "https://www.ebay.com/sellercenter/protections/top-rated-program"],
    ["eBay, Taxes on selling fees", "https://www.ebay.com/help/selling/fees-credits-invoices/taxes-import-charges?id=4121"],
    ["eBay, Selling with Authenticity Guarantee", "https://www.ebay.com/help/selling/selling-tools/ebay-authenticity-guarantee?id=4644"],
    ["eBay, eBay Live selling fees", "https://www.ebay.com/help/selling/ebay-live/ebay-live-selling-fees?id=5870"],
  ],
  poshmark: [
    ["Poshmark Support, Seller fees", "https://support.poshmark.com/s/article/297755057"],
    ["Poshmark Support, Shipping rates", "https://support.poshmark.com/s/article/975218789"],
    ["Poshmark Support, Texas Seller Fee Tax", "https://support.poshmark.com/s/article/Texas-Seller-Fee-Tax"],
  ],
  mercari: [["Mercari Help Center, Seller fees", "https://www.mercari.com/us/help_center/article/169/"]],
  stockx: [
    ["StockX, What are StockX's fees for sellers? (Verified Marketplace)", "https://stockx.com/help/articles/what-are-stockxs-fees-for-sellers"],
    ["StockX, How much does shipping cost for sellers?", "https://stockx.com/help/articles/how-much-does-shipping-cost-for-sellers"],
    ["StockX, What are Seller Levels?", "https://stockx.com/help/articles/what-is-the-stockx-seller-program-what-are-seller-levels"],
  ],
  whatnot: [
    ["Whatnot, Seller fees", "https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees"],
    ["Whatnot, 50% off commission, December 24 to 26", "https://help.whatnot.com/hc/en-us/articles/51158975907341-50-Off-Commission-December-24-26-FAQs"],
    ["Whatnot, Reduced commission on high-value orders", "https://help.whatnot.com/hc/en-us/articles/27912945518733-Reduced-Commission-on-High-Value-Orders"],
    ["Whatnot, Taxes on Whatnot commissions and fees", "https://help.whatnot.com/hc/en-us/articles/32083195713421-Taxes-on-Whatnot-commissions-and-fees"],
  ],
  depop: [
    ["Seller fees and charges - Depop Help Centre (US link redirects to en-gb)", "https://depophelp.zendesk.com/hc/en-us/articles/360001791127"],
    ["State Sales Tax in the US - Depop Help Centre", "https://depophelp.zendesk.com/hc/en-gb/articles/360012516318-State-Sales-Tax-in-the-US"],
    ["Boosted Listings Policy - Depop Help Centre (effective 23 March 2026)", "https://depophelp.zendesk.com/hc/en-gb/articles/9253129255569-Boosted-Listings-Policy"],
    ["Depop removes selling fees in the United States, evolves fee structure (Depop newsroom, 15 Jul 2024)", "https://news.depop.com/depop-removes-selling-fees-in-the-united-states-evolves-fee-structure/"],
  ],
};

function build() {
  const P = { ebay: ebayPage() };
  // ---------- Poshmark
  {
    const ex = [1200, 3500, 12000].map((s) => ({ sale: s, ship: 0 }));
    const f = (s) => fee("poshmark", s).fee;
    P.poshmark = {
      name: "Poshmark", title: "Poshmark Fee Calculator: How Much Poshmark Takes",
      desc: `Poshmark takes ${usd(295)} from a sale under $15 and 20% from $15 up. Enter your price and item cost to see what you keep, with examples at $12, $35 and $120.`,
      h1: "Poshmark fee calculator: what you keep after the fee",
      answer: `Poshmark takes ${usd(295)} from a sale under $15.00 and 20% from a sale of $15.00 or more. On a ${usd(3500)} item that is ${usd(f(3500))}, so ${usd(3500 - f(3500))} is left before what you paid for the item.`,
      form: { sale: 35, buyerShip: 0, cost: 8, ship: 0, supplies: 0.5 },
      exTitle: "Poshmark fee on a $12, $35 and $120 sale",
      exNote: "Fee and what is left on the item price, before your item cost, any shipping discount you cover and supplies.",
      head: ["Sale price", "Rule that applies", "Poshmark fee", "Left after fee"],
      rows: ex.map((e) => { const p = fee("poshmark", e.sale); return { e, cells: [usd(e.sale), p.small ? `Flat ${usd(Math.round(p.flat * 100))} (under $15.00)` : `${trim(p.pct)}% of ${usd(e.sale)}`, usd(p.fee), usd(e.sale - p.fee)] }; }),
      gotchas: [
        `<strong>The under-$15 flat fee costs more than 20% on cheap items.</strong> On a ${usd(1200)} sale the ${usd(f(1200))} fee is ${trim(f(1200) / 12)}% of the price. Below ${usd(Math.round(295 / 0.2))} the flat fee is bigger than 20% would be.`,
        `<strong>The threshold is on the item price.</strong> A ${usd(1499)} sale pays ${usd(f(1499))}; at ${usd(1500)} the fee is ${usd(f(1500))}. Buyer shipping does not count toward the $15.00.`,
        `<strong>Shipping discounts come out of your pocket.</strong> The buyer pays a flat ${usd(649)} for shipping, and it covers packages up to 5 lb. If you offer a shipping discount or ship a heavier package, enter what you cover under Shipping label you pay.`,
        `<strong>Sales tax and the old Texas deduction.</strong> The buyer's sales tax does not come out of your earnings. Poshmark used to deduct a Texas tax on its fee from sellers in Texas; it stopped for sales made from 7 December 2026.`,
      ],
      faq: [
        [`How much is the Poshmark fee on a $12 sale?`, `Sales under $15.00 have a flat ${usd(295)} fee with no percentage, so a ${usd(1200)} sale leaves ${usd(1200 - f(1200))} before your item cost and supplies.`],
        [`How much do I keep from a $35 Poshmark sale?`, `At 20%, Poshmark takes ${usd(f(3500))} from a ${usd(3500)} sale and you keep ${usd(3500 - f(3500))} before your item cost, any shipping discount and supplies.`],
        [`Does Poshmark charge a fee on shipping?`, `No. The fee is worked out on the item price only. Poshmark sends the buyer's shipping straight to the label, so only enter a shipping discount you cover under Shipping label you pay.`],
        [`What changes at $15?`, `At ${usd(1500)} the fee switches from the flat ${usd(295)} to 20%, so a ${usd(1500)} sale has a ${usd(f(1500))} fee and a ${usd(1499)} sale has a ${usd(f(1499))} fee.`],
      ],
    };
  }
  // ---------- Mercari
  {
    const ex = [[2000, 500], [4500, 800], [9000, 1200]].map(([s, b]) => ({ sale: s, ship: b }));
    const p45 = fee("mercari", 4500, 800);
    P.mercari = {
      name: "Mercari", title: "Mercari Fee Calculator: What You Keep After the 10% Fee",
      desc: `Mercari takes 10% of the item price and of the shipping the buyer pays. Enter your price and costs to see your profit, with examples at $20, $45 and $90.`,
      h1: "Mercari fee calculator: 10% on item and shipping",
      answer: `Mercari takes 10% of the item price plus the shipping the buyer pays. On a ${usd(4500)} item with ${usd(800)} buyer shipping that is ${usd(p45.fee)}, so ${usd(p45.baseCents - p45.fee)} is left before your label and what you paid for the item.`,
      form: { sale: 45, buyerShip: 8, cost: 15, ship: 8, supplies: 0.5 },
      exTitle: "Mercari fee on a $20, $45 and $90 item with buyer shipping",
      exNote: "Fee and what is left from the item plus shipping the buyer paid. The shipping label you pay is not deducted here; enter it in the calculator.",
      head: ["Item price", "Buyer shipping", "Fee base (item + shipping)", "Mercari fee (10%)", "Left after fee"],
      rows: ex.map((e) => { const p = fee("mercari", e.sale, e.ship); return { e, cells: [usd(e.sale), usd(e.ship), usd(p.baseCents), usd(p.fee), usd(p.baseCents - p.fee)] }; }),
      gotchas: [
        `<strong>Shipping is part of the fee base.</strong> On the ${usd(9000)} item with ${usd(1200)} buyer shipping the fee is ${usd(fee("mercari", 9000, 1200).fee)}; on the item alone it would be ${usd(fee("mercari", 9000).fee)}.`,
        `<strong>Prepaid labels.</strong> If you use the platform's prepaid label, enter the same amount under Shipping label you pay, so the shipping nets out and you see the true profit.`,
        `<strong>There is no separate processing fee.</strong> Cashing out can cost you, though: direct deposit is ${usd(0)}, Instant Pay is ${usd(300)}, and a direct deposit the bank rejects is ${usd(200)}. Those are not in this calculator.`,
        `<strong>Charging less shipping lowers the fee.</strong> On the ${usd(4500)} item, ${usd(800)} of buyer shipping adds ${usd(p45.fee - fee("mercari", 4500).fee)} to the fee compared with ${usd(0)}; your label cost is the same either way.`,
      ],
      faq: [
        [`How much does Mercari take from a $45 sale?`, `On the item alone Mercari takes ${usd(fee("mercari", 4500).fee)}. With ${usd(800)} buyer shipping the fee base is ${usd(p45.baseCents)}, so the fee is ${usd(p45.fee)} and ${usd(p45.baseCents - p45.fee)} is left before your label, item cost and supplies.`],
        [`Does Mercari charge a fee on shipping?`, `Yes. Mercari charges 10% on the item price plus the shipping the buyer pays. A ${usd(2000)} item with ${usd(500)} shipping pays ${usd(fee("mercari", 2000, 500).fee)}.`],
        [`What do I keep on a $90 Mercari sale?`, `With ${usd(1200)} buyer shipping the fee is ${usd(fee("mercari", 9000, 1200).fee)} and ${usd(fee("mercari", 9000, 1200).baseCents - fee("mercari", 9000, 1200).fee)} is left before your label, item cost and supplies.`],
        [`How do I count a prepaid label?`, `Enter what the buyer pays under Shipping the buyer pays and the same amount under Shipping label you pay, so the shipping cancels out and only the fee on it remains as a cost.`],
      ],
    };
  }
  // ---------- StockX
  {
    const prices = [9000, 18000, 32000];
    const rows = [];
    for (const s of prices) for (const lv of [1, 3]) rows.push({ e: { sale: s, ship: 0, level: lv }, p: fee("stockx", s, 0, lv) });
    const L = (s, lv) => fee("stockx", s, 0, lv);
    P.stockx = {
      name: "StockX", title: "StockX Fee Calculator: Seller Fees by Level",
      desc: `StockX sellers pay 12% at Level 1 down to 10% at Level 5, with a $5.00 minimum, plus shipping. See your payout at every level, with examples from $90 to $320.`,
      h1: "StockX fee calculator: seller fees by level",
      answer: `StockX takes 12% of the sale at Seller Level 1, down to 10% at Level 5, with a $5.00 minimum. It also deducts about $5.00 for shipping. A ${usd(18000)} pair at Level 1 pays ${usd(L(18000, 1).fee)}, so ${usd(18000 - L(18000, 1).fee - 500)} reaches you.`,
      form: { sale: 180, buyerShip: 0, cost: 120, ship: 5, supplies: 0 },
      level: true,
      exTitle: "StockX fee at Level 1 and Level 3 on a $90, $180 and $320 sale",
      exNote: "Fee and what you receive after the fee and about $5.00 shipping deducted from your payout (the base US amount; it varies by item).",
      head: ["Sale price", "Seller Level", "Total fee", "$5.00 minimum?", "Left after fee and shipping"],
      rows: rows.map(({ e, p }) => ({ e, cells: [usd(e.sale), `Level ${e.level} (${trim(p.pct)}%)`, usd(p.fee), p.minApplied ? "Yes, minimum applies" : "No", usd(e.sale - p.fee - 500)] })),
      gotchas: [
        `<strong>The $5.00 minimum only matters on cheap items.</strong> A ${usd(4000)} sale would come to ${usd(Math.round(4000 * 0.12))} at Level 1 and ${usd(Math.round(4000 * 0.11))} at Level 3, so StockX charges the ${usd(L(4000, 1).fee)} minimum at both. StockX does not say whether the ${usd(500)} includes the 3% processing; this page assumes it does.`,
        `<strong>Each level saves half a point.</strong> On a ${usd(32000)} sale, Level 3 keeps ${usd(L(32000, 1).fee - L(32000, 3).fee)} more than Level 1, and Level 5 keeps ${usd(L(32000, 1).fee - L(32000, 5).fee)} more.`,
        `<strong>Shipping comes out of the payout.</strong> StockX deducts shipping from your payout, about $5.00 base in the US, depending on the item. Enter it under Shipping label you pay.`,
        `<strong>Verified Marketplace only.</strong> StockX Live, open to select sellers, has had its own transaction fee since 1 December 2026, two points lower at every level. Sellers who joined Live by 9 November pay half of it until 31 January 2027, those who join by 31 December pay half for their first 60 days, and those who start from 1 January 2027 pay it in full. StockX says there is no seller fee on its Listings Marketplace for now.`,
      ],
      extra: [{
        id: "levels", h2: "StockX Seller Levels and rates",
        note: "You reach a level by the number of sales or by their value in a calendar quarter, and keep it through the next quarter. Sales on the Verified Marketplace, the Listings Marketplace and StockX Live all count.",
        head: ["Seller Level", "Sales in a quarter", "Transaction fee", "With 3% processing"],
        rows: Object.entries(STOCKX_LEVELS).map(([n, l]) => [`Level ${n}`, ["No minimum", "12 sales or $1,500", "40 sales or $5,000", "200 sales or $25,000", "800 sales or $100,000"][n - 1], `${l.transaction}%`, `${l.pct}%`]),
      }],
      faq: [
        [`Does the $5.00 StockX minimum apply on a $90 sale?`, `No. At ${usd(9000)} the fee is ${usd(L(9000, 1).fee)} at Level 1 and ${usd(L(9000, 3).fee)} at Level 3, both above the ${usd(500)} minimum. The minimum only applies when the percentage fee comes out below ${usd(500)}.`],
        [`How much is the StockX fee at Level 1 vs Level 3?`, `Level 1 is 9% plus 3% processing, 12% in total. Level 3 is 8% plus 3%, 11% in total. On a ${usd(18000)} sale that is ${usd(L(18000, 1).fee)} against ${usd(L(18000, 3).fee)}.`],
        [`What do I get on a $320 StockX sale?`, `At Level 1 the fee is ${usd(L(32000, 1).fee)}, so you receive ${usd(32000 - L(32000, 1).fee - 500)} after about ${usd(500)} shipping. At Level 3 the fee is ${usd(L(32000, 3).fee)} and you receive ${usd(32000 - L(32000, 3).fee - 500)}.`],
        [`Who pays for shipping on StockX?`, `StockX deducts shipping from the seller's payout, about $5.00 base in the US, depending on the item. Enter it under Shipping label you pay in the calculator.`],
      ],
    };
  }
  // ---------- Whatnot
  {
    const ex = [[1000, 500], [4000, 700], [15000, 1200]].map(([s, b]) => ({ sale: s, ship: b }));
    const p = (s, b) => fee("whatnot", s, b);
    const half = (s, b) => fee("whatnot", s, b, undefined, 4).fee;
    const itemPart = (s) => Math.round(s * 10.9 / 100), shipPart = (b) => Math.round(b * 2.9 / 100);
    P.whatnot = {
      name: "Whatnot", title: "Whatnot Fee Calculator: Commission and Processing Fees",
      desc: `Whatnot sellers pay 8% commission (coins 4%) plus 2.9% + $0.30 processing. Enter a sale to see what you keep, with every commission tier by category.`,
      h1: "Whatnot fee calculator: commission plus processing",
      answer: `Whatnot takes 8% of the item price (4% for coins) plus 2.9% + $0.30 for processing. On a ${usd(4000)} item with ${usd(700)} buyer shipping that is ${usd(p(4000, 700).fee)}, so ${usd(4700 - p(4000, 700).fee)} is left before your label and what you paid for the item. On sales from December 24 to 26, 2026 the commission is halved, and the same sale pays ${usd(half(4000, 700))}.`,
      form: { sale: 40, buyerShip: 7, cost: 12, ship: 7, supplies: 0.5 },
      exTitle: "Whatnot fee on a $10, $40 and $150 sale with buyer shipping",
      exNote: "Entry-tier rates, without the December 24 to 26 discount. Left after fee is item plus buyer shipping minus the fee; your label cost, item cost and supplies are not deducted here.",
      head: ["Item", "Buyer shipping", "How the fee adds up", "Whatnot fee", "Left after fee"],
      rows: ex.map((e) => { const q = p(e.sale, e.ship); return { e, cells: [usd(e.sale), usd(e.ship), `${usd(itemPart(e.sale))} on item (10.9%) + ${usd(shipPart(e.ship))} on shipping (2.9%) + ${usd(30)}`, usd(q.fee), usd(e.sale + e.ship - q.fee)] }; }),
      gotchas: [
        `<strong>Commission is halved from December 24 to 26, 2026.</strong> 8% becomes 4% and coins pay 2%, on live and marketplace sales processed on those days in your local time. Processing stays at 2.9% + $0.30. An offer sent before December 24 does not count, even if you accept it later. On a ${usd(5000)} sale the fee is ${usd(half(5000, 0))} instead of ${usd(p(5000, 0).fee)}.`,
        `<strong>Buyer shipping is charged only at 2.9%.</strong> Of the item price, 8% commission and 2.9% processing give 10.9%; on the shipping the buyer pays only the 2.9% part applies. On ${usd(1200)} of shipping that is ${usd(shipPart(1200))}, not ${usd(Math.round(1200 * 10.9 / 100))}.`,
        `<strong>The $0.30 hurts small sales.</strong> On the ${usd(1000)} item with ${usd(500)} shipping the fee is ${usd(p(1000, 500).fee)}, ${trim(p(1000, 500).fee / 10)}% of the item price. On the ${usd(15000)} item it is ${trim(Math.round(p(15000, 1200).fee / 150 * 10) / 10)}%.`,
        `<strong>These are the entry-tier rates for most categories.</strong> Coins pay 4% instead of 8%: pick it under Whatnot commission. Lower commission starts at $15,000 of sales, all categories together, in a four-week period and applies from the next one.`,
        `<strong>Expensive items can pay less.</strong> In comics, toys, coins, trading card games, entertainment cards, sports singles, bags and jewelry, Whatnot takes no commission on the part of a sale above ${usd(150000)}. Its own example is a ${usd(200000)} sale with ${usd(12000)} commission. This is a promotion Whatnot can end, and the calculator does not apply it.`,
        `<strong>Sales tax is not in these numbers.</strong> The processing fee applies to the item, the buyer's shipping and any sales tax. This calculator leaves sales tax out, so the real fee is slightly higher, by 2.9% of the tax. Whatnot also adds state tax to its commission for sellers in the District of Columbia, Hawaii, New Mexico and West Virginia, and to its processing fee in a few more states.`,
      ],
      extra: [{
        id: "tiers", h2: "Whatnot commission by category and sales tier",
        note: "Your tier is your total sales in all categories over four weeks, and it sets your rate for the next four weeks. Processing of 2.9% + $0.30 is added to every rate here.",
        head: ["Sales in four weeks", "Sports cards and trading card games", "Fashion", "Other collectibles", "Coins", "Everything else"],
        rows: [["Under $15,000", 8, 8, 8, 4, 8], ["$15,000 to $34,999", 7.75, 7, 7.25, 3.9, 7], ["$35,000 to $49,999", 7.5, 6.5, 6.5, 3.8, 6.5], ["$50,000 to $99,999", 7.25, 5.5, 6, 3.7, 5.5], ["$100,000 to $249,999", 7, 5, 5, 3.6, 4], ["$250,000 to $499,999", 6.75, 4.5, 5, 3.55, 4], ["$500,000 and up", 6.5, 4.5, 5, 3.5, 4]].map(([t, ...r]) => [t, ...r.map((x) => x + "%")]),
      }],
      faq: [
        [`How much does Whatnot take from a $40 sale?`, `With ${usd(700)} buyer shipping the fee is ${usd(p(4000, 700).fee)}: ${usd(itemPart(4000))} on the item at 10.9%, ${usd(shipPart(700))} on the shipping at 2.9% and ${usd(30)} flat. That leaves ${usd(4700 - p(4000, 700).fee)} before your label, item cost and supplies.`],
        [`Is the 8% Whatnot commission charged on shipping?`, `No. The 8% commission is charged on the item only. The 2.9% + $0.30 processing applies to the item, the shipping the buyer pays and any sales tax.`],
        [`What is the Whatnot fee on a $10 sale?`, `With ${usd(500)} buyer shipping the fee is ${usd(p(1000, 500).fee)}, which leaves ${usd(1500 - p(1000, 500).fee)} before your label, item cost and supplies.`],
        [`Do these rates apply to every Whatnot seller?`, `They are the entry-tier rates for most categories; coins pay a 4% commission instead of 8%. Whatnot also has volume tiers with a lower commission for high-volume sellers, listed by tier on this page.`],
      ],
    };
  }
  // ---------- Depop (US): no selling fee, payment processing only; boosting is optional and not in the numbers
  {
    const ex = [[1800, 500], [3500, 700], [7000, 900]].map(([s, b]) => ({ sale: s, ship: b }));
    const [a, b, c] = ex;
    const p = (s, sh = 0) => fee("depop", s, sh);
    const R = p(100), pc = trim(R.pct) + "%", flat = usd(Math.round(R.flat * 100)), rate = `${pc} + ${flat}`;
    const BOOST = 12, boost = (cents) => Math.round(cents * BOOST / 100);
    const d = (cents) => "$" + trim(cents / 100);
    const qa = p(a.sale, a.ship), qb = p(b.sale, b.ship);
    P.depop = {
      name: "Depop", title: `Depop Fee Calculator: US Seller Fees, ${rate}`,
      desc: `US Depop sellers pay no selling fee, only ${rate} for payment processing. Enter a sale to see what you keep, with examples at ${d(a.sale)}, ${d(b.sale)} and ${d(c.sale)}.`,
      h1: `Depop fee calculator: no selling fee, ${rate} processing`,
      answer: `Depop takes no selling fee from US sellers, only ${rate} per order for payment processing. On a ${usd(b.sale)} item with ${usd(b.ship)} buyer shipping that is ${usd(qb.fee)}, so ${usd(qb.baseCents - qb.fee)} is left before your label and what you paid for the item.`,
      form: { sale: b.sale / 100, buyerShip: b.ship / 100, cost: 10, ship: b.ship / 100, supplies: 0.5 },
      exTitle: `Depop fee on ${d(a.sale)}, ${d(b.sale)} and ${d(c.sale)} items with buyer shipping`,
      exNote: "Fee and what is left from the item plus shipping the buyer paid, with sales tax left out. The shipping label you pay is not deducted here; enter it in the calculator.",
      head: ["Item price", "Buyer shipping", "Fee base (item + shipping)", `Depop fee (${rate})`, "Left after fee"],
      rows: ex.map((e) => { const q = p(e.sale, e.ship); return { e, cells: [usd(e.sale), usd(e.ship), usd(q.baseCents), usd(q.fee), usd(q.baseCents - q.fee)] }; }),
      gotchas: [
        `<strong>Shipping and sales tax are in the fee base.</strong> On the ${usd(c.sale)} item with ${usd(c.ship)} buyer shipping the fee is ${usd(p(c.sale, c.ship).fee)}; on the item alone it would be ${usd(p(c.sale).fee)}. Depop also charges the ${pc} on any sales tax the buyer pays. This calculator, like the <a href="/marge/profit-calculator/">all-platform calculator</a>, leaves sales tax out, so the real fee is slightly higher, by ${pc} of the tax.`,
        `<strong>Boosted listings cost ${BOOST}% on top and are not in these numbers.</strong> Boosting is optional. In the US it is ${BOOST}% for listings created from 23 March 2026, on the item price plus shipping you buy yourself, never on a Depop label and never on sales tax. It is due when a buyer saw the boosted listing and bought within 28 days. On the ${usd(b.sale)} item that is ${usd(boost(b.sale))} with a Depop label, or ${usd(boost(b.sale + b.ship))} if you buy the ${usd(b.ship)} shipping yourself.`,
        `<strong>Bundles pay the ${flat} once.</strong> The processing fee is charged once per transaction. Three ${usd(a.sale)} items in one ${usd(3 * a.sale)} order pay ${usd(p(3 * a.sale).fee)} before shipping; sold as three separate orders they pay ${usd(3 * p(a.sale).fee)}.`,
        `<strong>Refunds reverse the fees.</strong> If you refund an order, the fees on it are reversed. The buyer's Marketplace fee (up to 5% of the item price plus up to $1) is paid by the buyer, not by you.`,
      ],
      faq: [
        [`How do I calculate Depop fees?`, `Add the item price and the shipping the buyer pays, take ${pc} of that and add ${flat}. For an item at ${usd(a.sale)} with ${usd(a.ship)} shipping that is ${usd(qa.baseCents)} × ${pc} + ${flat} = ${usd(qa.fee)}. US sellers pay no selling fee on top. Sales tax is left out here, and Depop charges the ${pc} on it too.`],
        [`How much does Depop take from a sale?`, `From a ${usd(b.sale)} item with ${usd(b.ship)} buyer shipping, Depop takes ${usd(qb.fee)} in payment processing before sales tax and no selling fee, so ${usd(qb.baseCents - qb.fee)} is left before your label, item cost and supplies. Sales tax raises the fee by ${pc} of the tax. A sale through a boosted listing adds ${BOOST}% of the item price, ${usd(boost(b.sale))} here with a Depop label.`],
        [`What are Depop's seller fees in the US?`, `Sellers located in the US pay no selling fee on sales in USD; Depop dropped its 10% selling fee for new listings from 15 July 2024. What remains is ${rate} payment processing on the item, shipping and any sales tax, charged once per transaction, so once for a bundle, plus ${BOOST}% on boosted sales if you use Boosted listings. If you refund an order, the fees are reversed.`],
        [`How much does boosting a Depop listing cost?`, `In the US it is ${BOOST}% for listings created from 23 March 2026, on the item price plus shipping you buy yourself, never on a Depop label, and only when a buyer saw the boosted listing and bought within 28 days. On a ${usd(c.sale)} item with a Depop label that is ${usd(boost(c.sale))}.`],
      ],
    };
  }
  return P;
}
export const PAGES = build();
export const SLUGS = { ebay: "ebay-fee-calculator", poshmark: "poshmark-fee-calculator", mercari: "mercari-fee-calculator", depop: "depop-fee-calculator", stockx: "stockx-fee-calculator", whatnot: "whatnot-fee-calculator" };

function formHtml(key, pg) {
  let f = main.match(/<form class="calc"[\s\S]*?<\/form>/)[0];
  const rule = MARGE_FEES[key];
  f = f.replace(/<label>Platform[\s\S]*?<\/label>/, `<input type="hidden" name="platform" value="${key}">`).replace("<dt>Platform fee</dt>", `<dt>${pg.name} fee</dt>`);
  for (const [n, v] of Object.entries(pg.form)) f = f.replace(new RegExp('(name="' + n + '"[^>]*value=")[^"]*'), (_, a) => a + v);
  const hide = (id) => { f = f.replace(new RegExp('(id="' + id + '")(?: hidden style="display:none")?'), '$1 hidden style="display:none"'); };
  hide("ad-wrap");
  if (!rule.usesBuyerShip) hide("buyer-ship-wrap");
  if (pg.level) f = f.replace('id="stockx-level-wrap" hidden style="display:none"', 'id="stockx-level-wrap"');
  if (key === "whatnot") f = f.replace('id="whatnot-commission-wrap" hidden style="display:none"', 'id="whatnot-commission-wrap"');
  const hint = (t) => { f = f.replace('<p class="meta" id="platform-ship-hint" hidden style="display:none;margin:0"></p>', `<p class="meta" id="platform-ship-hint" style="margin:0">${t}</p>`); };
  if (key === "poshmark") hint("Poshmark sends the buyer's shipping straight to the label. If you offer a shipping discount, enter what you cover under Shipping label you pay.");
  if (key === "stockx") hint("StockX deducts shipping from your payout, about $5.00 base in the US (it varies by item). Enter it under Shipping label you pay.");
  if (key === "whatnot") f = f.replace("What the buyer pays you for shipping. The fee is charged on it too.", "Only the 2.9% + $0.30 part is charged on it.");
  f = f.replace(/<p class="meta" style="margin:0">Fee rules checked[\s\S]*?<\/p>/, `<p class="meta" style="margin:0">Fee rules checked ${READ} on ${pg.name}'s seller-fee page (see Sources). Sales tax is not included.</p>`);
  // static outputs, same math as the page script
  const c = (n) => Math.round(pg.form[n] * 100);
  const sale = c("sale"), bs = rule.usesBuyerShip ? c("buyerShip") : 0, cost = c("cost"), lab = c("ship"), sup = c("supplies");
  const p = feeParts(key, sale, null, bs, { stockxLevel: 1 });
  const paid = sale + bs, costs = cost + lab + sup + p.fee, profit = paid - costs;
  const set = (id, v) => { f = f.replace(new RegExp('(id="' + id + '">)[^<]*'), (_, a) => a + v); };
  set("o-fee", usd(p.fee)); set("o-costs", usd(costs)); set("o-profit", usd(profit));
  set("o-margin", pct(profit / paid)); set("o-roi", pct(profit / cost));
  let calc = p.shipPct !== null ? `${usd(sale)} × ${trim(p.pct)}% + ${usd(p.ship)} shipping × ${trim(p.shipPct)}%` : `${usd(p.baseCents)} × ${trim(p.pct)}%`;
  if (p.flat) calc += ` + ${usd(Math.round(p.flat * 100))}`;
  let how = `${usd(sale)} sale: ${calc} = ${usd(p.fee)} platform fee${p.minApplied ? ` (the ${usd(Math.round(p.minFee * 100))} minimum applies)` : ""}. Profit = ${usd(paid)} − ${usd(p.fee)} fee − ${usd(cost)} item cost${lab ? ` − ${usd(lab)} label` : ""} − ${usd(sup)} supplies = ${usd(profit)}.`;
  set("o-working-text", how.replace(/−/g, "&minus;").replace(/×/g, "&times;"));
  return f;
}

const tableHtml = (label, head, rows) => `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(label)}">
        <table style="min-width:0">
          <thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
          <tbody>
${rows.map(([attrs, cells]) => `          <tr${attrs}>${cells.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("\n")}
          </tbody>
        </table>
      </div>`;

export function renderPage(key) {
  const pg = PAGES[key], slug = SLUGS[key], url = `https://apogeelabs.org/marge/${slug}/`;
  const tag = `marge_us_${key}_calc`;
  const form = pg.formHtml ? pg.formHtml() : formHtml(key, pg);
  const script = pg.script || '<script src="../profit-calculator/fees.js"></script>\n' + main.match(/<script src="fees\.js"><\/script>\n(<script>[\s\S]*?<\/script>)/)[1];
  const head = main.match(/<link rel="icon"[\s\S]*?<script>document\.documentElement\.classList\.add\("js"\);<\/script>/)[0];
  const nav = main.match(/<a class="skip-link"[\s\S]*?<\/nav>/)[0];
  const cta = main.match(/<div class="answer">\n\s*<p>This page works out[\s\S]*?Pro and Expert plans inside the app\.<\/p>\n\s*<\/div>/)[0]
    .replace(/\?ct=marge_us_calc/, `?ct=${tag}`).replace(/campaign%3Dmarge_us_calc/, `campaign%3D${tag}`)
    .replace(/src="img\//g, 'src="../profit-calculator/img/')
    .replace(/<p class="meta" style="margin:10px 0 0">The fee preset[\s\S]*?<\/p>/, (m) => pg.appNote ? `<p class="meta" style="margin:10px 0 0">${pg.appNote}</p>` : m);
  const fine = main.match(/<p class="fine">[\s\S]*?<\/p>/)[0];
  const faqLd = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: pg.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  const crumbLd = JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Apogee Labs", "https://apogeelabs.org/"], ["Marge", "https://apogeelabs.org/marge/"], ["Profit calculator", "https://apogeelabs.org/marge/profit-calculator/"], [pg.name + " fee calculator", url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
  const attr = (e) => `data-platform="${key}" data-sale="${e.sale}" data-ship="${e.ship}"` + (e.level ? ` data-level="${e.level}"` : "");
  const table = tableHtml(pg.exTitle, pg.head, pg.rows.map((r) => [" " + attr(r.e), r.cells]));
  const extra = (pg.extra || []).map((x) => `
      <h2 id="${x.id}">${x.h2}</h2>
      <p class="meta">${x.note}</p>
      ${tableHtml(x.h2, x.head, x.rows.map((c) => ["", c]))}
`).join("");
  const others = Object.keys(SLUGS).filter((k) => k !== key).map((k) => `        <li><a href="/marge/${SLUGS[k]}/">${PAGES[k].name} fee calculator</a></li>`).join("\n");
  const pageLd = JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", name: pg.h1, url, description: pg.desc, dateModified: ISO, inLanguage: "en-US", publisher: { "@type": "Organization", name: "Apogee Labs", url: "https://apogeelabs.org/" } });
  const t = pg.title, d = pg.desc;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${t}</title>
<meta name="description" content="${d}">
<meta name="theme-color" content="#14141a" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#fbfbfd" media="(prefers-color-scheme: light)">
<meta name="color-scheme" content="light dark">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Apogee Labs">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:image" content="https://apogeelabs.org/assets/og-image.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="https://apogeelabs.org/assets/og-image.png">
<meta name="apple-itunes-app" content="app-id=6776045609">
${head}
</head>
<body>
${nav}

<main class="band page" id="main" style="--accent:var(--c-marge)">
  <div class="inner">
    <article class="doc">
      <p class="crumbs"><a href="/marge/">Marge</a> &rsaquo; <a href="/marge/profit-calculator/">Profit calculator</a> &rsaquo; ${pg.name}</p>
      <h1>${pg.h1}</h1>
      ${form}
      <noscript><p class="meta">The calculator needs JavaScript. The worked examples below use the same math.</p></noscript>
      <div class="answer"><p>${esc(pg.answer)}</p></div>

      <h2 id="examples">${pg.exTitle}</h2>
      <p class="meta">${pg.exNote}</p>
      ${table}
${extra}
      <h2 id="gotchas">${pg.name} gotchas</h2>
      <ul>
${pg.gotchas.map((g) => `        <li>${g}</li>`).join("\n")}
      </ul>
      <p>Every rate above is an estimate. Check ${pg.name}'s fee page before you list or accept an offer.</p>

      <h2 id="faq">Frequently asked questions</h2>
${pg.faq.map(([q, a]) => `      <h3>${esc(q)}</h3>\n      <p>${esc(a)}</p>`).join("\n")}

      <h2 id="more">More calculators for resellers</h2>
      <ul>
        <li><a href="/marge/profit-calculator/">Reseller profit calculator</a>: the same item on every platform, side by side</li>
${others}
        <li><a href="/marge/1099-k-checker/">1099-K checker</a>: will a marketplace send you a tax form for 2026?</li>
        <li><a href="/marge/reseller-spreadsheet/">Reseller spreadsheet</a>: the columns to keep, with a CSV template</li>
      </ul>

      ${cta}

      <h2 id="sources">Sources</h2>
      <ul class="src">
${SRC[key].map(([n, u]) => `        <li>${n}: <a href="${u}" rel="nofollow noopener">${u}</a>, checked ${READ}</li>`).join("\n")}
      </ul>
      <p class="meta">Updated ${READ}. Apogee Labs is not affiliated with ${pg.name}. Informational only; not tax or accounting advice.</p>
${script}
<script type="application/ld+json">${pageLd}</script>
<script type="application/ld+json">${faqLd}</script>
<script type="application/ld+json">${crumbLd}</script>
      ${fine}
    </article>
  </div>
</main>

<script src="../../assets/js/site.js" defer></script>
</body>
</html>
`;
}
