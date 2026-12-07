// Website call tracking fix (PPC request, testing Review 1 APPROVED WITH CONDITIONS, 7 Dec 2026).
// ONE implementation only: the GTM "Google Forwarding" call tag (requires ad_storage). analytics.js no longer
// configures phone_conversion_number itself; it only pushes "sfr_consent_ads_granted" once Advertising is granted,
// so the GTM tag can fire on the same page. The number swap is JS-only: NAP in the HTML source must stay unchanged.
// Consent behaviour in a real browser is covered by scripts/browser-tests/test-consent.js.
//   node --test scripts/tests/call-tracking.test.js
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const SITE = path.join(ROOT, "site");
const js = fs.readFileSync(path.join(SITE, "assets", "js", "analytics.js"), "utf8");
const code = js.replace(/^\s*\/\/.*$/gm, ""); // ignore comments

function htmlFiles(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== "assets") out.push(...htmlFiles(p)); }
    else if (e.name.endsWith(".html")) out.push(p);
  }
  return out;
}

test("analytics.js has no second (gtag phone_conversion_number) call-tracking copy", () => {
  assert.doesNotMatch(code, /phone_conversion_number/);
  assert.doesNotMatch(code, /AW-16776239836/);
});

test("analytics.js pushes the call-tracking trigger event exactly once, guarded by a once-per-page flag", () => {
  assert.equal((code.match(/sfr_consent_ads_granted/g) || []).length, 1);
  assert.match(code, /function signalAdsGranted\(\)\s*\{\s*if \(adsGrantedSignalled\) return;\s*adsGrantedSignalled = true;\s*window\.dataLayer\.push\(\{ event: "sfr_consent_ads_granted" \}\);/);
});

test("the trigger event is only pushed from the Advertising-granted path, after the consent update, on the production host", () => {
  const fn = code.match(/function applyAdsConsent\(granted\) \{[\s\S]*?\n  \}/)[0];
  assert.match(fn, /if \(!IS_PRODUCTION_HOST \|\| typeof window\.gtag !== "function"\) return;/);
  const update = fn.indexOf('window.gtag("consent", "update"');
  const signal = fn.indexOf("if (granted) signalAdsGranted();");
  assert.ok(update > 0 && signal > update, "consent update first, then the event, and only when granted");
  assert.equal((code.match(/signalAdsGranted\(\)/g) || []).length, 2, "defined once, called once");
  assert.doesNotMatch(fn, /analytics/i, "does not depend on Analytics consent");
});

test("every page still shows 0131 202 0289 and links tel:+441312020289 in the HTML source (NAP unchanged)", () => {
  const files = htmlFiles(SITE);
  assert.ok(files.length >= 80, `found ${files.length} pages`);
  for (const f of files) {
    const html = fs.readFileSync(f, "utf8");
    const footer = (html.match(/<footer[\s\S]*?<\/footer>/) || [""])[0];
    assert.ok(footer.includes("tel:+441312020289"), `${path.relative(SITE, f)}: footer tel link`);
    assert.ok(html.includes("0131 202 0289"), `${path.relative(SITE, f)}: visible number`);
  }
});

test("home page schema telephone unchanged", () => {
  const html = fs.readFileSync(path.join(SITE, "index.html"), "utf8");
  assert.match(html, /"telephone":\s*"\+441312020289"/);
});

test("privacy policy explains the forwarding number (Advertising consent only)", () => {
  const html = fs.readFileSync(path.join(SITE, "privacy-policy.html"), "utf8").replace(/\s+/g, " ");
  assert.match(html, /If you allow Advertising cookies, the phone number shown on this website may be replaced by a Google forwarding number that connects to our usual number/);
});
