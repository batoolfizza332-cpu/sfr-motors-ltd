// Sitewide NAP (owner order 7 Dec 2026; Desktop\SFR - agent notes & reviews\NAP-standard-2026-12-07.md):
// copy the live Google Business Profile exactly. Address "39 S Loch Park, Bathgate EH48 2QZ" in the footer of every
// page and on the Contact page; LocalBusiness/PostalAddress schema matches the visible text; main phone is the
// landline; email info@; legal line unchanged; no rating/review schema.
//   node --test scripts/tests/nap-address.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const ADDR = "39 S Loch Park, Bathgate EH48 2QZ";
const LEGAL = '<p class="sfr-footer__legal">SFR Motors Ltd. Registered in England and Wales, company number 15819240.</p>';

const pages = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== "assets") walk(p); } else if (e.name.endsWith(".html")) pages.push([path.relative(SITE, p), fs.readFileSync(p, "utf8")]);
  }
})(SITE);

const jsonLd = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
function addresses(node, out = []) {
  if (Array.isArray(node)) node.forEach((n) => addresses(n, out));
  else if (node && typeof node === "object") {
    if (node["@type"] === "PostalAddress") out.push(node);
    Object.values(node).forEach((v) => addresses(v, out));
  }
  return out;
}

test("every page: footer shows the exact GBP address, landline, WhatsApp mobile, info@ and the unchanged legal line", () => {
  assert.ok(pages.length >= 62); // 18 blog posts became 301s on 15 Dec; 2 merged into emergency 17 Dec
  for (const [f, html] of pages) {
    const footer = (html.match(/<footer[\s\S]*?<\/footer>/) || [""])[0];
    assert.ok(footer.includes(`<span>${ADDR}</span>`), `${f}: footer address`);
    assert.ok(!footer.includes("Bathgate, West Lothian"), `${f}: old footer location gone`);
    assert.ok(footer.includes('<a href="tel:+441312020289">0131 202 0289</a>'), `${f}: landline`);
    assert.ok(footer.includes(">07448 427154</a>"), `${f}: mobile/WhatsApp`);
    assert.ok(footer.includes('<a href="mailto:info@sfrmotors.co.uk">info@sfrmotors.co.uk</a>'), `${f}: email`);
    assert.ok(footer.includes(LEGAL), `${f}: legal line unchanged`);
  }
});

test("Contact page shows the address card with the exact text", () => {
  const html = pages.find(([f]) => f === "contact.html")[1];
  assert.match(html, /<span class="sfr-contactinfo__label">Address<\/span>\s*<span class="sfr-contactinfo__value">39 S Loch Park, Bathgate EH48 2QZ<\/span>/);
});

test("every PostalAddress in schema equals the visible address (street, town, postcode, GB; no extra region)", () => {
  let n = 0;
  for (const [f, html] of pages) {
    for (const a of addresses(jsonLd(html))) {
      n++;
      assert.deepEqual(a, { "@type": "PostalAddress", streetAddress: "39 S Loch Park", addressLocality: "Bathgate", postalCode: "EH48 2QZ", addressCountry: "GB" }, f);
      assert.ok(html.includes(ADDR), `${f}: schema address is also visible on the page`);
    }
  }
  assert.ok(n >= 35, `checked ${n} schema addresses`);
});

test("schema main telephone is the landline; no rating or review schema anywhere", () => {
  for (const [f, html] of pages) {
    for (const m of html.matchAll(/"telephone":\s*"([^"]+)"/g)) {
      assert.ok(m[1] === "+441312020289" || (f === "contact.html" && m[1] === "+447448427154"), `${f}: telephone ${m[1]}`);
    }
    assert.doesNotMatch(html, /aggregateRating|"@type":\s*"Review"/, f);
  }
});

test("no other address spelling anywhere (South Loch Park, other postcode forms)", () => {
  for (const [f, html] of pages) {
    assert.doesNotMatch(html, /South Loch Park|Loch Park,? Bathgate,? West Lothian/i, f);
    const rest = html.split(ADDR).join("").replace(/"(streetAddress|postalCode)":\s*"(39 S Loch Park|EH48 2QZ)"/g, "");
    assert.doesNotMatch(rest, /Loch Park|EH48/i, `${f}: address only in the exact form`);
  }
});
