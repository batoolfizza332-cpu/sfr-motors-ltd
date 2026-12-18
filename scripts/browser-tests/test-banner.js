// Browser test of the first-visit cookie banner on phones (dist/ behind the CloudFront model, driven over CDP).
//
// Owner checkpoint 25 Oct 2026: on 360, 390 and 412 px phones the compact banner must stay slim (about 120 px or less)
// so it never hides the main WhatsApp / Call buttons near the top of the home page and the three main ad landing
// pages, while staying a valid UK consent notice: "Accept all" and "Reject all" equally visible and the same size,
// "Choose" and the Privacy Policy link kept, text at least 14 px, buttons at least 44 px tall, and "Reject all" still
// hides the banner and sets no _ga cookie. Google is stubbed or blocked; nothing leaves this computer.
"use strict";

const { start } = require("../preview-edge.js");
const { launch, newPage, sleep, setHostMap } = require("./cdp.js");

const PORT = 4191, HOST = "https://sfrmotors.co.uk";
setHostMap({ "sfrmotors.co.uk": PORT });
// PPC landing-page request (17 Nov 2026, released 26 Nov): short phones (360x640, iPhone SE 375x667, 360x740) and all
// five main ad landing pages. On short screens the banner sits at the top so it cannot cover the hero buttons.
const SIZES = [[360, 640], [375, 667], [360, 740], [390, 844], [412, 915]];
const PAGES = ["/", "/mobile-tyre-fitting/", "/mobile-tyre-repair/", "/mobile-tyre-fitting-edinburgh/", "/mobile-tyre-fitting-bathgate/", "/mobile-tyre-fitting-livingston/", "/mobile-tyre-replacement.html"];
const MAX_BANNER = 120;

// Owner request 11 Dec 2026: the full-width bottom "Call Now" bar is replaced by a small floating square Call button
// (bottom-right corner, every screen size), the cookie banner sits at the bottom, and the hero WhatsApp button is the
// same orange as the Call button. Nothing is known-failing.
const KNOWN = new Set();
let failed = 0;
const check = (name, ok, detail) => {
  const known = KNOWN.has(name);
  if (!ok && !known) failed++;
  console.log(`${ok ? (known ? "PASS (was KNOWN - remove it from KNOWN)" : "PASS") : known ? "KNOWN" : "FAIL"}  ${name}${!ok && detail !== undefined ? "  -> " + JSON.stringify(detail) : ""}`);
};

// Google never runs for real here: gtag/gtm are answered by empty stubs, anything else off this computer is blocked.
const intercept = async (rec) => {
  const u = new URL(rec.url);
  if (u.hostname === "www.googletagmanager.com") return { fulfill: "window.__stub=1;" };
  if (u.hostname === "127.0.0.1" || u.hostname.endsWith("localhost")) return {};
  return { fail: true };
};

const MEASURE = `(() => {
  const vh = innerHeight;
  const card = document.querySelector('#sfr-consent .sfr-consent__card');
  const b = card ? card.getBoundingClientRect() : null;
  // The first WhatsApp and Call links in the page content (the hero buttons), not the header or the fixed call bar.
  const first = (sel) => [...document.querySelectorAll('main ' + sel)].find((a) => { const r = a.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  const state = (el) => {
    if (!el) return 'missing';
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > vh) return 'below-fold';
    if (b && r.bottom > b.top && r.top < b.bottom) return 'covered';
    // The floating Call button (main.js adds .sfr-callfab) must not hide the hero buttons either.
    const fab = document.querySelector('.sfr-callfab');
    const fb = fab && getComputedStyle(fab).display !== 'none' && getComputedStyle(fab).visibility !== 'hidden' ? fab.getBoundingClientRect() : null;
    if (fb && fb.height > 0 && r.bottom > fb.top && r.top < fb.bottom && r.right > fb.left && r.left < fb.right) return 'under-callfab';
    return 'visible';
  };
  const btn = (cls) => { const e = card && card.querySelector(cls); if (!e) return null; const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), visible: r.width > 0 && r.top >= 0 && r.bottom <= vh }; };
  const textEl = card && card.querySelector('.sfr-consent__text');
  return {
    height: b ? Math.round(b.height) : 0,
    wa: state(first("a[href*='wa.me']")),
    call: state(first("a[href^='tel:']")),
    // Ad landing heroes (6 Dec): the Google rating text must be fully visible too (not under the Call bar or the cookie card).
    rating: document.querySelector('main .sfr-page-hero__rating') ? state(document.querySelector('main .sfr-page-hero__rating')) : null,
    accept: btn('.sfr-consent__btn--accept'), reject: btn('.sfr-consent__btn--reject'), choose: btn('.sfr-consent__btn--save'),
    privacy: !!(card && card.querySelector('a[href*="privacy"]')),
    textPx: textEl ? parseFloat(getComputedStyle(textEl).fontSize) : 0,
    hscroll: document.documentElement.scrollWidth > innerWidth,
    // Banner placement: at the bottom of the screen (owner request 11 Dec), not over the header.
    bannerAtBottom: b ? Math.abs(vh - b.bottom) <= 24 : false,
    oldBar: !!document.querySelector('.sfr-callbar'),
    // PPC request 13 Dec 2026 (item 2): the banner must not cover the header Call icon, nor the floating Call button.
    headerCallFree: (() => { const h = document.querySelector('.sfr-header__call'); if (!h || !b) return true; const r = h.getBoundingClientRect(); return !(r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right); })(),
    fabFree: (() => { const f = document.querySelector('.sfr-callfab'); if (!f || !b) return true; const r = f.getBoundingClientRect(); return !(r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right); })(),
    fab: (() => { const f = document.querySelector('.sfr-callfab'); if (!f) return null; const r = f.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), right: Math.round(innerWidth - r.right), bottom: Math.round(vh - r.bottom),
        tel: f.getAttribute('href'), label: f.getAttribute('aria-label') || '', pos: getComputedStyle(f).position,
        shown: getComputedStyle(f).visibility !== 'hidden' }; })(),
    waBg: (() => { const a = first("a[href*='wa.me']"); return a ? getComputedStyle(a).backgroundColor : null; })(),
    callBg: (() => { const a = first("a[href^='tel:']"); return a ? getComputedStyle(a).backgroundColor : null; })(),
  };
})()`;

(async () => {
  const server = await start({ port: PORT, quiet: true });
  const browser = await launch(9341);
  try {
    for (const [width, height] of SIZES) {
      for (const pagePath of PAGES) {
        const p = await newPage(browser, { width, height, mobile: true, onIntercept: intercept });
        await p.goto(HOST + pagePath);
        await sleep(300);
        const m = await p.eval(MEASURE);
        const tag = `${width}x${height} ${pagePath}`;
        check(`${tag}: banner ${m.height}px <= ${MAX_BANNER}px`, m.height > 0 && m.height <= MAX_BANNER, m.height);
        check(`${tag}: WhatsApp button visible without scrolling`, m.wa === "visible", m.wa);
        check(`${tag}: Call button visible without scrolling`, m.call === "visible", m.call);
        if (m.rating !== null) check(`${tag}: Google rating text fully visible without scrolling`, m.rating === "visible", m.rating);
        check(`${tag}: Accept and Reject the same size, at least 44px tall`, m.accept && m.reject && m.accept.w === m.reject.w && m.accept.h === m.reject.h && m.accept.h >= 44 && m.accept.visible && m.reject.visible, { accept: m.accept, reject: m.reject });
        check(`${tag}: Choose (>=44px) and the Privacy Policy link kept`, m.choose && m.choose.h >= 44 && m.choose.visible && m.privacy, { choose: m.choose, privacy: m.privacy });
        check(`${tag}: banner text at least 14px`, m.textPx >= 14, m.textPx);
        check(`${tag}: no sideways scroll`, !m.hscroll);
        // Short phones keep the banner at the top (17 Nov PPC rule) so it never covers the hero buttons; taller ones: bottom.
        if (!(width <= 600 && height <= 760)) check(`${tag}: cookie banner sits at the bottom of the screen`, m.bannerAtBottom);
        check(`${tag}: old full-width Call bar is gone`, !m.oldBar);
        check(`${tag}: floating Call button fixed in the bottom-right corner, at least 56x56, dials the business`,
          m.fab && m.fab.pos === "fixed" && m.fab.w >= 56 && m.fab.h >= 56 && m.fab.w <= 72 && m.fab.right >= 8 && m.fab.right <= 24 &&
          m.fab.tel === "tel:+441312020289" && /0131 202 0289/.test(m.fab.label), m.fab);
        // Owner choice 13 Dec 2026 (Option B): the floating Call button shows from page load, and never under the banner
        // or on top of the hero buttons (the WhatsApp / Call checks above report 'under-callfab' if it did).
        check(`${tag}: floating Call button visible from page load`, m.fab && m.fab.shown === true && m.fab.bottom >= 0, m.fab);
        check(`${tag}: cookie banner does not cover the floating Call button`, m.fabFree);
        check(`${tag}: cookie banner does not cover the header Call icon`, m.headerCallFree);
        await p.eval(`window.scrollTo(0, document.documentElement.scrollHeight)`);
        await sleep(250);
        const fabShown = await p.eval(`(() => { const f = document.querySelector('.sfr-callfab'); const r = f.getBoundingClientRect(); return getComputedStyle(f).visibility !== 'hidden' && r.bottom <= innerHeight && r.top >= 0; })()`);
        check(`${tag}: floating Call button visible after scrolling down`, fabShown === true, fabShown);
        check(`${tag}: hero WhatsApp and Call buttons are the same orange`, m.waBg && m.waBg === m.callBg && m.waBg === "rgb(255, 127, 0)", { wa: m.waBg, call: m.callBg });
        await p.close();
      }
    }
    // Owner request 11 Dec 2026: EVERY Call and WhatsApp button in the page content, on every sitemap page, is the brand
    // orange (no orange/white mix). Inline text links and the Contact info cards are not buttons and are not checked.
    const fs = require("fs"), path = require("path");
    const sitemap = fs.readFileSync(path.join(__dirname, "..", "..", "dist", "sitemap.xml"), "utf8");
    const allPaths = [...sitemap.matchAll(/<loc>https:\/\/sfrmotors\.co\.uk([^<]*)<\/loc>/g)].map((m) => m[1] || "/");
    const BTN = `[...document.querySelectorAll('main a[href^="tel:"], main a[href*="wa.me"]')]
      .filter((a) => /(btn|__contact--|__whatsapp)/.test(a.className) && a.getBoundingClientRect().width > 0)
      .map((a) => ({ c: a.className, bg: getComputedStyle(a).backgroundColor }))
      .filter((x) => x.bg !== "rgb(255, 127, 0)")`;
    const op = await newPage(browser, { width: 390, height: 844, mobile: true, onIntercept: intercept });
    const notOrange = [];
    for (const pagePath of allPaths) {
      await op.goto(HOST + pagePath);
      for (const x of await op.eval(BTN)) notOrange.push(`${pagePath} ${x.c} ${x.bg}`);
    }
    await op.close();
    check(`All Call / WhatsApp buttons orange on ${allPaths.length} sitemap pages`, allPaths.length > 50 && notOrange.length === 0, notOrange.slice(0, 15));

    // "Reject all" hides the banner, remembers the choice, sets no _ga cookie, and the banner stays away on the next page.
    const p = await newPage(browser, { width: 360, height: 740, mobile: true, onIntercept: intercept });
    await p.goto(HOST + "/");
    await p.click(".sfr-consent__btn--reject");
    const gone = await p.eval(`!document.querySelector('#sfr-consent .sfr-consent__card')`);
    const cookies = await p.cookies();
    check("Reject all: banner removed", gone);
    check("Reject all: choice remembered as denied", cookies.some((c) => c.name === "sfr_consent" && /analytics=denied\|ads=denied/.test(c.value)), cookies.map((c) => c.name));
    check("Reject all: no _ga cookie", !cookies.some((c) => /^_ga/.test(c.name)), cookies.map((c) => c.name));
    await p.goto(HOST + "/mobile-tyre-fitting/");
    check("Reject all: banner does not come back on the next page", await p.eval(`!document.querySelector('#sfr-consent .sfr-consent__card')`));
    await p.eval(`window.scrollTo(0, document.documentElement.scrollHeight)`);
    await sleep(250);
    const fabAfter = await p.eval(`(() => { const f = document.querySelector('.sfr-callfab'); if (!f) return null; const r = f.getBoundingClientRect(); return getComputedStyle(f).visibility !== 'hidden' && r.bottom <= innerHeight && r.width >= 56; })()`);
    check("Reject all: floating Call button still visible after the banner closes", fabAfter === true, fabAfter);
    // Testing finding 1 (11 Dec): at the very end of the page the floating button must not cover the footer's last line.
    const overFooter = await p.eval(`(() => { const f = document.querySelector('.sfr-callfab').getBoundingClientRect();
      const lines = [...document.querySelectorAll('footer p, footer a, footer li')].filter((e) => e.getBoundingClientRect().height > 0);
      const last = lines.map((e) => e.getBoundingClientRect()).sort((a, b) => b.bottom - a.bottom)[0];
      return !!last && last.bottom > f.top && last.top < f.bottom && last.right > f.left && last.left < f.right; })()`);
    check("End of page: floating Call button does not cover the footer's last line", overFooter === false, overFooter);
    await p.close();
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `\n${failed} banner check(s) FAILED` : "\nAll banner checks passed");
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
