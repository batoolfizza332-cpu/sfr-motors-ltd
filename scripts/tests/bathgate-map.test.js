// 14 Dec content release (PPC landing gaps item 3 + SEO/GBP "strengthen Bathgate", 10 Dec; testing flags A — maps):
// Bathgate page title/H1/meta on "Mobile Tyre Fitting Bathgate", a NAP block exactly as the GBP writes it,
// and a click-to-load map of the business listing (same CID as the footer) on Bathgate + Contact.
// Before the click there is NO iframe and no Google request; only a plain "Find us on Google Maps" link.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8");
const CID = "8397920344570077932";
const bathgate = read("mobile-tyre-fitting-bathgate.html");

test("Bathgate title, H1 and meta are built on 'Mobile Tyre Fitting Bathgate'", () => {
  assert.match(bathgate, /<title>Mobile Tyre Fitting Bathgate \| 24\/7 Tyres \| SFR Motors<\/title>/);
  assert.match(bathgate, /<h1 class="sfr-page-hero__title" id="sfr-loc-h1">Mobile Tyre Fitting Bathgate<\/h1>/);
  assert.match(bathgate, /<meta name="description" content="Mobile tyre fitting in Bathgate[^"]*40–60 minutes[^"]*">/);
  assert.match(bathgate, /<meta property="og:title" content="Mobile Tyre Fitting Bathgate \| 24\/7 Tyres \| SFR Motors">/);
  assert.match(bathgate, /<link rel="canonical" href="https:\/\/sfrmotors\.co\.uk\/mobile-tyre-fitting-bathgate\/">/);
});

for (const f of ["mobile-tyre-fitting-bathgate.html", "contact.html"]) {
  test(`${f}: click-to-load listing map, NAP, plain Maps link`, () => {
    const html = read(f);
    const sec = (html.match(/<section class="sfr-map"[\s\S]*?<\/section>/) || [""])[0];
    assert.ok(sec, "map section present");
    assert.doesNotMatch(html, /<iframe/i, "no iframe before the click");
    assert.match(sec, new RegExp(`data-src="https://maps\\.google\\.com/maps\\?cid=${CID}&amp;output=embed"`));
    assert.match(sec, new RegExp(`<a class="sfr-map__directions" href="https://maps\\.google\\.com/\\?cid=${CID}"[^>]*>\\s*Find us on Google Maps`));
    assert.match(sec, /SFR Motors Ltd Mobile Tyre Fitters/);
    assert.match(sec, /39 S Loch Park, Bathgate EH48 2QZ/);
    assert.match(sec, /href="tel:\+441312020289"/);
    assert.doesNotMatch(sec, /general Bathgate service area only/);
    assert.equal((html.match(/data-sfr-map(?=[\s>])/g) || []).length, 1, "one map per page (main.js loads the first)");
  });
}

test("services page links to the Bathgate page", () => {
  assert.match(read("services.html"), /<a [^>]*href="\/mobile-tyre-fitting-bathgate\/"/);
});
