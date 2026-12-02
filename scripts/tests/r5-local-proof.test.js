// R5 (strengthening plan, 3 Dec 2026): owner-confirmed local proof. The owner confirmed on 3 Dec a run-flat tyre fitted in
// Livingston and recent jobs including Teslas, Porsches and Toyota SUVs. Other towns get nothing until the owner gives a
// town-specific fact (no town-swap text). No prices, no "specialist", no stock claims.
//   node --test scripts/tests/r5-local-proof.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "site", "mobile-tyre-fitting-livingston.html"), "utf8");
const grid = html.slice(html.indexOf('id="sfr-loc-scenarios-heading"'), html.indexOf("</section>", html.indexOf('id="sfr-loc-scenarios-heading"')));

test("Livingston has the owner-confirmed run-flat recent-job card inside the scenarios grid", () => {
  assert.equal((grid.match(/class="sfr-guide__item"/g) || []).length, 4);
  assert.match(grid, /<h3>A Run-Flat Tyre Fitted At The Car<\/h3>/);
  assert.match(grid, /We have fitted a run-flat tyre for a driver in Livingston, and recent jobs around the town have included a Tesla, a Porsche and Toyota SUVs\./);
  assert.doesNotMatch(grid, /£\s?\d|specialist|every size|in stock|regularly/i);
});

test("the recent-job sentence appears on no other page (no copy-paste between towns)", () => {
  const dir = path.join(__dirname, "..", "..", "site");
  const hits = fs.readdirSync(dir).filter((f) => f.endsWith(".html") && fs.readFileSync(path.join(dir, f), "utf8").includes("a Tesla, a Porsche and Toyota SUVs"));
  assert.deepEqual(hits, ["mobile-tyre-fitting-livingston.html"]);
});

const CARDS = {
  "mobile-tyre-fitting-linlithgow.html": ["Two Tyres At Night Near Westfield", "near the Westfield roundabout, we fitted two tyres at night on a BMW after both were damaged by a pothole"],
  "mobile-tyre-fitting-whitburn.html": ["Two Pothole-Damaged Tyres For A Taxi", "We recently fitted two new tyres for a taxi driver in Whitburn after both were damaged in a pothole"],
  "mobile-tyre-fitting-edinburgh.html": ["From A Petrol Station Forecourt To The City Centre", "a driver waiting on a petrol station forecourt, where we fitted a new TPMS sensor valve stem"],
};
for (const [file, [h3, phrase]] of Object.entries(CARDS)) {
  test(`${file}: owner-confirmed recent-job card (4th item in the scenarios grid), no brand of forecourt named`, () => {
    const h = fs.readFileSync(path.join(__dirname, "..", "..", "site", file), "utf8");
    const g = h.slice(h.indexOf('id="sfr-loc-scenarios-heading"'), h.indexOf("</section>", h.indexOf('id="sfr-loc-scenarios-heading"')));
    assert.equal((g.match(/class="sfr-guide__item"/g) || []).length, 4);
    assert.ok(g.includes(`<h3>${h3}</h3>`));
    assert.ok(g.includes(phrase));
    assert.doesNotMatch(g, /BP|£\s?\d|specialist|regularly|every size|in stock/i);
  });
}
