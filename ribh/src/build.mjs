// Writes the six pages under /ribh/ from src/en.json and src/ar.json.   node ribh/src/build.mjs
// The Arabic was written by ChatGPT and read again by a second ChatGPT call. It has not been read by a native.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const cod = createRequire(import.meta.url)("../cod.js");
const root = fileURLToPath(new URL("..", import.meta.url));
const SITE = "https://apogeelabs.org";
const T = { ar: read("ar"), en: read("en") };
function read(l) { return JSON.parse(readFileSync(root + "src/" + l + ".json", "utf8")); }

const PATHS = { app: "", calc: "cod-profit-calculator/", costs: "cod-costs/" };
const path = (l, page) => "/ribh/" + (l === "en" ? "en/" : "") + PATHS[page];

const S = "https://help.salla.sa/article/", W = "https://wiki.wakilni.com/quotations/", Q = "https://www.quiqup.com/";
export const COUNTRIES = {
  SA: { delivery: "sa_delivery", collection: "sa_collection", back: "sa_back", share: "sa_share", sources: {
    upd_salla_smsa: S + "-%D8%A7%D9%84%D8%B1%D8%A8%D8%B7-%D9%85%D8%B9-%D8%B4%D8%B1%D9%83%D8%A9-%D8%B3%D9%85%D8%B3%D8%A7-%D9%84%D9%84%D8%B4%D8%AD%D9%86-%D8%A7%D9%84%D8%B9%D8%A7%D8%AF%D9%8A/v52ykfnc2hhxf7z0f63bi7wp",
    upd_salla_aramex: S + "855537150", upd_arabnews: "https://www.arabnews.com/node/1764106" } },
  AE: { delivery: "ae_delivery", collection: "ae_collection", back: "ae_back", share: "ae_share", sources: {
    upd_quiqup: Q + "terms-of-service/quiqup-services-and-fees-schedule---self-service-26-07-15",
    upd_quiqup_rto: Q + "post/how-to-reduce-rto-rate-uae-ecommerce" } },
  KW: { delivery: "kw_delivery", sources: {
    upd_kt: "https://kuwaittimes.com/article/46493/kuwait/other-news/new-rules-cap-delivery-fees-at-kd-1-limit-app-commissions" } },
  QA: { delivery: "qa_delivery", collection: "qa_collection", back: "qa_back", sources: { upd_qp: "https://web.qatarpost.qa/B2B/FulfillmentSolutions" } },
  BH: { sources: {} },
  OM: { sources: {} },
  EG: { delivery: "eg_delivery", collection: "eg_collection", back: "eg_back", share: "eg_share", sources: {
    upd_bosta: "https://bosta.co/en-eg/pricing",
    upd_zawya: "https://www.zawya.com/en/business/interview-with-samer-gharaibeh-ceo-and-founder-of-mylerz-1613214" } },
  JO: { delivery: "jo_delivery", collection: "jo_collection", back: "jo_back", sources: { upd_wakilni: W + "jordan-proposal" } },
  IQ: { delivery: "iq_delivery", share: "iq_share", sources: {
    upd_shafaq_fees: "https://shafaq.com/en/society/Iraq-delivery-fees-rise-60-couriers-blame-customs",
    upd_shafaq_shop: "https://www.shafaq.com/en/society/Iraq-s-e-commerce-boom-fuels-growth-fraud-and-consumer-mistrust" } },
};

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const AR = { ".": "٫", ",": "٬", "%": "٪" };
// "#1,725#" is a number: ١٬٧٢٥ in Arabic, 1,725 in English and in Arabic for the Emirates. [text](address) is a link.
function text(l, key, iso = "SA", live = false) {
  const s = key.split(".").reduce((o, k) => o[k], T[l]);
  const arab = l === "ar" && iso !== "AE";
  return esc(s)
    .replace(/#([^#]+)#/g, (_, n) => {
      const shown = arab ? n.replace(/\d/g, (d) => String.fromCharCode(0x660 + Number(d))).replace(/[.,%]/g, (c) => AR[c]) : n;
      return live ? `<span data-n="${n}">${shown}</span>` : shown;
    })
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
}

const store = (tag) => ({
  appstore: `https://apps.apple.com/app/id6779765564?ct=${tag}`,
  play: `https://play.google.com/store/apps/details?id=com.ribh.ribh&amp;referrer=utm_source%3Dapogeelabs%26utm_medium%3Dweb%26utm_campaign%3D${tag}`,
});

function page(l, name, { title, desc, hero, body, end = "", ld }) {
  const other = l === "ar" ? "en" : "ar", t = (k) => text(l, k);
  const link = (p, k) => `<a href="${path(l, p)}"${p === name ? ' aria-current="page"' : ""}>${t(k)}</a>`;
  const html = `<!doctype html>
<!-- Written by ribh/src/build.mjs. Change src/ar.json, src/en.json or build.mjs, not this file.${l === "ar" ? " Arabic written by ChatGPT, read again by a second ChatGPT call, not read by a native." : ""} -->
<html lang="${l}" dir="${l === "ar" ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t(title)}</title>
<meta name="description" content="${t(desc)}">
<meta name="theme-color" content="#1B2570">
<link rel="canonical" href="${SITE + path(l, name)}">
<link rel="alternate" hreflang="ar" href="${SITE + path("ar", name)}">
<link rel="alternate" hreflang="en" href="${SITE + path("en", name)}">
<link rel="alternate" hreflang="x-default" href="${SITE + path("en", name)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${l === "ar" ? "ar_SA" : "en_US"}">
<meta property="og:url" content="${SITE + path(l, name)}">
<meta property="og:title" content="${t(title)}">
<meta property="og:description" content="${t(desc)}">
<meta property="og:image" content="${SITE}/ribh/icon.png">
<meta name="twitter:card" content="summary">
<meta name="apple-itunes-app" content="app-id=6779765564">
<link rel="icon" href="/ribh/icon.png" type="image/png">
<link rel="apple-touch-icon" href="/ribh/icon.png">
<link rel="stylesheet" href="/ribh/ribh.css">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", ...ld })}</script>
</head>
<body>
<a class="skip" href="#main">${t("skip")}</a>
<header>
  <div class="in">
    <nav>
      <a class="logo" href="${path(l, "app")}"><img src="/ribh/icon.png" width="46" height="46" alt="${t("name")}"></a>
      ${link("calc", "nav_calc")}
      ${link("costs", "nav_costs")}
      <a class="lang" href="${path(other, name)}" lang="${other}" hreflang="${other}">${t("other_lang")}</a>
    </nav>
${hero}
  </div>
</header>
<main id="main" class="in">
${body}
</main>
<footer>
  <div class="in">
    <a href="${path(l, "app")}#support">${t("support")}</a>
    <a href="https://privacy.ribh.ma/">${t("privacy")}</a>
    <a href="/" lang="en" dir="ltr">Apogee Labs</a>
  </div>
</footer>
${end}</body>
</html>
`;
  return [path(l, name).slice("/ribh/".length) + "index.html", html];
}

const crumbs = (l, name, title) => ({ "@type": "BreadcrumbList", itemListElement: [
  { "@type": "ListItem", position: 1, name: T[l].name, item: SITE + path(l, "app") },
  { "@type": "ListItem", position: 2, name: T[l][title], item: SITE + path(l, name) }] });
const cta = (l) => `  <div class="cta">
    <h2>${text(l, "cta_h")}</h2>
    <p>${text(l, "cta_p")}</p>
    <div class="btns"><a class="btn" href="${path(l, "app")}">${text(l, "cta_more")}</a></div>
  </div>`;
const items = (l, key) => `<ul class="list">\n${T[l][key].map((_, i) => `      <li>${text(l, key + "." + i)}</li>`).join("\n")}\n    </ul>`;

function calc(l) {
  const t = (k) => text(l, k), n = (k) => text(l, k, "SA", true);
  const c = cod.COD_COUNTRIES.SA, ex = { ...c.ex, refused: cod.COD_REFUSED }, loc = cod.codLocale(l, "SA"), r = cod.codProfit(ex);
  const cur = new Intl.DisplayNames([l], { type: "currency" });
  const hint = (iso) => (T[l].names[iso] ? t("ex_src").replace("{name}", t("names." + iso)) : t("ex_none"));
  const field = (k) => `<label><span>${n("f_" + k)}</span><input name="${k}" type="text" inputmode="decimal" autocomplete="off" value="${cod.codPlain(ex[k], loc)}"></label>`;
  const line = (k, label) => `<div><dt>${n(label)}</dt><dd data-out="${k}">${cod.codMoney(r[k], c.cur, loc)}</dd></div>`;
  return page(l, "calc", {
    title: "calc_title", desc: "calc_desc", ld: crumbs(l, "calc", "calc_title"),
    hero: `    <h1>${t("calc_h1")}</h1>\n    <p class="lead">${n("calc_lead")}</p>`,
    body: `  <div class="calc">
    <form class="panel" id="calc">
      <div class="row">
        <label>${t("f_country")}<select name="country">
${Object.keys(cod.COD_COUNTRIES).map((k) => `          <option value="${k}" data-hint="${hint(k)}">${t(k)}</option>`).join("\n")}
        </select></label>
        <label>${t("f_currency")}<select name="currency">
${Object.values(cod.COD_COUNTRIES).map((x) => `          <option value="${x.cur}">${esc(cur.of(x.cur))}</option>`).join("\n")}
        </select></label>
      </div>
${[["buy", "sell"], ["delivery", "ads"], ["fee", "pct"], ["refused", "back"]].map((p) => `      <div class="row">\n        ${p.map(field).join("\n        ")}\n      </div>`).join("\n")}
      <p class="quiet" data-out="example">${hint("SA")}</p>
    </form>
    <div class="result" data-out="box">
      <dl class="big" aria-live="polite">
        ${line("perDelivered", "r_delivered")}
        ${line("left", "r_100")}
      </dl>
      <dl class="lines">
        ${["collected", "goods", "delivery", "collection", "ads"].map((k) => line(k, "r_" + k)).join("\n        ")}
      </dl>
      <p class="note" role="status" data-out="note" data-loss="${t("r_loss")}" data-check="${t("r_check")}"></p>
      <noscript><p>${t("noscript")}</p></noscript>
    </div>
  </div>
  <section>
    <h2>${t("how_h")}</h2>
    ${items(l, "how").replace(/<li>(.*?)<\/li>/, () => `<li>${text(l, "how.0", "SA", true)}</li>`)}
  </section>
  <section>
    <p><a href="${path(l, "costs")}">${t("to_costs")}</a></p>
  </section>
${cta(l)}`,
    end: `<script src="/ribh/cod.js"></script>\n<script>codStart(document.getElementById("calc"));</script>\n`,
  });
}

export const EXAMPLE = { sell: 150, buy: 60, delivery: 22, fee: 0, pct: 2.5, back: 0, ads: 10 };
function costs(l) {
  const t = (k) => text(l, k), ae = (k) => text(l, k, "AE");
  const left = (refused) => text(l, "example_left", "AE").replace("{left}", new Intl.NumberFormat("en").format(cod.codProfit({ ...EXAMPLE, refused }).left));
  const width = Math.round((cod.codProfit({ ...EXAMPLE, refused: 20 }).left / cod.codProfit({ ...EXAMPLE, refused: 0 }).left) * 100);
  const KEYS = ["delivery", "collection", "back", "share"], gap = l === "ar" ? "، " : ", ";
  const row = (dt, dd, none) => `          <div><dt>${dt}</dt><dd${none ? ' class="none"' : ""}>${dd}</dd></div>`;
  // What has no source shares one row that says so.
  const rows = (iso, c) => {
    const missing = KEYS.filter((k) => !c[k]);
    return [...KEYS.filter((k) => c[k]).map((k) => row(t("k_" + k), text(l, c[k], iso))),
      ...(missing.length ? [row(missing.map((k) => t("k_" + k)).join(gap), t("none"), true)] : [])].join("\n");
  };
  const card = ([iso, c]) => `      <article class="panel" id="${iso.toLowerCase()}">
        <h3>${t(iso)}</h3>
        <dl>
${rows(iso, c)}
        </dl>
${Object.keys(c.sources).length ? `        <ul class="srcs" aria-label="${t("k_source")}">\n${Object.entries(c.sources).map(([k, u]) => `          <li><a href="${esc(u)}" rel="nofollow noopener">${text(l, k, iso)}</a></li>`).join("\n")}\n        </ul>\n` : ""}        <a href="${path(l, "calc")}?c=${iso}">${t(T[l].names[iso] ? "try" : "try_none")}</a>
      </article>`;
  return page(l, "costs", {
    title: "costs_title", desc: "costs_desc", ld: crumbs(l, "costs", "costs_title"),
    hero: `    <h1>${t("costs_h1")}</h1>\n    <p class="lead">${t("costs_lead")}</p>`,
    body: `  <section>
    <h2>${ae("example_h")}</h2>
    <p>${ae("example_p")}</p>
    <div class="bars">
      <div class="bar">${ae("example_a")}<b>${left(0)}</b></div>
      <div class="bar" style="width:${width}%">${ae("example_b")}<b>${left(20)}</b></div>
    </div>
    <p>${ae("example_end")}</p>
  </section>
  <section>
    <h2>${t("by_country")}</h2>
    <p>${t("by_country_p")}</p>
    <div class="chips">${Object.keys(COUNTRIES).map((k) => `<a href="#${k.toLowerCase()}">${t(k)}</a>`).join("")}</div>
    <div class="countries">
${Object.entries(COUNTRIES).map(card).join("\n")}
    </div>
  </section>
  <section>
    <h2>${t("own_h")}</h2>
    <p>${t("own_p")}</p>
  </section>
  <section>
    <h2>${t("less_h")}</h2>
    ${items(l, "less")}
  </section>
${cta(l)}
  <section><p class="quiet">${t("aff")}</p></section>`,
  });
}

function app(l) {
  const t = (k) => text(l, k), s = store("ribh_gulf_page");
  const btns = `<div class="btns"><a class="btn" href="${s.appstore}">${t("appstore")}</a><a class="btn" href="${s.play}">${t("play")}</a></div>`;
  return page(l, "app", {
    title: "app_title", desc: "app_desc",
    ld: { "@type": "MobileApplication", name: "Ribh", alternateName: "ربح", operatingSystem: "iOS, Android", applicationCategory: "BusinessApplication", description: T[l].app_desc, image: SITE + "/ribh/icon.png", url: SITE + path(l, "app"), publisher: { "@type": "Organization", name: "Apogee Labs", url: SITE + "/" } },
    hero: `    <h1>${t("app_h1")}</h1>\n    <p class="lead">${t("app_lead")}</p>\n    ${btns}`,
    body: `  <section>
    <div class="shots">
${["profit", "owed", "stock"].map((k, i) => `      <figure><img src="/ribh/img/${l}-${k}.webp" width="660" height="1434" alt="${t("shot_" + k)}"${i ? ' loading="lazy"' : ""}><figcaption>${text(l, "app_lines." + i)}</figcaption></figure>`).join("\n")}
    </div>
  </section>
  <section>
    <h2>${t("app_tools")}</h2>
    <div class="two">
      <div class="panel"><a href="${path(l, "calc")}">${t("calc_title")}</a><p>${t("app_calc_p")}</p></div>
      <div class="panel"><a href="${path(l, "costs")}">${t("costs_title")}</a><p>${t("app_costs_p")}</p></div>
    </div>
  </section>
  <section id="support">
    <h2>${t("support")}</h2>
    <p>${t("sup_write")}</p>
    <p>${t("sup_cancel")}</p>
    <p>${t("sup_delete")}</p>
    <p class="quiet">${t("app_price")}</p>
    <p class="quiet" lang="fr" dir="ltr">En français : écrivez à <a href="mailto:contact@ribh.ma">contact@ribh.ma</a>. <a href="https://privacy.ribh.ma/fr.html">Confidentialité</a></p>
  </section>`,
  });
}

export const pages = Object.fromEntries(["ar", "en"].flatMap((l) => [app(l), calc(l), costs(l)]));
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [file, html] of Object.entries(pages)) {
    mkdirSync(root + file.replace("index.html", ""), { recursive: true });
    writeFileSync(root + file, html);
  }
}
