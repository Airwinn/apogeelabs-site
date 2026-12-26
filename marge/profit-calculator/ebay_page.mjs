// The eBay page's words, form and tables. Every number comes from ebay_fees.js; platform_pages.mjs renders it.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { EBAY_CATS, EBAY_STORES, ebayFee, ebayOut, ebayUsd: usd } = require("./ebay_fees.js");

const TAX = 6; // the sales tax eBay uses in its own examples
const fee = (cat, store, sale, ship = 0, tax = TAX) => ebayFee(cat, store, sale, ship, tax).fee;
const money = (d) => "$" + d.toLocaleString("en-US");

// step: "13.6% to $7,500, then 2.35%"; whole: "15%; over $2,000, 9% of it all"
function words(cat, group) {
  const { whole, tiers } = EBAY_CATS[cat][group];
  if (EBAY_CATS[cat].noOrderFeeFrom) return `${tiers[0][1]}%; from $150, ${tiers[1][1]}% and no per-order fee`;
  return tiers.map(([top, pct], i) => whole
    ? (i ? `over ${money(tiers[i - 1][0])}, ${pct}% of it all` : `${pct}%`)
    : (top ? `${pct}% to ${money(top)}` : `${i ? "then " : ""}${pct}%`)).join(whole ? "; " : ", ");
}

const DEFAULTS = { cat: "most", store: "none", sale: 10000, ship: 0, tax: TAX, cost: 3000, label: 800, supplies: 50, ad: 0 };
const formHtml = () => {
  const o = ebayOut(DEFAULTS), txt = (s) => s.replace(/&/g, "&amp;").replace(/−/g, "&minus;").replace(/×/g, "&times;");
  const field = (name, label, value, hint) => `<div>
          <label>${label}<input name="${name}" type="text" inputmode="decimal" value="${value}"${hint ? ` aria-describedby="${name}-hint"` : ""}></label>${hint ? `
          <p class="meta" id="${name}-hint" style="margin:6px 0 0">${hint}</p>` : ""}
        </div>`;
  return `<form class="calc" id="ebay-calc" onsubmit="return false">
        <label>Category
          <select name="cat">
${Object.entries(EBAY_CATS).map(([k, c]) => `            <option value="${k}"${k === DEFAULTS.cat ? " selected" : ""}>${c.label}</option>`).join("\n")}
          </select>
        </label>
        <div class="row row--2">
          ${field("sale", "Item price ($)", 100)}
          ${field("cost", "Item cost ($)", 30)}
        </div>
        <dl class="result" aria-live="polite">
          <div><dt>eBay fee</dt><dd id="e-fee">${o.fee}</dd></div>
          <div><dt>Profit</dt><dd id="e-profit">${o.profit}</dd></div>
        </dl>
        <p class="meta" style="margin:0"><span id="e-how">${txt(o.how)}</span></p>
        <label>eBay Store
          <select name="store">
${Object.entries(EBAY_STORES).map(([k, s]) => `            <option value="${k}"${k === DEFAULTS.store ? " selected" : ""}>${s.label}${k === "none" ? "" : " Store"}</option>`).join("\n")}
          </select>
        </label>
        ${field("tax", "Sales tax the buyer pays (%)", TAX, "eBay takes its fee on the sales tax too. 6% is the rate in eBay's own examples; use the rate where your buyer lives.")}
        <div class="row row--2">
          ${field("ship", "Shipping the buyer pays ($)", 0)}
          ${field("label", "Shipping label you pay ($)", 8)}
        </div>
        <div class="row row--2">
          ${field("supplies", "Supplies / packaging ($)", "0.50")}
          ${field("ad", "Promoted Listings ad rate (%)", 0)}
        </div>
        <dl>
          <div><dt>Fee as a share of the item price</dt><dd id="e-share">${o.share}</dd></div>
          <div><dt id="e-otherName">${o.otherName}</dt><dd id="e-other">${o.other}</dd></div>
          <div><dt>Ad fee</dt><dd id="e-ad">${o.ad}</dd></div>
          <div><dt>Total costs</dt><dd id="e-costs">${o.costs}</dd></div>
          <div><dt>Margin (profit &divide; item and shipping)</dt><dd id="e-margin">${o.margin}</dd></div>
          <div><dt>ROI (profit &divide; item cost)</dt><dd id="e-roi">${o.roi}</dd></div>
        </dl>
        <p class="meta" style="margin:0">One item in one order, sold on eBay.com by a US seller. Insertion fees, listing upgrades, the 1.65% international fee, currency conversion, seller-level surcharges, state tax on the fees and vehicles are not included.</p>
      </form>`;
};

const script = `<script src="../profit-calculator/ebay_fees.js"></script>
<script>
(function () {
  var f = document.getElementById("ebay-calc");
  function num(name) {
    // "$1,250" is 1250; "12,50" from a phone with a comma key is 12.5
    var v = parseFloat(String(f.elements[name].value).replace(/[$\\s]/g, "").replace(/,(?=\\d{3}(?!\\d))/g, "").replace(",", "."));
    return isFinite(v) && v > 0 ? v : 0;
  }
  function cents(name) { return Math.round(num(name) * 100); }
  function run() {
    var o = ebayOut({ cat: f.elements.cat.value, store: f.elements.store.value, sale: cents("sale"), ship: cents("ship"), tax: num("tax"),
      cost: cents("cost"), label: cents("label"), supplies: cents("supplies"), ad: num("ad") });
    Object.keys(o).forEach(function (k) { document.getElementById("e-" + k).textContent = o[k]; });
  }
  f.addEventListener("input", run);
  f.addEventListener("change", run);
  run();
})();
</script>`;

export function ebayPage() {
  const S = EBAY_STORES, gap = (13.6 - 12.7) / 100;
  const breakEven = (monthly) => money(Math.ceil(monthly / gap));
  const f100 = fee("most", "none", 10000);
  return {
    name: "eBay",
    title: "eBay Fee Calculator: Fees by Category and Store Level",
    desc: `eBay takes 13.6% + $0.40 from most US sales, shipping and sales tax included. Get the fee for your category and Store level, with examples.`,
    h1: "eBay fee calculator: what eBay takes from your sale",
    answer: `eBay takes 13.6% of everything the buyer pays (item, shipping and sales tax) plus $0.40 in most categories. On a ${usd(10000)} item with ${TAX}% sales tax that is ${usd(f100)}, so ${usd(10000 - f100)} is left before your label and what you paid for the item.`,
    formHtml, script,
    exTitle: "eBay fee on a $20, $50, $100 and $500 sale",
    exNote: `Most categories, ${TAX}% sales tax, no shipping charge to the buyer. Left after fee is what remains before your label, item cost and supplies.`,
    head: ["Item price", "Fee, no Store or Starter", "Left after fee", "Fee, Basic Store or higher", "Left after fee"],
    rows: [2000, 5000, 10000, 50000].map((s) => {
      const a = fee("most", "none", s), b = fee("most", "basic", s);
      return { e: { sale: s, ship: 0 }, cells: [usd(s), usd(a), usd(s - a), usd(b), usd(s - b)] };
    }),
    extra: [
      {
        id: "categories", h2: "eBay final value fees by category",
        note: "The percentage is taken on the total amount of the sale for each item: price, handling, shipping and sales tax. \"Then\" is the rate on the part above that amount. Add $0.40 per order, or $0.30 when the order is $10.00 or less.",
        head: ["Category", "No Store or Starter", "Basic Store or higher"],
        // the two kinds of athletic shoes have the same rates: one row
        rows: Object.keys(EBAY_CATS).filter((k) => k !== "sneakersPlain").map((k) => [k === "sneakers" ? "Athletic shoes, men's and women's" : EBAY_CATS[k].label, words(k, "base"), words(k, "store")]),
      },
      {
        id: "stores", h2: "What each eBay Store costs",
        note: "Subscription per month, and the fixed price listings you get each month before eBay charges for each extra one.",
        head: ["Store", "Paid monthly", "On a yearly plan", "Fixed price listings included", "Each extra listing"],
        rows: Object.values(S).map((s) => [s.label, s.monthly === null ? "Not offered" : usd(Math.round(s.monthly * 100)), usd(Math.round(s.yearly * 100)), s.listings, usd(Math.round(s.extra * 100))]),
      },
    ],
    gotchas: [
      `<strong>Shipping and tax raise the fee.</strong> eBay counts them in the total. On a ${usd(10000)} item with ${TAX}% sales tax, charging the buyer ${usd(1000)} for shipping moves the fee from ${usd(f100)} to ${usd(fee("most", "none", 10000, 1000))}.`,
      `<strong>The $0.40 is per order.</strong> Two items bought together with the same shipping method pay it once.`,
      `<strong>Sneakers have a $150 line.</strong> Below it they pay 13.6% + $0.40; from $150.00 they pay 8% and no per-order fee. eBay takes no fee on the shipping of a pair that goes through Authenticity Guarantee on the label it gives you. On any other pair it does: at ${usd(6000)} with ${usd(1200)} shipping and ${TAX}% tax that is ${usd(fee("sneakersPlain", "none", 6000, 1200))} instead of ${usd(fee("sneakers", "none", 6000, 1200))}. Pick the line that matches your pair.`,
      `<strong>Promoted Listings are charged on top.</strong> You pick an ad rate from 2% to 100%, and eBay takes it on the total sale, tax included, if the item sells within 30 days of a click on your ad.`,
      `<strong>Your seller level moves the percentage.</strong> A Below Standard account pays 6 points more on the next month's sales, and 7 after four months in a row. A very high "not as described" return rate in a category adds 5 points there, then 6. Top Rated Plus listings get 10% off the final value fee.`,
      `<strong>Buyers abroad cost 1.65% more</strong> unless you use eBay International Shipping. If you list on an eBay site in another country, eBay keeps 3.25% when it converts the money. If eBay finds you responsible for a payment dispute, it adds $20.00.`,
      `<strong>Some states tax the fee.</strong> eBay adds tax to final value fees for sellers in Hawaii and West Virginia, and to some other selling fees in New Mexico, South Dakota, Texas and Washington.`,
      `<strong>Shipping changes from January 18, 2027 for authenticated items.</strong> For watches, jewelry, handbags, sneakers and fashion, starting with new listings from individual sellers, the buyer pays shipping at checkout and eBay gives you a prepaid label. eBay does not say whether its fee applies to that shipping. Today it leaves it out for sneakers only.`,
      `<strong>eBay Live has its own rates</strong> and is not in this calculator.`,
    ],
    faq: [
      [`How much does eBay take from a $100 sale?`, `In most categories eBay takes ${usd(f100)} when the buyer pays ${TAX}% sales tax and no shipping: 13.6% of $106.00 plus $0.40. With no sales tax it is ${usd(fee("most", "none", 10000, 0, 0))}. With a Basic Store or higher and the same ${TAX}% tax it is ${usd(fee("most", "basic", 10000))}.`],
      [`Does eBay charge fees on shipping and sales tax?`, `Yes. The percentage is taken on the total the buyer pays, which includes shipping, handling and sales tax. The buyer's tax is not money you receive, so it makes the fee look higher than 13.6% of your price: ${usd(f100)} on a ${usd(10000)} item is ${(f100 / 100).toFixed(1)}%.`],
      [`Is an eBay Store worth it for the lower fees?`, `A Basic Store pays 12.7% instead of 13.6% in most categories. At ${usd(2795)} a month that takes about ${breakEven(27.95)} of monthly sales, shipping and tax included, to pay for itself; on the yearly plan at ${usd(2195)} a month it takes about ${breakEven(21.95)}. A Starter Store pays the same percentages as no Store. The extra listings each Store includes are worth counting too.`],
      [`How much are eBay fees on trading cards?`, `Trading cards, card games and comic books pay 13.25% up to $7,500, and 12.35% up to $2,500 with a Basic Store or higher, plus the per-order fee. A ${usd(5000)} card with ${TAX}% sales tax pays ${usd(fee("cards", "none", 5000))}, or ${usd(fee("cards", "basic", 5000))} with the Store. eBay's own example is a $9,500 card: ${usd(fee("cards", "none", 950000))}.`],
      [`How much are eBay fees on sneakers?`, `Athletic shoes pay 8% with no per-order fee when the total is $150.00 or more, and 13.6% + $0.40 below that. A ${usd(20000)} pair with ${TAX}% sales tax pays ${usd(fee("sneakers", "none", 20000))}; a ${usd(10000)} pair pays ${usd(fee("sneakers", "none", 10000))}. With a Basic Store or higher the rates are 7% and 12.7%.`],
    ],
    appNote: `Marge fills in the eBay fee from the item's category: sneakers, trading cards, media, bags, jewelry and watches have their own rate, and the rest is 13.6% + $0.40 ($0.30 at $10.00 or less). The app has no Store picker, so for a Store rate, copy the fee from this page or from your eBay order.`,
  };
}
