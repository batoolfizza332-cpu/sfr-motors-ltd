// Site clean-up batch 2 (owner approved 10 Dec; moved to Tue 15 Dec by the owner 13 Dec): 18 thin blog posts
// (<20 impressions in 90 days, 0 clicks, all >6 weeks old) 301 in one hop to their same-topic page, never the home page.
// The 3 AI-cited posts stay.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { buildHtaccess, simulateApache } = require("../htaccess-config");

const ht = buildHtaccess("production");
const go = (uri) => simulateApache(ht, { host: "sfrmotors.co.uk", https: true, uri, query: "" }, { hasFile: () => true, isDir: () => false });
const SITE = path.join(__dirname, "..", "..", "site");
const MAP = [["how-to-avoid-common-tyre-problems-and-stay-safe-on-the-road","/7-warning-signs-your-tyres-need-immediate-professional-attention/"],
  ["how-to-extend-tyre-life-and-avoid-unexpected-roadside-breakdowns","/tyre-lifespan/"],
  ["why-professional-mobile-tyre-services-are-essential-for-modern-drivers","/what-is-mobile-tyre-fitting/"],
  ["how-quality-tyres-improve-safety-and-driving-performance","/premium-or-budget-which-tyres-keep-you-safer/"],
  ["why-tyre-safety-is-more-important-than-most-drivers-realize","/7-warning-signs-your-tyres-need-immediate-professional-attention/"],
  ["professional-mobile-tyre-services-on-drivers-linlithgow","/mobile-tyre-fitting-linlithgow/"],
  ["your-guide-to-safe-tyre-services-in-harthill","/mobile-tyre-fitting-harthill/"],
  ["the-best-tyres-for-edinburgh-west-lothian-roads","/how-to-choose-the-best-tyres-for-my-car-expert-buying-guide/"],
  ["the-best-tyres-for-your-ford-on-edinburghs-roads","/how-to-choose-the-best-tyres-for-my-car-expert-buying-guide/"],
  ["better-tyres-better-drive","/premium-or-budget-which-tyres-keep-you-safer/"],
  ["emergency-tyre-replacement","/mobile-tyre-fitting-vs-recovery-whats-best-for-your-situation/"],
  ["how-to-change-a-tyre","/what-mobile-fitters-check-before-changing-a-tyre-on-a-hill/"],
  ["why-tyres-fail-mobile-tyre-fitter-falkirk","/tyre-blowout-causes-prevention/"],
  ["tyre-services-west-lothian","/mobile-tyre-repair-edinburgh-west-lothian/"],
  ["mobile-tyre-fitter-near-me-myths","/what-is-mobile-tyre-fitting/"],
  ["which-is-the-best-mobile-tyre-fitting-service-provider-in-the-uk","/what-is-mobile-tyre-fitting/"],
  ["how-much-does-mobile-tyre-fitting-cost","/what-is-mobile-tyre-fitting/"],
  ["mobile-tyre-fitting-livingston-tyre-problems","/mobile-tyre-fitting-livingston/"]];

test("each merged post 301s in one hop (with and without slash) to a page that is served", () => {
  for (const [slug, target] of MAP) {
    assert.notEqual(target, "/");
    for (const u of [`/${slug}/`, `/${slug}`, `/${slug}.html`]) assert.deepEqual(go(u), { redirect: `https://sfrmotors.co.uk${target}` }, u);
    assert.ok(go(target).file, target + " is served");
    assert.ok(!fs.existsSync(path.join(SITE, slug + ".html")), slug + " removed from the build");
  }
});

test("no page or sitemap entry links to a merged post", () => {
  const pages = fs.readdirSync(SITE).filter((f) => f.endsWith(".html") || f === "sitemap.xml");
  for (const [slug] of MAP) {
    const bad = pages.filter((f) => fs.readFileSync(path.join(SITE, f), "utf8").includes(`/${slug}/`));
    assert.deepEqual(bad, [], slug);
  }
});

test("the AI-cited posts are kept and served", () => {
  for (const s of ["asymmetric-and-directional-tyres-difference", "puncture-repairs-whats-actually-being-done-to-your-tyre", "puncture-repair-at-home-edinburgh"]) {
    assert.ok(go(`/${s}/`).file, s);
    assert.match(fs.readFileSync(path.join(SITE, "sitemap.xml"), "utf8"), new RegExp(s));
  }
});
