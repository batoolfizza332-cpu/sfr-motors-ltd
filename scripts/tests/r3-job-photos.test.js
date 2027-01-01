// R3 (strengthening plan, 3 Dec 2026): one real job photo (from the owner's GBP photos) on 10 money pages.
// Rules (owner/testing 2 Dec): plates, faces and house numbers blurred; no EXIF/GPS; alt text names no town and no brand;
// lazy-loaded below the fold with width/height set; photo sits just above the FAQ (first screens untouched).
//   node --test scripts/tests/r3-job-photos.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const PAGES = {
  "index": "job-blue-mini-driveway-wheel-off",
  "mobile-tyre-fitting": "job-blue-suv-driveway-wheel-off",
  "emergency-mobile-tyre-fitting": "job-orange-suv-night-wheel-off",
  "mobile-tyre-repair": "job-red-mercedes-flat-tyre-driveway",
  "mobile-locking-wheel-nut-removal": "job-silver-mercedes-wheel-removed",
  "mobile-tyre-fitting-bathgate": "job-red-hatchback-wheel-off",
  "mobile-tyre-fitting-livingston": "job-red-suv-wheel-off-garages",
  "mobile-tyre-fitting-edinburgh": "job-blue-van-tenement-street",
  "mobile-tyre-fitting-linlithgow": "job-blue-hatchback-retail-park-roadside",
  "mobile-tyre-fitting-whitburn": "job-night-callout-van-wheel",
};
const TOWNS = /Bathgate|Livingston|Edinburgh|Linlithgow|Whitburn|West Lothian|Falkirk|Broxburn|Armadale/i;
const BRANDS = /\bBP\b|Mercedes|Porsche|Honda|Dacia|Nissan|Volkswagen|\bVW\b|Mini Cooper/i;

for (const [page, name] of Object.entries(PAGES)) {
  test(`${page}: ${name} placed above the FAQ, lazy, sized, honest alt`, () => {
    const html = fs.readFileSync(path.join(SITE, `${page}.html`), "utf8");
    const i = html.indexOf(`/assets/img/${name}-`);
    assert.ok(i > 0, "photo missing");
    assert.ok(i < html.indexOf('<section class="sfr-faq"'), "photo must sit before the FAQ");
    assert.ok(i > html.indexOf("</section>"), "photo must be below the hero");
    const img = html.slice(html.indexOf("<img", i), html.indexOf("/>", html.indexOf("<img", i)));
    assert.match(img, /loading="lazy"/);
    assert.match(img, /width="\d+"/);
    assert.match(img, /height="\d+"/);
    const alt = (img.match(/alt="([^"]+)"/) || [])[1] || "";
    assert.ok(alt.length > 30, "descriptive alt");
    assert.doesNotMatch(alt, TOWNS, "alt must not name a town");
    assert.doesNotMatch(alt, BRANDS, "alt must not name a car or forecourt brand");
    assert.doesNotMatch(alt, /fully equipped|specialist|regularly/i);
  });
}

test("every R3 image file exists, is light, and carries no EXIF/GPS", () => {
  for (const name of Object.values(PAGES)) {
    const files = fs.readdirSync(path.join(SITE, "assets", "img")).filter((f) => f.startsWith(name + "-"));
    // 760 px photos already have a middle size; the others have small, 800 px and large
    const sizes = files.some((f) => f.includes("-760.")) ? 2 : 3;
    assert.equal(files.length, sizes * 2, `${name}: ${sizes} sizes x AVIF/WebP`);
    for (const f of files) {
      const buf = fs.readFileSync(path.join(SITE, "assets", "img", f));
      assert.ok(buf.length < 200 * 1024, `${f} is ${buf.length} bytes`);
      // WebP keeps metadata in an "EXIF" RIFF chunk; AVIF in an "Exif" item. Neither may be present.
      const tag = f.endsWith(".webp") ? "EXIF" : "Exif";
      assert.equal(buf.indexOf(Buffer.from(tag)), -1, `${f} contains EXIF metadata`);
    }
  }
});
