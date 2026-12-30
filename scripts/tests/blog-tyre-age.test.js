// New article: how to read the DOT date code (Master SEO draft 16 Dec, amended 28 Dec 2026; Testing approved the text).
//   node --test scripts/tests/blog-tyre-age.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const SLUG = "how-old-are-my-tyres-dot-code";
const DATE = "2027-01-01"; // release day
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8").replace(/\r\n/g, "\n");
const page = () => read(`${SLUG}.html`);
const main = (h) => h.match(/<main[\s\S]*<\/main>/)[0];
const text = (h) => main(h).replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

test("title, H1, canonical and dates", () => {
  const h = page();
  assert.ok(h.includes("<title>How Old Are My Tyres? Reading the DOT Code | SFR Motors</title>"));
  assert.equal((h.match(/<h1\b/g) || []).length, 1);
  assert.ok(h.includes(`<link rel="canonical" href="https://sfrmotors.co.uk/${SLUG}/">`));
  const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  assert.deepEqual(ld.map((x) => x["@type"]), ["BreadcrumbList", "BlogPosting"]);
  assert.equal(ld[1].datePublished, DATE);
  assert.ok(h.includes(`>${ld[1].headline.replace("'", "&rsquo;")}</h1>`));
  for (const u of [SLUG, "blog", "tyre-lifespan"])
    assert.match(read("sitemap.xml"), new RegExp(`<loc>https://sfrmotors.co.uk/${u}/</loc>\\s*<lastmod>${DATE}</lastmod>`), u);
});

test("the date code example and the picture label agree", () => {
  const t = text(page());
  assert.match(t, /4718 means the tyre was made in week 47 of 2018/);
  assert.match(page(), /3825[^"]*week 38 of 2025/);
});

test("the ten-year rule is stated for the right vehicles, with DVSA as the source", () => {
  const t = text(page());
  assert.match(t, /no legal maximum age for car tyres/);
  assert.match(t, /front wheels of lorries, buses and coaches, and to single wheels on minibuses/);
  assert.ok(page().includes('href="https://movingon.blog.gov.uk/2020/12/09/ban-on-tyres-over-10-years-old-for-heavy-vehicles-and-some-minibuses/"'));
  assert.doesNotMatch(page(), /older-tyre-ban-in-bid/); // that page is only the 2019 consultation
});

test("our own rules are marked as ours and nothing withdrawn or banned is claimed", () => {
  const t = text(page());
  assert.match(t, /our own rules, not legal requirements/);
  assert.match(t, /We don't repair tyres over 5 years old/);
  assert.match(t, /We don't sell or fit part-worn tyres/);
  assert.doesNotMatch(t, /£|\bfree\b|2 years|two years|exchange|600|supplier|fully insured|decades|digital|laser|computeri[sz]ed|\breviews?\b|\bRAC\b|\bAA\b|\bBP\b|next[- ]day|guarantee/i);
  for (const town of ["Livingston", "Falkirk", "Linlithgow", "Broxburn"]) assert.ok(!t.includes(town), town); // the job's town is not confirmed
  assert.doesNotMatch(page(), /style="/);
});

test("photos: every size exists, light, no EXIF, lazy, with dimensions and alt text", () => {
  const m = main(page());
  const imgs = m.match(/<img[\s\S]*?>/g);
  assert.equal(imgs.length, 2);
  for (const i of imgs) for (const re of [/loading="lazy"/, /width="\d+"/, /height="\d+"/, /alt="[^"]{30,}"/]) assert.match(i, re);
  for (const [, u] of m.matchAll(/(\/assets\/img\/[\w-]+\.(?:avif|webp))/g)) {
    const b = fs.readFileSync(path.join(SITE, u));
    assert.ok(b.length < 160 * 1024, u);
    assert.ok(!b.includes("Exif"), u);
  }
});

test("the blog page lists the article, counts its guides correctly, and tyre-lifespan links to it", () => {
  const b = read("blog.html");
  assert.ok(b.includes(`href="/${SLUG}/"`));
  const cards = (b.match(/class="sfr-services__card"/g) || []).length;
  assert.equal(cards, 25);
  assert.match(b, />Twenty-Five Guides, So Far</);
  assert.ok(main(read("tyre-lifespan.html")).includes(`href="/${SLUG}/"`));
});
