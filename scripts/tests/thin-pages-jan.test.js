// 1 Jan 2027: four short pages made useful with official MOT rules and the owner's own jobs (owner's request).
//   node --test scripts/tests/thin-pages-jan.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8").replace(/\r\n/g, "\n");
const main = (h) => h.match(/<main[\s\S]*<\/main>/)[0];
const text = (f) => main(read(`${f}.html`)).replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<\/?(a|strong|em)\b[^>]*>/g, "").replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "'").replace(/&amp;/g, "&").replace(/&mdash;/g, "-").replace(/\s+/g, " ");
const MOT = "https://www.gov.uk/guidance/mot-inspection-manual-for-private-passenger-and-light-commercial-vehicles/5-axles-wheels-tyres-and-suspension";

const PAGES = {
  "asymmetric-and-directional-tyres-difference": 480,
  "michelin-radial-tire-history-innovation": 430,
  "our-tyre-range": 500,
  "trade-fleet-tyre-services": 580,
};
for (const [slug, min] of Object.entries(PAGES)) {
  test(`${slug}: long enough, one H1, unique ids, no banned claims, dated`, () => {
    const h = read(`${slug}.html`);
    assert.ok(text(slug).split(" ").length >= min, `${text(slug).split(" ").length} words`);
    assert.equal((h.match(/<h1\b/g) || []).length, 1);
    const ids = [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, "duplicate id");
    for (const [, l] of h.matchAll(/aria-labelledby="([^"]+)"/g)) assert.ok(ids.includes(l), l);
    assert.doesNotMatch(main(h), /style="/);
    assert.doesNotMatch(text(slug), /£|\bfree\b|cheapest|fully insured|decades of|digital|laser|computeri[sz]ed|guarantee|\bRAC\b|\bthe AA\b|next[- ]day|always carry/i);
    assert.match(read("sitemap.xml"), new RegExp(`/${slug}/</loc>\\s*<lastmod>2027-01-01</lastmod>`));
  });
}

test("asymmetric and directional: how to check, and what the MOT manual says", () => {
  const t = text("asymmetric-and-directional-tyres-difference");
  assert.match(t, /at the top of the wheel, the arrow should point towards the front of the car/);
  assert.match(t, /an asymmetric tyre fitted the wrong way round is not a reason to fail/);
  assert.match(t, /only about asymmetric tyres, so don.t assume the same for directional ones/);
  assert.ok(read("asymmetric-and-directional-tyres-difference.html").includes(MOT));
});

test("radial: how to recognise one, and no mixing on one axle", () => {
  const t = text("michelin-radial-tire-history-innovation");
  assert.match(t, /the R in 205\/55 R16/);
  assert.match(t, /must not be mixed on the same axle/);
  assert.ok(read("michelin-radial-tire-history-innovation.html").includes(MOT));
});

test("choosing tyres: same-axle rule and the real wrong-size job", () => {
  const t = text("our-tyre-range");
  assert.match(t, /different sizes on the same axle/);
  assert.match(t, /Apart from that rule, check the load index against your handbook/);
  assert.match(t, /265\/65 R19, but the tyre on the pickup was 255\/65 R19/);
});

test("vans: replaced not repaired, 3.5 tonnes, and the Bathgate Sprinter job as the owner told it", () => {
  const t = text("trade-fleet-tyre-services");
  assert.match(t, /vans up to 3\.5 tonnes/);
  assert.match(t, /We don't repair van tyres\. We replace them/);
  assert.match(t, /235\/65 R16C/);
  assert.match(t, /the wheel itself was cracked/);
  assert.match(t, /We can't promise a spare wheel on every job/);
  assert.doesNotMatch(t, /(?<!don.t )repair (a |your )?van/i);
});

test("no page has an empty link", () => {
  for (const f of fs.readdirSync(SITE).filter((x) => x.endsWith(".html"))) assert.doesNotMatch(read(f), /<a\b[^>]*\shref="\s*"/, f);
});

test("a page shown at a folder address (/name/) has no relative link, which would 404 there", () => {
  const bad = [];
  for (const f of fs.readdirSync(SITE).filter((x) => x.endsWith(".html"))) {
    const h = read(f);
    const canonical = (h.match(/rel="canonical" href="https:\/\/sfrmotors\.co\.uk(\/[^"]*)"/) || [])[1] || "";
    if (!/^\/.+\/$/.test(canonical)) continue;
    for (const [, href] of h.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) if (!/^(\/|#|https?:|tel:|mailto:|sms:)/.test(href)) bad.push(`${f} -> ${href}`);
  }
  assert.deepEqual(bad, []);
});
