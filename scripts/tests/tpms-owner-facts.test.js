// SEO request 10 Dec 2026: owner-confirmed TPMS experience on /tpms-services.html (source: owner-experience.md, 10 Dec rows).
// Rules: no prices or figures for the stem charge; never claim sensor replacement or programming;
// "safe to drive" only together with "correct pressure"; FAQ schema matches the visible FAQ.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "site", "tpms-services.html"), "utf8");
const text = html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "'").replace(/\s+/g, " ");

test("owner facts are on the page", () => {
  assert.match(text, /TPMS valve stems for most cars/i);
  assert.match(text, /extra charge/i);
  assert.match(text, /confirm(ed)? (it )?with you (first|before)/i);
  assert.match(text, /rubber valve/i);
  assert.match(text, /dealer/i);
  assert.match(text, /valve cap/i);
  assert.match(text, /road salt/i);
  assert.match(text, /WD-40/);
});

test("no prices, no sensor replacement or programming claims", () => {
  assert.doesNotMatch(text, /£\s?\d/);
  assert.doesNotMatch(text, /\b(we|our technicians?) (replace|fit|programme|program|reprogram|code|relearn)\w* (the |your |new )?(TPMS )?sensors?/i);
  assert.doesNotMatch(text, /sensor (replacement|programming|coding)/i);
});

test("'safe to drive' only with 'correct pressure'", () => {
  for (const m of text.matchAll(/[^.]*safe to drive[^.]*\./gi)) assert.match(m[0], /correct pressure/i, m[0]);
});

test("FAQ schema questions/answers match the visible FAQ", () => {
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const faq = ld.find((o) => o["@type"] === "FAQPage");
  const vis = [...html.matchAll(/<span class="sfr-faq__q">([^<]*)<\/span>[\s\S]*?<div class="sfr-faq__panel-inner">\s*<p>([\s\S]*?)<\/p>/g)]
    .map((m) => [m[1].replace(/&amp;/g, "&"), m[2].replace(/<[^>]+>/g, "").replace(/&rsquo;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/&mdash;/g, "—").replace(/\s+/g, " ").trim()]);
  assert.deepEqual(faq.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), vis);
});
