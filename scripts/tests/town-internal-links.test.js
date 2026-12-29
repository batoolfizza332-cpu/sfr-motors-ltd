// Package A (Master SEO, 19 Dec 2026): in-context internal links to weakly linked town pages.
// Links only - no title/H1 change, no merge, no noindex (owner rule, Nov 2026).
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const SITE = path.join(__dirname, "..", "..", "site");
const read = (f) => fs.readFileSync(path.join(SITE, f), "utf8");
const mainOf = (h) => (h.match(/<main[\s\S]*<\/main>/) || [""])[0];

const LINKS = [
  ["mobile-tyre-fitting-falkirk.html", "boness", "Bo&rsquo;ness"],
  ["mobile-tyre-fitting-edinburgh.html", "kirkliston", "Kirkliston"],
  ["broxburn.html", "kirkliston", "Kirkliston"],
  ["mobile-tyre-fitting-linlithgow.html", "winchburgh", "Winchburgh"],
  ["mobile-tyre-fitting-airdrie.html", "wishaw", "Wishaw"],
  ["mobile-tyre-fitting-west-lothian.html", "winchburgh", "Winchburgh"],
  ["mobile-tyre-fitting-west-lothian.html", "mid-calder", "Mid Calder"],
  ["mobile-tyre-fitting-west-lothian.html", "east-calder", "East Calder"],
  ["mobile-tyre-fitting-west-lothian.html", "uphall", "Uphall"],
  ["mobile-tyre-fitting-addiewell.html", "blackburn", "Blackburn"],
  ["mobile-tyre-fitting-west-calder.html", "blackburn", "Blackburn"],
  ["mobile-tyre-fitting-harthill.html", "shotts", "Shotts"],
  ["mobile-tyre-fitting-shotts.html", "airdrie", "Airdrie"],
  ["mobile-tyre-fitting-east-calder.html", "mid-calder", "Mid Calder"],
  ["mobile-tyre-fitting-mid-calder.html", "east-calder", "East Calder"],
];

for (const [file, slug, anchor] of LINKS) {
  test(`${file} links in context to /mobile-tyre-fitting-${slug}/ with the plain town name`, () => {
    const html = mainOf(read(file));
    assert.ok(html.includes(`<a href="/mobile-tyre-fitting-${slug}/">${anchor}</a>`));
    assert.ok(fs.existsSync(path.join(SITE, `mobile-tyre-fitting-${slug === "in-addiewell" ? "addiewell" : slug}.html`)));
  });
}

test("every weak town page now has at least 3 inbound links from other pages' main content", () => {
  const weak = ["kirkliston", "winchburgh", "shotts", "mid-calder", "east-calder", "wishaw", "airdrie", "boness", "blackburn", "harthill", "uphall"];
  const files = fs.readdirSync(SITE).filter((f) => f.endsWith(".html"));
  for (const slug of weak) {
    const n = files.filter((f) => f !== `mobile-tyre-fitting-${slug}.html` && mainOf(read(f)).includes(`href="/mobile-tyre-fitting-${slug}/"`)).length;
    assert.ok(n >= 3, `${slug}: only ${n} inbound`);
  }
});

test("no exact-match keyword anchors were added (anchors are plain town names)", () => {
  for (const [file, slug] of LINKS) {
    assert.ok(!new RegExp(`href="/mobile-tyre-fitting-${slug}/">mobile tyre fitting`, "i").test(read(file)));
  }
});
