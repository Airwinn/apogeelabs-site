// Regenerates the no-JS parts of index.html (comparison table + default outputs) from fees.js.
// Run: node marge/profit-calculator/build_static.mjs        (writes)
//      node marge/profit-calculator/build_static.mjs --check (exit 1 if stale)
import { createRequire } from "node:module";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { renderPage, SLUGS } from "./platform_pages.mjs";
const require = createRequire(import.meta.url);
const { MARGE_FEES, feeParts, platformLabel } = require("./fees.js");
const file = new URL("./index.html", import.meta.url);
let html = readFileSync(file, "utf8");
const val = (n) => Number(html.match(new RegExp('name="' + n + '"[^>]*value="([^"]*)"'))[1]);
const cents = (n) => Math.round(val(n) * 100);
const usd = (c) => ((c === 0 ? 0 : c) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const pct = (r) => { const x = Math.round(Math.abs(r) * 100); return x === 0 ? "0%" : (r < 0 ? "-" : "") + x + "%"; };
const trim = (n) => String(Math.round(n * 100) / 100);

const sale = cents("sale"), cost = cents("cost"), label = cents("ship"), sup = cents("supplies");
const rows = Object.keys(MARGE_FEES).filter((k) => k !== "custom").map((key) => {
  const fee = feeParts(key, sale, null, 0, {}).fee;
  let left = sale - fee, text = usd(fee);
  if (key === "stockx") { text += " + $5.00 shipping"; left -= 500; }
  return { key, name: platformLabel(key, {}), text, left };
}).sort((a, b) => b.left - a.left);
const body = rows.map((r) => `          <tr${r.key === "ebay" ? ' class="us"' : ""}><td><strong>${r.name}</strong></td><td>${r.text}</td><td>${usd(r.left)}</td></tr>`).join("\n");
html = html.replace(/(<tbody id="compare-body">\n)[\s\S]*?(\n\s*<\/tbody>)/, (_, a, b) => a + body + b);

const p = feeParts("ebay", sale, null, 0, {});
const costs = cost + label + sup + p.fee, profit = sale - costs;
const set = (id, v) => { html = html.replace(new RegExp('(id="' + id + '">)[^<]*'), (_, a) => a + v); };
set("o-fee", usd(p.fee)); set("o-costs", usd(costs)); set("o-profit", usd(profit));
set("o-margin", pct(profit / sale)); set("o-roi", pct(profit / cost));
let how = `${usd(sale)} sale: ${usd(p.baseCents)} × ${trim(p.pct)}%` + (p.flat ? ` + ${usd(Math.round(p.flat * 100))}` : "") + ` = ${usd(p.fee)} platform fee. Profit = ${usd(sale)} − ${usd(p.fee)} fee − ${usd(cost)} item cost` + (label ? ` − ${usd(label)} label` : "") + ` − ${usd(sup)} supplies = ${usd(profit)}.`;
how = how.replace(/−/g, "&minus;").replace(/×/g, "&times;");
set("o-working-text", how);

// the 5 platform pages (poshmark, mercari, depop, stockx, whatnot) are rendered from fees.js too
// (platform_pages.mjs reads the on-disk index.html, so run this twice after editing the main form)
const check = process.argv.includes("--check");
let stale = html !== readFileSync(file, "utf8");
if (stale && check) console.log("index.html static fallback is stale: run build_static.mjs");
if (!check) writeFileSync(file, html);
for (const key of Object.keys(SLUGS)) {
  const out = new URL("../" + SLUGS[key] + "/index.html", import.meta.url), want = renderPage(key);
  if (check) { if (!existsSync(out) || readFileSync(out, "utf8") !== want) { console.log(SLUGS[key] + " is stale: run build_static.mjs"); stale = true; } }
  else { mkdirSync(new URL("../" + SLUGS[key] + "/", import.meta.url), { recursive: true }); writeFileSync(out, want); }
}
if (check && stale) process.exit(1);
