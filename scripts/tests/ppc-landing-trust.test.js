// PPC landing-page trust request (owner-approved text, 6 Dec 2026): first screen of the 5 ad pages gets
//   1. a plain-text Google rating line directly above the buttons, one decorative star (no review count, no link, no schema),
//   2. the sub-line "24/7 mobile tyre fitting — usually with you in 40–60 minutes" under the unchanged H1,
//   3. the Call button showing the number,
//   4. a real SFR van/job photo at full strength (WebP/AVIF, explicit size, high priority, not lazy, descriptive alt).
// H1s, titles, meta, URLs and schema stay unchanged.
//   node --test scripts/tests/ppc-landing-trust.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const PAGES = {
  "mobile-tyre-fitting-edinburgh.html": { h1: "Mobile Tyre Fitting Edinburgh", title: null },
  "mobile-tyre-fitting.html": { h1: "Mobile Tyre Fitting &mdash; We Come To You", title: null },
  "mobile-tyre-fitting-bathgate.html": { h1: "Mobile Tyre Fitting Bathgate", title: "Mobile Tyre Fitting Bathgate | 24/7 Tyres | SFR Motors" }, // changed 14 Dec (PPC item 3 + SEO),
  "mobile-tyre-fitting-livingston.html": { h1: "Mobile Tyre Fitting Livingston", title: null },
  "mobile-tyre-repair.html": { h1: "Mobile Tyre Repair, At Your Location", title: "Mobile Tyre Repair | SFR Motors Ltd" },
};
const RATING = "Rated 4.9 on Google — trusted by hundreds of local customers";
const SUB = "24/7 mobile tyre fitting — usually with you in 40–60 minutes";
const ALT = "SFR Motors Ltd Mobile Tyre Fitters van at a customer's car";
const REAL_PHOTOS = /\/assets\/img\/(home-hero-van-roadside|job-audi-a4-roadside-service)-\d+\.(webp|avif)/;

const text = (s) =>
  s.replace(/<[^>]+>/g, " ").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–").replace(/&#39;|&rsquo;/g, "'").replace(/\s+/g, " ").trim();

for (const [file, want] of Object.entries(PAGES)) {
  const html = fs.readFileSync(path.join(SITE, file), "utf8");
  const hero = (html.match(/<section class="sfr-page-hero[^"]*"[\s\S]*?<\/section>/) || [""])[0];

  test(`${file}: the H1 is unchanged and appears once`, () => {
    assert.ok(hero, "hero section found");
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
    assert.ok(hero.includes(`>${want.h1}</h1>`), `H1 still "${want.h1}"`);
    if (want.title) assert.ok(html.includes(`<title>${want.title}</title>`));
  });

  test(`${file}: the sub-line sits directly under the H1`, () => {
    const after = hero.split("</h1>")[1] || "";
    const firstP = (after.match(/<p class="sfr-page-hero__sub">[\s\S]*?<\/p>/) || [""])[0];
    assert.ok(after.trim().startsWith('<p class="sfr-page-hero__sub">'), "sub-line is the next element after the H1");
    // The repair page says "repair" (testing 6 Dec: accuracy).
    assert.equal(text(firstP), file === "mobile-tyre-repair.html" ? SUB.replace("fitting", "repair") : SUB);
    assert.equal((text(hero).match(/40–60 minutes/g) || []).length, 1, "the arrival time appears once in the hero");
  });

  test(`${file}: the rating line is plain text directly above the buttons (no count, no link, no schema)`, () => {
    const m = hero.match(/<p class="sfr-page-hero__rating">([\s\S]*?)<\/p>\s*<div class="sfr-page-hero__actions">/);
    assert.ok(m, "rating line sits directly above the buttons (so the Call bar / cookie card can never cut it)");
    assert.equal(text(m[1]), "★ " + RATING);
    assert.match(m[1], /^<span class="sfr-page-hero__star" aria-hidden="true">★<\/span> /, "one decorative star only (5 stars next to 4.9 would overstate it; testing 6 Dec)");
    assert.doesNotMatch(m[1], /<a[\s>]/, "no link (owner rule: no Google review link on the site)");
    assert.doesNotMatch(m[1], /\d{2,}/, "no review count");
    assert.equal(text(html).split(RATING).length - 1, 1, "once per page");
    assert.doesNotMatch(html, /aggregateRating|"@type"\s*:\s*"Review"/, "no rating/review schema");
  });

  test(`${file}: the Call button shows the number and dials the business line`, () => {
    const calls = hero.match(/<a class="sfr-page-hero__btn[^"]*" href="tel:\+441312020289">[\s\S]*?<\/a>/g) || [];
    assert.equal(calls.length, 1);
    assert.match(calls[0], /<svg[\s\S]*?<\/svg>/, "keeps the phone icon");
    assert.equal(text(calls[0]), "Call 0131 202 0289");
    assert.match(hero, /href="https:\/\/wa\.me\/447448427154\?text=Hi%20SFR%2C%20I%20found%20you%20on%20Google"/, "WhatsApp unchanged");
    assert.match(text(hero), /WhatsApp Us/);
  });

  test(`${file}: the hero shows a real SFR photo, fast and described`, () => {
    assert.match(hero, /^<section class="sfr-page-hero sfr-page-hero--photo[ "]/);
    const img = (hero.match(/<img[\s\S]*?\/>/) || [""])[0];
    assert.match(img, /class="sfr-page-hero__bg"/);
    assert.match(img, REAL_PHOTOS);
    assert.match(img, /\.webp"/, "WebP fallback src");
    assert.ok(img.includes(`alt="${ALT}"`), "descriptive alt");
    assert.doesNotMatch(img, /aria-hidden/);
    assert.match(img, /fetchpriority="high"/);
    assert.doesNotMatch(img, /loading="lazy"/);
    assert.match(img, /width="\d+"/);
    assert.match(img, /height="\d+"/);
    const sources = hero.match(/<source [^>]*>/g) || [];
    assert.ok(sources.length >= 2);
    for (const s of sources) assert.match(s, REAL_PHOTOS);
    assert.ok(sources.some((s) => /max-width: 700px/.test(s) && /type="image\/webp"/.test(s)), "small WebP for phones");
  });
}

test("every hero photo file exists and the phone versions stay light (≤150 KB)", () => {
  for (const file of Object.keys(PAGES)) {
    const hero = fs.readFileSync(path.join(SITE, file), "utf8").match(/<section class="sfr-page-hero[^"]*"[\s\S]*?<\/section>/)[0];
    for (const src of hero.match(/\/assets\/img\/[^\s"]+/g)) {
      const p = path.join(SITE, src);
      assert.ok(fs.existsSync(p), `${src} exists`);
    }
    for (const s of hero.match(/<source media="\(max-width: 700px\)"[^>]*>/g)) {
      const src = s.match(/srcset="([^"\s]+)/)[1];
      assert.ok(fs.statSync(path.join(SITE, src)).size <= 150 * 1024, `${src} ≤150 KB`);
    }
  }
});

test("the new hero styles exist in main.css", () => {
  const css = fs.readFileSync(path.join(SITE, "assets", "css", "main.css"), "utf8");
  assert.match(css, /\.sfr-page-hero__sub\{/);
  assert.match(css, /\.sfr-page-hero__rating\{/);
  assert.match(css, /\.sfr-page-hero__star\{/);
  // Short phones: tighter spacing keeps both hero buttons above the fixed Call bar (checked live in test-banner.js).
  assert.match(css, /@media \(max-width:600px\) and \(max-height:860px\)\{\s*\.sfr-page-hero--lp\{padding-top:16px;\}/);
});

test("all five heroes carry the --lp modifier used by the short-phone spacing rule", () => {
  for (const file of Object.keys(PAGES)) {
    const html = fs.readFileSync(path.join(SITE, file), "utf8");
    assert.match(html, /<section class="sfr-page-hero sfr-page-hero--photo sfr-page-hero--lp"/, file);
  }
});
