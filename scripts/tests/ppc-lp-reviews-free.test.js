// PPC "ad landing pages to 10/10" request, owner decision 16 Dec 2026:
//   - all 9 ad pages show "Read our reviews on Google", linked to the GBP listing, with no number, no star, no schema,
//     directly below the Call / WhatsApp buttons so it does not compete with them (PPC request, owner yes 22 Dec 2026);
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
  "mobile-tyre-fitting.html", "mobile-tyre-repair.html", "emergency-mobile-tyre-fitting.html", /* roadside + 24-7 merged into it 17 Dec */
  "mobile-tyre-replacement.html",
  "mobile-locking-wheel-nut-removal.html", "mobile-tyre-fitting-bathgate.html", "mobile-tyre-fitting-livingston.html",
  "mobile-tyre-fitting-edinburgh.html", "mobile-tyre-fitting-whitburn.html",
];

for (const file of AD_PAGES) {
  test(`${file}: one linked review line in the hero, directly below the buttons`, () => {
    const html = fs.readFileSync(path.join(SITE, file), "utf8");
    const hero = html.match(/<section class="sfr-page-hero[^"]*"[\s\S]*?<\/section>/)[0];
    assert.equal(html.split("Read our reviews on Google").length - 1, 1, "once per page");
    assert.match(hero, new RegExp("<div class=\"sfr-page-hero__actions\">[\\s\\S]*?</div>\\s*" + LINE.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")));
    assert.ok(hero.indexOf("sfr-page-hero__rating") > hero.lastIndexOf("sfr-page-hero__btn"), "after both buttons");
    assert.doesNotMatch(html, /Rated 4\.9|4\.9 on Google|hundreds of local customers/);
    assert.doesNotMatch(html, /aggregateRating|"@type"\s*:\s*"Review"/);
  });
}

test("no 'free quote' wording anywhere on the site", () => {
  const hits = fs.readdirSync(SITE).filter((f) => f.endsWith(".html") && /free quote/i.test(fs.readFileSync(path.join(SITE, f), "utf8")));
  assert.deepEqual(hits, []);
});

// PPC item 4 (16 Dec): H1s that match the ad keywords, true and short.
test('keyword H1s on emergency, roadside and repair', () => {
  const h1 = (f) => fs.readFileSync(path.join(SITE, f), 'utf8').match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1];
  assert.equal(h1('emergency-mobile-tyre-fitting.html'), 'Emergency Mobile Tyre Fitting &amp; Puncture Repair');
  assert.equal(h1('mobile-tyre-repair.html'), 'Mobile Tyre &amp; Puncture Repair, At Your Location');
});

// Testing 16 Dec: no 'free' next to quote/price/estimate in visible text anywhere (not an approved offer).
test('no \'free\' offer wording near quote, price or estimate anywhere on the site', () => {
  const hits = [];
  for (const f of fs.readdirSync(SITE).filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(SITE, f), 'utf8').replace(/<script[\s\S]*?<\/script>/g, ' ');
    const txt = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const metas = (html.match(/content="[^"]*"/g) || []).join(' ');
    if (/\bfree\b[^.]{0,40}\b(quote|price|estimate|quotation)s?\b/i.test(txt + ' ' + metas)) hits.push(f);
  }
  assert.deepEqual(hits, []);
});
