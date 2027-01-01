// Owner request 12 Dec 2026 (full audit fixes, added to the 14 Dec content release):
// 1. service-card links carry descriptive visible text (Lighthouse "link-text"), not a bare "Learn More";
//    (Repointing links to /mobile-tyre-puncture-repair/ stays with its 15 Dec 301, so the page is never orphaned.)
// 2. four kept pages that only the blog index linked to get one in-context link each;
// 3. sitemap lastmod 2026-12-13 only on pages whose content changed in this release.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const pages = fs.readdirSync(SITE).filter((f) => f.endsWith(".html"));
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8");

test("no service-card link shows a bare 'Learn More'", () => {
  const bad = pages.filter((f) => /<a class="sfr-services__link"[^>]*>\s*Learn More\s*(<|\r?\n)/i.test(read(f)));
  assert.deepEqual(bad, []);
});

test("a service-card link whose visible text is the full 'Learn more about X' needs no aria-label", () => {
  const bad = pages.filter((f) => /<a class="sfr-services__link"[^>]*aria-label="[^"]*">\s*Learn more about /.test(read(f)));
  assert.deepEqual(bad, []);
});

test("each formerly weakly linked page gets its new in-context link", () => {
  const links = {
    "mobile-tyre-fitting-wishaw.html": "/mobile-tyre-fitting-airdrie/",
    "mobile-tyre-fitting-linlithgow.html": "/tyre-care-and-flat-tyre-help-in-linlithgow/",
    "tyre-lifespan.html": "/preparing-your-car-tyres-for-winter-driving-in-livingston/",
    "emergency-wheel-nut-removal-what-to-do-if-youve-lost-the-key.html": "/locking-wheel-nut-removal-industry-practice-disclaimer-requirements-and-wheel-damage-risk/",
  };
  for (const [from, to] of Object.entries(links)) assert.ok(read(from).includes(`href="${to}"`), `${from} -> ${to}`);
});

// 17 Dec 2026: 4 of the 21 (the blog rewrites) moved on to lastmod 2026-12-17; see blog-rewrites-17dec.test.js.
test("sitemap lastmod 2026-12-13 only on the 7 pages changed in that release and not changed since", () => {
  const sm = read("sitemap.xml");
  const changed = [...sm.matchAll(/<loc>https:\/\/sfrmotors\.co\.uk([^<]*)<\/loc>\s*<lastmod>2026-12-13<\/lastmod>/g)].map((m) => m[1]).sort();
  assert.equal(changed.length, 7); // 17 before the town photos (29 and 30 Dec 2026) and the tyre-age link
  for (const u of ["/", "/mobile-tyre-fitting-bathgate/", "/tyre-pressure-monitoring-system/", "/mobile-tyre-repair/"]) assert.ok(changed.includes(u), u);
  assert.ok(!changed.includes("/mobile-tyre-puncture-repair/"));
});
