// Renders the 5 platform calculator pages (marge/<platform>-fee-calculator/index.html) from fees.js.
// The form and script are copied from profit-calculator/index.html at build time (no second copy to maintain).
// Used by build_static.mjs (write / --check) so the numbers on the pages cannot go stale.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const { MARGE_FEES, feeParts } = require("./fees.js");
const main = readFileSync(new URL("./index.html", import.meta.url), "utf8");

export const usd = (c) => ((c === 0 ? 0 : c) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const pct = (r) => { const x = Math.round(Math.abs(r) * 100); return x === 0 ? "0%" : (r < 0 ? "-" : "") + x + "%"; };
const trim = (n) => String(Math.round(n * 100) / 100);
const fee = (key, sale, ship = 0, level) => feeParts(key, sale, null, ship, { stockxLevel: level });
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const SRC = {
  poshmark: [["Poshmark Support, Seller fees", "https://support.poshmark.com/s/article/297755057", "6 Dec 2026"]],
  mercari: [["Mercari Help Center, Seller fees", "https://www.mercari.com/us/help_center/article/169/", "8 Dec 2026"]],
  stockx: [["StockX, What are StockX's fees for sellers? (Verified Marketplace)", "https://stockx.com/help/articles/what-are-stockxs-fees-for-sellers", "8 Dec 2026"], ["StockX, How much does shipping cost for sellers?", "https://stockx.com/help/articles/how-much-does-shipping-cost-for-sellers", "8 Dec 2026"]],
  whatnot: [["Whatnot, Seller fees", "https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees", "19 Dec 2026"]],
  depop: [
    ["Seller fees and charges - Depop Help Centre (US link redirects to en-gb)", "https://depophelp.zendesk.com/hc/en-us/articles/360001791127", "11 Dec 2026"],
    ["State Sales Tax in the US - Depop Help Centre", "https://depophelp.zendesk.com/hc/en-gb/articles/360012516318-State-Sales-Tax-in-the-US", "11 Dec 2026"],
    ["Boosted Listings Policy - Depop Help Centre (effective 23 March 2026)", "https://depophelp.zendesk.com/hc/en-gb/articles/9253129255569-Boosted-Listings-Policy", "11 Dec 2026"],
    ["Depop removes selling fees in the United States, evolves fee structure (Depop newsroom, 15 Jul 2024)", "https://news.depop.com/depop-removes-selling-fees-in-the-united-states-evolves-fee-structure/", "11 Dec 2026"],
  ],
};
const CHECKED = { poshmark: "6 Dec 2026", mercari: "8 Dec 2026", stockx: "8 Dec 2026", whatnot: "19 Dec 2026", depop: "11 Dec 2026" };

function build() {
  const P = {};
  // ---------- Poshmark
  {
    const ex = [1200, 3500, 12000].map((s) => ({ sale: s, ship: 0 }));
    const f = (s) => fee("poshmark", s).fee;
    P.poshmark = {
      name: "Poshmark", title: "Poshmark Fee Calculator (2026): What You Keep",
      desc: `Poshmark fee calculator: ${usd(f(1200))} flat fee under $15.00, 20% from $15.00. See what you keep on a $12, $35 or $120 sale, with FAQ.`,
      h1: "Poshmark fee calculator: what you keep after the fee",
      answer: `Poshmark takes a flat ${usd(295)} on sales under $15.00 and 20% on sales of $15.00 or more. The fee is worked out on the item price only, so shipping the buyer pays does not add to it.`,
      form: { sale: 35, buyerShip: 0, cost: 8, ship: 0, supplies: 0.5 },
      exTitle: "Poshmark fee on a $12, $35 and $120 sale",
      exNote: "Fee and what is left on the item price, before your item cost, any shipping discount you cover and supplies.",
      head: ["Sale price", "Rule that applies", "Poshmark fee", "Left after fee"],
      rows: ex.map((e) => { const p = fee("poshmark", e.sale); return { e, cells: [usd(e.sale), p.small ? `Flat ${usd(Math.round(p.flat * 100))} (under $15.00)` : `${trim(p.pct)}% of ${usd(e.sale)}`, usd(p.fee), usd(e.sale - p.fee)] }; }),
      gotchas: [
        `<strong>The under-$15 flat fee costs more than 20% on cheap items.</strong> On a ${usd(1200)} sale the ${usd(f(1200))} fee is ${trim(f(1200) / 12)}% of the price. Below ${usd(Math.round(295 / 0.2))} the flat fee is bigger than 20% would be.`,
        `<strong>The threshold is on the item price.</strong> A ${usd(1499)} sale pays ${usd(f(1499))}; at ${usd(1500)} the fee is ${usd(f(1500))}. Buyer shipping does not count toward the $15.00.`,
        `<strong>Shipping discounts come out of your pocket.</strong> Poshmark sends the buyer's shipping straight to the label. If you offer a shipping discount, enter what you cover under Shipping label you pay.`,
        `<strong>Not in these numbers.</strong> Sales tax is not included, and some platforms collect Texas state sales tax on seller fees for sellers in Texas.`,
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
      name: "Mercari", title: "Mercari Fee Calculator (2026): 10% on Shipping Too",
      desc: `Mercari fee calculator: 10% of the item price plus the shipping the buyer pays. Worked examples at $20, $45 and $90 with buyer shipping, plus FAQ.`,
      h1: "Mercari fee calculator: 10% on item and shipping",
      answer: `Mercari charges 10% of the sale, and here the 10% is taken on the item price plus the shipping the buyer pays. A ${usd(4500)} item with ${usd(800)} buyer shipping pays a ${usd(p45.fee)} fee, not ${usd(fee("mercari", 4500).fee)}.`,
      form: { sale: 45, buyerShip: 8, cost: 15, ship: 8, supplies: 0.5 },
      exTitle: "Mercari fee on a $20, $45 and $90 item with buyer shipping",
      exNote: "Fee and what is left from the item plus shipping the buyer paid. The shipping label you pay is not deducted here; enter it in the calculator.",
      head: ["Item price", "Buyer shipping", "Fee base (item + shipping)", "Mercari fee (10%)", "Left after fee"],
      rows: ex.map((e) => { const p = fee("mercari", e.sale, e.ship); return { e, cells: [usd(e.sale), usd(e.ship), usd(p.baseCents), usd(p.fee), usd(p.baseCents - p.fee)] }; }),
      gotchas: [
        `<strong>Shipping is part of the fee base.</strong> On the ${usd(9000)} item with ${usd(1200)} buyer shipping the fee is ${usd(fee("mercari", 9000, 1200).fee)}; on the item alone it would be ${usd(fee("mercari", 9000).fee)}.`,
        `<strong>Prepaid labels.</strong> If you use the platform's prepaid label, enter the same amount under Shipping label you pay, so the shipping nets out and you see the true profit.`,
        `<strong>Nothing else is added.</strong> This page models the 10% rule only. Sales tax is not included, and some platforms collect Texas state sales tax on seller fees for sellers in Texas.`,
        `<strong>Free-looking shipping is not free.</strong> If you set buyer shipping to ${usd(0)} and pay the label yourself, the fee is smaller but your label cost rises by the same amount you did not charge.`,
      ],
      faq: [
        [`How much does Mercari take from a $45 sale?`, `On the item alone Mercari takes ${usd(fee("mercari", 4500).fee)}. With ${usd(800)} buyer shipping the fee base is ${usd(p45.baseCents)}, so the fee is ${usd(p45.fee)} and ${usd(p45.baseCents - p45.fee)} is left before your label, item cost and supplies.`],
        [`Does Mercari charge a fee on shipping?`, `Yes. Mercari charges 10% on the item price plus the shipping the buyer pays. A ${usd(2000)} item with ${usd(500)} shipping pays ${usd(fee("mercari", 2000, 500).fee)}.`],
        [`What do I keep on a $90 Mercari sale?`, `With ${usd(1200)} buyer shipping the fee is ${usd(fee("mercari", 9000, 1200).fee)} and ${usd(fee("mercari", 9000, 1200).baseCents - fee("mercari", 9000, 1200).fee)} is left before your label, item cost and supplies.`],
        [`How do I count a prepaid label?`, `Enter what the buyer pays under Shipping the buyer pays and the same amount under Shipping label you pay, so the shipping cancels out and only the fee on it remains as a cost.`],
      ],
    };
    // drop the sloppy gotcha wording: keep text plain and factual
    P.mercari.gotchas[3] = `<strong>Charging less shipping lowers the fee.</strong> On the ${usd(4500)} item, ${usd(800)} of buyer shipping adds ${usd(p45.fee - fee("mercari", 4500).fee)} to the fee compared with ${usd(0)}; your label cost is the same either way.`;
  }
  // ---------- StockX
  {
    const prices = [9000, 18000, 32000];
    const rows = [];
    for (const s of prices) for (const lv of [1, 3]) rows.push({ e: { sale: s, ship: 0, level: lv }, p: fee("stockx", s, 0, lv) });
    const L = (s, lv) => fee("stockx", s, 0, lv);
    P.stockx = {
      name: "StockX", title: "StockX Fee Calculator (2026): Levels 1 to 5, $5 Min",
      desc: `StockX fee calculator for the Verified Marketplace: 3% processing plus 9% to 7% by Seller Level, $5.00 minimum. Level 1 vs Level 3 at $90, $180 and $320.`,
      h1: "StockX fee calculator: Level 1 to Level 5",
      answer: `StockX charges 3% payment processing plus a transaction fee set by your Seller Level (9% at Level 1 down to 7% at Level 5), with a $5.00 minimum fee. On a ${usd(18000)} sale that is ${usd(L(18000, 1).fee)} at Level 1 and ${usd(L(18000, 3).fee)} at Level 3.`,
      form: { sale: 180, buyerShip: 0, cost: 120, ship: 5, supplies: 0 },
      level: true,
      exTitle: "StockX fee at Level 1 and Level 3 on a $90, $180 and $320 sale",
      exNote: "Fee and what you receive after the fee and about $5.00 shipping deducted from your payout (the base US amount; it varies by item).",
      head: ["Sale price", "Seller Level", "Total fee", "$5.00 minimum?", "Left after fee and shipping"],
      rows: rows.map(({ e, p }) => ({ e, cells: [usd(e.sale), `Level ${e.level} (${trim(p.pct)}%)`, usd(p.fee), p.minApplied ? "Yes, minimum applies" : "No", usd(e.sale - p.fee - 500)] })),
      gotchas: [
        `<strong>At $90 the $5.00 minimum does not kick in.</strong> Level 1 pays ${usd(L(9000, 1).fee)} and Level 3 pays ${usd(L(9000, 3).fee)}, both above ${usd(500)}. The minimum only matters on cheap items: a ${usd(4000)} sale works out to ${usd(Math.round(4000 * 0.12))} at Level 1 and ${usd(Math.round(4000 * 0.11))} at Level 3 by percentage (9% + 3% and 8% + 3%), so StockX charges the ${usd(500)} minimum on both: ${usd(L(4000, 1).fee)} and ${usd(L(4000, 3).fee)}. StockX does not say whether the ${usd(500)} includes the 3% processing; this page assumes it does.`,
        `<strong>Your Level is worth real money.</strong> On the ${usd(32000)} sale, Level 3 keeps ${usd(L(32000, 1).fee - L(32000, 3).fee)} more than Level 1. Level 5 pays ${usd(fee("stockx", 32000, 0, 5).fee)} on the same sale.`,
        `<strong>Shipping comes out of the payout.</strong> StockX deducts shipping from your payout, about $5.00 base in the US, depending on the item. Enter it under Shipping label you pay.`,
        `<strong>Verified Marketplace only.</strong> These are the Verified Marketplace rates. Sales tax is not included.`,
      ],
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
    const itemPart = (s) => Math.round(s * 10.9 / 100), shipPart = (b) => Math.round(b * 2.9 / 100);
    P.whatnot = {
      name: "Whatnot", title: "Whatnot Fee Calculator (2026): What You Keep Per Sale",
      desc: `Whatnot fee calculator (entry tier): 8% commission for most categories (coins 4%), plus 2.9% + $0.30 processing. Examples at $10, $40 and $150.`,
      h1: "Whatnot fee calculator: commission plus processing",
      answer: `Whatnot's entry tier charges an 8% commission on the item for most categories (coins 4%), plus 2.9% + $0.30 payment processing. The commission applies to the item only, while processing applies to the item and the shipping the buyer pays.`,
      form: { sale: 40, buyerShip: 7, cost: 12, ship: 7, supplies: 0.5 },
      buyerShipNote: true,
      exTitle: "Whatnot fee on a $10, $40 and $150 sale with buyer shipping",
      exNote: "Entry-tier rates. Left after fee is item plus buyer shipping minus the fee; your label cost, item cost and supplies are not deducted here.",
      head: ["Item", "Buyer shipping", "How the fee adds up", "Whatnot fee", "Left after fee"],
      rows: ex.map((e) => { const q = p(e.sale, e.ship); return { e, cells: [usd(e.sale), usd(e.ship), `${usd(itemPart(e.sale))} on item (10.9%) + ${usd(shipPart(e.ship))} on shipping (2.9%) + ${usd(30)}`, usd(q.fee), usd(e.sale + e.ship - q.fee)] }; }),
      gotchas: [
        `<strong>Buyer shipping is charged only at 2.9%.</strong> Of the item price, 8% commission and 2.9% processing give 10.9%; on the shipping the buyer pays only the 2.9% part applies. On ${usd(1200)} of shipping that is ${usd(shipPart(1200))}, not ${usd(Math.round(1200 * 10.9 / 100))}.`,
        `<strong>The $0.30 hurts small sales.</strong> On the ${usd(1000)} item with ${usd(500)} shipping the fee is ${usd(p(1000, 500).fee)}, ${trim(p(1000, 500).fee / 10)}% of the item price. On the ${usd(15000)} item it is ${trim(Math.round(p(15000, 1200).fee / 150 * 10) / 10)}%.`,
        `<strong>These are the entry-tier rates for most categories.</strong> Coins pay 4% instead of 8%: choose Custom and enter 6.9% + $0.30 (slightly high if the buyer paid shipping). Lower commission tiers start at $15,000.00 of sales in a four-week period; check Whatnot's seller-fees page for your own tier.`,
        `<strong>Sales tax is not in these numbers.</strong> The processing fee applies to the item, the buyer's shipping and any sales tax. This calculator leaves sales tax out, so the real fee is slightly higher, by 2.9% of the tax.`,
      ],
      faq: [
        [`How much does Whatnot take from a $40 sale?`, `With ${usd(700)} buyer shipping the fee is ${usd(p(4000, 700).fee)}: ${usd(itemPart(4000))} on the item at 10.9%, ${usd(shipPart(700))} on the shipping at 2.9% and ${usd(30)} flat. That leaves ${usd(4700 - p(4000, 700).fee)} before your label, item cost and supplies.`],
        [`Is the 8% Whatnot commission charged on shipping?`, `No. The 8% commission is charged on the item only. The 2.9% + $0.30 processing applies to the item, the shipping the buyer pays and any sales tax.`],
        [`What is the Whatnot fee on a $10 sale?`, `With ${usd(500)} buyer shipping the fee is ${usd(p(1000, 500).fee)}, which leaves ${usd(1500 - p(1000, 500).fee)} before your label, item cost and supplies.`],
        [`Do these rates apply to every Whatnot seller?`, `They are the entry-tier rates for most categories; coins pay a 4% commission instead of 8%. Whatnot also has volume tiers with a lower commission for high-volume sellers, so check your own tier on Whatnot's seller-fees page.`],
      ],
    };
  }
  // ---------- Depop (US): no selling fee, payment processing only; boosting is optional and not in the numbers
  {
    const ex = [[1800, 500], [3500, 700], [7000, 900]].map(([s, b]) => ({ sale: s, ship: b }));
    const [a, b, c] = ex;
    const p = (s, sh = 0) => fee("depop", s, sh);
    const R = p(100), pc = trim(R.pct) + "%", flat = usd(Math.round(R.flat * 100)), rate = `${pc} + ${flat}`;
    const BOOST = 12, BOOST_OLD = 8, boost = (cents) => Math.round(cents * BOOST / 100);
    const d = (cents) => "$" + trim(cents / 100);
    const qa = p(a.sale, a.ship), qb = p(b.sale, b.ship);
    P.depop = {
      name: "Depop", title: `Depop Fee Calculator (2026): No Selling Fee, ${rate}`,
      desc: `Depop fee calculator for US sellers: no selling fee, ${rate} payment processing on item, shipping and sales tax. Examples at ${d(a.sale)}, ${d(b.sale)} and ${d(c.sale)}, plus FAQ.`,
      h1: `Depop fee calculator: no selling fee, ${rate} processing`,
      answer: `US sellers pay no Depop selling fee, only ${rate} payment processing per order, charged on the item price plus shipping plus any sales tax; a boosted sale adds ${BOOST}% of the item price, plus any shipping you buy yourself. Before sales tax, a ${usd(b.sale)} item with ${usd(b.ship)} buyer shipping pays a ${usd(qb.fee)} fee, leaving ${usd(qb.baseCents - qb.fee)} before your shipping label and what you paid for the item.`,
      form: { sale: b.sale / 100, buyerShip: b.ship / 100, cost: 10, ship: b.ship / 100, supplies: 0.5 },
      exTitle: `Depop fee on ${d(a.sale)}, ${d(b.sale)} and ${d(c.sale)} items with buyer shipping`,
      exNote: "Fee and what is left from the item plus shipping the buyer paid, with sales tax left out. The shipping label you pay is not deducted here; enter it in the calculator.",
      head: ["Item price", "Buyer shipping", "Fee base (item + shipping)", `Depop fee (${rate})`, "Left after fee"],
      rows: ex.map((e) => { const q = p(e.sale, e.ship); return { e, cells: [usd(e.sale), usd(e.ship), usd(q.baseCents), usd(q.fee), usd(q.baseCents - q.fee)] }; }),
      gotchas: [
        `<strong>Shipping and sales tax are in the fee base.</strong> On the ${usd(c.sale)} item with ${usd(c.ship)} buyer shipping the fee is ${usd(p(c.sale, c.ship).fee)}; on the item alone it would be ${usd(p(c.sale).fee)}. Depop also charges the ${pc} on any sales tax the buyer pays. This calculator, like the <a href="/marge/profit-calculator/">all-platform calculator</a>, leaves sales tax out, so the real fee is slightly higher, by ${pc} of the tax.`,
        `<strong>Boosted listings cost ${BOOST}% on top and are not in these numbers.</strong> Boosting is optional. In the US it is ${BOOST}% for listings created from 23 March 2026 (${BOOST_OLD}% on older listings), on the item price plus shipping you buy yourself, never on a Depop label and never on sales tax. It is due when a buyer saw the boosted listing and bought within 28 days. On the ${usd(b.sale)} item that is ${usd(boost(b.sale))} with a Depop label, or ${usd(boost(b.sale + b.ship))} if you buy the ${usd(b.ship)} shipping yourself.`,
        `<strong>Bundles pay the ${flat} once.</strong> The processing fee is charged once per transaction. Three ${usd(a.sale)} items in one ${usd(3 * a.sale)} order pay ${usd(p(3 * a.sale).fee)} before shipping; sold as three separate orders they pay ${usd(3 * p(a.sale).fee)}.`,
        `<strong>Refunds reverse the fees.</strong> If you refund an order, the fees on it are reversed. The buyer's Marketplace fee (up to 5% of the item price plus up to $1) is paid by the buyer, not by you.`,
      ],
      faq: [
        [`How do I calculate Depop fees?`, `Add the item price and the shipping the buyer pays, take ${pc} of that and add ${flat}. For an item at ${usd(a.sale)} with ${usd(a.ship)} shipping that is ${usd(qa.baseCents)} × ${pc} + ${flat} = ${usd(qa.fee)}. US sellers pay no selling fee on top. Sales tax is left out here, and Depop charges the ${pc} on it too.`],
        [`How much does Depop take from a sale?`, `From a ${usd(b.sale)} item with ${usd(b.ship)} buyer shipping, Depop takes ${usd(qb.fee)} in payment processing before sales tax and no selling fee, so ${usd(qb.baseCents - qb.fee)} is left before your label, item cost and supplies. Sales tax raises the fee by ${pc} of the tax. A sale through a boosted listing adds ${BOOST}% of the item price, ${usd(boost(b.sale))} here with a Depop label.`],
        [`What are Depop's seller fees in the US?`, `Sellers located in the US pay no selling fee on sales in USD; Depop dropped its 10% selling fee for new listings from 15 July 2024. What remains is ${rate} payment processing on the item, shipping and any sales tax, charged once per transaction, so once for a bundle, plus ${BOOST}% on boosted sales if you use Boosted listings. If you refund an order, the fees are reversed.`],
        [`How much does boosting a Depop listing cost?`, `In the US it is ${BOOST}% for listings created from 23 March 2026 (${BOOST_OLD}% on older listings), on the item price plus shipping you buy yourself, never on a Depop label, and only when a buyer saw the boosted listing and bought within 28 days. On a ${usd(c.sale)} item with a Depop label that is ${usd(boost(c.sale))}.`],
      ],
    };
  }
  return P;
}
export const PAGES = build();
export const SLUGS = { poshmark: "poshmark-fee-calculator", mercari: "mercari-fee-calculator", depop: "depop-fee-calculator", stockx: "stockx-fee-calculator", whatnot: "whatnot-fee-calculator" };

function formHtml(key, pg) {
  let f = main.match(/<form class="calc"[\s\S]*?<\/form>/)[0];
  const rule = MARGE_FEES[key];
  f = f.replace(' value="ebay" selected>', ' value="ebay">').replace(`<option value="${key}">`, `<option value="${key}" selected>`);
  for (const [n, v] of Object.entries(pg.form)) f = f.replace(new RegExp('(name="' + n + '"[^>]*value=")[^"]*'), (_, a) => a + v);
  const hide = (id) => { f = f.replace(new RegExp('(id="' + id + '")(?: hidden style="display:none")?'), '$1 hidden style="display:none"'); };
  hide("ad-wrap");
  if (!rule.usesBuyerShip) hide("buyer-ship-wrap");
  if (pg.level) f = f.replace('id="stockx-level-wrap" hidden style="display:none"', 'id="stockx-level-wrap"');
  const hint = (t) => { f = f.replace('<p class="meta" id="platform-ship-hint" hidden style="display:none;margin:0"></p>', `<p class="meta" id="platform-ship-hint" style="margin:0">${t}</p>`); };
  if (key === "poshmark") hint("Poshmark sends the buyer's shipping straight to the label. If you offer a shipping discount, enter what you cover under Shipping label you pay.");
  if (key === "stockx") hint("StockX deducts shipping from your payout, about $5.00 base in the US (it varies by item). Enter it under Shipping label you pay.");
  if (key === "whatnot") f = f.replace("What the buyer pays you for shipping. The fee is charged on it too.", "Only the 2.9% + $0.30 part is charged on it.");
  f = f.replace(/<p class="meta" style="margin:0">Fee rules checked[\s\S]*?<\/p>/, `<p class="meta" style="margin:0">Fee rules checked ${CHECKED[key]} on ${pg.name}'s seller-fee page (see Sources). Sales tax is not included.</p>`);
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

export function renderPage(key) {
  const pg = PAGES[key], slug = SLUGS[key], url = `https://apogeelabs.org/marge/${slug}/`;
  const tag = `marge_us_${key}_calc`;
  const script = main.match(/<script src="fees\.js"><\/script>\n(<script>[\s\S]*?<\/script>)/)[1];
  const head = main.match(/<link rel="icon"[\s\S]*?<script>document\.documentElement\.classList\.add\("js"\);<\/script>/)[0];
  const nav = main.match(/<a class="skip-link"[\s\S]*?<\/nav>/)[0];
  const cta = main.match(/<div class="answer">\n\s*<p>Marge tracks[\s\S]*?Pro and Expert plans inside the app\.<\/p>\n\s*<\/div>/)[0]
    .replace(/\?ct=marge_us_calc/, `?ct=${tag}`).replace(/campaign%3Dmarge_us_calc/, `campaign%3D${tag}`)
    .replace(/src="img\//g, 'src="../profit-calculator/img/');
  const fine = main.match(/<p class="fine">[\s\S]*?<\/p>/)[0];
  const faqLd = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: pg.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  const crumbLd = JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Apogee Labs", "https://apogeelabs.org/"], ["Marge", "https://apogeelabs.org/marge/"], ["Profit calculator", "https://apogeelabs.org/marge/profit-calculator/"], [pg.name + " fee calculator", url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
  const attr = (e) => `data-platform="${key}" data-sale="${e.sale}" data-ship="${e.ship}"` + (e.level ? ` data-level="${e.level}"` : "");
  const table = `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(pg.exTitle)}">
        <table style="min-width:0">
          <thead><tr>${pg.head.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
          <tbody>
${pg.rows.map((r) => `          <tr ${attr(r.e)}>${r.cells.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("\n")}
          </tbody>
        </table>
      </div>`;
  const shipNote = pg.buyerShipNote ? `
      <p class="meta"><strong>About the buyer shipping field.</strong> Enter what the buyer pays you for shipping. Whatnot's 2.9% + $0.30 processing is charged on it as well as on the item, but the 8% commission is not. The shipping label you pay is a separate field further down.</p>` : "";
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
      <p class="meta" style="margin:8px 0 0">From Marge, a profit tracker for resellers. Fee rules checked ${CHECKED[key]}.</p>
      <div class="answer"><p>${esc(pg.answer)}</p></div>

      <h2 id="calculator">${pg.name} calculator</h2>
      ${formHtml(key, pg)}
      <noscript><p class="meta">The calculator needs JavaScript. The worked examples below use the same math.</p></noscript>${shipNote}

      <h2 id="examples">${pg.exTitle}</h2>
      <p class="meta">${pg.exNote}</p>
      ${table}

      <h2 id="gotchas">${pg.name} gotchas</h2>
      <ul>
${pg.gotchas.map((g) => `        <li>${g}</li>`).join("\n")}
      </ul>
      <p>Every rate above is an estimate. Check ${pg.name}'s fee page before you list or accept an offer.</p>

      <h2 id="faq">Frequently asked questions</h2>
${pg.faq.map(([q, a]) => `      <h3>${esc(q)}</h3>\n      <p>${esc(a)}</p>`).join("\n")}

      <p>Selling on more than one platform? Compare them side by side in the <a href="/marge/profit-calculator/">all-platform reseller profit calculator</a>.</p>

      ${cta}

      <h2 id="sources">Sources</h2>
      <ul class="src">
${SRC[key].map(([n, u, dt]) => `        <li>${n}: <a href="${u}" rel="nofollow noopener">${u}</a>, checked ${dt}</li>`).join("\n")}
      </ul>
      <p class="meta">Updated ${CHECKED[key]}. Apogee Labs is not affiliated with ${pg.name}. Informational only; not tax or accounting advice.</p>
<script src="../profit-calculator/fees.js"></script>
${script}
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
