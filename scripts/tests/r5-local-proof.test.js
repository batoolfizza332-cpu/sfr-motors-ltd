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
  assert.match(grid, /We have fitted a run-flat tyre for a driver in Livingston, and recent jobs around the town have included Teslas, Porsches and Toyota SUVs\./);
  assert.doesNotMatch(grid, /£\s?\d|specialist|every size|in stock|regularly/i);
});

test("the recent-job sentence appears on no other page (no copy-paste between towns)", () => {
  const dir = path.join(__dirname, "..", "..", "site");
  const hits = fs.readdirSync(dir).filter((f) => f.endsWith(".html") && fs.readFileSync(path.join(dir, f), "utf8").includes("Teslas, Porsches and Toyota SUVs"));
  assert.deepEqual(hits, ["mobile-tyre-fitting-livingston.html"]);
});
