// Run from the repo root: node marge/profit-calculator/check_1099k.mjs
// Checks marge/1099-k-checker/index.html: the federal rule on edge cases, the static examples,
// a source URL for every state in the select, FAQ JSON-LD = visible FAQ, banned words, head tags, sitemap.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../../", import.meta.url));
const rd = (p) => readFileSync(root + p, "utf8");
const slug = "1099-k-checker", url = `https://apogeelabs.org/marge/${slug}/`;
const html = rd(`marge/${slug}/index.html`), sitemap = rd("sitemap.xml");
let pass = 0, fail = 0;
const eq = (n, g, w) => { if (g === w) pass++; else { fail++; console.log("FAIL", n, "got", g, "want", w); } };
const dec = (s) => s.replace(/&amp;/g, "&").replace(/&rsquo;/g, "'").replace(/&quot;/g, '"');
const text = (h) => dec(h.replace(/<[^>]+>/g, "")).trim();

// the rule block, evaluated as the browser would
const code = html.match(/<script id="k-rule">([\s\S]*?)<\/script>/)[1];
const { federalPassed, stateLevel, K_STATES } = new Function(code + "\nreturn { federalPassed, stateLevel, K_STATES };")();
eq("$20,000.00 and 200 not passed", federalPassed(20000, 200), false);
eq("$20,000.01 and 201 passed", federalPassed(20000.01, 201), true);
eq("$50,000 and 150 not passed", federalPassed(50000, 150), false);
eq("$10,000 and 500 not passed", federalPassed(10000, 500), false);
eq("$20,000.01 and 200 not passed", federalPassed(20000.01, 200), false);
eq("$20,000.00 and 201 not passed", federalPassed(20000, 201), false);
eq("IL $1,000 and 4 not reached", stateLevel("IL", 1000, 4), 0);
eq("IL $1,000.01 and 3 not reached", stateLevel("IL", 1000.01, 3), 0);
eq("IL $1,000.01 and 4 reached", stateLevel("IL", 1000.01, 4), 2);
eq("MA $600 and 1 reached", stateLevel("MA", 600, 1), 2);
eq("MA $600, count left empty, reached", stateLevel("MA", 600, 0), 2);
eq("VA $1,500 only the $600 figure", stateLevel("VA", 1500, 10), 1);
eq("VA $2,000 reached", stateLevel("VA", 2000, 10), 2);
eq("MT $600 reached", stateLevel("MT", 600, 1), 2);
eq("MT $599.99 not reached", stateLevel("MT", 599.99, 1), 0);
eq("no state", stateLevel("", 50000, 500), 0);
eq("no stale Depop line", html.includes("could not confirm its 2026 wording") || html.includes("could not confirm Depop"), false);

// static examples (the no-JS table) agree with the rule
const ex = [...html.matchAll(/<tr data-usd="([\d.]+)" data-n="(\d+)">([\s\S]*?)<\/tr>/g)];
eq("5 static examples", ex.length, 5);
for (const [, usd, n, row] of ex) {
  const cells = [...row.matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) => text(c[1]));
  eq(`example ${usd}/${n}`, cells[3].startsWith(federalPassed(+usd, +n) ? "Yes" : "No"), true);
}

// every state in the select has K_STATES data, a row in the state table and its source URLs linked on the page
const select = html.match(/<select name="state"[\s\S]*?<\/select>/)[0];
const codes = [...select.matchAll(/<option value="([A-Z]{2})">([^<]+)<\/option>/g)];
eq("9 states in select", codes.length, 9);
eq("select = K_STATES", codes.map((m) => m[1]).sort().join(), Object.keys(K_STATES).sort().join());
const hrefs = new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => dec(m[1])));
const srcList = html.slice(html.indexOf('<h2 id="sources">'));
const stateTable = html.match(/<tbody id="k-states">([\s\S]*?)<\/tbody>/)[1];
for (const [, c, name] of codes) {
  const s = K_STATES[c];
  eq(`${c} name`, s && s.name, name);
  eq(`${c} has sources`, s && s.src.length > 0, true);
  for (const u of (s && s.src) || []) {
    eq(`${c} source linked ${u}`, hrefs.has(u), true);
    eq(`${c} source in Sources list ${u}`, dec(srcList).includes(`href="${u}"`), true);
  }
  eq(`${c} row in state table`, stateTable.includes(`<strong>${name}</strong>`), true);
}

// FAQ JSON-LD = visible FAQ
const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const faq = lds.find((j) => j["@type"] === "FAQPage");
const faqHtml = html.slice(html.indexOf('<h2 id="faq">'), html.indexOf('<div class="answer">', html.indexOf('<h2 id="faq">')));
const vis = [...faqHtml.matchAll(/<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [text(m[1]), text(m[2])]);
eq("faq count", faq.mainEntity.length, 6);
eq("faq = visible", JSON.stringify(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])), JSON.stringify(vis));

// head, links, disclaimer
const desc = html.match(/<meta name="description" content="([^"]*)">/)[1];
eq("description < 155", desc.length < 155, true);
eq("title", html.match(/<title>([^<]*)<\/title>/)[1], "1099-K Threshold 2026: eBay, Poshmark, Mercari Checker");
eq("canonical", html.includes(`<link rel="canonical" href="${url}">`), true);
eq("og:url", html.includes(`<meta property="og:url" content="${url}">`), true);
eq("App Store ct", html.includes('href="https://apps.apple.com/app/id6776045609?ct=marge_us_1099k"'), true);
eq("Play utm", html.includes("utm_source%3Dapogeelabs%26utm_medium%3Dweb%26utm_campaign%3Dmarge_us_1099k\""), true);
for (const s of ["profit", "ebay-fee", "poshmark-fee", "mercari-fee", "depop-fee", "stockx-fee", "whatnot-fee"]) eq("links " + s, html.includes(`href="/marge/${s}-calculator/"`), true);
eq("Whatnot: Stripe sellers get all earnings", html.includes("the form covers all your Whatnot earnings for the year"), true);
eq("links IRS page", hrefs.has("https://www.irs.gov/businesses/understanding-your-form-1099-k"), true);
eq("says estimate, not tax advice", html.includes("An estimate, not tax advice."), true);
eq("taxable without a form", html.includes("taxable whether or not a form arrives"), true);
eq("paid plan said", html.includes("Expert is a paid plan"), true);
eq("checked date", html.includes("checked 24 Dec 2026") && !/(11|23) Dec 2026/.test(html), true);
eq("2027: same federal line, $2,100 for the others", html.includes("keeps more than $20,000 and more than 200 transactions") && html.includes("from $2,000 to $2,100 for payments made in 2027"), true);
eq("one h1", (html.match(/<h1>/g) || []).length, 1);

// banned words anywhere a reader can see them (text, JSON-LD, script messages); the Play package id is exempt
const scan = html.replace(/com\.flipfolio\.flipfolio/g, "");
for (const w of [/free/i, /trial/i, /gratis/i, /gratuit/i, /flipfolio/i, /\bAI\b/]) eq("banned " + w, w.test(scan), false);

// sitemap, and the calculator's 1099-K note links here (its fees are checked by check_fees.mjs)
eq("sitemap has URL", sitemap.includes(`<loc>${url}</loc>`), true);
eq("calculator links here", rd("marge/profit-calculator/index.html").includes('href="/marge/1099-k-checker/"'), true);
console.log(`pass ${pass}, fail ${fail}`);
process.exit(fail ? 1 : 0);
