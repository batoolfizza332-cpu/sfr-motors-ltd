// PPC "ad landing pages to 10/10" request, owner decision 16 Dec 2026:
//   - all 11 ad pages show "Read our reviews on Google", linked to the GBP listing, with no number, no star, no schema;
//   - no "free quote" wording anywhere on the site (not an approved offer).
//   node --test scripts/tests/ppc-lp-reviews-free.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const LINE = '<p class="sfr-page-hero__rating"><a class="sfr-page-hero__reviews" href="https://maps.google.com/?cid=8397920344570077932" target="_blank" rel="noopener">Read our reviews on Google</a></p>';
const AD_PAGES = [
  "mobile-tyre-fitting.html", "mobile-tyre-repair.html", "emergency-mobile-tyre-fitting.html", "roadside-tyre-fitting.html",
  "emergency-tyre-change.html", /* served at /24-7-mobile-tyre-replacement/ */ "mobile-tyre-replacement.html",
  "mobile-locking-wheel-nut-removal.html", "mobile-tyre-fitting-bathgate.html", "mobile-tyre-fitting-livingston.html",
  "mobile-tyre-fitting-edinburgh.html", "mobile-tyre-fitting-whitburn.html",
];

for (const file of AD_PAGES) {
  test(`${file}: one linked review line in the hero, directly above the buttons`, () => {
    const html = fs.readFileSync(path.join(SITE, file), "utf8");
    const hero = html.match(/<section class="sfr-page-hero[^"]*"[\s\S]*?<\/section>/)[0];
    assert.equal(html.split("Read our reviews on Google").length - 1, 1, "once per page");
    assert.match(hero, new RegExp(LINE.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&") + "\\s*<div class=\"sfr-page-hero__actions\">"));
    assert.doesNotMatch(html, /Rated 4\.9|4\.9 on Google|hundreds of local customers/);
    assert.doesNotMatch(html, /aggregateRating|"@type"\s*:\s*"Review"/);
  });
}

test("no 'free quote' wording anywhere on the site", () => {
  const hits = fs.readdirSync(SITE).filter((f) => f.endsWith(".html") && /free quote/i.test(fs.readFileSync(path.join(SITE, f), "utf8")));
  assert.deepEqual(hits, []);
});
