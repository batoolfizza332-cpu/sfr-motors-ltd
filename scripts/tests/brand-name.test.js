// Brand name (owner request 6 Dec 2026, relayed by the PPC chat): the visible header and footer brand read the official
// name "SFR Motors Ltd Mobile Tyre Fitters" (as on GBP and in the schema since 2 Dec). The legal line and copyright keep
// the registered company name "SFR Motors Ltd". Titles, H1s and schema are not part of this change.
//   node --test scripts/tests/brand-name.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "..", "..", "site");
const pages = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== "assets") walk(p); }
    else if (e.name.endsWith(".html")) pages.push(p);
  }
})(dir);
const withHeader = pages.filter((p) => fs.readFileSync(p, "utf8").includes("sfr-header__brand-name"));

test("every page with the site header is covered (63 pages, tyre-age article Jan 2027; puncture 301 14 Dec, 18 blog 301s 15 Dec, emergency merge 17 Dec)", () => {
  assert.equal(withHeader.length, 63);
});

for (const p of withHeader) {
  const rel = path.relative(dir, p);
  test(`${rel}: header and footer show the full name; legal line unchanged`, () => {
    const h = fs.readFileSync(p, "utf8");
    assert.ok(h.includes('<span class="sfr-header__brand-name">SFR Motors Ltd <span class="sfr-header__brand-sub">Mobile Tyre Fitters</span></span>'));
    assert.ok(h.includes('<p class="sfr-footer__brand-name">SFR <span>Motors</span> Ltd Mobile Tyre Fitters</p>'));
    assert.ok(h.includes("SFR Motors Ltd. Registered in England and Wales, company number 15819240."));
    assert.ok(h.includes("&copy; 2026 SFR Motors Ltd. All Rights Reserved."));
    assert.equal((h.match(/class="sfr-header__brand-name"/g) || []).length, 1);
    assert.equal((h.match(/class="sfr-footer__brand-name"/g) || []).length, 1);
  });
}

test("the second header line has its own CSS rule (display:block, smaller size)", () => {
  const css = fs.readFileSync(path.join(dir, "assets", "css", "main.css"), "utf8");
  assert.match(css, /\.sfr-header__brand-sub\s*\{[^}]*display:\s*block[^}]*font-size:\s*\.62em/);
});
