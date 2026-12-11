// Master SEO request (3 Dec 2026, owner approved; built 11 Dec for the 14 Dec content release): page titles stay within
// 60 characters so Google does not cut them off. Three over-long posts are being merged by 301 in the 16 Dec clean-up
// (site-cleanup-final-list-2026-12-10.md, Batch 2) and are left alone until then.
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const MAX = 60;
const MERGING_16_DEC = new Set([
  "your-guide-to-safe-tyre-services-in-harthill.html",
  "mobile-tyre-fitting-livingston-tyre-problems.html",
  "how-much-does-mobile-tyre-fitting-cost.html",
]);
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"');
const pages = fs.readdirSync(SITE).filter((f) => f.endsWith(".html"));
const titleOf = (f) => {
  const m = fs.readFileSync(path.join(SITE, f), "utf8").match(/<title>([^<]*)<\/title>/);
  return m ? decode(m[1].trim()) : "";
};

test("every page title is at most 60 characters (except the 3 posts merging on 16 Dec)", () => {
  const long = pages.filter((f) => !MERGING_16_DEC.has(f)).map((f) => [f, titleOf(f)]).filter(([, t]) => t.length > MAX);
  assert.deepStrictEqual(long.map(([f, t]) => `${f} (${t.length}): ${t}`), []);
});

test("titles stay unique and keep the brand or the town", () => {
  const all = pages.map(titleOf);
  assert.strictEqual(new Set(all).size, all.length, "duplicate titles");
  for (const f of pages.filter((p) => p.startsWith("mobile-tyre-fitting-") && !MERGING_16_DEC.has(p))) {
    const t = titleOf(f);
    assert.ok(/SFR Motors/.test(t) || /Edinburgh|West Lothian/.test(t), `${f}: ${t}`);
  }
});

test("og:title / twitter:title follow the shortened <title> on the changed pages", () => {
  for (const f of ["11-benefits-of-emergency-mobile-tyre-fitting.html", "mobile-locking-wheel-nut-removal.html", "tyre-blowout-causes-prevention.html",
    "tyres-bathgate-technical-breakdown.html", "mobile-tyre-fitting-east-calder.html", "mobile-tyre-fitting-armadale.html"]) {
    const html = fs.readFileSync(path.join(SITE, f), "utf8");
    for (const m of html.matchAll(/<meta (?:property|name)="(?:og|twitter):title" content="([^"]*)"/g)) assert.strictEqual(decode(m[1]), titleOf(f), f);
  }
});
