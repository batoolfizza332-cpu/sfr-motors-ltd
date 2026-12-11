// SEO decision 10 Dec 2026 (14 Dec content release): home AutomotiveBusiness sameAs adds Instagram, X and Nextdoor
// (each URL checked live 11 Dec: the profile shows "SFR Motors Ltd"); GBP, FB and Trustpilot stay. Home only.
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "..", "site", "index.html"), "utf8");
const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const biz = ld.flatMap((o) => (o["@graph"] ? o["@graph"] : [o])).find((o) => o["@type"] === "AutomotiveBusiness");

test("home sameAs has exactly the 6 verified profiles", () => {
  assert.deepEqual(biz.sameAs, [
    "https://maps.google.com/?cid=8397920344570077932",
    "https://www.facebook.com/SFRMotorsMobileTyreFitting",
    "https://uk.trustpilot.com/review/sfrmotors.co.uk",
    "https://www.instagram.com/sfrmotor/",
    "https://x.com/tyrefittersfr",
    "https://nextdoor.co.uk/pages/sfr-motors-ltd-mobile-tyre-fitter/",
  ]);
});
