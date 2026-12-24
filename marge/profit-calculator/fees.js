// US seller-fee rules used by the calculator on this page.
// The base presets mirror Marge's US presets (flipfolio test/marketplace_fees_us_test.dart);
// check_fees.mjs re-runs those 13 cases plus the StockX levels, ad fees and text claims.

// StockX Verified Marketplace: 3% payment processing + a transaction fee set by Seller Level
// (Level 1 9%, Level 2 8.5%, Level 3 8%, Level 4 7.5%, Level 5 7%), $5.00 minimum in the US.
// https://stockx.com/help/articles/what-are-stockxs-fees-for-sellers
const STOCKX_LEVELS = {
  1: { transaction: 9, pct: 12 },
  2: { transaction: 8.5, pct: 11.5 },
  3: { transaction: 8, pct: 11 },
  4: { transaction: 7.5, pct: 10.5 },
  5: { transaction: 7, pct: 10 },
};

// Whatnot commission on the item: 8% in most categories, 4% for coins. Half of that on sales processed from
// 24 to 26 December 2026, seller's local time; processing (2.9% + $0.30) does not change.
// https://help.whatnot.com/hc/en-us/articles/51158975907341-50-Off-Commission-December-24-26-FAQs
const WHATNOT_COMMISSIONS = [8, 4, 2];
function whatnotHalfPrice(now) {
  return now >= new Date(2026, 11, 24) && now < new Date(2026, 11, 27);
}

const MARGE_FEES = {
  ebay: {
    label: "eBay",
    pct: 13.6,
    flat: 0.4,
    smallMaxCents: 1000,
    smallInclusive: true,
    smallOnItemOnly: false,
    smallPct: 13.6,
    smallFlat: 0.3,
    minFee: 0,
    usesBuyerShip: true,
    // Promoted Listings (general strategy): ad rate x total sale amount.
    adBase: "item+ship",
    adName: "Promoted Listings ad rate",
  },
  ebay_sneakers: {
    label: "eBay sneakers",
    pct: 8,
    flat: 0,
    smallMaxCents: 15000,
    smallInclusive: false,
    smallOnItemOnly: false,
    smallPct: 13.6,
    smallFlat: 0.4,
    minFee: 0,
    // Sneakers sold through Authenticity Guarantee pay no final value fee on the buyer's
    // flat shipping charge (ebay.com help id=4822), so the buyer's shipping is not asked and
    // the $150 line is the item alone, as in Marge (flipfolio b7da24e, 8 Dec 2026).
    // ponytail: no $0.30 tier for sneakers of $10 or less; add it if such sales show up.
    usesBuyerShip: false,
    adBase: "item+ship",
    adName: "Promoted Listings ad rate",
  },
  poshmark: {
    label: "Poshmark",
    pct: 20,
    flat: 0,
    smallMaxCents: 1500,
    smallInclusive: false,
    smallOnItemOnly: true,
    smallPct: 0,
    smallFlat: 2.95,
    minFee: 0,
    usesBuyerShip: false,
  },
  mercari: {
    label: "Mercari",
    pct: 10,
    flat: 0,
    minFee: 0,
    usesBuyerShip: true,
  },
  depop: {
    label: "Depop (US)",
    pct: 3.3,
    flat: 0.45,
    minFee: 0,
    usesBuyerShip: true,
  },
  stockx: {
    label: "StockX (Level 1)",
    pct: 12,
    flat: 0,
    minFee: 5,
    usesBuyerShip: false,
    levels: STOCKX_LEVELS,
  },
  whatnot: {
    label: "Whatnot (entry tier)",
    shipPct: 2.9, // the item pays this too, on top of the commission (whatnotCommission)
    flat: 0.3,
    minFee: 0,
    usesBuyerShip: true,
  },
  facebook: {
    label: "Facebook Marketplace (shipped)",
    pct: 10,
    flat: 0,
    minFee: 0.8,
    usesBuyerShip: true,
  },
  facebook_local: {
    label: "Facebook Marketplace (local pickup)",
    pct: 0,
    flat: 0,
    minFee: 0,
    usesBuyerShip: false,
  },
  custom: {
    label: "Custom",
    pct: 0,
    flat: 0,
    minFee: 0,
    usesBuyerShip: true,
  },
};

function stockxLevel(opts) {
  var level = opts && Number(opts.stockxLevel);
  return STOCKX_LEVELS[level] ? level : 1;
}

function whatnotCommission(opts) {
  var pct = opts && Number(opts.whatnotCommission);
  return WHATNOT_COMMISSIONS.indexOf(pct) >= 0 ? pct : 8;
}

function platformLabel(key, opts) {
  if (key === "whatnot" && whatnotCommission(opts) !== 8) return "Whatnot (" + whatnotCommission(opts) + "% commission)";
  if (key === "stockx") return "StockX (Level " + stockxLevel(opts) + ")";
  return MARGE_FEES[key] ? MARGE_FEES[key].label : "";
}

// Every part of the platform fee, so the page can show its working.
// opts.stockxLevel (1-5) picks the StockX rate; default Level 1.
// opts.whatnotCommission (8, 4 or 2) picks the Whatnot commission; default 8.
function feeParts(key, itemCents, custom, buyerShipCents = 0, opts) {
  var none = { fee: 0, pct: 0, flat: 0, baseCents: 0, ship: 0, shipPct: null, minFee: 0, minApplied: false, small: false };
  if (!Number.isFinite(itemCents) || itemCents <= 0) return none;
  var rule = MARGE_FEES[key];
  if (!rule) return none;

  var ship =
    rule.usesBuyerShip && Number.isFinite(buyerShipCents) && buyerShipCents > 0
      ? buyerShipCents
      : 0;

  if (typeof rule.shipPct === "number") {
    var itemPct = whatnotCommission(opts) + rule.shipPct;
    return {
      fee:
        Math.round((itemCents * itemPct) / 100) +
        Math.round((ship * rule.shipPct) / 100) +
        Math.round((rule.flat || 0) * 100),
      pct: itemPct,
      flat: rule.flat || 0,
      baseCents: itemCents,
      ship: ship,
      shipPct: rule.shipPct,
      minFee: 0,
      minApplied: false,
      small: false,
    };
  }

  var baseCents = itemCents + ship;
  var pct = rule.pct || 0;
  var flat = rule.flat || 0;
  var small = false;

  if (key === "custom") {
    pct = custom && Number.isFinite(custom.pct) ? custom.pct : 0;
    flat = custom && Number.isFinite(custom.flat) ? custom.flat : 0;
  } else if (key === "stockx") {
    pct = STOCKX_LEVELS[stockxLevel(opts)].pct;
  } else if (typeof rule.smallMaxCents === "number") {
    var thresholdCents = rule.smallOnItemOnly ? itemCents : baseCents;
    var isSmall = rule.smallInclusive
      ? thresholdCents <= rule.smallMaxCents
      : thresholdCents < rule.smallMaxCents;
    if (isSmall) {
      small = true;
      pct = rule.smallPct || 0;
      flat = rule.smallFlat || 0;
    }
  }

  var fee = Math.round((baseCents * pct) / 100) + Math.round(flat * 100);
  var minApplied = false;
  if (rule.minFee) {
    var minCents = Math.round(rule.minFee * 100);
    if (fee < minCents) {
      fee = minCents;
      minApplied = true;
    }
  }
  return {
    fee: fee,
    pct: pct,
    flat: flat,
    baseCents: baseCents,
    ship: ship,
    shipPct: null,
    minFee: rule.minFee || 0,
    minApplied: minApplied,
    small: small,
  };
}

function feeCents(key, itemCents, custom, buyerShipCents = 0, opts) {
  return feeParts(key, itemCents, custom, buyerShipCents, opts).fee;
}

// Promoted-listing ad fee: only eBay (Promoted Listings general). Elsewhere it is 0.
// ad rate x (item + buyer shipping); sales tax is not modeled (see the note on the page).
function adBaseCents(key, itemCents, buyerShipCents = 0) {
  var rule = MARGE_FEES[key];
  if (!rule || !rule.adBase || !Number.isFinite(itemCents) || itemCents <= 0) return 0;
  var ship = Number.isFinite(buyerShipCents) && buyerShipCents > 0 ? buyerShipCents : 0;
  return rule.adBase === "item+ship" ? itemCents + ship : itemCents;
}

function adFeeCents(key, itemCents, buyerShipCents = 0, ratePct = 0) {
  var rate = Number.isFinite(ratePct) ? Math.min(Math.max(ratePct, 0), 100) : 0;
  if (rate === 0) return 0;
  return Math.round((adBaseCents(key, itemCents, buyerShipCents) * rate) / 100);
}

if (typeof module !== "undefined") {
  module.exports = { MARGE_FEES, STOCKX_LEVELS, feeCents, feeParts, adFeeCents, adBaseCents, platformLabel, whatnotHalfPrice };
}
