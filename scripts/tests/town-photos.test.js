// Nineteen town pages (Edinburgh waits until 7 Jan 2027, PPC): one real, owner-confirmed job photo each (owner facts 15, 16 and 29 Dec 2026; the last seven named on 29 Dec, evening).
//   node --test scripts/tests/town-photos.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const SITE = path.join(ROOT, "site");
const IMG = path.join(SITE, "assets", "img");
const PAGES = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "town-photos.json"), "utf8"));
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8").replace(/\r\n/g, "\n");
const section = (html) => {
  const i = html.indexOf('<section class="sfr-guide" aria-labelledby="sfr-loc-jobs-heading">');
  assert.ok(i > 0, "job section");
  return html.slice(i, html.indexOf("</section>", i));
};

test("all nineteen towns are covered and every text is different", () => {
  const v = Object.values(PAGES);
  assert.equal(v.length, 19);
  for (const k of ["photo", "title", "h3", "alt", "text"]) assert.equal(new Set(v.map((x) => x[k])).size, 19, k);
});

for (const [page, d] of Object.entries(PAGES)) {
  test(`${page}: job section matches the data, below the hero and above the services`, () => {
    const html = read(`${page}.html`);
    const s = section(html);
    for (const k of ["title", "h3", "alt", "text"]) assert.ok(s.includes(d[k]), k);
    assert.ok(html.indexOf("sfr-page-hero") < html.indexOf(s));
    assert.ok(html.indexOf(s) < html.indexOf('aria-labelledby="sfr-loc-services-heading"'));
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    const town = page.replace(/^mobile-tyre-fitting-/, "").split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ").replace("Boness", "Bo&rsquo;ness");
    assert.ok(d.alt.includes(town) && (d.title + d.text).includes(town), "town named");
  });

  test(`${page}: photo is lazy, sized, light, without EXIF and on this page only`, () => {
    const s = section(read(`${page}.html`));
    assert.match(s, new RegExp(`loading="lazy"[\\s\\S]*width="${d.size[0]}"[\\s\\S]*height="${d.size[1]}"`));
    const files = fs.readdirSync(IMG).filter((f) => f.startsWith(`job-${d.photo}-`));
    // small and large, plus an 800 px size when the large one is 1080 px or wider; each as AVIF and WebP
    assert.equal(files.length, files.some((f) => +f.match(/-(\d+)\.\w+$/)[1] >= 1080) ? 6 : 4);
    for (const f of files) {
      const b = fs.readFileSync(path.join(IMG, f));
      assert.ok(b.length < 210 * 1024, `${f} ${b.length}`);
      assert.equal(b.indexOf(Buffer.from(f.endsWith(".webp") ? "EXIF" : "Exif")), -1, f);
      assert.ok(s.includes(f), f);
    }
    const users = fs.readdirSync(SITE).filter((f) => f.endsWith(".html") && read(f).includes(`job-${d.photo}-`));
    assert.deepEqual(users, [`${page}.html`]);
  });

  test(`${page}: no price, freebie, rating, brand or unconfirmed claim`, () => {
    assert.doesNotMatch(d.title + d.h3 + d.alt + d.text, /£|\bfree\b|\bstars?\b|insured|years of|next ?day|specialist|\bRAC\b|\bAA\b|\bBP\b|Kustone|cheapest|guarantee|run-?flat|\d+ minutes/i);
  });
}

// Limits of what the owner told us.
test("unknown details stay unsaid", () => {
  const t = (p) => PAGES[p].text;
  assert.doesNotMatch(t("mobile-tyre-fitting-harthill"), /fitted|changed|replaced|puncture/i);
  assert.doesNotMatch(t("mobile-tyre-fitting-west-lothian"), /fitted|changed|replaced|puncture/i);
  assert.doesNotMatch(t("mobile-tyre-fitting-armadale") + t("mobile-tyre-fitting-west-calder"), /we fitted|we replaced/i);
  // Winchburgh, Whitburn and Linlithgow: he said a tyre was fitted, not that it was new.
  for (const p of ["winchburgh", "whitburn", "linlithgow"]) assert.doesNotMatch(Object.values(PAGES[`mobile-tyre-fitting-${p}`]).join(" "), /new tyre/i, p);
  assert.match(t("mobile-tyre-fitting-wishaw"), /removed the nut/);
  assert.match(t("mobile-tyre-fitting-kirkliston"), /never repair a damaged van tyre/);
});

// The Addiewell and Airdrie scenes used to be on the Linlithgow and Livingston pages (R3, 3 Dec 2026). One scene must not stand for two towns.
test("Linlithgow and Livingston no longer show the Addiewell and Airdrie jobs", () => {
  for (const f of fs.readdirSync(SITE).filter((x) => x.endsWith(".html"))) assert.doesNotMatch(read(f), /job-(roadside-verge-wheel-change|silver-suv-wheel-off-street)-/, f);
});
