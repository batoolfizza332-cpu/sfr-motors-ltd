// Livingston + Bathgate: real, owner-confirmed jobs (owner facts 15-16 and 27 Dec 2026) replace the generic service cards, the "why" cards
// and the example situations. Title, H1, hero and tracking stay as they were (PPC conditions, 27 Dec 2026).
//   node --test scripts/tests/town-real-jobs.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const IMG = path.join(SITE, "assets", "img");
const strip = (s) => s.replace(/<[^>]+>/g, "").replace(/&ndash;/g, "–").replace(/&mdash;/g, "—").replace(/&rsquo;/g, "’").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const PAGES = {
  livingston: {
    h1: "Mobile Tyre Fitting Livingston",
    photos: ["job-livingston-toyota-chr-new-tyre", "job-livingston-mg-new-tyre", "job-livingston-broken-valve-stem"],
    phrases: ["a petrol station in Deer Park", "We never repair a damaged sidewall", "We have fitted a run-flat tyre for a driver in Livingston", "live location"],
    gone: ["Do you cover Pumpherston?", "commuter breakdowns", "A Flat On A Distributor Road"],
  },
  bathgate: {
    h1: "Mobile Tyre Fitting Bathgate",
    photos: ["job-bathgate-audi-new-tyres", "job-bathgate-tesla-roadside", "job-bathgate-renault-clio-spare-wheel", "job-bathgate-tyre-size-sidewall"],
    phrases: ["Four New Tyres On An Audi, At Home", "he bought it from us", "fitted the spare wheel at the roadside", "part-worn tyres"],
    gone: ["Do you cover areas near Bathgate too?", "Worn Tyres Found At An MOT"],
  },
};
const LINKS = ["/mobile-tyre-fitting/", "/mobile-tyre-replacement.html", "/mobile-tyre-repair/", "/mobile-locking-wheel-nut-removal/",
  "/emergency-mobile-tyre-fitting/", "/van-tyre-replacement-services/", "/trade-fleet-tyre-services/",
  "/mobile-trailer-and-caravan-tyre-fitting/", "/tyre-pressure-monitoring-system/"];

for (const [town, p] of Object.entries(PAGES)) {
  const html = fs.readFileSync(path.join(SITE, `mobile-tyre-fitting-${town}.html`), "utf8");
  const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));

  test(`${town}: hero unchanged, one H1, both hero buttons and the 40-60 minutes line`, () => {
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.ok(main.includes(`id="sfr-loc-h1">${p.h1}</h1>`));
    const hero = main.slice(main.indexOf("sfr-page-hero"), main.indexOf("</section>"));
    assert.match(hero, /href="https:\/\/wa\.me\/447448427154/);
    assert.match(hero, /href="tel:\+441312020289"/);
    assert.match(hero, /usually with you in 40&ndash;60 minutes/);
  });

  test(`${town}: generic cards are gone and the real jobs are there`, () => {
    assert.doesNotMatch(main, /sfr-services__card|sfr-why__card/);
    for (const t of p.phrases) assert.ok(main.replace(/\s+/g, " ").includes(t), t);
    for (const t of p.gone) assert.ok(!html.includes(t), t);
  });

  test(`${town}: all nine services stay linked from one services section`, () => {
    const i = main.indexOf('aria-labelledby="sfr-loc-services-heading"');
    const s = main.slice(i, main.indexOf("</section>", i));
    for (const l of LINKS) assert.ok(s.includes(`href="${l}"`), l);
  });

  test(`${town}: FAQ schema equals the visible FAQ`, () => {
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((x) => x["@type"] === "FAQPage");
    const q = [...main.matchAll(/class="sfr-faq__q">([\s\S]*?)<\/span>/g)].map((m) => strip(m[1]));
    const a = [...main.matchAll(/class="sfr-faq__panel-inner">([\s\S]*?)<\/div>/g)].map((m) => strip(m[1]));
    assert.deepEqual(ld.mainEntity.map((x) => x.name), q);
    assert.deepEqual(ld.mainEntity.map((x) => x.acceptedAnswer.text.replace(/\s+/g, " ")), a);
  });

  test(`${town}: no prices, freebies, ratings, counts or unapproved claims`, () => {
    assert.doesNotMatch(strip(main), /£|\bfree of charge\b|\bno charge\b|\b\d(\.\d)?( ?star|\/5\b)|fully insured|years of experience|next ?day|specialist|\bRAC\b|\bAA\b|\bBP\b/i);
  });

  test(`${town}: photos are lazy, sized, light, without EXIF, and used on this page only`, () => {
    for (const n of p.photos) {
      const i = main.indexOf(`/assets/img/${n}-`);
      assert.ok(i > main.indexOf("</section>"), `${n} below the hero`);
      const img = main.slice(main.indexOf("<img", i), main.indexOf("/>", main.indexOf("<img", i)));
      assert.match(img, /loading="lazy"/);
      assert.match(img, /width="\d+"[\s\S]*height="\d+"/);
      assert.match(img, /alt="[^"]{30,}"/);
      const files = fs.readdirSync(IMG).filter((f) => f.startsWith(n + "-"));
      // small and large, plus an 800 px size when the large one is 1080 px or wider; each as AVIF and WebP
      assert.equal(files.length, files.some((f) => +f.match(/-(\d+)\.\w+$/)[1] >= 1080) ? 6 : 4, n);
      for (const f of files) {
        const b = fs.readFileSync(path.join(IMG, f));
        assert.ok(b.length < 200 * 1024, `${f} ${b.length}`);
        assert.equal(b.indexOf(Buffer.from(f.endsWith(".webp") ? "EXIF" : "Exif")), -1, f);
      }
      const users = fs.readdirSync(SITE).filter((f) => f.endsWith(".html") && fs.readFileSync(path.join(SITE, f), "utf8").includes(n + "-"));
      assert.deepEqual(users, [`mobile-tyre-fitting-${town}.html`]);
    }
  });
}

test("bathgate: new-tyre and services section comes right after the van story, before the size guide and the map", () => {
  const html = fs.readFileSync(path.join(SITE, "mobile-tyre-fitting-bathgate.html"), "utf8");
  const at = ["sfr-loc-jobs-heading", "sfr-loc-van-heading", "sfr-loc-services-heading", "sfr-loc-size-heading", "sfr-map-heading"].map((x) => html.indexOf(`aria-labelledby="${x}"`));
  assert.ok(at[0] > 0);
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
});

// Owner, 28 Dec 2026: take the tyre-age claim off the page; he does not remember whether the Audi was electric.
test("bathgate: no tyre-age claim and no unconfirmed 'electric' Audi", () => {
  const html = fs.readFileSync(path.join(SITE, "mobile-tyre-fitting-bathgate.html"), "utf8");
  assert.doesNotMatch(html, /two years|electric/i);
});
