// Wed 30 Dec 2026: three small article edits from Master SEO's 29 Dec priority list (owner's yes 29 Dec).
// 1. what-is-mobile-tyre-fitting: our real process. 2. winter Livingston: no recovery brands + valve/road-salt section.
// 3. lost-key article: the Testing-approved "Where some makes usually keep it" H3.
//   node --test scripts/tests/blog-refresh-30dec.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8").replace(/\r\n/g, "\n");
const main = (html) => html.match(/<main[\s\S]*<\/main>/)[0];
const text = (html) => main(html).replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

const WHAT = "what-is-mobile-tyre-fitting";
const WINTER = "preparing-your-car-tyres-for-winter-driving-in-livingston";
const LOST = "emergency-wheel-nut-removal-what-to-do-if-youve-lost-the-key";
const KEEP = {
  [WHAT]: ["What Is Mobile Tyre Fitting? | SFR Motors Ltd", "What Is Mobile Tyre Fitting?"],
  [WINTER]: [null, "Preparing Your Car Tyres For Winter Driving In Livingston"],
  [LOST]: ["Lost Your Locking Wheel Nut Key? What To Check | SFR Motors", "Lost Your Locking Wheel Nut Key? What To Check Before You Do Anything Else"],
};

for (const [slug, [title, h1]] of Object.entries(KEEP)) {
  test(`${slug}: title, H1 and URL unchanged; one H1; no banned claims`, () => {
    const html = read(`${slug}.html`);
    if (title) assert.ok(html.includes(`<title>${title}</title>`));
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.ok(html.includes(`>${h1}</h1>`));
    assert.ok(html.includes(`<link rel="canonical" href="https://sfrmotors.co.uk/${slug}/">`));
    assert.doesNotMatch(text(html), /£|\bfree\b|\bbest\b|cheapest|fully insured|years of experience|\bdecades?\b|digital|laser|computeri[sz]ed|straighten|two years old|\breviews?\b/i);
    assert.doesNotMatch(html, /style="/);
  });
}

test("no page names a recovery brand in our own copy", () => {
  for (const f of fs.readdirSync(SITE).filter((f) => f.endsWith(".html")))
    assert.doesNotMatch(read(f).replace(/<svg[\s\S]*?<\/svg>/g, ""), /\bRAC\b|\bthe AA\b|Green Flag/, f);
});

test("what-is: describes our real process with the confirmed facts", () => {
  const t = text(read(`${WHAT}.html`));
  for (const re of [/tyre fitting machine and a wheel balancer/, /205\/55 R16/, /price on WhatsApp/, /call-out included/, /torque wrench/,
    /15 to 20 minutes/, /locking wheel nut key/, /central tread/, /We don't repair van tyres, run-flats or tyres with a foam or sealant lining/, /3\.5 tonnes/, /We don't tow/, /part-worn/]) assert.match(t, re);
  assert.doesNotMatch(t, /re-?check|re-?torque|alignment/i);
});

test("what-is: photo exists in every size, is lazy and has dimensions and alt text", () => {
  const m = main(read(`${WHAT}.html`));
  const img = m.match(/<img[\s\S]*?>/)[0];
  assert.match(img, /loading="lazy"/); assert.match(img, /width="1080"/); assert.match(img, /height="810"/); assert.match(img, /alt="[^"]{20,}"/);
  for (const [, u] of m.matchAll(/(\/assets\/img\/[\w-]+\.(?:avif|webp))/g)) assert.ok(fs.existsSync(path.join(SITE, u)), u);
});

test("winter Livingston: valve and road-salt section, linked to the tyre pressure page", () => {
  const html = read(`${WINTER}.html`);
  assert.match(text(html), /Keep the dust caps on all year round/);
  assert.match(text(html), /breakdown cover/);
  assert.match(main(html), /href="\/tyre-pressure-monitoring-system\/"/);
});

test("lost key: approved H3 sits inside Step 1, with hedged wording", () => {
  const html = read(`${LOST}.html`);
  const step1 = html.match(/<article[^>]*sfr-art-1"[\s\S]*?<\/article>/)[0];
  assert.match(step1, /<h3>Where some makes usually keep it<\/h3>/);
  for (const make of ["Mercedes-Benz", "BMW", "Range Rover and Land Rover", "Nissan", "Porsche Taycan"]) assert.ok(step1.includes(`<strong>${make}:</strong>`), make);
  assert.doesNotMatch(step1, /17 ?mm/);
  assert.match(step1, /Models and years vary/);
});

test("sitemap lastmod 2026-12-30 for exactly these three posts", () => {
  const changed = [...read("sitemap.xml").matchAll(/<loc>([^<]*)<\/loc>\s*<lastmod>2026-12-30<\/lastmod>/g)].map((m) => m[1]).sort();
  assert.deepEqual(changed, Object.keys(KEEP).map((s) => `https://sfrmotors.co.uk/${s}/`).sort());
});
