// January 2027: the main service pages and Edinburgh answer real customer questions from the owner's own work.
//   node --test scripts/tests/main-pages-jan.test.js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8").replace(/\r\n/g, "\n");
const plain = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, " ").replace(/<\/?(a|strong|em)\b[^>]*>/g, "").replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "'").replace(/&ldquo;|&rdquo;/g, '"').replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
const sec = (f) => (read(f).match(/<section class="sfr-guide" aria-labelledby="sfr-real-heading">[\s\S]*?<\/section>/) || [""])[0];

const PAGES = {
  "mobile-tyre-fitting.html": [/A clear photo of the numbers on the side of the tyre/, /fitted and balanced where your car is parked/, /tyres you have bought yourself/, /front tyre with age cracks/],
  "mobile-tyre-replacement.html": [/AO is Audi, MO is Mercedes/, /recommend the tyre your car maker approves first/, /write on the job sheet that it was your choice/, /don't sell or fit part-worn tyres/],
  "emergency-mobile-tyre-fitting.html": [/Leave the car where it is, as long as it's safe there/, /pull into a service area/, /emergency area or the hard shoulder/, /wheels turned to the left/, /get behind the safety barrier/, /Don't go back to the car, and don't try to change the wheel/, /Call 999 straight away and ask for the police/, /can mean an MOT fail/, /about 35 minutes to lower/, /cracked alloy wheel needs replacing/],
  "van-tyre-replacement.html": [/The C means it is a commercial tyre/, /up to 3\.5 tonnes/, /We don't repair van tyres/, /Whitburn/, /Only if the load index is high enough/],
  "caravan-trailer-tyre-fitting.html": [/1\.6 mm/, /last four digits/, /over 5 years old/],
  "mobile-tyre-fitting-edinburgh.html": [/house near the city/, /amber lights and safety cones/, /trams/],
};
for (const [f, facts] of Object.entries(PAGES)) {
  test(`${f}: one real-jobs section before the FAQ, confirmed facts only`, () => {
    const h = read(f), s = sec(f), t = plain(s);
    assert.ok(s, "section missing");
    assert.ok(h.indexOf('id="sfr-real-heading"') < h.indexOf('class="sfr-faq"'), "must sit before the FAQ");
    for (const re of facts) assert.match(t, re);
    assert.ok(t.split(" ").length >= 150, `${t.split(" ").length} words`);
    assert.doesNotMatch(t, /£|\bfree\b|cheapest|fully insured|decades of|digital|laser|computeri[sz]ed|guarantee|\bRAC\b|\bthe AA\b|Green Flag|next[- ]day|always carry|less than two years|alignment service|\bBP\b|reviews?\b/i);
    assert.doesNotMatch(s, /style="/);
    const ids = [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, "duplicate id");
    assert.equal((h.match(/<h1\b/g) || []).length, 1);
    const url = h.match(/rel="canonical" href="([^"]+)"/)[1];
    assert.match(read("sitemap.xml"), new RegExp(`<loc>${url.replace(/[.?]/g, "\\$&")}</loc>\\s*<lastmod>2027-01-01</lastmod>`));
  });
}

test("the six sections do not repeat each other", () => {
  const sh = Object.keys(PAGES).map((f) => { const w = plain(sec(f)).toLowerCase().match(/[a-z0-9']+/g) || []; return new Set(w.map((_, i) => w.slice(i, i + 6).join(" "))); });
  for (let i = 0; i < sh.length; i++) for (let j = i + 1; j < sh.length; j++) {
    const n = [...sh[i]].filter((x) => sh[j].has(x)).length;
    assert.ok(n <= 8, `${Object.keys(PAGES)[i]} / ${Object.keys(PAGES)[j]} share ${n}`);
  }
});

test("van FAQ answers the question that is asked, on the page and in the schema", () => {
  const h = read("van-tyre-replacement.html");
  assert.doesNotMatch(h, /Both\. Whether it's one van/);
  assert.equal(h.split("Yes. Whether it's one van or several").length - 1, 2);
});

test("the Edinburgh photo makes no claim beyond the owner's words", () => {
  const s = sec("mobile-tyre-fitting-edinburgh.html");
  assert.match(s, /job-edinburgh-bmw-new-tyre-1200\.webp/);
  assert.match(s, /width="1200"\s*\n\s*height="900"/);
  assert.doesNotMatch(plain(s), /house in Edinburgh|meets? .*LEZ|inside the LEZ/i);
});
