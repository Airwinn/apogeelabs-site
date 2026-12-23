// What is left of a product sold with cash on delivery. No network: nothing typed here leaves the browser.
// Used by the two calculator pages, by src/build.mjs and by src/check.mjs.

// Starting numbers per country. Delivery, collection and return prices of SA, AE, QA, EG, JO and IQ are published
// ones (source and date on the cod-costs page). Everything else, and the 20 refused of 100, is only an example.
const COD_COUNTRIES = {
  SA: { cur: "SAR", tz: "Asia/Riyadh", ex: { sell: 150, buy: 60, delivery: 17.21, fee: 8, pct: 2, back: 0, ads: 10 } },
  AE: { cur: "AED", tz: "Asia/Dubai", ex: { sell: 150, buy: 60, delivery: 22, fee: 0, pct: 2.5, back: 0, ads: 10 } },
  KW: { cur: "KWD", tz: "Asia/Kuwait", ex: { sell: 12.5, buy: 5, delivery: 1.5, fee: 0.25, pct: 0, back: 0, ads: 0.75 } },
  QA: { cur: "QAR", tz: "Asia/Qatar", ex: { sell: 150, buy: 60, delivery: 25, fee: 5, pct: 0, back: 3, ads: 10 } },
  BH: { cur: "BHD", tz: "Asia/Bahrain", ex: { sell: 15, buy: 6, delivery: 1.5, fee: 0.25, pct: 0, back: 0, ads: 1 } },
  OM: { cur: "OMR", tz: "Asia/Muscat", ex: { sell: 15, buy: 6, delivery: 1.5, fee: 0.25, pct: 0, back: 0, ads: 1 } },
  EG: { cur: "EGP", tz: "Africa/Cairo", ex: { sell: 900, buy: 400, delivery: 102, fee: 0, pct: 0, back: 92, ads: 60 } },
  JO: { cur: "JOD", tz: "Asia/Amman", ex: { sell: 20, buy: 8, delivery: 2, fee: 0, pct: 0, back: 0, ads: 1.5 } },
  IQ: { cur: "IQD", tz: "Asia/Baghdad", ex: { sell: 45000, buy: 20000, delivery: 8000, fee: 0, pct: 0, back: 0, ads: 3000 } },
};
const COD_REFUSED = 20;
const COD_MONEY = ["sell", "buy", "delivery", "fee", "back", "ads"];
const COD_FIELDS = [...COD_MONEY, "pct", "refused"];

// 100 orders are sent. Delivery and ads are paid on all of them, goods and collection only on the
// delivered ones, the return fee on the refused ones, whose product goes back to stock.
// Same rule as codProfit() in the older calculator (ribh-web pull request 63), plus a collection fee in percent.
function codProfit(i) {
  const refused = i.refused, delivered = 100 - refused;
  const r = {
    collected: delivered * i.sell,
    goods: delivered * i.buy,
    delivery: 100 * i.delivery + refused * i.back,
    collection: delivered * (i.fee + (i.sell * i.pct) / 100),
    ads: 100 * i.ads,
  };
  r.left = r.collected - r.goods - r.delivery - r.collection - r.ads;
  r.perDelivered = delivered > 0 ? r.left / delivered : null; // nothing delivered: no "per order" to show
  return r;
}

// Arabic shows ٠١٢٣ except in the Emirates, English always 0123 (CLDR 48, the app's own rule).
const codLocale = (lang, iso) => (lang === "ar" ? "ar-u-nu-" + (iso === "AE" ? "latn" : "arab") : "en");
const codDecimals = (cur) => new Intl.NumberFormat("en", { style: "currency", currency: cur }).resolvedOptions().maximumFractionDigits;

function codMoney(n, cur, locale) {
  const d = codDecimals(cur);
  const v = Number(Math.abs(n).toFixed(d)) === 0 ? 0 : n; // never "-0.00"
  return new Intl.NumberFormat(locale, { style: "currency", currency: cur, maximumFractionDigits: d }).format(v);
}
const codPlain = (n, locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 3, useGrouping: false }).format(n);

// Reads what a person types: ١٢٫٥, 12.5, 12,5, 1,500, ١٬٥٠٠. Returns null when it is not a number from 0 up.
function codParse(text) {
  let s = String(text)
    .replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660)
    .replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6f0)
    .replace(/[\s\u200e\u200f\u061c٬]/g, "")
    .replace(/٫/g, ".")
    .replace(/،/g, ",");
  if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, "");
  s = s.replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}

function codStart(form) {
  const out = Object.fromEntries([...document.querySelectorAll("[data-out]")].map((e) => [e.dataset.out, e]));
  const lang = document.documentElement.lang;
  const el = form.elements;
  const touched = new Set();
  let values = {};
  const iso = () => el.country.value;
  const locale = () => codLocale(lang, iso());

  const names = new Intl.DisplayNames([lang], { type: "currency" });
  const codes = Intl.supportedValuesOf ? Intl.supportedValuesOf("currency") : [];
  const first = Object.values(COD_COUNTRIES).map((c) => c.cur);
  const known = new Set([...el.currency.options].map((o) => o.value));
  codes.filter((c) => !known.has(c) && !first.includes(c) && names.of(c) !== c)
    .sort((a, b) => names.of(a).localeCompare(names.of(b), lang))
    .forEach((c) => el.currency.add(new Option(names.of(c), c)));

  const show = (name) => { el[name].value = codPlain(values[name], locale()); };

  function country() {
    const c = COD_COUNTRIES[iso()];
    el.currency.value = c.cur;
    const ex = { ...c.ex, refused: COD_REFUSED };
    for (const f of COD_FIELDS) {
      if (!touched.has(f)) values[f] = ex[f];
      if (values[f] !== null) show(f);
    }
    out.example.textContent = el.country.selectedOptions[0].dataset.hint;
    document.querySelectorAll("[data-n]").forEach((n) => { n.textContent = codPlain(Number(n.dataset.n), locale()); });
    run();
  }

  function run() {
    const cur = el.currency.value;
    let ok = true;
    for (const f of COD_FIELDS) {
      const v = values[f];
      const good = v !== null && !((f === "pct" || f === "refused") && v > 100);
      el[f].setAttribute("aria-invalid", String(!good));
      ok = ok && good;
    }
    const r = ok ? codProfit(values) : null;
    for (const k of ["perDelivered", "left", "collected", "goods", "delivery", "collection", "ads"]) {
      out[k].textContent = r && r[k] !== null ? codMoney(r[k], cur, locale()) : "\u2014";
    }
    out.box.classList.toggle("loss", Boolean(r) && r.left < 0);
    out.note.textContent = !r ? out.note.dataset.check : r.left < 0 ? out.note.dataset.loss : "";
  }

  form.addEventListener("input", (e) => {
    if (!COD_FIELDS.includes(e.target.name)) return;
    touched.add(e.target.name);
    values[e.target.name] = codParse(e.target.value);
    run();
  });
  el.country.addEventListener("change", country);
  el.currency.addEventListener("change", run);

  const asked = new URLSearchParams(location.search).get("c");
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const here = Object.keys(COD_COUNTRIES).find((k) => COD_COUNTRIES[k].tz === zone);
  el.country.value = COD_COUNTRIES[asked] ? asked : here || "SA";
  country();
}

if (typeof module !== "undefined") {
  module.exports = { COD_COUNTRIES, COD_REFUSED, COD_FIELDS, codProfit, codLocale, codDecimals, codMoney, codPlain, codParse };
}
