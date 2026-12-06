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
  },
  ebay_sneakers: {
    label: "eBay sneakers",
    pct: 8,
    flat: 0,
    smallMaxCents: 15000,
    smallInclusive: false,
    smallOnItemOnly: true,
    smallPct: 13.6,
    smallFlat: 0.4,
    minFee: 0,
    usesBuyerShip: true,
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
  },
  whatnot: {
    label: "Whatnot (standard)",
    pct: 10.9,
    shipPct: 2.9,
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

function feeCents(key, itemCents, custom, buyerShipCents = 0) {
  if (!Number.isFinite(itemCents) || itemCents <= 0) return 0;
  var rule = MARGE_FEES[key];
  if (!rule) return 0;

  var ship =
    rule.usesBuyerShip && Number.isFinite(buyerShipCents) && buyerShipCents > 0
      ? buyerShipCents
      : 0;

  if (typeof rule.shipPct === "number") {
    return (
      Math.round((itemCents * rule.pct) / 100) +
      Math.round((ship * rule.shipPct) / 100) +
      Math.round((rule.flat || 0) * 100)
    );
  }

  var baseCents = itemCents + ship;
  var pct = rule.pct || 0;
  var flat = rule.flat || 0;

  if (key === "custom") {
    pct = custom && Number.isFinite(custom.pct) ? custom.pct : 0;
    flat = custom && Number.isFinite(custom.flat) ? custom.flat : 0;
  } else if (typeof rule.smallMaxCents === "number") {
    var thresholdCents = rule.smallOnItemOnly ? itemCents : baseCents;
    var isSmall = rule.smallInclusive
      ? thresholdCents <= rule.smallMaxCents
      : thresholdCents < rule.smallMaxCents;
    if (isSmall) {
      pct = rule.smallPct || 0;
      flat = rule.smallFlat || 0;
    }
  }

  var fee = Math.round((baseCents * pct) / 100) + Math.round(flat * 100);
  if (rule.minFee) {
    fee = Math.max(fee, Math.round(rule.minFee * 100));
  }
  return fee;
}

if (typeof module !== "undefined") module.exports = { MARGE_FEES, feeCents };
