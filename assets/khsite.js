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
        else { var p = k.split(":"); v = n(function (r) { return (p[0] === "sale" ? r.purpose === "sell" : r.purpose === "rent") && (p[1] === "bhk" ? (p[2] === "4" ? r.bhk >= 4 : String(r.bhk) === p[2]) : p[1] === "loc" ? r.locality === decodeURIComponent(p[2]) : p[1] === "max" ? r.price <= +p[2] : p[1] === "min" ? r.price > +p[2] : p[1] === "ready" ? (r.age && r.age !== "Under construction") : p[1] === "uc" ? r.age === "Under construction" : true); }); }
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
      welcome(rows, mine);
      var lt = $("#sy-loctabs");
      if (lt) lt.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        $$("button", lt).forEach(function (x) { x.classList.toggle("is-on", x === b); });
        var box = $("#sy-locs"), cards = $$(".sy-loc", box), key = b.dataset.sort;
        var cnt = function (el, k) { var v = el.querySelector('[data-count^="' + k + ':loc"]'); return v ? +v.textContent || 0 : 0; };
        cards.sort(function (a, b2) { return key === "all" ? 0 : cnt(b2, key) - cnt(a, key); }).forEach(function (el) { box.appendChild(el); });
      });
      $$(".kh-car-nav").forEach(function (b) { b.addEventListener("click", function () { track.scrollBy({ left: (b.dataset.dir === "next" ? 1 : -1) * track.clientWidth * 0.8, behavior: "smooth" }); }); });
    }
    document.addEventListener("kw:props", function (e) { fill(e.detail); });
    if (window.kwPropRows && window.kwPropRows()) fill(window.kwPropRows());
  }

  /* ------------------------------------------------------------------ welcome cards */
  function lastSearch() { try { return JSON.parse(localStorage.getItem("kh_last") || "null"); } catch (e) { return null; } }
  function welcome(rows, mine) {
    var city = CITY && CITY.dataset.city, last = lastSearch();
    if (FB && FB.user && $("#sy-wh")) $("#sy-wh").textContent = "Welcome back, " + (FB.user.displayName || "").split(" ")[0] + "!";
    else if ((last || LIST.length) && $("#sy-wh")) $("#sy-wh").textContent = "Welcome back!";
    // last search
    if (last && $("#sy-last")) {
      var u = new URLSearchParams(last.q), chips = [];
      if (u.get("bhk")) chips.push((u.get("bhk") === "4" ? "4+" : u.get("bhk")) + " BHK"); if (u.get("type")) chips.push(u.get("type").split(" /")[0]); if (u.get("q")) chips.push(u.get("q"));
      if (u.get("max")) chips.push("Under " + inr(+u.get("max"))); if (u.get("furnish")) chips.push(u.get("furnish"));
      $("#sy-last").innerHTML = '<div class="sy-lastbox"><p>🔍 ' + esc(last.h || "Your search") + "</p>" + (chips.length ? "<p>" + chips.map(function (c) { return '<span class="sy-pill sy-pill-y">' + esc(c) + "</span>"; }).join(" ") + "</p>" : "") + "</div>";
      $("#sy-last-link").href = "/search/?" + last.q;
    }
    // recommendations: same purpose/city/BHK as last search, or similar to shortlisted homes
    if ($("#sy-rec")) {
      var basis = null, recs = [];
      if (last) { var lu = new URLSearchParams(last.q); basis = { purpose: lu.get("purpose") || "sell", city: lu.get("city") || city, bhk: lu.get("bhk") }; }
      else if (LIST.length) { var f = rows.filter(function (r) { return r.id === LIST[0]; })[0]; if (f) basis = { purpose: f.purpose, city: f.city, bhk: String(f.bhk) }; }
      if (basis) recs = rows.filter(function (r) { return r.purpose === basis.purpose && (!basis.city || r.city === basis.city) && (!basis.bhk || String(r.bhk) === basis.bhk) && LIST.indexOf(r.id) < 0; }).slice(0, 3);
      if (recs.length) {
        $("#sy-rec").innerHTML = recs.map(function (r) { return '<a class="sy-mini" href="/listing/?id=' + encodeURIComponent(r.id) + '"><b>' + esc(window.kwPropPrice(r)) + "</b><span>" + esc(window.kwPropTitle(r)) + " · " + esc(r.locality) + (r.sample ? " · SAMPLE" : "") + "</span></a>"; }).join("");
        $("#sy-rec-link").href = "/search/?" + new URLSearchParams(Object.keys(basis).reduce(function (o, k) { if (basis[k]) o[k] = basis[k]; return o; }, {})).toString();
      }
    }
    // shortlist card
    if ($("#sy-short") && LIST.length) {
      var saved = LIST.map(function (id) { return rows.filter(function (r) { return r.id === id; })[0]; }).filter(Boolean).slice(0, 3);
      if (saved.length) $("#sy-short").innerHTML = saved.map(function (r) { return '<a class="sy-mini" href="/listing/?id=' + encodeURIComponent(r.id) + '"><b>' + esc(window.kwPropPrice(r)) + "</b><span>" + esc(window.kwPropTitle(r)) + " · " + esc(r.locality) + "</span></a>"; }).join("") + (LIST.length > 3 ? '<p class="sy-wsub">+' + (LIST.length - 3) + " more</p>" : "");
    }
    paintCmp();
  }

  /* ------------------------------------------------------------------ remember the last search */
  if (location.pathname === "/search/" || /^\/(sale|rent)\//.test(location.pathname)) {
    document.addEventListener("kw:props", function () {
      setTimeout(function () {
        var q = location.search.replace(/^\?/, "").replace(/(^|&)view=map/, ""), h = (document.getElementById("sy-h1") || {}).textContent || "";
        if (q || h) try { localStorage.setItem("kh_last", JSON.stringify({ q: q, h: h, at: Date.now() })); } catch (e) {}
      }, 400);
    });
  }

  /* ------------------------------------------------------------------ compare (up to 3) */
  var CK = "kh_compare";
  function cmpList() { try { return JSON.parse(localStorage.getItem(CK) || "[]").slice(0, 3); } catch (e) { return []; } }
  function cmpSave(a) { try { localStorage.setItem(CK, JSON.stringify(a.slice(0, 3))); } catch (e) {} }
  function paintCmp() {
    var a = cmpList();
    $$(".kh-cmp").forEach(function (b) { var on = a.indexOf(b.dataset.pid) >= 0; b.classList.toggle("is-on", on); b.textContent = on ? "✓ Added to compare" : "+ Compare"; });
    var bar = $("#kh-cmpbar");
    if (!bar) { bar = document.createElement("div"); bar.id = "kh-cmpbar"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", "Compare"); document.body.appendChild(bar); }
    bar.hidden = !a.length || location.pathname === "/compare/";
    bar.innerHTML = '<span><b>' + a.length + "</b> of 3 selected to compare</span>" + '<button type="button" class="link-btn" id="kh-cmpclear">Clear</button><a class="btn sy-btn-yellow" href="/compare/">Compare now</a>';
    if ($("#sy-cmp") && a.length) { var w = $("#sy-cmp .sy-wempty"); if (w) w.innerHTML = "<b>" + a.length + " of 3</b> properties added. Add up to 3, then compare."; }
    if ($("#kh-compare")) renderCompare();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".kh-cmp");
    if (b) {
      e.preventDefault(); e.stopPropagation();
      var a = cmpList(), i = a.indexOf(b.dataset.pid);
      if (i >= 0) a.splice(i, 1); else if (a.length >= 3) { toast("You can compare up to 3 properties. Remove one first."); return; } else a.push(b.dataset.pid);
      cmpSave(a); paintCmp(); if (i < 0) toast("Added to compare (" + a.length + " of 3)");
      return;
    }
    if (e.target.id === "kh-cmpclear") { cmpSave([]); paintCmp(); }
    var rm = e.target.closest("[data-cmp-rm]"); if (rm) { var a2 = cmpList().filter(function (x) { return x !== rm.dataset.cmpRm; }); cmpSave(a2); paintCmp(); }
    var vt = e.target.closest('a[href="#kh-val-tab"]'); if (vt) { e.preventDefault(); var t = document.getElementById("kh-val-tab"); if (t) { t.click(); t.scrollIntoView({ behavior: "smooth", block: "center" }); } }
  }, true);
  document.addEventListener("kw:props", paintCmp);
  function renderCompare() {
    var rows = window.kwPropRows ? window.kwPropRows() : null, box = $("#kh-compare"); if (!rows) return;
    var a = cmpList().map(function (id) { return rows.filter(function (r) { return r.id === id; })[0]; }).filter(Boolean);
    if (!a.length) { box.innerHTML = '<div class="pr-empty"><h3>Nothing to compare yet</h3><p>Tap <b>+ Compare</b> on up to 3 properties, then come back here.</p><a class="btn sy-btn-yellow" href="/search/">Browse properties</a></div>'; return; }
    var psf = function (r) { return r.purpose === "sell" && r.area ? "₹" + Math.round(r.price / r.area).toLocaleString("en-IN") : "—"; };
    var F = [["Price", function (r) { return window.kwPropPrice(r); }], ["Price per sq ft", psf], ["Type", function (r) { return r.ptype; }], ["BHK", function (r) { return r.bhk || "—"; }],
      ["Carpet area", function (r) { return r.area + " sq ft"; }], ["Locality", function (r) { return r.locality + ", " + r.city; }], ["Furnishing", function (r) { return r.furnish || "—"; }],
      ["Status", function (r) { return r.age === "Under construction" ? "Under construction" : r.age ? "Ready to move" : "—"; }], ["Age", function (r) { return r.age || "—"; }], ["Floor", function (r) { return r.floor || "—"; }],
      ["Bathrooms", function (r) { return r.bath || "—"; }], ["Parking", function (r) { return r.parking || "—"; }], ["Amenities", function (r) { return (r.amenities || []).join(", ") || "—"; }], ["Listing", function (r) { return r.sample ? "SAMPLE (not real)" : "Posted by owner"; }]];
    box.innerHTML = '<div class="kh-cmp-wrap"><table class="kh-cmp-t"><thead><tr><th scope="col"><span class="sr-only">Feature</span></th>' + a.map(function (r) {
      return '<th scope="col"><div class="kh-cmp-img" style="--h:' + ((r.lat || 1) * 997 % 360 | 0) + '">' + (r.ptype.indexOf("villa") > 0 ? "🏡" : "🏢") + "</div><a href=\"/listing/?id=" + encodeURIComponent(r.id) + '">' + esc(window.kwPropTitle(r)) + '</a><button type="button" class="link-btn" data-cmp-rm="' + esc(r.id) + '">Remove</button></th>';
    }).join("") + "</tr></thead><tbody>" + F.map(function (f) { return '<tr><th scope="row">' + f[0] + "</th>" + a.map(function (r) { return "<td>" + esc(f[1](r)) + "</td>"; }).join("") + "</tr>"; }).join("") +
      "<tr><th scope=\"row\"></th>" + a.map(function (r) { return '<td><a class="btn sy-btn-yellow" href="/listing/?id=' + encodeURIComponent(r.id) + '#property-enquiry-form">Contact</a></td>'; }).join("") + "</tr></tbody></table></div>";
  }
  paint();
  paintCmp();
})();

/* ---- App install (PWA) ---- */
(function () {
  if ("serviceWorker" in navigator && (location.protocol === "https:" || /^(127\.0\.0\.1|localhost)$/.test(location.hostname))) {
    var reg = function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); };
    if (document.readyState === "complete") reg(); else window.addEventListener("load", reg);
  }
  var deferred = null;
  var ua = navigator.userAgent || "";
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  function help(html) { each("[data-kh-help]", function (h) { h.innerHTML = html; h.hidden = false; }); }
  function installed() { each("[data-kh-installed]", function (n) { n.hidden = false; }); }
  if (standalone) installed();
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; document.documentElement.classList.add("kh-can-install"); });
  window.addEventListener("appinstalled", function () { deferred = null; installed(); try { window.dataLayer && dataLayer.push({ event: "app_installed" }); } catch (_) {} });
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("[data-kh-install]");
    if (!b) return;
    var want = b.getAttribute("data-kh-install");
    try { window.dataLayer && dataLayer.push({ event: "app_install_click", platform: want }); } catch (_) {}
    if (standalone) { installed(); return; }
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function (c) { if (c && c.outcome === "accepted") installed(); deferred = null; });
      return;
    }
    if (want === "ios" || isIOS) {
      help(isIOS ? "<b>On iPhone / iPad:</b> tap the <b>Share</b> button in Safari (square with an arrow), then <b>Add to Home Screen</b> and <b>Add</b>."
        : "<b>For iPhone / iPad:</b> scan the QR code with your iPhone camera, open the page in <b>Safari</b>, tap <b>Share</b>, then <b>Add to Home Screen</b>.");
    } else {
      help(/Android/.test(ua) ? "<b>On Android:</b> tap <b>&#8942;</b> at the top right of Chrome, then <b>Install app</b> or <b>Add to Home screen</b>."
        : "<b>For Android:</b> scan the QR code with your phone, open it in <b>Chrome</b>, then tap <b>&#8942;</b> and <b>Install app</b>. On this computer you can also install it from the install icon in Chrome's address bar.");
    }
  });
})();
