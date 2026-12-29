// Owner, 29 Dec 2026: we do NOT repair van tyres; we fit and replace them. No page may say or imply otherwise.
//   node --test scripts/tests/van-tyres-replace-only.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8");
const flat = (h) => h.replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const pages = fs.readdirSync(SITE).filter((f) => f.endsWith(".html"));

test("no page offers van, trade or fleet tyre repairs (visible text and schema)", () => {
  for (const f of pages) {
    const html = read(f);
    for (const t of [flat(html), html.replace(/\s+/g, " ")]) {
      assert.doesNotMatch(t, /(fit|fits|fitting|fitted),?( replaces?)?( and|,) repairs? (?:<a[^>]*>)?(van|and replacement for vans|tyres on cars, vans)/i, f);
      assert.doesNotMatch(t, /fitting and repairs? for (?!SFR)[^.]*(trade|van|fleet)/i, f);
      assert.doesNotMatch(t, /repairs?( or replace)? (the tyre at the yard|van tyres)(?<!don(?:'|&rsquo;)t repair van tyres)/i, f);
    }
  }
});

test("13 town FAQs say 'fit and replace van tyres' in both the page and the FAQ schema", () => {
  const towns = ["addiewell", "airdrie", "armadale", "blackburn", "boness", "harthill", "kirkliston", "linlithgow", "mid-calder", "shotts", "west-calder", "whitburn", "wishaw"];
  for (const t of towns) {
    const h = read(`mobile-tyre-fitting-${t}.html`);
    assert.equal((h.match(/fit and replace van tyres/g) || []).length, 1, `${t} schema`);
    assert.equal((h.match(/fit and replace <a href="\/van-tyre-replacement-services\/">van tyres<\/a>/g) || []).length, 1, `${t} page`);
  }
});

test("the van, fleet and repair pages state the rule plainly", () => {
  assert.match(flat(read("van-tyre-replacement.html")), /We replace punctured van tyres rather than repair them/);
  assert.match(flat(read("trade-fleet-tyre-services.html")), /Puncture repairs for cars\. A punctured van tyre is replaced, not repaired/);
  assert.match(flat(read("mobile-tyre-repair-edinburgh-west-lothian.html")), /We don't repair van tyres; we replace them/);
});
