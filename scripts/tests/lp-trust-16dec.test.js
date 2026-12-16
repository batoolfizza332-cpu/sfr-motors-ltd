// PPC LP audit items 3, 5, 6 and 7 (owner yes 13 Dec; built for Wed 16 Dec). The Ads landing heroes get:
// - a price-agreed line and the exact NAP address below the buttons
// - the 40–60 sub-line where it was missing; NO new rating lines (10 Dec owner rule, PPC 14 Dec)
// - "Call 0131 202 0289" on the Call button
// The Call button must stay inside the first 640 px on phones (browser check in the PRERELEASE).
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const town = ["mobile-tyre-fitting-edinburgh", "mobile-tyre-fitting-bathgate", "mobile-tyre-fitting-livingston", "mobile-tyre-fitting-whitburn"];
const gen = ["mobile-tyre-fitting", "mobile-tyre-repair", "mobile-locking-wheel-nut-removal", "emergency-mobile-tyre-fitting", "roadside-tyre-fitting", "emergency-tyre-change", "mobile-tyre-replacement"];
const heroOf = (f) => fs.readFileSync(path.join(SITE, f + ".html"), "utf8").match(/<section class="sfr-page-hero[^"]*"[\s\S]*?<\/section>/)[0];
const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

for (const f of [...town, ...gen]) {
  test(`${f}: trust lines, 40–60 once, Call shows the number`, () => {
    const h = heroOf(f), t = text(h);
    assert.match(t, /Price agreed by WhatsApp or text before we set off — no surprises/);
    assert.match(t, /39 S Loch Park, Bathgate EH48 2QZ/);
    assert.doesNotMatch(t, /EH48 2QZ\)|Bathgate \(EH48/);
    assert.equal((t.match(/40–60/g) || []).length, 1, "40–60 once per hero");
    const call = h.match(/href="tel:\+441312020289">([\s\S]*?)<\/a>/)[1];
    assert.equal(text(call), "Call 0131 202 0289");
    // 10 Dec owner rule (via PPC 14 Dec): no NEW star numbers. Only the 5 heroes live since 6 Dec keep their rating line.
    const keeps = ["mobile-tyre-fitting-edinburgh", "mobile-tyre-fitting-bathgate", "mobile-tyre-fitting-livingston", "mobile-tyre-fitting", "mobile-tyre-repair"].includes(f);
    assert.equal((t.match(/Rated 4\.9 on Google/g) || []).length, keeps ? 1 : 0);
    assert.doesNotMatch(t, /£\s?\d|20–30|1,?000 reviews|\d{3,} reviews/);
    if (gen.includes(f)) assert.match(t, /Serving Edinburgh, Livingston & West Lothian/);
    // the assurance line sits after the buttons, so Call keeps its place on the first screen
    assert.ok(h.indexOf("sfr-page-hero__assure") > h.indexOf("sfr-page-hero__actions"));
  });
}

test("no rating schema added anywhere", () => {
  for (const f of [...town, ...gen]) assert.doesNotMatch(fs.readFileSync(path.join(SITE, f + ".html"), "utf8"), /AggregateRating|"ratingValue"/);
});

test("in-context links for the pages that lost links with the 18 posts", () => {
  const has = (f, to) => fs.readFileSync(path.join(SITE, f + ".html"), "utf8").includes(`href="/${to}/"`);
  assert.ok(has("mobile-tyre-fitting-whitburn", "mobile-tyre-fitting-harthill"));
  assert.ok(has("mobile-tyre-fitting-linlithgow", "what-mobile-fitters-check-before-changing-a-tyre-on-a-hill"));
  assert.ok(has("locking-wheel-nut-removal-industry-practice-disclaimer-requirements-and-wheel-damage-risk", "emergency-wheel-nut-removal-what-to-do-if-youve-lost-the-key"));
});
