"use strict";
// Fixes from the 1 January 2027 audit: honest article dates, a middle photo size for phones, served towns, one long description.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const SITE = path.join(__dirname, "..", "..", "site");
const pages = fs.readdirSync(SITE).filter((f) => f.endsWith(".html"));
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8");
const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => JSON.parse(m[1]));
const isArticle = (o) => ["Article", "BlogPosting"].includes(o["@type"]);
const articles = pages.filter((f) => jsonLd(read(f)).some(isArticle));
const sitemap = read("sitemap.xml");
const longDate = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

test("every article has a modified date that matches the sitemap and the date readers see", () => {
  assert.ok(articles.length >= 23);
  for (const f of articles) {
    const html = read(f);
    const o = jsonLd(html).find(isArticle);
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)[1];
    const lastmod = sitemap.split("<url>").find((u) => u.includes(`<loc>${canonical}</loc>`)).match(/<lastmod>([^<]+)/)[1];
    assert.match(o.dateModified || "", /^\d{4}-\d\d-\d\d$/, f);
    assert.equal(o.dateModified, lastmod, `${f}: schema date and sitemap date differ`);
    const shown = [...html.matchAll(/<p class="sfr-legal__meta">(Published|Updated) <time datetime="([^"]+)">([^<]+)<\/time><\/p>/g)];
    assert.equal(shown.length, 1, `${f}: one visible date`);
    assert.equal(shown[0][2], lastmod, f);
    assert.equal(shown[0][3], longDate(lastmod), f);
    assert.equal(shown[0][1], o.datePublished === lastmod ? "Published" : "Updated", f);
    if (o.datePublished) assert.ok(o.datePublished <= o.dateModified, f);
  }
});

test("job photos offer an 800 px size between the small and the large file", () => {
  let found = 0;
  for (const f of pages) for (const [, set] of read(f).matchAll(/srcset="([^"]+ 6[04]0w, [^"]+)"/g)) {
    const widths = [...set.matchAll(/ (\d+)w/g)].map((m) => +m[1]);
    if (Math.max(...widths) < 1080) continue;
    found++;
    assert.deepEqual(widths, [widths[0], 800, Math.max(...widths)], `${f}: ${set}`);
    const files = set.split(",").map((x) => path.join(SITE, x.trim().split(" ")[0]));
    const size = files.map((x) => fs.statSync(x).size);
    assert.ok(size[1] < size[2], `${files[1]} is not lighter than the large file`);
  }
  assert.ok(found >= 90, `only ${found} photo sets`);
});

test("the home page lists every town that has its own page", () => {
  const served = jsonLd(read("index.html")).find((o) => o["@type"] === "AutomotiveBusiness").areaServed;
  for (const t of ["Uphall", "East Calder", "Mid Calder", "Winchburgh", "Bathgate", "Airdrie"]) assert.ok(served.includes(t), t);
  assert.equal(new Set(served).size, served.length);
});

test("no meta description is longer than 160 characters", () => {
  for (const f of pages) {
    const d = (read(f).match(/<meta name="description" content="([^"]*)"/) || [])[1];
    if (d) assert.ok(d.replace(/&[a-z#0-9]+;/g, "x").length <= 160, `${f}: ${d.length}`);
  }
});
