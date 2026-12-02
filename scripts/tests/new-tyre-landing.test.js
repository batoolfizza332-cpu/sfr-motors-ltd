// New-tyre ad landing (PPC request 2 Dec 2026, owner yes 2 Dec): /mobile-tyre-replacement.html leads with
// "New tyres supplied & fitted at your home or work" + send-your-size-on-WhatsApp. URL, title and prices unchanged.
// Hero buttons above the fold at 360x640 are checked in scripts/browser-tests/test-banner.js.
//   node --test scripts/tests/new-tyre-landing.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "site", "mobile-tyre-replacement.html"), "utf8");
const hero = (html.match(/<section class="sfr-page-hero"[\s\S]*?<\/section>/) || [""])[0];
const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&ndash;/g, "–").replace(/&rsquo;/g, "’").replace(/\s+/g, " ").trim();

test("H1 is the owner-approved new-tyre wording, exactly one H1", () => {
  assert.match(hero, /<h1 class="sfr-page-hero__title" id="sfr-mtr-h1">New Tyres Supplied &amp; Fitted at Home, Work or the Roadside<\/h1>/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
});

test("hero asks for the tyre size on WhatsApp with a pre-filled message, plus Call", () => {
  assert.match(text(hero), /Send us your tyre size on WhatsApp/);
  assert.match(text(hero), /205\/55 R16/);
  assert.match(text(hero), /Usually with you in 40–60 minutes; we’ll confirm the time when you send your size\./);
  assert.match(hero, /href="tel:\+441312020289"/);
  assert.match(hero, /href="https:\/\/wa\.me\/447448427154\?text=Hi%20SFR%2C%20I%20need%20new%20tyres\.%20My%20tyre%20size%20is%3A%20"/);
  assert.match(text(hero), /Send Tyre Size on WhatsApp/);
});

test("title and calculator link unchanged; no prices, no rating schema, no brand or same-day claims", () => {
  assert.match(html, /<title>Mobile Tyre Replacement Bathgate &amp; Edinburgh<\/title>/);
  assert.match(html, /href="tyre-size-calculator\/"/);
  assert.doesNotMatch(text(html), /£\s?\d/);
  assert.doesNotMatch(html, /AggregateRating|"ratingValue"/);
  assert.doesNotMatch(text(hero), /same[- ]day|premium|budget|mid-range/i);
});

test("owner-confirmed brands line (testing wording 2 Dec), no stock or dealer claims", () => {
  const line = "We supply and fit premium brands such as Michelin, Pirelli, Goodyear, Dunlop and Hankook, as well as budget options. Tell us your tyre size and we'll bring the right tyre";
  assert.equal(text(html).split(line).length - 1, 1);
  assert.doesNotMatch(text(html), /huge stock|every size|in stock|vans carry what|official (dealer|partner)/i);
});
