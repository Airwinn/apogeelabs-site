// node _tests/marge-invite.test.js   (GitHub Pages does not publish folders that start with "_")
// The shared link /marge/r/<CODE> through 404.html to the page, and the words on that page.
const assert = require("assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const read = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
const inline = (html, has) => [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes(has));
const handOver = inline(read("404.html"), "location.replace"), html = read("marge/r/index.html"), page = inline(html, "invite-code");

/** What a visitor of this address ends on: null = the plain 404, else the code shown ("" = none). */
function visit(address, language = "en") {
  let to = null;
  const at = new URL(address, "https://apogeelabs.org");
  vm.runInNewContext(handOver, { location: { pathname: at.pathname, replace: (u) => (to = u) } });
  if (to === null) return { code: null };
  const url = new URL(to, at);
  assert(url.origin === at.origin && url.pathname === "/marge/r/", `${address} leaves the page: ${url}`);
  const els = {}, el = (id) => (els[id] ??= { hidden: true, textContent: "", href: "", addEventListener() {} });
  vm.runInNewContext(page, {
    URLSearchParams, location: { search: url.search }, navigator: { language, userAgent: "" },
    document: { documentElement: {}, getElementById: el, querySelector: el, querySelectorAll: () => [] },
  });
  const code = el("invite-code").textContent;
  assert.strictEqual(el("invite").hidden, !code);
  return { code, els };
}

for (const tail of ["", "/", "?fbclid=x", "/?utm_source=whatsapp", "&fbclid=x", "%3Ffbclid=x", "%20", "%20(code", ")", ".", ",", "*", "%E2%80%8B", "//"])
  assert.strictEqual(visit("/marge/r/K7PQ2MZX" + tail).code, "K7PQ2MZX", tail);
for (const same of ["/marge/r/k7pq2mzx", "/Marge/R/K7PQ2MZX", "/marge/r/%4B7PQ2MZX"]) assert.strictEqual(visit(same).code, "K7PQ2MZX", same);
// No code of ours: the page says where the code is, and shows nothing of the address.
for (const bad of ["K7PQ2MZ", "K7PQ2MZ0", "K7PQ2MZXAB", "%3Cimg%20src=x%20onerror=alert(1)%3E", "%2F%2Fevil.example", "javascript:alert(1)", "%ff%00"])
  assert.strictEqual(visit("/marge/r/" + bad).code, "", bad);
// Everything else stays a 404; the page's own address is never handed on, so it cannot loop.
for (const other of ["/marge/r/", "/marge/r", "/marge/x/K7PQ2MZX", "/K7PQ2MZX", "//evil.example/marge/r/K7PQ2MZX".slice(1)]) assert.strictEqual(visit(other).code, null, other);

// The server refuses a code once a plan was started (already_paid): said in each language.
const plan = { en: "before choosing a plan", fr: "avant de choisir une formule", es: "antes de elegir un plan", de: "bevor sie einen Plan wählen", pt: "antes de escolher um plano" };
for (const l in plan) assert(visit("/marge/r/K7PQ2MZX", l).els.terms.textContent.includes(plan[l]), l);
assert(html.split("<script>").slice(0, 2).join("").includes("before choosing a plan"), "without JavaScript");
assert(!/\b(free|trial|gratuit|gratis|kostenlos|essai|obtém)/i.test(html), "a word the page must not use");
console.log("ok");
