// SFR Motors Ltd — site scripts (vanilla JS, no dependencies)
(function () {
  "use strict";

  // ---- Mobile nav toggle ----
  var toggle = document.querySelector(".sfr-nav__toggle");
  var nav = document.querySelector(".sfr-nav");
  if (toggle && nav) {
    var closeNav = function () {
      nav.setAttribute("data-open", "false");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
    };
    toggle.addEventListener("click", function () {
      var open = nav.getAttribute("data-open") === "true";
      nav.setAttribute("data-open", String(!open));
      toggle.setAttribute("aria-expanded", String(!open));
      toggle.setAttribute("aria-label", open ? "Open menu" : "Close menu");
    });
    nav.querySelectorAll(".sfr-nav__links a").forEach(function (link) {
      link.addEventListener("click", closeNav);
    });
    // Escape closes the open mobile menu and returns focus to the toggle,
    // so keyboard users are never left with an open menu they can't dismiss.
    nav.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.getAttribute("data-open") === "true") {
        closeNav();
        toggle.focus();
      }
    });
  }

  // ---- Click-to-load Google Map (Contact page) ----
  // Nothing is requested from Google until the visitor presses "Load Google Map":
  // the iframe does not exist in the page before that, so there is no connection,
  // cookie or IP disclosure to Google on a normal visit.
  var mapBox = document.querySelector("[data-sfr-map]");
  var mapButton = mapBox && mapBox.querySelector("[data-sfr-map-load]");
  if (mapBox && mapButton) {
    mapButton.addEventListener("click", function () {
      if (mapBox.querySelector("iframe")) return; // load once only
      var frame = document.createElement("iframe");
      frame.src = mapButton.getAttribute("data-src");
      frame.title = mapBox.getAttribute("data-map-title") || "Google Map";
      mapBox.innerHTML = "";
      mapBox.appendChild(frame);
      frame.focus(); // keyboard focus moves to the map so it is not lost when the button disappears
    });
  }

  // ---- Floating "Call" button (owner request 11 Dec 2026; replaces the full-width bottom Call bar) ----
  // Cloned from the header call button so the number is only ever written in one place (the aria-label keeps the full
  // "Call Now 0131 202 0289"); a small square in the bottom-right corner on every screen size.
  var headerCall = document.querySelector("a.sfr-header__call");
  if (headerCall) {
    var callFab = headerCall.cloneNode(true);
    callFab.className = "sfr-callfab";
    callFab.removeAttribute("id");
    var callFabText = callFab.querySelector("span");
    if (callFabText) callFabText.textContent = "Call";
    document.body.appendChild(callFab);
    // Shown from page load (owner choice "Option B", 13 Dec 2026). Two exceptions keep every button tappable:
    // - while the cookie strip is open at the bottom of the screen, the button sits just above it;
    // - if it would sit on top of a hero Call / WhatsApp button (very short phones only), it steps aside until it does not.
    var heroBtns = document.querySelectorAll("main .sfr-hero__actions a, main .sfr-page-hero__actions a");
    var overlaps = function (a, b) { return a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right; };
    var queued = false;
    var placeCallFab = function () {
      queued = false;
      var card = document.querySelector(".sfr-consent:not(.sfr-consent--settings) .sfr-consent__card");
      var cardTop = card ? card.getBoundingClientRect().top : 0;
      callFab.style.bottom = card && cardTop > window.innerHeight / 2 ? (window.innerHeight - cardTop + 12) + "px" : "";
      var fab = callFab.getBoundingClientRect(), hide = false;
      for (var i = 0; i < heroBtns.length && !hide; i++) hide = overlaps(fab, heroBtns[i].getBoundingClientRect());
      callFab.classList.toggle("sfr-callfab--hidden", hide);
    };
    var queuePlace = function () { if (!queued) { queued = true; window.requestAnimationFrame(placeCallFab); } };
    if ("MutationObserver" in window) new MutationObserver(queuePlace).observe(document.body, { childList: true });
    window.addEventListener("resize", queuePlace);
    if (heroBtns.length) window.addEventListener("scroll", queuePlace, { passive: true });
    placeCallFab();
  }

  // ---- Quote / contact form ----
  // Enquiries go straight to SFR Motors' WhatsApp as a pre-filled message —
  // there's no backend to send them to instead. Do not add one back in
  // without also wiring up a real success/failure state; a WhatsApp deep
  // link either opens or it doesn't, and the user can see which happened.
  var WHATSAPP_NUMBER = "447448427154";

  // Only the real website may open a WhatsApp enquiry to the business. Review
  // copies (preview copies, localhost, any temporary or staging host)
  // show the form but never open WhatsApp, so a test enquiry cannot reach a
  // real customer channel. Keep this pattern identical to IS_PRODUCTION_HOST in
  // assets/js/analytics.js (scripts/verify.js checks that they match).
  var PRODUCTION_HOST = /^(www\.)?sfrmotors\.co\.uk$/.test(window.location.hostname);

  var form = document.getElementById("quote-form-el");
  if (!form) return;

  // Timestamp the form's first render, so a submission arriving faster
  // than a human could plausibly fill the form in gets silently treated
  // like the honeypot case below — a lightweight bot check now that
  // there's no server left to do it.
  var formRenderedAt = Date.now();
  var MIN_FILL_TIME_MS = 1500;

  var statusEl = document.getElementById("quote-form-status");

  function setStatus(state, message) {
    statusEl.dataset.state = state;
    statusEl.textContent = message;
  }

  // The four required fields, in the order they appear on the form: the wording used in the summary message under the
  // button (`label`) and in the message shown beside the field itself (`hint`).
  var REQUIRED_FIELDS = [
    { name: "name", label: "your name", hint: "Please enter your name." },
    { name: "phone", label: "your phone number", hint: "Please enter your phone number." },
    { name: "service", label: "the service you need", hint: "Please choose the service you need." },
    { name: "location", label: "your current location", hint: "Please enter your current location." }
  ];
  var PHONE_HINT = "Please enter a valid phone number, for example 07700 900123 or +44 7700 900123.";

  // Digits with an optional leading +, and spaces, dots, dashes or brackets between them. 10-15 digits covers UK
  // landline and mobile numbers with or without +44, and other international numbers, but not "1" or "abc".
  function isValidPhone(value) {
    var v = value.trim();
    if (!/^\+?[0-9\s().-]+$/.test(v)) return false;
    var digits = v.replace(/\D/g, "").length;
    return digits >= 10 && digits <= 15;
  }

  function joinWithAnd(items) {
    if (items.length < 2) return items.join("");
    return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
  }

  // Flag a field: aria-invalid, a red message directly beneath it (the summary under the button can be off-screen once
  // the focus jumps to the field) and aria-describedby so screen readers read that message with the field.
  function flagField(el, text) {
    var note = document.createElement("p");
    note.className = "sfr-quote__error";
    note.id = "quote-error-" + el.name;
    note.textContent = text;
    el.parentNode.appendChild(note);
    el.setAttribute("aria-invalid", "true");
    el.setAttribute("aria-describedby", note.id);
  }

  function unflagField(el) {
    el.removeAttribute("aria-invalid");
    el.removeAttribute("aria-describedby");
    var note = document.getElementById("quote-error-" + el.name);
    if (note) note.parentNode.removeChild(note);
  }

  function clearInvalid() {
    form.querySelectorAll('[aria-invalid="true"]').forEach(unflagField);
  }

  // A field stops being flagged as soon as the visitor edits it.
  function onEdit(e) {
    if (e.target.getAttribute && e.target.getAttribute("aria-invalid") === "true") unflagField(e.target);
  }
  form.addEventListener("input", onEdit);
  form.addEventListener("change", onEdit);

  function fieldOrFallback(value) {
    return value && value.trim() ? value.trim() : "Not specified";
  }

  function formatDate(isoDate) {
    if (!isoDate) return "Not specified";
    var parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    return parts[2] + "/" + parts[1] + "/" + parts[0];
  }

  function buildWhatsAppMessage(data) {
    return [
      "SFR MOTORS — NEW QUOTE REQUEST",
      "",
      "Name: " + fieldOrFallback(data.name),
      "Phone: " + fieldOrFallback(data.phone),
      "Service: " + fieldOrFallback(data.service),
      "Vehicle: " + fieldOrFallback(data.vehicle),
      "Registration: " + fieldOrFallback(data.vehicleReg),
      "Tyre Size: " + fieldOrFallback(data.tyreSize),
      "Number of Tyres: " + fieldOrFallback(data.tyreCount),
      "Location: " + fieldOrFallback(data.location),
      "Preferred Date: " + formatDate(data.preferredDate),
      "Preferred Time: " + fieldOrFallback(data.preferredTime),
      "",
      "Additional Information:",
      fieldOrFallback(data.message)
    ].join("\n");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var data = Object.fromEntries(new FormData(form).entries());
    var elapsedMs = Date.now() - formRenderedAt;

    // Honeypot + too-fast-to-be-human: real visitors never trip either of
    // these, so treat both the same way — pretend it worked without
    // opening WhatsApp, rather than tipping a bot off that it was caught.
    if (data.company || elapsedMs < MIN_FILL_TIME_MS) {
      form.reset();
      setStatus(
        "success",
        "Thank you. Your request has been received. SFR Motors will contact you shortly. For urgent assistance, please call us directly."
      );
      return;
    }

    // Validate: name every empty required field and reject a phone number that is not a real number, then flag
    // those fields and put the keyboard focus on the first one.
    clearInvalid();
    var problems = [];
    var missing = [];
    REQUIRED_FIELDS.forEach(function (f) {
      if (!data[f.name] || !data[f.name].trim()) {
        problems.push({ name: f.name, hint: f.hint });
        missing.push(f.label);
      }
    });
    var badPhone = data.phone && data.phone.trim() && !isValidPhone(data.phone);
    if (badPhone) problems.push({ name: "phone", hint: PHONE_HINT });

    if (problems.length) {
      var parts = [];
      if (missing.length) parts.push("Please fill in " + joinWithAnd(missing) + ".");
      if (badPhone) parts.push(PHONE_HINT);
      setStatus("error", parts.join(" "));
      // in form order, so the first problem found is the first field on the page
      var flagged = REQUIRED_FIELDS.map(function (f) {
        return problems.filter(function (p) { return p.name === f.name; })[0];
      }).filter(Boolean);
      flagged.forEach(function (p) { flagField(form.elements[p.name], p.hint); });
      form.elements[flagged[0].name].focus();
      return;
    }

    if (!PRODUCTION_HOST) {
      setStatus(
        "error",
        "Preview copy: nothing was sent and WhatsApp was not opened. On the live website this form opens WhatsApp with your enquiry filled in."
      );
      return;
    }

    var message = buildWhatsAppMessage(data);
    var whatsappUrl = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);

    // wa.me handles the mobile-app-vs-WhatsApp-Web split on its own based
    // on the device opening it — no user-agent sniffing needed here.
    window.open(whatsappUrl, "_blank", "noopener");

    form.reset();
    setStatus(
      "success",
      "Opening WhatsApp with your enquiry filled in — just check it over and press Send to reach us. Didn't open? Message us directly on WhatsApp below."
    );

    // Lets assets/js/analytics.js fire its quote_request /
    // contact_form_submit conversion events — only reached here, on a
    // genuine attempt to reach us, never on the honeypot/bot-timing
    // silent-success path above, so bot traffic can't inflate the numbers.
    document.dispatchEvent(new CustomEvent("sfr:quote-submitted"));
  });
})();
