// Emergency merge (owner fast track 16 Dec; goes live ONLY after PPC's written confirmation that the Ads final URLs
// and sitelinks point at /emergency-mobile-tyre-fitting/): roadside + 24-7 pages 301 into the emergency page in one hop.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { buildHtaccess, simulateApache } = require("../htaccess-config");

const ht = buildHtaccess("production");
const go = (uri) => simulateApache(ht, { host: "sfrmotors.co.uk", https: true, uri, query: "" }, { hasFile: () => true, isDir: () => false });
const SITE = path.join(__dirname, "..", "..", "site");
const T = "https://sfrmotors.co.uk/emergency-mobile-tyre-fitting/";

test("merged URLs and every old alias 301 in ONE hop to the emergency page", () => {
  for (const u of ["/roadside-tyre-fitting/", "/roadside-tyre-fitting", "/roadside-tyre-fitting.html",
    "/24-7-mobile-tyre-replacement/", "/24-7-mobile-tyre-replacement", "/emergency-tyre-change", "/emergency-tyre-change.html",
    "/mobile-tyre-change/", "/spare-wheel-change", "/spare-wheel-change-services/", "/24-7-mobile-tire-replacement", "/emergency-tyre-fitter-edinburgh-falkirk/"]) {
    assert.deepEqual(go(u), { redirect: T }, u);
  }
});

test("www + a merged URL is still one hop", () => {
  assert.deepEqual(simulateApache(ht, { host: "www.sfrmotors.co.uk", https: true, uri: "/roadside-tyre-fitting/", query: "" }, { hasFile: () => true, isDir: () => false }), { redirect: T });
});

test("the target serves a page with and without the slash (protected Ads URL, no redirect)", () => {
  assert.equal(go("/emergency-mobile-tyre-fitting/").file, "/emergency-mobile-tyre-fitting.html");
  assert.equal(go("/emergency-mobile-tyre-fitting").file, "/emergency-mobile-tyre-fitting.html");
});

test("other protected Ads URLs are untouched", () => {
  for (const u of ["/mobile-tyre-fitting/", "/mobile-tyre-fitting", "/mobile-tyre-repair/", "/mobile-tyre-repair", "/mobile-locking-wheel-nut-removal/",
    "/mobile-tyre-fitting-bathgate/", "/mobile-tyre-fitting-livingston/", "/mobile-tyre-fitting-edinburgh/", "/mobile-tyre-fitting-whitburn/"]) {
    assert.ok(go(u).file, u);
  }
});

test("no page or sitemap entry links to the merged URLs any more", () => {
  for (const f of fs.readdirSync(SITE).filter((f) => /\.(html|xml)$/.test(f))) {
    assert.doesNotMatch(fs.readFileSync(path.join(SITE, f), "utf8"), /\/(roadside-tyre-fitting|24-7-mobile-tyre-replacement)\/|emergency-tyre-change\.html/, f);
  }
  assert.ok(!fs.existsSync(path.join(SITE, "roadside-tyre-fitting.html")));
  assert.ok(!fs.existsSync(path.join(SITE, "emergency-tyre-change.html")));
});

test("the emergency page covers repair OR replace, and at the roadside", () => {
  const h = fs.readFileSync(path.join(SITE, "emergency-mobile-tyre-fitting.html"), "utf8");
  assert.match(h, /<h1[^>]*>Emergency Mobile Tyre Fitting &amp; Puncture Repair<\/h1>/);
  assert.match(h, /repair the tyre if safe, or replace it/);
  assert.match(h, /Repaired Or Replaced, Where You Are/);
  assert.match(h, /roadside/);
  assert.doesNotMatch(h, /<a href="\/emergency-mobile-tyre-fitting\/">/, "no self-link");
});

test("the emergency page carries the roadside and 24/7 FAQs (visible and in FAQPage JSON-LD, same text)", () => {
  const h = fs.readFileSync(path.join(SITE, "emergency-mobile-tyre-fitting.html"), "utf8");
  for (const q of ["What should I do if I get a flat tyre on the road?", "Can you find me if I don't know the exact address?", "What counts as a tyre emergency?"]) {
    assert.ok(h.includes(JSON.stringify(q)), `JSON-LD: ${q}`);
    assert.ok(h.includes(`<span class="sfr-faq__q">${q.replace(/'/g, "&#39;")}</span>`), `visible: ${q}`);
  }
});

test("gclid survives the 301", () => {
  assert.deepEqual(simulateApache(ht, { host: "sfrmotors.co.uk", https: true, uri: "/roadside-tyre-fitting/", query: "gclid=abc" }, { hasFile: () => true, isDir: () => false }),
    { redirect: T + "?gclid=abc" });
});
