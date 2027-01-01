// About page: who runs the company (owner's request and facts, 31 Dec 2026).
//   node --test scripts/tests/about-director.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8").replace(/\r\n/g, "\n");
const sec = () => (read("about.html").match(/<section class="sfr-about" aria-labelledby="sfr-who-heading">[\s\S]*?<\/section>/) || [""])[0];
const text = () => sec().replace(/<\/?(strong|a)\b[^>]*>/g, "").replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "'").replace(/\s+/g, " ");

test("the director is named, with his own experience and not the company's age", () => {
  assert.match(text(), /Our director, Syed Shoaib Raza, has about 15 years of experience as a mechanic and about seven years in the tyre trade\./);
  assert.doesNotMatch(text(), /SFR Motors Ltd has (been|worked)[^.]*years|founded|established|since 20\d\d/i);
});

test("the working rules are the owner's confirmed ones", () => {
  for (const re of [/repair a puncture from the inside/, /never plug a tyre from the outside/, /only in the centre of the tread/, /damage is at the side, we would rather turn the job down than repair it/, /tread is down to 1\.6 mm, the legal minimum for a car, we don't repair the tyre/, /don't repair tyres over 5 years old either/, /don't sell or fit part-worn tyres/, /agree the price before we set off/]) assert.match(text(), re);
});

test("no banned or unproven claims, no private details", () => {
  assert.doesNotMatch(text(), /£|\bfree\b|decades|fully insured|qualified|certified|award|best|digital|laser|computeri[sz]ed|\breviews?\b|@|guarantee/i);
  assert.doesNotMatch(sec(), /style="/);
});

test("links go to live pages and the sitemap date is the release day", () => {
  const links = [...sec().matchAll(/href="\/([\w-]+)\/"/g)].map((m) => m[1]);
  assert.deepEqual(links, ["puncture-repairs-whats-actually-being-done-to-your-tyre", "how-old-are-my-tyres-dot-code"]);
  for (const l of links) assert.ok(fs.existsSync(path.join(SITE, `${l}.html`)), l);
  // .sfr-operate__text carries the site link colour; without it links are browser blue on black
  assert.match(sec(), /<p class="sfr-about__text sfr-operate__text">\s*We <a/);
  assert.match(read("sitemap.xml"), /\/about-us\/<\/loc>\s*<lastmod>2027-01-01<\/lastmod>/);
});
