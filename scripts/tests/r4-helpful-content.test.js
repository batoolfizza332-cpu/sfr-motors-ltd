// R4 (strengthening plan, 3 Dec 2026): owner-confirmed helpful content on existing service pages.
// Horse trailers (SEO request 13 Nov; owner facts; testing wording "usually the same day"; towed trailers only, no lorry
// horseboxes/HGV) on the caravan/trailer page, and run flat / EV / 4x4 (owner confirmed 12 Nov: cars and vans, no HGV)
// on the new-tyre page. Each new FAQ answer is identical in the visible FAQ and the FAQPage JSON-LD.
//   node --test scripts/tests/r4-helpful-content.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const read = (p) => fs.readFileSync(path.join(SITE, p), "utf8");
const text = (s) => s.replace(/<[^>]+>/g, " ").replace(/&rsquo;/g, "’").replace(/&mdash;/g, "—").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const faq = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])).find((j) => j["@type"] === "FAQPage").mainEntity;

function sameFaq(html, q) {
  const item = faq(html).find((x) => x.name === q);
  assert.ok(item, `JSON-LD has "${q}"`);
  const at = html.indexOf('<span class="sfr-faq__q">' + q + "</span>");
  assert.ok(at > 0, `visible FAQ has "${q}"`);
  const p0 = html.indexOf("<p>", at) + 3;
  const vis = [null, html.slice(p0, html.indexOf("</p>", p0))];
  assert.equal(vis[1].trim(), item.acceptedAnswer.text);
  return item.acceptedAnswer.text;
}

test("caravan page: horse trailer section with the approved facts and a real, sized, lazy photo", () => {
  const html = read("caravan-trailer-tyre-fitting.html");
  const sec = html.match(/<section class="sfr-about" aria-labelledby="sfr-ctf-horse-heading">[\s\S]*?<\/section>/)[0];
  assert.match(sec, /<h2 class="sfr-about__title" id="sfr-ctf-horse-heading">Horse Trailer Tyres, Fitted Where It&rsquo;s Parked<\/h2>/);
  assert.match(text(sec), /towed horse trailers at your yard, field, home or the roadside, usually the same day/);
  assert.match(text(sec), /We don’t work on lorry horseboxes or HGVs/);
  assert.match(text(sec), /Where needed, the trailer is unhitched first, and the tyres are changed on site/);
  assert.match(sec, /job-horse-trailer-yard-tyre-change-1080\.webp"[\s\S]*?loading="lazy"[\s\S]*?width="1080"[\s\S]*?height="1440"/);
  assert.doesNotMatch(text(sec), /often the same day|7\.5|£|part[- ]worn|alignment|specialist/i);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
});

test("caravan page: horse trailer FAQ matches JSON-LD; no 'regularly' or 'specialist' left", () => {
  const html = read("caravan-trailer-tyre-fitting.html");
  assert.match(sameFaq(html, "Do you replace horse trailer tyres?"), /usually the same day\. Tell us your tyre size when you call\. We don't work on lorry horseboxes or HGVs\.$/);
  assert.doesNotMatch(text(html.match(/<main[\s\S]*?<\/main>/)[0]), /regularly|specialist/i);
  assert.doesNotMatch(faq(html).map((x) => x.name + x.acceptedAnswer.text).join(" "), /regularly|specialist/i);
});

test("new-tyre page: run flat / EV / 4x4 line and FAQ (cars and vans, no HGV, no stock claim)", () => {
  const html = read("mobile-tyre-replacement.html");
  assert.match(text(html), /We also fit run flat, electric vehicle and 4x4 tyres on cars and vans — lorries and HGVs aren’t something we work on\./);
  const a = sameFaq(html, "Do you fit run flat, EV and 4x4 tyres?");
  assert.match(a, /on cars and vans at your home, work or the roadside, 24\/7\. Tell us your tyre size when you call/);
  assert.doesNotMatch(text(html), /every size|in stock|specialist|certified|£\s?\d/i);
});
