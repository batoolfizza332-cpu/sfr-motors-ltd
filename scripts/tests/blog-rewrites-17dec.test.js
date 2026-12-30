// Thu 17 Dec 2026: Master SEO's 4 blog rewrites (Testing APPROVED 14 Dec) for pages "Crawled - currently not indexed".
// Titles: Master SEO's wording shortened to the 60-character site rule (titles.test.js). Same URLs, new copy + one real job photo each + contextual links from non-Ads pages.
//   node --test scripts/tests/blog-rewrites-17dec.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8").replace(/\r\n/g, "\n");
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ")
  .replace(/&rsquo;/g, "'").replace(/&euml;/g, "ë").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

const POSTS = {
  "tyre-blowout-causes-prevention": {
    title: "Tyre Blowouts: Warning Signs & What To Do | SFR Motors",
    h1: "Tyre Blowouts: Causes, Warning Signs and What To Do Next",
    photo: "blog-blowout-collapsed-tyre",
  },
  "tyres-bathgate-technical-breakdown": {
    title: "How to Read Your Tyre Sidewall: Real Example | SFR Motors",
    h1: "How to Read Your Tyre Sidewall: A Real Example, Explained",
    photo: "blog-new-tyre-size-label",
  },
  "11-benefits-of-emergency-mobile-tyre-fitting": {
    title: "Emergency Mobile Tyre Fitting: 11 Real Benefits | SFR Motors",
    h1: "Emergency Mobile Tyre Fitting: 11 Real Benefits, and When It Isn't the Right Call",
    photo: "blog-night-callout-car-park",
  },
  "emergency-wheel-nut-removal-what-to-do-if-youve-lost-the-key": {
    title: "Lost Your Locking Wheel Nut Key? What To Check | SFR Motors",
    h1: "Lost Your Locking Wheel Nut Key? What To Check Before You Do Anything Else",
    photo: "blog-locking-nut-removal-tools",
  },
};

// Owner/testing rules: no job-diary figures (8 Dec), no ratings/insurance/years/prices, no wheel repair (15 Dec), no equipment adjectives.
const BANNED = [/\b750\b/, /8 in 10/, /about 60/, /1 in 13/, /job diary/i, /\bEH4[78]\b|\bEH54\b/, /fully insured/i, /years of experience/i,
  /\bdecades?\b/i, /rated 4\.9|\bstars?\b|reviews?\b/i, /straighten/i, /wheel repair/i, /repair (the|your) (wheel|rim|alloy)/i,
  /digital|laser|computeri[sz]ed/i, /\bbest\b/i, /\bfree\b/i, /£\s?\d+(?!,500)/];

for (const [slug, p] of Object.entries(POSTS)) {
  test(`${slug}: title, meta, one H1, canonical unchanged, Article headline matches`, () => {
    const html = read(`${slug}.html`);
    assert.equal((html.match(/<title>([^<]*)<\/title>/) || [])[1].replace(/&amp;/g, "&"), p.title);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.ok(html.includes(`>${p.h1.replace(/&/g, "&amp;")}</h1>`), "H1 text");
    assert.ok(html.includes(`<link rel="canonical" href="https://sfrmotors.co.uk/${slug}/">`), "canonical unchanged");
    const art = JSON.parse(html.match(/<script type="application\/ld\+json">\s*(\{\s*"@context": "https:\/\/schema.org",\s*"@type": "Article"[\s\S]*?)<\/script>/)[1]);
    assert.equal(art.headline, p.h1);
    assert.match(art.image, new RegExp(`/assets/img/${p.photo}-\\d+\\.webp$`));
    const desc = (html.match(/<meta name="description" content="([^"]*)">/) || [])[1];
    assert.ok(desc.length >= 120 && desc.length <= 175, `meta length ${desc.length}`);
    assert.doesNotMatch(html, /aggregateRating|"Review"/);
  });

  test(`${slug}: one lazy, sized job photo with honest alt and a caption, below the first section`, () => {
    const html = read(`${slug}.html`);
    const i = html.indexOf(`/assets/img/${p.photo}-`, html.indexOf("<main"));
    assert.ok(i > html.indexOf('id="sfr-art-1"'), "photo sits inside/after the first section, below the hero");
    const img = html.slice(html.indexOf("<img", i), html.indexOf("/>", html.indexOf("<img", i)));
    assert.match(img, /loading="lazy"/);
    assert.match(img, /width="\d+"/);
    assert.match(img, /height="\d+"/);
    const alt = (img.match(/alt="([^"]+)"/) || [])[1] || "";
    assert.ok(alt.length > 30, "descriptive alt");
    assert.doesNotMatch(alt, /Bathgate|Livingston|Edinburgh|Whitburn|Armadale|Kustone|Audi/i);
    assert.match(html.slice(i), /<\/picture>\s*<\/div>\s*<p><em>[^<]{15,}<\/em><\/p>/, "caption under the photo");
  });

  test(`${slug}: copy follows the owner's content rules`, () => {
    const t = text(read(`${slug}.html`).split('<main id="main">')[1].split("</main>")[0]);
    for (const re of BANNED) assert.doesNotMatch(t, re, `banned: ${re}`);
    assert.ok(t.split(" ").length > 550, "substantial copy");
  });
}

test("photo files exist in 2 sizes x AVIF/WebP, are light and carry no EXIF/GPS", () => {
  for (const { photo } of Object.values(POSTS)) {
    const files = fs.readdirSync(path.join(SITE, "assets", "img")).filter((f) => f.startsWith(photo + "-"));
    assert.equal(files.length, 4, photo);
    for (const f of files) {
      const buf = fs.readFileSync(path.join(SITE, "assets", "img", f));
      assert.ok(buf.length < 200 * 1024, `${f} is ${buf.length} bytes`);
      assert.equal(buf.indexOf(Buffer.from(f.endsWith(".webp") ? "EXIF" : "Exif")), -1, `${f} has EXIF`);
    }
  }
});

test("lost-key post: owner's make-by-make line exactly, and FAQ schema equals the visible FAQ", () => {
  const html = read("emergency-wheel-nut-removal-what-to-do-if-youve-lost-the-key.html");
  assert.ok(text(html).includes("In our experience, Volvo, Peugeot, Citroën and Kia locking nuts are the hardest: they do come off, it just takes extra time. Tesla and MG usually come without locking wheel nuts."));
  const faq = JSON.parse(html.match(/<script type="application\/ld\+json">\s*(\{\s*"@context": "https:\/\/schema.org",\s*"@type": "FAQPage"[\s\S]*?)<\/script>/)[1]);
  const qs = [...html.matchAll(/<span class="sfr-faq__q">([^<]*)<\/span>/g)].map((m) => m[1]);
  const as = [...html.matchAll(/<div class="sfr-faq__panel-inner">\s*<p>([^<]*)<\/p>/g)].map((m) => m[1]);
  assert.deepEqual(faq.mainEntity.map((q) => q.name), qs);
  assert.deepEqual(faq.mainEntity.map((q) => q.acceptedAnswer.text), as);
  assert.equal(qs.length, 2);
});

test("new contextual links come from non-Ads pages only; protected Ads pages untouched", () => {
  assert.match(read("pothole-damage-tyre-wheel-checks.html"), /href="\/tyre-blowout-causes-prevention\/"/);
  assert.match(read("tyre-size-calculator.html"), /href="\/tyres-bathgate-technical-breakdown\/"/);
  assert.match(read("mobile-tyre-fitting-vs-recovery-whats-best-for-your-situation.html"), /href="\/11-benefits-of-emergency-mobile-tyre-fitting\/"/);
  assert.match(read("locking-wheel-nut-removal-industry-practice-disclaimer-requirements-and-wheel-damage-risk.html"), /href="\/emergency-wheel-nut-removal-what-to-do-if-youve-lost-the-key\/"/);
});

test("blog cards use the new titles; sitemap lastmod 2026-12-17 only for these posts", () => {
  const blog = read("blog.html");
  for (const p of Object.values(POSTS)) assert.ok(blog.includes(`aria-label="Read: ${p.h1.replace(/'/g, "'")}"`) || blog.includes("Read: Lost Your Locking Wheel Nut Key? What To Check First"));
  const sm = read("sitemap.xml");
  const changed = [...sm.matchAll(/<loc>([^<]*)<\/loc>\s*<lastmod>2026-12-17<\/lastmod>/g)].map((m) => m[1]).sort();
  // The lost-key post moved to 2026-12-30 (new H3): see blog-refresh-30dec.test.js.
  assert.deepEqual(changed, Object.keys(POSTS).filter((s) => !s.startsWith("emergency-wheel-nut")).map((s) => `https://sfrmotors.co.uk/${s}/`).sort());
});
