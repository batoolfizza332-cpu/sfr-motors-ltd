// PPC landing gaps item 1 (9 Dec; built for 14 Dec): Whitburn ad page gets the 6 Dec hero pattern —
// real van photo, the 40–60 sub-line under the unchanged H1, and "Call 0131 202 0289" — but NO rating line (PPC + SEO, 10 Dec).
// H1, title, meta, URL and schema unchanged.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "site", "mobile-tyre-fitting-whitburn.html"), "utf8");
const hero = (html.match(/<section class="sfr-page-hero[^"]*"[\s\S]*?<\/section>/) || [""])[0];
const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&#39;|&rsquo;/g, "'").replace(/\s+/g, " ").trim();

test("H1, title and meta unchanged", () => {
  assert.ok(hero.includes('id="sfr-loc-h1">Mobile Tyre Fitting Whitburn</h1>'));
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /<title>[^<]*Whitburn[^<]*<\/title>/);
});

test("sub-line directly under the H1", () => {
  const after = (hero.split("</h1>")[1] || "").trim();
  assert.ok(after.startsWith('<p class="sfr-page-hero__sub">'));
  assert.equal(text(after.match(/<p class="sfr-page-hero__sub">[\s\S]*?<\/p>/)[0]), "24/7 mobile tyre fitting — usually with you in 40–60 minutes");
});

test("Whitburn has no star rating, only the linked review line (owner decision 16 Dec)", () => {
  assert.doesNotMatch(hero, /Rated 4\.9|★/);
  assert.match(hero, /<p class="sfr-page-hero__rating"><a class="sfr-page-hero__reviews" href="https:\/\/maps\.google\.com\/\?cid=8397920344570077932" target="_blank" rel="noopener">Read our reviews on Google<\/a><\/p>/);
});

test("Call button shows the number; WhatsApp unchanged", () => {
  const calls = hero.match(/<a class="sfr-page-hero__btn[^"]*" href="tel:\+441312020289">[\s\S]*?<\/a>/g) || [];
  assert.equal(calls.length, 1);
  assert.match(calls[0], /<svg/);
  assert.equal(text(calls[0]), "Call 0131 202 0289");
  assert.match(hero, /href="https:\/\/wa\.me\/447448427154\?text=Hi%20SFR%2C%20I%20found%20you%20on%20Google"/);
});

test("real van photo, fast and described", () => {
  assert.match(hero, /^<section class="sfr-page-hero sfr-page-hero--photo sfr-page-hero--lp"/);
  const img = hero.match(/<img[\s\S]*?\/>/)[0];
  assert.match(img, /\/assets\/img\/home-hero-van-roadside-1600\.webp/);
  assert.ok(img.includes(`alt="SFR Motors Ltd Mobile Tyre Fitters van at a customer's car"`));
  assert.match(img, /fetchpriority="high"/);
  assert.match(img, /width="1600"[\s\S]*height="800"/);
});
