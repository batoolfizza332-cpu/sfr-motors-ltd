// PPC "ad pages round 2" (16 Dec 2026): 48px hero buttons, a "price agreed first" step on every ad page,
// no quote-form wording where there is no form, described hero photos, emergency = repair OR replace,
// and the Forbes Signature Valet link moved off the Livingston ad page to the Livingston winter post.
//   node --test scripts/tests/ppc-lp-round2.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8");
const AD = ["mobile-tyre-fitting.html", "mobile-tyre-repair.html", "emergency-mobile-tyre-fitting.html", "roadside-tyre-fitting.html",
  "emergency-tyre-change.html", "mobile-tyre-replacement.html", "mobile-locking-wheel-nut-removal.html",
  "mobile-tyre-fitting-bathgate.html", "mobile-tyre-fitting-livingston.html", "mobile-tyre-fitting-edinburgh.html", "mobile-tyre-fitting-whitburn.html"];

test("hero buttons on ad pages are at least 48px tall", () => {
  assert.match(read("assets/css/main.css"), /\.sfr-page-hero--lp \.sfr-page-hero__btn\{min-height:48px;/);
});

for (const f of AD.filter((f) => f !== "mobile-tyre-replacement.html")) {
  test(`${f}: how-it-works has a price-agreed-first step, in order: contact → price → arrival`, () => {
    const how = read(f).match(/<section class="sfr-how"[\s\S]*?<\/section>/)[0];
    const steps = [...how.matchAll(/<h3>([^<]+)<\/h3>\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [m[1], m[2]]);
    const price = steps.findIndex(([h]) => h === "Price Agreed First");
    assert.ok(price > 0, "price step exists and is not first");
    assert.match(steps[price][1], /by WhatsApp or text before we set off/);
    assert.ok(steps.slice(0, price).some(([h, p]) => /Call|Contact|WhatsApp/.test(h + p)), "a contact step comes before the price");
    assert.ok(steps.slice(price + 1).some(([, p]) => /40&ndash;60 minutes/.test(p)), "arrival time comes after the price");
    assert.doesNotMatch(how, /quote form|quote request|£\s?\d|free/i);
  });
}

test("no quote-form wording on MTF and LWN (there is no form on those pages)", () => {
  for (const f of ["mobile-tyre-fitting.html", "mobile-locking-wheel-nut-removal.html"]) assert.doesNotMatch(read(f), /quote form|quote request/i, f);
});

test("hero photos on 5 pages are described, not hidden", () => {
  for (const f of ["emergency-mobile-tyre-fitting.html", "roadside-tyre-fitting.html", "emergency-tyre-change.html", "mobile-tyre-replacement.html", "mobile-locking-wheel-nut-removal.html"]) {
    const img = read(f).match(/<section class="sfr-page-hero[\s\S]*?<img([\s\S]*?)\/>/)[1];
    assert.match(img, /alt="SFR Motors Ltd Mobile Tyre Fitters van [^"]{20,}"/, f);
    assert.doesNotMatch(img, /aria-hidden/, f);
  }
});

test("emergency page says repair OR replace in first line, meta and first H2", () => {
  const h = read("emergency-mobile-tyre-fitting.html");
  assert.match(h.match(/<p class="sfr-page-hero__text">([\s\S]*?)<\/p>/)[1], /repair[\s\S]*new one/);
  const meta = h.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.match(meta, /repair the tyre if safe, or replace it/);
  assert.ok(meta.length <= 160, `meta ${meta.length} chars`);
  assert.equal(h.match(/<h2[^>]*>([^<]+)<\/h2>/)[1], "Repaired Or Replaced, Where You Are");
});

test("Forbes link: off the Livingston ad page, once on the Livingston winter post, plain anchor, noopener", () => {
  assert.doesNotMatch(read("mobile-tyre-fitting-livingston.html"), /fsvalet/);
  const post = read("preparing-your-car-tyres-for-winter-driving-in-livingston.html");
  const links = post.match(/<a [^>]*fsvalet\.co\.uk[^>]*>[^<]*<\/a>/g) || [];
  assert.equal(links.length, 1);
  assert.match(links[0], /target="_blank" rel="noopener">Forbes Signature Valet<\/a>$/);
  assert.doesNotMatch(post, /link exchange|partner link|reciprocal/i);
  for (const f of fs.readdirSync(SITE).filter((x) => x.endsWith(".html") && x !== "preparing-your-car-tyres-for-winter-driving-in-livingston.html"))
    assert.doesNotMatch(read(f), /fsvalet/, f);
});
