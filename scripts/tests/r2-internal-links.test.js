// R2 (strengthening plan, 3 Dec 2026): in-content links to the weakest-linked money pages, with descriptive anchors,
// added inside existing sentences/lists (no new pages, no headings, no first-screen changes). FAQ links wrap existing
// words only, so the FAQPage JSON-LD text still matches the visible answers.
//   node --test scripts/tests/r2-internal-links.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const LINKS = [
  ["tyre-blowout-causes-prevention", "/emergency-mobile-tyre-fitting/", "emergency mobile tyre fitting"],
  ["11-benefits-of-emergency-mobile-tyre-fitting", "/emergency-mobile-tyre-fitting/", "emergency mobile tyre fitting"],
  ["11-benefits-of-emergency-mobile-tyre-fitting", "/roadside-tyre-fitting/", "roadside tyre fitting"],
  ["what-mobile-fitters-check-before-changing-a-tyre-on-a-hill", "/roadside-tyre-fitting/", "roadside tyre fitting"],
  ["emergency-mobile-tyre-fitting", "/roadside-tyre-fitting/", "the roadside"],
  ["mobile-tyre-fitting", "/roadside-tyre-fitting/", "roadside if you're stuck"],
  ["puncture-repair-at-home-edinburgh", "/mobile-tyre-repair/", "Mobile tyre repair"],
  ["tyre-services-west-lothian", "/mobile-tyre-repair/", "mobile tyre repair"],
  ["pothole-damage-tyre-wheel-checks", "/mobile-tyre-repair/", "mobile tyre repair"],
  ["mobile-tyre-fitting-addiewell", "/mobile-tyre-fitting-whitburn/", "Whitburn"],
];
const main = (h) => (h.match(/<main[\s\S]*?<\/main>/) || [h])[0];

for (const [page, href, anchor] of LINKS) {
  test(`${page} links to ${href} with "${anchor}"`, () => {
    const html = main(fs.readFileSync(path.join(SITE, `${page}.html`), "utf8"));
    assert.ok(html.includes(`<a href="${href}">${anchor}</a>`));
  });
}

test("the two FAQ answers that gained a link still match their FAQPage JSON-LD text word for word", () => {
  const cases = [
    ["emergency-mobile-tyre-fitting", "Yes. Our fitter brings the tyre to you and fits it at your home, workplace or the roadside"],
    ["mobile-tyre-fitting", "Yes. We fit tyres wherever your vehicle is parked"],
  ];
  const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/&mdash;/g, "—").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  for (const [page, start] of cases) {
    const html = fs.readFileSync(path.join(SITE, `${page}.html`), "utf8");
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j["@type"] === "FAQPage");
    const answer = ld.mainEntity.map((q) => q.acceptedAnswer.text).find((t) => t.startsWith(start));
    assert.ok(answer, `${page}: JSON-LD answer found`);
    const visible = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((m) => strip(m[1])).find((t) => t.startsWith(start));
    assert.equal(visible, answer.replace(/\s+/g, " ").trim(), page);
  }
});
