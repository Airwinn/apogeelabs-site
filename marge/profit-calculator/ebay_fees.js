// eBay final value fees by category and Store level, as eBay publishes them (read 24 Dec 2026).
// No Store and Starter: https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822
// Basic and up:         https://www.ebay.com/help/selling/fees-credits-invoices/store-selling-fees?id=4809
// A rate is a list of [up to this many dollars, percent]; 0 means "and above".
//   step:  each percent applies to its own slice of the sale.
//   whole: the size of the sale picks one percent, and it applies to all of it.
// check_examples.mjs runs the four worked examples eBay prints on those two pages.
var EBAY_CATS = (function () {
  function step() { return { whole: false, tiers: [].slice.call(arguments) }; }
  function whole() { return { whole: true, tiers: [].slice.call(arguments) }; }
  var MOST = step([7500, 13.6], [0, 2.35]);
  return {
    most: { label: "Most categories (clothing, collectibles, toys, home, video games, vinyl)", base: MOST, store: step([2500, 12.7], [0, 2.35]) },
    // $150 or more: lower rate and no per-order fee. Only pairs sold through Authenticity Guarantee pay no fee on shipping.
    sneakers: { label: "Athletic shoes, authenticated by eBay", base: whole([149.99, 13.6], [0, 8]), store: whole([149.99, 12.7], [0, 7]), noShip: true, noOrderFeeFrom: 15000 },
    sneakersPlain: { label: "Athletic shoes, not authenticated by eBay", base: whole([149.99, 13.6], [0, 8]), store: whole([149.99, 12.7], [0, 7]), noOrderFeeFrom: 15000 },
    cards: { label: "Trading cards, card games and comic books", base: step([7500, 13.25], [0, 2.35]), store: step([2500, 12.35], [0, 2.35]) },
    handbags: { label: "Women's bags and handbags", base: whole([2000, 15], [0, 9]), store: whole([2000, 13], [0, 7]) },
    jewelry: { label: "Jewelry (not watches)", base: whole([5000, 15], [0, 9]), store: whole([5000, 13], [0, 7]) },
    watches: { label: "Watches, watch parts and accessories", base: step([1000, 15], [7500, 6.5], [0, 3]), store: step([1000, 12.5], [5000, 4], [0, 3]) },
    media: { label: "Books, magazines, movies, TV and music (not vinyl)", base: step([7500, 15.3], [0, 2.35]), store: step([2500, 15.3], [0, 2.35]) },
    electronics: { label: "Cell phones, cameras, consumer electronics, graphics cards and other computer parts, networking, DJ and pro audio (not accessories)", base: MOST, store: step([2500, 9.35], [0, 2.35]) },
    computers: { label: "Laptops, desktops, tablets, CPUs, RAM, motherboards, hard drives, monitors, printers and game consoles", base: MOST, store: step([2500, 7.35], [0, 2.35]) },
    parts: { label: "Car and motorcycle parts, automotive tools", base: MOST, store: step([1000, 11.5], [0, 2.35]) },
    tires: { label: "Tires", base: MOST, store: step([1000, 9.5], [0, 2.35]) },
    cartech: { label: "In-car technology, GPS and security", base: MOST, store: step([1000, 9.35], [0, 2.35]) },
    motorgear: { label: "Motors apparel, protective gear and merchandise", base: MOST, store: step([1000, 12.7], [0, 2.35]) },
    instruments: { label: "Musical instruments and gear (not guitars, DJ or pro audio)", base: MOST, store: step([2500, 10.35], [0, 2.35]) },
    guitars: { label: "Guitars and basses", base: step([7500, 6.7], [0, 2.35]), store: step([2500, 6.7], [0, 2.35]) },
    coins: { label: "Coins and paper money (not bullion)", base: step([7500, 13.25], [0, 2.35]), store: step([4000, 9], [0, 2.35]) },
    bullion: { label: "Bullion", base: whole([7500, 13.6], [0, 7]), store: whole([1500, 7.5], [10000, 5], [0, 4.5]) },
    stamps: { label: "Stamps", base: MOST, store: step([2500, 9.7], [0, 2.35]) },
    heavy: { label: "Heavy equipment, commercial printing presses, food trucks", base: step([15000, 3], [0, 0.5]), store: step([15000, 2.5], [0, 0.5]) },
    nft: { label: "NFTs", base: step([0, 5]), store: step([0, 5]) },
  };
})();

// Store subscription per month (paid monthly / on a yearly plan), fixed price listings included, each extra listing.
var EBAY_STORES = {
  none: { label: "No Store", group: "base", monthly: 0, yearly: 0, listings: "250", extra: 0.35 },
  starter: { label: "Starter", group: "base", monthly: 7.95, yearly: 4.95, listings: "250", extra: 0.3 },
  basic: { label: "Basic", group: "store", monthly: 27.95, yearly: 21.95, listings: "1,000, plus 10,000 in select categories", extra: 0.25 },
  premium: { label: "Premium", group: "store", monthly: 74.95, yearly: 59.95, listings: "10,000, plus 50,000 in select categories", extra: 0.1 },
  anchor: { label: "Anchor", group: "store", monthly: 349.95, yearly: 299.95, listings: "25,000, plus 75,000 in select categories", extra: 0.05 },
  enterprise: { label: "Enterprise", group: "store", monthly: null, yearly: 2999.95, listings: "100,000, plus 100,000 in select categories", extra: 0.05 },
};

// The fee on one item sold in one order. taxPct is the sales tax the buyer pays: eBay's fee is taken on it too.
function ebayFee(cat, store, itemCents, shipCents, taxPct) {
  var c = EBAY_CATS[cat] || EBAY_CATS.most;
  var rate = c[(EBAY_STORES[store] || EBAY_STORES.none).group];
  if (!(itemCents > 0)) return { fee: 0, orderFee: 0, totalCents: 0, slices: [] };
  var base = itemCents + (c.noShip ? 0 : Math.max(shipCents || 0, 0));
  var total = base + Math.round((base * Math.max(taxPct || 0, 0)) / 100);
  var slices = [], from = 0;
  for (var i = 0; i < rate.tiers.length; i++) {
    var top = rate.tiers[i][0] ? Math.round(rate.tiers[i][0] * 100) : Infinity;
    if (rate.whole) {
      if (total <= top) { slices.push({ cents: total, pct: rate.tiers[i][1] }); break; }
    } else if (total > from) {
      slices.push({ cents: Math.min(total, top) - from, pct: rate.tiers[i][1] });
      from = top;
    }
  }
  var orderFee = c.noOrderFeeFrom && total >= c.noOrderFeeFrom ? 0 : total <= 1000 ? 30 : 40;
  var sum = slices.reduce(function (s, x) { return s + (x.cents * x.pct) / 100; }, 0);
  // toFixed first: 105414.5 must not turn into 105414.49999
  return { fee: Math.round(Number(sum.toFixed(4))) + orderFee, orderFee: orderFee, totalCents: total, slices: slices };
}

// Promoted Listings, general strategy: ad rate x the whole sale, shipping and sales tax included.
function ebayAdFee(itemCents, shipCents, taxPct, ratePct) {
  if (!(itemCents > 0) || !(ratePct > 0)) return 0;
  var base = itemCents + Math.max(shipCents || 0, 0);
  base += Math.round((base * Math.max(taxPct || 0, 0)) / 100);
  return Math.round((base * Math.min(ratePct, 100)) / 100);
}

function ebayUsd(cents) {
  return ((cents === 0 ? 0 : cents) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

// Every output of the page's form, as text. The page script and the static copy in the HTML both use it.
// v: cat, store, then sale, ship, cost, label, supplies in cents, tax and ad in percent.
function ebayOut(v) {
  var pct = function (r) { return isFinite(r) ? Math.round(r * 100) + "%" : "n/a"; };
  var c = EBAY_CATS[v.cat] || EBAY_CATS.most, inStore = (EBAY_STORES[v.store] || EBAY_STORES.none).group === "store";
  var r = ebayFee(v.cat, v.store, v.sale, v.ship, v.tax);
  var other = ebayFee(v.cat, inStore ? "none" : "basic", v.sale, v.ship, v.tax).fee;
  var ad = ebayAdFee(v.sale, v.ship, v.tax, v.ad);
  var paid = v.sale > 0 ? v.sale + v.ship : 0, costs = r.fee + ad + v.cost + v.label + v.supplies, profit = paid - costs;
  var how = "Enter an item price to see the working.";
  if (v.sale > 0) {
    var feeShip = c.noShip ? 0 : v.ship, tax = r.totalCents - v.sale - feeShip;
    how = feeShip || tax ? ebayUsd(v.sale) + " item" + (feeShip ? " + " + ebayUsd(feeShip) + " shipping" : "") + (tax ? " + " + ebayUsd(tax) + " sales tax" : "") + " = " + ebayUsd(r.totalCents) + ". " : "";
    if (c.noShip && v.ship) how += "No fee on the " + ebayUsd(v.ship) + " shipping of a pair eBay authenticates. ";
    how += r.slices.map(function (x) { return ebayUsd(x.cents) + " \u00d7 " + x.pct + "%"; }).join(" + ") + (r.orderFee ? " + " + ebayUsd(r.orderFee) : "") + " = " + ebayUsd(r.fee) + " eBay fee. ";
    how += "Profit = " + ebayUsd(paid) + " \u2212 " + ebayUsd(r.fee) + " fee" + (ad ? " \u2212 " + ebayUsd(ad) + " ad" : "") + " \u2212 " + ebayUsd(v.cost) + " item cost" + (v.label ? " \u2212 " + ebayUsd(v.label) + " label" : "") + (v.supplies ? " \u2212 " + ebayUsd(v.supplies) + " supplies" : "") + " = " + ebayUsd(profit) + ".";
  }
  return {
    fee: ebayUsd(r.fee),
    share: v.sale > 0 ? Math.round((r.fee / v.sale) * 1000) / 10 + "%" : "n/a",
    otherName: inStore ? "Same sale with no Store" : "Same sale with a Basic Store or higher",
    other: ebayUsd(other),
    ad: ebayUsd(ad),
    costs: ebayUsd(costs),
    profit: ebayUsd(profit),
    margin: pct(profit / paid),
    roi: v.cost > 0 ? pct(profit / v.cost) : "n/a",
    how: how,
  };
}

if (typeof module !== "undefined") module.exports = { EBAY_CATS, EBAY_STORES, ebayFee, ebayAdFee, ebayOut, ebayUsd };
