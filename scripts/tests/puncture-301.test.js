// Site clean-up batch 1 (owner approved 10 Dec; release moved to Mon 14 Dec by the owner 13 Dec):
// /mobile-tyre-puncture-repair/ -> 301 -> /mobile-tyre-repair/ (single hop, chains repointed), plus 2 old WordPress paths.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { buildHtaccess, simulateApache } = require("../htaccess-config");

const ht = buildHtaccess("production");
const go = (uri) => simulateApache(ht, { host: "sfrmotors.co.uk", https: true, uri, query: "" }, { hasFile: () => true, isDir: () => false });
const SITE = path.join(__dirname, "..", "..", "site");

test("puncture page, its .html and old aliases 301 in one hop to /mobile-tyre-repair/", () => {
  for (const u of ["/mobile-tyre-puncture-repair/", "/mobile-tyre-puncture-repair", "/mobile-puncture-repair.html", "/mobile-puncture-repair/",
    "/tyre-puncture-repair/", "/spare-wheel-delete-why-new-cars-dont-have-them-and-what-the-data-says-about-repair-kits/",
    "/tyre-puncture-repair-vs-replacement-when-should-you-fix-or-replace/"]) {
    assert.deepEqual(go(u), { redirect: "https://sfrmotors.co.uk/mobile-tyre-repair/" }, u);
  }
});

test("the target serves a page (no chain)", () => {
  assert.ok(go("/mobile-tyre-repair/").file);
});

test("2 old WordPress paths 301 to their same-topic pages", () => {
  assert.deepEqual(go("/mobile-tyre-change/"), { redirect: "https://sfrmotors.co.uk/emergency-mobile-tyre-fitting/" } /* 24-7 merged into emergency 17 Dec */);
  assert.deepEqual(go("/mobile-tyre-fitting-3"), { redirect: "https://sfrmotors.co.uk/mobile-tyre-fitting/" });
});

test("no page, schema or sitemap entry still points at the redirected path", () => {
  const pages = fs.readdirSync(SITE).filter((f) => f.endsWith(".html"));
  const bad = pages.filter((f) => /mobile-tyre-puncture-repair/.test(fs.readFileSync(path.join(SITE, f), "utf8")));
  assert.deepEqual(bad, []);
  assert.doesNotMatch(fs.readFileSync(path.join(SITE, "sitemap.xml"), "utf8"), /mobile-tyre-puncture-repair/);
  assert.ok(!fs.existsSync(path.join(SITE, "mobile-puncture-repair.html")));
});
