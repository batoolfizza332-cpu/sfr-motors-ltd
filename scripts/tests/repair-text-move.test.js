// Site clean-up Batch 1 (owner approved 10 Dec), content step for 14 Dec: before /mobile-tyre-puncture-repair/ is 301'd
// to /mobile-tyre-repair/ (15 Dec), its useful FAQ text moves into /mobile-tyre-repair/ — BELOW the first screen (PPC rule),
// visible FAQ and FAQPage schema kept identical. The hero stays untouched.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "site", "mobile-tyre-repair.html"), "utf8");
const clean = (s) => s.replace(/<[^>]+>/g, "").replace(/&rsquo;|&#39;/g, "'").replace(/&ndash;/g, "–").replace(/&mdash;/g, "—").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const MOVED = ["Is it safe to drive on a punctured tyre?", "What should I do if I get a flat tyre?", "Do you repair punctures at night?"];

test("moved questions are in the FAQ section, not in the hero", () => {
  const hero = html.match(/<section class="sfr-page-hero[\s\S]*?<\/section>/)[0];
  const faqSec = html.match(/<section class="sfr-faq"[\s\S]*?<\/section>/)[0];
  for (const q of MOVED) {
    assert.ok(faqSec.includes(`<span class="sfr-faq__q">${q}</span>`), q);
    assert.ok(!hero.includes(q), q);
  }
});

test("FAQPage schema has the same questions in the same order, and the moved answers match exactly", () => {
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const faq = ld.find((o) => o["@type"] === "FAQPage");
  const vis = [...html.matchAll(/<span class="sfr-faq__q">([^<]*)<\/span>[\s\S]*?<div class="sfr-faq__panel-inner">\s*<p>([\s\S]*?)<\/p>/g)].map((m) => [clean(m[1]), clean(m[2])]);
  assert.deepEqual(faq.mainEntity.map((q) => q.name), vis.map(([q]) => q));
  for (const q of MOVED) {
    const v = vis.find(([x]) => x === q);
    assert.ok(v, q);
    assert.equal(faq.mainEntity.find((e) => e.name === q).acceptedAnswer.text, v[1], q);
  }
});
