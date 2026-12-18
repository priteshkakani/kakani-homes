/* Kakani Homes: login (Google via the shared Firebase app), shortlist (local + synced to users/{uid}/shortlist when signed in),
   and the city landing page widgets (search tabs and filters, featured carousel, audience tabs, live counts). */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var KEY = "kh_shortlist";
  var FB = null;

  /* ------------------------------------------------------------------ shortlist */
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "[]").filter(function (x) { return typeof x === "string"; }).slice(0, 200); } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  var LIST = load();
  function paint() {
    $$(".kh-heart").forEach(function (b) { var on = LIST.indexOf(b.dataset.pid) >= 0; b.classList.toggle("is-on", on); b.textContent = on ? "♥" : "♡"; b.setAttribute("aria-pressed", on); });
    $$(".kh-sl-count").forEach(function (c) { c.textContent = LIST.length; c.hidden = !LIST.length; });
    if ($("#kh-shortlist")) renderShortlist();
  }
  function remote(pid, add) {
    if (!FB || !FB.user) return;
    var ref = FB.FS.doc(FB.db, "users", FB.user.uid, "shortlist", pid);
    (add ? FB.FS.setDoc(ref, { savedAt: new Date().toISOString() }) : FB.FS.deleteDoc(ref)).catch(function () {});
  }
  function toggle(pid) {
    var i = LIST.indexOf(pid), add = i < 0;
    if (add) LIST.unshift(pid); else LIST.splice(i, 1);
    save(LIST); remote(pid, add); paint();
    toast(add ? "Added to your shortlist" + (FB && FB.user ? "" : ". Log in to keep it on every device.") : "Removed from your shortlist");
    if (window.kwEvent) window.kwEvent(add ? "shortlist_add" : "shortlist_remove", { label: pid.slice(0, 20) });
  }
  document.addEventListener("click", function (e) {
    var h = e.target.closest(".kh-heart"); if (!h) return;
    e.preventDefault(); e.stopPropagation(); toggle(h.dataset.pid);
  }, true);
  document.addEventListener("kw:props", paint);
  window.addEventListener("storage", function (e) { if (e.key === KEY) { LIST = load(); paint(); } });

  function renderShortlist() {
    var box = $("#kh-shortlist"), rows = window.kwPropRows ? window.kwPropRows() : null;
    if (!rows) return;
    var mine = LIST.map(function (id) { return rows.filter(function (r) { return r.id === id; })[0]; }).filter(Boolean);
    $("#kh-sl-n").textContent = mine.length ? mine.length + (mine.length === 1 ? " saved property" : " saved properties") : "";
    box.innerHTML = mine.length ? mine.map(window.kwPropCard).join("") :
      '<div class="pr-empty"><h3>No saved properties yet</h3><p>Tap ♡ on any property to save it here.</p><a class="btn btn-accent" href="/search/">Browse properties</a></div>';
    $$(".kh-heart", box).forEach(function () {}); paintHeartsOnly();
  }
  function paintHeartsOnly() { $$(".kh-heart").forEach(function (b) { var on = LIST.indexOf(b.dataset.pid) >= 0; b.classList.toggle("is-on", on); b.textContent = on ? "♥" : "♡"; }); }

  /* ------------------------------------------------------------------ toast */
  var tt;
  function toast(m) {
    var t = $("#kh-toast"); if (!t) { t = document.createElement("div"); t.id = "kh-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = m; t.classList.add("is-on"); clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("is-on"); }, 2600);
  }

  /* ------------------------------------------------------------------ login */
  function openLogin() {
    var m = $("#kh-login"); if (!m) return;
    m.hidden = false; document.body.classList.add("kh-modal-open"); setTimeout(function () { var b = $("#kh-google"); if (b) b.focus(); }, 30);
  }
  function closeLogin() { var m = $("#kh-login"); if (m) { m.hidden = true; document.body.classList.remove("kh-modal-open"); } }
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-kh-login]")) { e.preventDefault(); openLogin(); }
    if (e.target.closest("[data-kh-close]") || e.target.id === "kh-login") closeLogin();
    if (e.target.closest("#kh-logout")) { e.preventDefault(); if (FB) FB.AU.signOut(FB.auth).then(function () { toast("Logged out"); }); }
    var acct = e.target.closest(".kh-acct-btn"); if (acct) { var mm = $(".kh-acct-menu"); mm.hidden = !mm.hidden; acct.setAttribute("aria-expanded", !mm.hidden); }
    else if (!e.target.closest(".kh-acct-menu") && $(".kh-acct-menu")) $(".kh-acct-menu").hidden = true;
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLogin(); });
  document.addEventListener("click", function (e) {
    if (!e.target.closest("#kh-google")) return;
    var msg = $("#kh-login-msg");
    if (!FB) { msg.textContent = "Still loading, please try again in a moment."; return; }
    msg.textContent = "Opening Google…";
    FB.AU.signInWithPopup(FB.auth, new FB.AU.GoogleAuthProvider()).then(function () {
      msg.textContent = ""; closeLogin(); toast("Logged in"); if (window.kwEvent) window.kwEvent("login", { method: "google" });
    }).catch(function (err) {
      var c = (err && err.code) || "";
      msg.textContent = c === "auth/popup-closed-by-user" || c === "auth/cancelled-popup-request" ? "Login cancelled." :
        c === "auth/popup-blocked" ? "Your browser blocked the Google window. Allow pop-ups for this site and try again." :
        c === "auth/unauthorized-domain" ? "Login is being set up for this site. Please try again later." : "Something went wrong. Please try again.";
    });
  });

  function onAuth(fb) {
    FB = fb;
    var u = fb.user, box = $(".kh-acct");
    if (box) {
      $(".kh-login-btn").hidden = !!u; box.hidden = !u;
      if (u) { var n = (u.displayName || u.email || "Account"); $(".kh-acct-name").textContent = n.split(" ")[0]; $(".kh-acct-ini").textContent = n.trim()[0].toUpperCase(); $(".kh-acct-email").textContent = u.email || ""; }
    }
    if (u) {
      fb.FS.getDocs(fb.FS.collection(fb.db, "users", u.uid, "shortlist")).then(function (snap) {
        var cloud = snap.docs.map(function (d) { return d.id; }), merged = LIST.slice();
        cloud.forEach(function (id) { if (merged.indexOf(id) < 0) merged.push(id); });
        LIST.forEach(function (id) { if (cloud.indexOf(id) < 0) remote(id, true); });
        LIST = merged; save(LIST); paint();
      }).catch(function () {});
    }
  }
  document.addEventListener("kw:auth", function (e) { onAuth(e.detail); });
  if (window.kwFB) onAuth(window.kwFB);

  /* ------------------------------------------------------------------ city landing page */
  function inr(n) { n = Math.round(n); if (n >= 1e7) return "₹" + +(n / 1e7).toFixed(2) + " Cr"; if (n >= 1e5) return "₹" + +(n / 1e5).toFixed(2) + " L"; return "₹" + n.toLocaleString("en-IN"); }
  var CITY = $("#kh-city");
  if (CITY) {
    var city = CITY.dataset.city, F = $("#kh-sf"), mode = "sell";
    // search tabs
    $$(".kh-stab").forEach(function (t) {
      t.addEventListener("click", function () {
        $$(".kh-stab").forEach(function (x) { x.classList.toggle("is-on", x === t); x.setAttribute("aria-selected", x === t); });
        var k = t.dataset.tab; $$(".kh-spane").forEach(function (p) { p.hidden = !(p.dataset.pane === k || (k === "rent" && p.dataset.pane === "buy")); });
        if (k === "buy" || k === "rent") { mode = k === "buy" ? "sell" : "rent"; F.purpose.value = mode; budgets(); }
      });
    });
    // filter dropdowns
    $$(".kh-fbtn").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.stopPropagation(); var p = b.nextElementSibling, open = p.hidden;
        $$(".kh-fpanel").forEach(function (x) { x.hidden = true; }); $$(".kh-fbtn").forEach(function (x) { x.setAttribute("aria-expanded", "false"); });
        p.hidden = !open; b.setAttribute("aria-expanded", open);
      });
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".kh-fdd")) $$(".kh-fpanel").forEach(function (x) { x.hidden = true; }); });
    function budgets() {
      var sale = [[0, 5000000, "Under ₹50 L"], [5000000, 10000000, "₹50 L – 1 Cr"], [10000000, 20000000, "₹1 – 2 Cr"], [20000000, 0, "Above ₹2 Cr"]];
      var rent = [[0, 15000, "Under ₹15K"], [15000, 30000, "₹15K – 30K"], [30000, 60000, "₹30K – 60K"], [60000, 0, "Above ₹60K"]];
      $("#kh-bpre").innerHTML = (mode === "rent" ? rent : sale).map(function (r) { return '<button type="button" class="sy-chip" data-min="' + r[0] + '" data-max="' + r[1] + '">' + r[2] + "</button>"; }).join("");
      F.min.value = ""; F.max.value = ""; label();
    }
    $("#kh-bpre").addEventListener("click", function (e) { var c = e.target.closest(".sy-chip"); if (!c) return; F.min.value = +c.dataset.min || ""; F.max.value = +c.dataset.max || ""; label(); });
    $$(".kh-fpanel input, .kh-fpanel select").forEach(function (i) { i.addEventListener("change", label); });
    $$(".kh-ptoggle button").forEach(function (b) {
      b.addEventListener("click", function () {
        $$(".kh-ptoggle button").forEach(function (x) { x.classList.toggle("is-on", x === b); });
        $$(".kh-ptypes label").forEach(function (l) { l.hidden = l.dataset.grp !== b.dataset.grp; if (l.hidden) l.querySelector("input").checked = false; }); label();
      });
    });
    function label() {
      var mn = +F.min.value || 0, mx = +F.max.value || 0;
      $("#kh-fb-budget").textContent = mn || mx ? (mn ? inr(mn) : "Min") + " – " + (mx ? inr(mx) : "Max") : "Budget";
      var t = $$(".kh-ptypes input:checked").map(function (i) { return i.value; });
      $("#kh-fb-type").textContent = t.length ? t[0].split(" /")[0] + (t.length > 1 ? " +" + (t.length - 1) : "") : "Property type";
      var a = F.age.value; $("#kh-fb-age").textContent = a === "uc" ? "Under construction" : a === "ready" ? "Ready to move" : "Possession";
      var b = F.bhk.value; $("#kh-fb-bhk").textContent = b ? (b === "4" ? "4+" : b) + " BHK" : "BHK";
    }
    $("#kh-clear").addEventListener("click", function () { F.reset(); F.purpose.value = mode; F.min.value = ""; F.max.value = ""; label(); });
    F.addEventListener("submit", function (e) {
      e.preventDefault();
      var u = new URLSearchParams({ purpose: mode, city: city });
      ["q", "min", "max", "age", "bhk"].forEach(function (k) { if (F[k].value) u.set(k, F[k].value); });
      var t = $$(".kh-ptypes input:checked").map(function (i) { return i.value; }); if (t.length) u.set("type", t[0]);
      location.href = "/search/?" + u.toString();
    });
    budgets();

    // audience tabs
    $$(".kh-atab").forEach(function (t) {
      t.addEventListener("click", function () {
        $$(".kh-atab").forEach(function (x) { x.classList.toggle("is-on", x === t); x.setAttribute("aria-selected", x === t); });
        $$(".kh-apane").forEach(function (p) { p.hidden = p.dataset.pane !== t.dataset.tab; });
      });
    });

    // live data
    var done = false;
    function fill(rows) {
      if (done || !rows) return; done = true;
      var mine = rows.filter(function (r) { return r.city === city; }), real = mine.filter(function (r) { return !r.sample; });
      var n = function (f) { return mine.filter(f).length; };
      $$("[data-count]").forEach(function (el) {
        var k = el.dataset.count, v = 0;
        if (k === "all") v = mine.length; else if (k === "sale") v = n(function (r) { return r.purpose === "sell"; }); else if (k === "rent") v = n(function (r) { return r.purpose === "rent"; });
        else if (k === "real") v = real.length;
        else { var p = k.split(":"); v = n(function (r) { return (p[0] === "sale" ? r.purpose === "sell" : r.purpose === "rent") && (p[1] === "bhk" ? (p[2] === "4" ? r.bhk >= 4 : String(r.bhk) === p[2]) : p[1] === "loc" ? r.locality === decodeURIComponent(p[2]) : p[1] === "max" ? r.price <= +p[2] : p[1] === "min" ? r.price > +p[2] : true); }); }
        el.textContent = v;
      });
      // carousel
      var tabs = $("#kh-ftabs"), track = $("#kh-track");
      function draw(loc) {
        var list = mine.filter(function (r) { return !loc || r.locality === loc; }).sort(function (a, b) { return (!!a.sample - !!b.sample) || String(b.postedOn).localeCompare(String(a.postedOn)); }).slice(0, 12);
        track.innerHTML = list.length ? list.map(function (p, i) {
          return '<a class="kh-fc" href="/listing/?id=' + encodeURIComponent(p.id) + '"><span class="kh-fc-n">' + (i + 1) + "</span>" +
            '<div class="kh-fc-img" style="--h:' + ((p.lat || 1) * 997 % 360 | 0) + '"><span aria-hidden="true">' + (p.ptype.indexOf("villa") > 0 ? "🏡" : "🏢") + "</span>" + (p.sample ? '<b class="pr-sample">SAMPLE</b>' : "") +
            '<button type="button" class="kh-heart" data-pid="' + esc(p.id) + '" aria-label="Shortlist this property">♡</button></div>' +
            '<div class="kh-fc-b"><b>' + esc(window.kwPropPrice ? window.kwPropPrice(p) : inr(p.price)) + "</b><h3>" + esc(window.kwPropTitle ? window.kwPropTitle(p) : p.ptype) + "</h3><p>📍 " + esc(p.locality) + "</p><p class=\"kh-fc-m\">" + esc(p.area) + " sq ft · " + esc(p.furnish) + "</p></div></a>";
        }).join("") : '<p class="small-note">No properties here yet.</p>';
        paintHeartsOnly();
      }
      var locs = []; mine.forEach(function (r) { if (locs.indexOf(r.locality) < 0) locs.push(r.locality); });
      tabs.innerHTML = '<button type="button" class="is-on" data-loc="">All</button>' + locs.slice(0, 8).map(function (l) { return '<button type="button" data-loc="' + esc(l) + '">' + esc(l) + "</button>"; }).join("");
      tabs.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; $$("button", tabs).forEach(function (x) { x.classList.toggle("is-on", x === b); }); draw(b.dataset.loc); track.scrollLeft = 0; });
      draw("");
      $$(".kh-car-nav").forEach(function (b) { b.addEventListener("click", function () { track.scrollBy({ left: (b.dataset.dir === "next" ? 1 : -1) * track.clientWidth * 0.8, behavior: "smooth" }); }); });
    }
    document.addEventListener("kw:props", function (e) { fill(e.detail); });
    if (window.kwPropRows && window.kwPropRows()) fill(window.kwPropRows());
  }

  // valuation and other lead forms on the city page use the shared lead pipeline (script.js); nothing else to do here.
  paint();
})();
