// 30 Dec 2026, second batch: eight thin blog posts strengthened with owner-confirmed facts
// (owner's request 29 Dec: finish the weak old posts before the January core update).
//   node --test scripts/tests/blog-refresh-2.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8").replace(/\r\n/g, "\n");
const main = (h) => h.match(/<main[\s\S]*<\/main>/)[0];
const text = (h) => main(h).replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "'").replace(/&ndash;/g, "-").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const words = (h) => text(h).split(" ").length;

// slug: [title, H1, minimum words]
const POSTS = {
  "mobile-tyre-fitting-vs-recovery-whats-best-for-your-situation": ["Mobile Tyre Fitting vs Recovery | SFR Motors", "Mobile Tyre Fitting vs Recovery: What's Best For Your Situation?", 450],
  "what-tools-do-mobile-tyre-fitters-use": ["What Tools Do Mobile Tyre Fitters Use? | SFR Motors Ltd", "What Tools Do Mobile Tyre Fitters Use?", 500],
  "puncture-repairs-whats-actually-being-done-to-your-tyre": ["What Happens During a Puncture Repair? | SFR Motors", "Puncture Repairs: What's Actually Being Done To Your Tyre", 450],
  "tyre-care-and-flat-tyre-help-in-linlithgow": ["Tyre Care And Flat Tyre Help In Linlithgow | SFR Motors Ltd", "Tyre Care And Flat Tyre Help In Linlithgow", 450],
  "how-to-choose-the-best-tyres-for-my-car-expert-buying-guide": ["How To Choose The Right Tyres For Your Car | SFR Motors Ltd", "How To Choose The Right Tyres For Your Car", 700],
  "7-warning-signs-your-tyres-need-immediate-professional-attention": ["7 Warning Signs Your Tyres Need Attention | SFR Motors", "7 Warning Signs Your Tyres Need Immediate Professional Attention", 600],
  "pirelli-silent-tyres-uk": ["Pirelli PNCS Noise-Reduction Technology | SFR Motors", "Pirelli PNCS: What The Noise-Reduction Technology Actually Does", 430],
  "premium-or-budget-which-tyres-keep-you-safer": ["Premium vs Budget Tyres: Safety Guide | SFR Motors", "Premium Or Budget Tyres: How To Compare Them Safely", 550],
};

for (const [slug, [title, h1, min]] of Object.entries(POSTS)) {
  test(`${slug}: title, H1, URL kept; real length; no banned claims; valid ids and links`, () => {
    const h = read(`${slug}.html`);
    assert.ok(h.includes(`<title>${title}</title>`));
    assert.equal((h.match(/<h1\b/g) || []).length, 1);
    assert.ok(h.includes(`>${h1}</h1>`));
    assert.ok(h.includes(`<link rel="canonical" href="https://sfrmotors.co.uk/${slug}/">`));
    assert.ok(words(h) >= min, `${words(h)} words`);
    assert.doesNotMatch(text(h), /£|\bfree\b|cheapest (tyre|price|quote)|(we.re|are) (the )?cheapest|fully insured|years of experience|\bdecades?\b|digital|laser|computeri[sz]ed|wheel straighten|two years old|2 years old|\breviews?\b|\bRAC\b|\bthe AA\b|\bBP\b|re-?torque/i);
    assert.doesNotMatch(text(h), /we (can |also )?(do|offer|check|adjust) (wheel )?alignment/i);
    assert.doesNotMatch(h, /style="/);
    const ids = [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, "duplicate id");
    for (const [, l] of h.matchAll(/aria-labelledby="([^"]+)"/g)) assert.ok(ids.includes(l), l);
    assert.match(read("sitemap.xml"), new RegExp(`<loc>https://sfrmotors.co.uk/${slug}/</loc>\\s*<lastmod>2026-12-30</lastmod>`));
  });
}

test("repair rules are the owner's confirmed limits", () => {
  const t = text(read("puncture-repairs-whats-actually-being-done-to-your-tyre.html"));
  for (const re of [/from the inside only/, /We never plug a tyre from the outside/, /3 to 4 mm/, /already been repaired/, /1\.6 mm/, /more than 5 years old, which is our own safety rule and not a law/, /run-flat tyres/, /van tyres/]) assert.match(t, re);
});

test("foam-lined policy is ours and not attributed to a maker", () => {
  const t = text(read("pirelli-silent-tyres-uk.html"));
  assert.match(t, /We don't repair foam-lined tyres\. We replace them\. That's our own policy/);
  assert.doesNotMatch(t, /Pirelli (says|recommends|advises)[^.]*(repair|puncture)/i);
});

test("real jobs: town and size match the owner's facts", () => {
  const lin = text(read("tyre-care-and-flat-tyre-help-in-linlithgow.html"));
  for (const re of [/265\/65 R19/, /255\/65 R19/, /35 minutes/, /leaf spring on the same side as the flat was broken/]) assert.match(lin, re);
  assert.match(text(read("premium-or-budget-which-tyres-keep-you-safer.html")), /In Blackburn[^.]*215\/45 R17/);
});

test("photos exist in every size, are lazy, with dimensions and alt text", () => {
  for (const slug of ["puncture-repairs-whats-actually-being-done-to-your-tyre", "tyre-care-and-flat-tyre-help-in-linlithgow", "7-warning-signs-your-tyres-need-immediate-professional-attention"]) {
    const m = main(read(`${slug}.html`));
    const img = m.match(/<img[\s\S]*?>/)[0];
    for (const re of [/loading="lazy"/, /width="\d+"/, /height="\d+"/, /alt="[^"]{20,}"/]) assert.match(img, re, slug);
    for (const [, u] of m.matchAll(/(\/assets\/img\/[\w-]+\.(?:avif|webp))/g)) assert.ok(fs.existsSync(path.join(SITE, u)), u);
  }
});

test("no page contradicts our stricter repair limits", () => {
  for (const f of ["puncture-repair-at-home-edinburgh.html", "mobile-tyre-repair-edinburgh-west-lothian.html"])
    assert.match(text(read(f)).replace(/&nbsp;/g, " "), /[Oo]ur own limits? (is|are) stricter.*3 to 4 mm/, f);
  const edin = text(read("puncture-repair-at-home-edinburgh.html"));
  assert.match(edin, /never a tyre that has been repaired before/);
  assert.doesNotMatch(edin, /tell you on the spot what applies/);
  // FAQ schema must match the visible answer
  assert.equal(read("mobile-tyre-repair-edinburgh-west-lothian.html").split("Our own limit is stricter: holes up to about 3 to 4 mm.").length - 1, 2);
});
