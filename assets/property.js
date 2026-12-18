/* Property section: owner listings (from the manager-reviewed proplist collection via auth.js), post-property and
   requirement forms, affordability and rent-vs-buy calculators. Demo listings only with ?demo=1, marked SAMPLE. */
(function () {
  "use strict";
  var qs = new URLSearchParams(location.search);
  try { if (qs.get("demo") === "1") sessionStorage.setItem("kwDemo", "1"); if (qs.get("demo") === "0") sessionStorage.removeItem("kwDemo"); } catch (e) {}
  var DEMO = false; try { DEMO = sessionStorage.getItem("kwDemo") === "1"; } catch (e) { DEMO = qs.get("demo") === "1"; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var num = function (v) { return +String(v || "").replace(/[^\d.]/g, "") || 0; };
  function inr(n) { n = Math.round(n); if (n >= 1e7) return "₹" + (n / 1e7).toFixed(2).replace(/\.?0+$/, "") + " crore"; if (n >= 1e5) return "₹" + (n / 1e5).toFixed(2).replace(/\.?0+$/, "") + " lakh"; return "₹" + n.toLocaleString("en-IN"); }
  var price = function (p) { return inr(p.price) + (p.purpose === "rent" ? "/month" : ""); };
  var title = function (p) { return (p.bhk ? p.bhk + " BHK " : "") + p.ptype + " for " + (p.purpose === "rent" ? "rent" : "sale"); };
  var ICON = { "Flat / apartment": "🏢", "Independent house / villa": "🏡", "Builder floor": "🏘️", "Plot / land": "🟩", "Shop / showroom": "🏬", "Office space": "🏢", "Warehouse / godown": "🏭" };

  var SAMPLES = (window.KW_SHOW_SAMPLES !== false && window.KW_PROP_SAMPLES) || [];
  var isS = function (p) { return p.sample || /^(demo|sample)-/.test(p.id); };
  var psf = function (p) { return p.purpose === "sell" && p.area ? Math.round(p.price / p.area) : 0; };
  var status = function (p) { return p.age === "Under construction" ? "Under construction" : p.age ? "Ready to move" : ""; };
  var heart = function (p) { return window.KH_SITE ? '<button type="button" class="kh-heart" data-pid="' + esc(p.id) + '" aria-label="Shortlist this property" aria-pressed="false">♡</button>' : ""; };
  var img = function (p, cls) { return '<div class="' + cls + '" style="--h:' + ((p.lat || 1) * 997 % 360 | 0) + '"><span aria-hidden="true">' + (ICON[p.ptype] || "🏠") + "</span>" + (isS(p) ? '<b class="pr-sample">SAMPLE</b>' : "") + heart(p) + "</div>"; };

  function card(p) {
    var href = "/listing/?id=" + encodeURIComponent(p.id);
    return '<article class="sy-card" data-id="' + esc(p.id) + '"><a href="' + href + '" class="sy-card-img">' + img(p, "sy-img") + "</a>" +
      '<div class="sy-card-b"><div class="sy-card-top"><div><a href="' + href + '"><h3>' + esc(title(p)) + "</h3></a><p class=\"sy-loc\">📍 " + esc(p.locality) + ", " + esc(p.city) + "</p></div>" +
      '<div class="sy-pr"><b>' + esc(price(p)) + "</b>" + (psf(p) ? "<span>₹" + psf(p).toLocaleString("en-IN") + "/sq ft</span>" : "") + "</div></div>" +
      '<dl class="sy-facts"><div><dt>Carpet area</dt><dd>' + esc(p.area) + " sq ft</dd></div><div><dt>Status</dt><dd>" + esc(status(p) || "—") + "</dd></div>" +
      "<div><dt>Furnishing</dt><dd>" + esc(p.furnish || "—") + "</dd></div><div><dt>Floor</dt><dd>" + esc(p.floor || "—") + "</dd></div></dl>" +
      '<div class="sy-card-f"><span class="pr-by">' + (isS(p) ? "Sample listing · not real" : "Posted by owner") + (p.postedOn ? " · " + esc(p.postedOn) : "") + "</span>" +
      (window.KH_SITE ? '<button type="button" class="kh-cmp" data-pid="' + esc(p.id) + '">+ Compare</button>' : "") + '<a class="btn btn-accent btn-sm" href="' + href + '#property-enquiry-form">Contact</a></div></div></article>';
  }
  function mini(p) { return '<a class="pr-item" href="/listing/?id=' + encodeURIComponent(p.id) + '">' + img(p, "pr-img") + '<div class="pr-body"><b class="pr-price">' + esc(price(p)) + "</b><h3>" + esc(title(p)) + "</h3><p>" + esc(p.locality) + ", " + esc(p.city) + '</p><p class="pr-meta">' + esc(p.area) + " sq ft · " + esc(p.furnish) + "</p></div></a>"; }

  function match(p, f) {
    if (f.purpose && p.purpose !== f.purpose) return false;
    if (f.city && p.city !== f.city) return false;
    if (f.type && p.ptype !== f.type) return false;
    if (f.bhk && (f.bhk === "4" ? (p.bhk || 0) < 4 : String(p.bhk) !== f.bhk)) return false;
    if (f.q && (p.locality + " " + p.city).toLowerCase().indexOf(f.q.toLowerCase()) < 0) return false;
    if (num(f.min) && p.price < num(f.min)) return false;
    if (num(f.max) && p.price > num(f.max)) return false;
    if (f.furnish && p.furnish !== f.furnish) return false;
    if (f.age === "uc" && p.age !== "Under construction") return false;
    if (f.age === "ready" && (!p.age || p.age === "Under construction")) return false;
    return true;
  }

  var ROWS = null;
  function init(rows) {
    ROWS = (rows || []).concat(DEMO || window.KW_SHOW_SAMPLES !== false ? SAMPLES : []);
    var latest = $("#pr-latest");
    if (latest) {
      var lc = latest.dataset.city, src = lc ? ROWS.filter(function (p) { return p.city === lc; }) : ROWS;
      var real = src.filter(function (p) { return !isS(p); }), pool = real.length >= 6 ? real : real.concat(src.filter(isS));
      var l = pool.slice().sort(function (a, b) { return (isS(a) - isS(b)) || String(b.postedOn).localeCompare(String(a.postedOn)); }).slice(0, +latest.dataset.limit || 6);
      latest.innerHTML = l.length ? l.map(mini).join("") : '<div class="pr-empty"><p>No owner listings yet. <a href="/post/">Post yours free</a>.</p></div>';
    }
    if ($("#pr-grid")) renderSearch();
    if ($("#pr-detail")) renderDetail();
    document.dispatchEvent(new CustomEvent("kw:props", { detail: ROWS }));
  }
  window.kwPropInit = init;
  window.kwPropCard = card; window.kwPropMini = mini; window.kwPropTitle = title; window.kwPropPrice = price;
  window.kwPropRows = function () { return ROWS; };

  /* ---- search: list and map views ---- */
  var F = $("#pr-filter"), SY = $("#sy"), PAGE = 20, shown = PAGE, VIEW = qs.get("view") === "map" ? "map" : "list", MAP = null, LAYER = null, LAST = [];
  function filters() { var o = {}; if (F) new FormData(F).forEach(function (v, k) { o[k] = String(v).trim(); }); return o; }
  function heading(f) {
    var t = f.type === "Flat / apartment" ? "Apartments" : f.type === "Independent house / villa" ? "Houses and villas" : f.type ? f.type.split(" /")[0] + "s" : "Properties";
    return (f.bhk ? (f.bhk === "4" ? "4+" : f.bhk) + " BHK " + t.toLowerCase() : t) + (f.purpose === "rent" ? " for rent" : " for sale") + (f.city ? " in " + f.city : "") + (f.q ? " near " + f.q : "");
  }
  function renderSearch() {
    var f = filters(), s = $("#pr-sort").value;
    var rows = ROWS.filter(function (p) { return match(p, f); });
    rows.sort(function (a, b) {
      if (s === "rel") return (isS(a) - isS(b)) || String(b.postedOn).localeCompare(String(a.postedOn));
      return s === "low" ? a.price - b.price : s === "high" ? b.price - a.price : s === "psf" ? psf(a) - psf(b) : s === "area" ? (b.area || 0) - (a.area || 0) : String(b.postedOn).localeCompare(String(a.postedOn));
    });
    LAST = rows;
    var h = heading(f); if ($("#sy-h1")) $("#sy-h1").textContent = h; document.title = h + " | Kakani Wealth";
    $("#pr-count").textContent = rows.length + (rows.length === 1 ? " property" : " properties");
    $("#pr-grid").innerHTML = rows.slice(0, VIEW === "map" ? rows.length : shown).map(card).join("");
    $("#pr-empty").hidden = rows.length > 0;
    if ($("#sy-more")) $("#sy-more").hidden = VIEW === "map" || rows.length <= shown;
    $$(".sy-chip").forEach(function (c) { c.classList.toggle("is-on", c.dataset.bhk === f.bhk); });
    if (VIEW === "map") drawMap();
  }
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function sync() { var u = new URLSearchParams(); new FormData(F).forEach(function (v, k) { if (String(v).trim()) u.set(k, v); }); if (VIEW === "map") u.set("view", "map"); history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : "")); }
  function setView(v) {
    VIEW = v; $$(".sy-view button").forEach(function (b) { var on = b.dataset.view === v; b.classList.toggle("is-on", on); b.setAttribute("aria-selected", on); });
    SY.classList.toggle("sy-is-map", v === "map"); $("#sy-map").hidden = v !== "map"; sync(); if (ROWS) renderSearch();
  }
  function leaflet(cb) {
    if (window.L) return cb();
    var sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"; sc.crossOrigin = "anonymous";
    sc.onload = cb; sc.onerror = function () { $("#sy-leaf").innerHTML = '<p class="small-note" style="padding:20px">The map could not load. Check your connection and try again.</p>'; };
    document.head.appendChild(sc);
  }
  function drawMap() {
    leaflet(function () {
      var L = window.L;
      if (!MAP) {
        MAP = L.map("sy-leaf", { scrollWheelZoom: true }).setView([19.07, 72.88], 11);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(MAP);
      }
      MAP.invalidateSize();
      if (LAYER) LAYER.remove();
      var pts = LAST.filter(function (p) { return p.lat && p.lng; });
      LAYER = L.layerGroup(pts.map(function (p) {
        var short = p.price >= 1e7 ? "₹" + (p.price / 1e7).toFixed(1) + "Cr" : p.price >= 1e5 ? "₹" + (p.price / 1e5).toFixed(0) + "L" : "₹" + Math.round(p.price / 1e3) + "K";
        var m = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: "sy-pin" + (isS(p) ? " is-sample" : ""), html: "<span>" + short + "</span>", iconSize: null }) });
        m.bindPopup('<div class="sy-pop"><b>' + esc(price(p)) + "</b><br>" + esc(title(p)) + "<br>" + esc(p.locality) + ", " + esc(p.city) + (isS(p) ? '<br><i>SAMPLE, not real</i>' : "") + '<br><a href="/listing/?id=' + encodeURIComponent(p.id) + '">View details ›</a></div>');
        m.on("mouseover", function () { var c = document.querySelector('.sy-card[data-id="' + p.id + '"]'); if (c) c.classList.add("is-hl"); });
        m.on("mouseout", function () { $$(".sy-card.is-hl").forEach(function (c) { c.classList.remove("is-hl"); }); });
        m._kw = p.id; return m;
      })).addTo(MAP);
      var fit = function () { try { MAP.invalidateSize(); if (pts.length && MAP.getSize().x > 0) MAP.fitBounds(L.latLngBounds(pts.map(function (p) { return [p.lat, p.lng]; })).pad(0.15), { maxZoom: 14 }); } catch (e) {} };
      fit(); setTimeout(fit, 120);
      window.kwMapPins = pts.length;
    });
  }
  if (F && SY) {
    var pre = {}; try { pre = JSON.parse(SY.dataset.preset || "{}"); } catch (e) {}
    ["purpose", "city", "q", "type", "bhk", "max", "min", "furnish", "age"].forEach(function (k) {
      var v = qs.get(k) || pre[k]; if (!v || !F.elements[k]) return;
      if (k === "purpose") { F.querySelector('[name=purpose][value="' + v + '"]').checked = true; } else F.elements[k].value = v;
    });
    var go = function () { shown = PAGE; sync(); if (ROWS) renderSearch(); };
    F.addEventListener("change", go); F.addEventListener("submit", function (e) { e.preventDefault(); go(); });
    var t; F.elements.q.addEventListener("input", function () { clearTimeout(t); t = setTimeout(go, 300); });
    $$(".sy-chip").forEach(function (c) { c.addEventListener("click", function () { F.elements.bhk.value = F.elements.bhk.value === c.dataset.bhk ? "" : c.dataset.bhk; go(); }); });
    $("#sy-reset").addEventListener("click", function () { F.reset(); F.elements.bhk.value = ""; go(); });
    $("#pr-sort").addEventListener("change", function () { if (ROWS) renderSearch(); });
    $$(".sy-view button").forEach(function (b) { b.addEventListener("click", function () { setView(b.dataset.view); }); });
    $("#sy-more").addEventListener("click", function () { shown += PAGE; renderSearch(); });
    $("#pr-grid").addEventListener("mouseover", function (e) {
      var c = e.target.closest(".sy-card"); if (!c || !LAYER) return;
      LAYER.eachLayer(function (m) { var el = m.getElement && m.getElement(); if (el) el.classList.toggle("is-hl", m._kw === c.dataset.id); });
    });
    if (VIEW === "map") setView("map");
  }

  /* ---- detail page ---- */
  function emi(P, r, n) { r = r / 1200; return r ? P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1) : P / n; }
  function renderDetail() {
    var id = qs.get("id"), p = ROWS.filter(function (x) { return x.id === id; })[0], box = $("#pr-detail");
    if (!p) { box.innerHTML = '<div class="pr-empty"><h3>This listing is not available</h3><p>It may have been sold, rented or removed by the owner.</p><a class="btn btn-accent" href="/search/">Search other homes</a></div>'; return; }
    box.innerHTML = ""; $("#pr-dwrap").hidden = false;
    document.title = title(p) + " in " + p.locality + ", " + p.city + " | Kakani Wealth";
    if ($("#pr-h1")) $("#pr-h1").textContent = title(p) + " in " + p.locality + ", " + p.city;
    $("#pr-prod").value = "Property " + p.id + ": " + title(p) + ", " + p.locality + ", " + p.city;
    var kv = [["Price", price(p)], ["Price per sq ft", psf(p) ? "₹" + psf(p).toLocaleString("en-IN") : "—"], ["Configuration", p.bhk ? p.bhk + " BHK" : "—"], ["Carpet area", p.area ? p.area + " sq ft" : "—"],
      ["Bathrooms", p.bath || "—"], ["Furnishing", p.furnish || "—"], ["Status", status(p) || "—"], ["Age", p.age || "—"], ["Floor", p.floor || "—"], ["Facing", p.facing || "—"], ["Parking", p.parking || "—"], ["Posted", p.postedOn || "—"]];
    var loan = p.purpose === "sell" ? '<div class="pr-loan"><h3>Home loan estimate</h3><p>With 20% down payment, a loan of <b>' + inr(p.price * 0.8) + "</b> over 20 years at 8.5% a year is about <b>" + inr(emi(p.price * 0.8, 8.5, 240)) + "/month</b>. Lenders' rates differ.</p>" +
      '<a class="btn btn-outline" href="https://kakaniwealth.com/loans/check-eligibility/?type=home">Check home loan eligibility</a> <a href="https://kakaniwealth.com/loans/home-loan/">Compare home loan rates ›</a></div>' : "";
    $("#pr-dmain").innerHTML = '<div class="sy-gal">' + img(p, "pr-hero-img") + '<div class="sy-gal-s">' + img(p, "sy-th") + img(p, "sy-th") + "</div></div>" +
      (isS(p) ? '<p class="sy-sample-note"><b>SAMPLE LISTING (TEST ONLY):</b> this is an illustration. It is not a real property and is not available.</p>' : "") +
      '<div class="sy-dhead"><div><p class="sy-dtitle" aria-hidden="true">' + esc(title(p)) + '</p><p class="sy-loc">📍 ' + esc(p.locality) + ", " + esc(p.city) + ' · <span class="pr-by">' + (isS(p) ? "Sample" : "Posted by owner") + "</span></p></div>" +
      '<p class="pr-price pr-big-price">' + esc(price(p)) + "</p></div>" +
      '<nav class="sy-dtabs"><a href="#d-ov">Overview</a><a href="#d-am">Amenities</a><a href="#d-loc">Location</a><a href="#d-loan">Home loan</a></nav>' +
      '<h3 id="d-ov">Overview</h3><dl class="pr-kv">' + kv.map(function (r) { return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>"; }).join("") + "</dl>" +
      (p.about ? "<p>" + esc(p.about) + "</p>" : "") +
      '<h3 id="d-am">Amenities</h3>' + ((p.amenities || []).length ? '<ul class="sy-am">' + p.amenities.map(function (a) { return "<li>✓ " + esc(a) + "</li>"; }).join("") + "</ul>" : "<p>Not listed.</p>") +
      '<h3 id="d-loc">Location</h3>' + (p.lat ? '<div id="sy-dmap" class="sy-dmap" aria-label="Map"></div><p class="small-note">Pin shows the approximate locality, not the exact address.</p>' : "<p>" + esc(p.locality) + ", " + esc(p.city) + "</p>") +
      '<div id="d-loan">' + loan + "</div>" +
      '<div class="pr-check"><h3>Before you pay a token amount</h3><ul><li>See the original sale deed / title documents and match the owner\'s ID.</li><li>Check society NOC, property tax receipts and the occupancy certificate.</li><li>For under-construction homes, check the project on the state <a href="/rera-check/">RERA portal</a>.</li><li>Never pay cash or transfer money before a written agreement.</li></ul></div>';
    if (p.lat) leaflet(function () {
      var el = document.getElementById("sy-dmap"); if (!el || el._leaflet_id) return;
      var L = window.L, m = L.map(el, { scrollWheelZoom: false }).setView([p.lat, p.lng], 14);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(m);
      L.circle([p.lat, p.lng], { radius: 400, color: "#1d4ed8" }).addTo(m);
    });
    var sim = ROWS.filter(function (x) { return x.id !== p.id && x.city === p.city && x.purpose === p.purpose; }).slice(0, 4);
    if (sim.length) { $("#pr-sim-h") && ($("#pr-sim-h").hidden = false); $("#pr-sim") && ($("#pr-sim").innerHTML = sim.map(mini).join("")); }
    if (window.kwEvent) window.kwEvent("property_view", { product: p.purpose, label: p.city });
  }

  if (!window.KW_FIREBASE || !window.KW_FIREBASE.apiKey) { if ($("#pr-grid") || $("#pr-latest") || $("#pr-detail") || $("#kh-props")) init([]); }
  else if (window.kwProps) init(window.kwProps);
  else if ($("#kh-props") && !$("#pr-grid") && !$("#pr-latest") && !$("#pr-detail")) { /* filled when auth.js delivers rows */ }
  else setTimeout(function () { if (!ROWS && ($("#pr-grid") || $("#pr-latest") || $("#pr-detail") || $("#kh-props"))) init(window.kwProps || []); }, 6000);

  /* ---- post property: pack details into the lead (owner contact never goes into the public list) ---- */
  var post = $("#property-post-form");
  if (post) post.addEventListener("submit", function (e) {
    e.preventDefault(); e.stopImmediatePropagation();
    var d = new FormData(post), g = function (k) { return String(d.get(k) || "").trim(); }, out = post.querySelector(".cf-out");
    var err = function (m) { if (!out) { out = document.createElement("div"); out.className = "cf-out"; out.setAttribute("role", "status"); post.appendChild(out); } out.innerHTML = '<p class="cf-err">' + m + "</p>"; };
    if (!g("p_loc") || !num(g("p_area")) || !num(g("p_price"))) return err("Please fill locality, area and price.");
    if (/\d{10}/.test(g("p_desc").replace(/\D/g, "").length >= 10 ? g("p_desc").replace(/[\s-]/g, "") : "")) return err("Please don't put phone numbers in the description.");
    if (!d.get("p_owner")) return err("Please confirm you are the owner or authorised by the owner.");
    var note = [g("p_purpose") === "rent" ? "RENT OUT" : "SELL", g("p_type"), (g("p_bhk") !== "0" ? g("p_bhk") + " BHK" : ""), g("p_loc"), num(g("p_area")) + " sqft",
      "₹" + num(g("p_price")) + (g("p_purpose") === "rent" ? "/mo" : ""), g("p_furn"), g("p_age"), g("p_floor") ? "Floor " + g("p_floor") : "", g("p_desc")].filter(Boolean).join(" | ");
    window.kwSubmitLead(post, { product: "Post property: " + (g("p_purpose") === "rent" ? "rent out" : "sell"), note: note.slice(0, 500), purpose: g("p_type") });
  }, true);

  var req = $("#property-requirement-form");
  if (req) req.addEventListener("submit", function (e) {
    e.preventDefault(); e.stopImmediatePropagation();
    var d = new FormData(req), g = function (k) { return String(d.get(k) || "").trim(); };
    var note = [g("purpose"), g("p_type"), g("p_bhk") + " BHK", g("p_loc"), g("p_budget"), "Loan: " + g("p_loan")].filter(Boolean).join(" | ");
    window.kwSubmitLead(req, { product: "Property requirement: " + g("purpose").toLowerCase(), note: note.slice(0, 500) });
  }, true);

  /* ---- calculators ---- */
  function calc(id, fn) {
    var box = $(id); if (!box) return;
    var run = function () { var v = {}; box.querySelectorAll("input").forEach(function (i) { v[i.name] = num(i.value); }); box.querySelector(".pr-calc-out").innerHTML = fn(v); };
    box.addEventListener("input", run); run();
  }
  var kvh = function (rows) { return '<dl class="pr-kv">' + rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + "</dl>"; };
  calc("#pr-aff", function (v) {
    var n = Math.max(1, v.yrs) * 12, r = v.rate / 1200, cap = Math.max(0, v.inc * v.foir / 100 - v.emi);
    var loanByEmi = r ? cap * (Math.pow(1 + r, n) - 1) / (r * Math.pow(1 + r, n)) : cap * n;
    var byDown = v.sav / 0.2, byEmi = loanByEmi + v.sav, priceMax = Math.min(byEmi, byDown);
    var loan = Math.max(0, priceMax - v.sav);
    return '<p class="pr-res-h">You may afford a home of about</p><p class="pr-res">' + inr(priceMax) + "</p>" +
      kvh([["EMI you can carry", inr(cap) + "/month"], ["Loan this EMI supports", inr(loanByEmi)], ["Loan needed at that price", inr(loan)], ["Limit set by", byDown < byEmi ? "Down payment (80% loan-to-value assumed)" : "EMI capacity"]]) +
      '<a class="btn btn-accent" href="https://kakaniwealth.com/loans/check-eligibility/?type=home">Check home loan eligibility</a>';
  });
  (function () {
    var box = $("#pr-int"); if (!box) return;
    var run = function () {
      var g = function (n) { return num(box.querySelector("[name=" + n + "]").value); };
      var area = g("area"), rate = g("pkg"), scope = +box.querySelector("[name=scope]").value || 1, total = area * rate * scope;
      box.querySelector(".pr-calc-out").innerHTML = '<p class="pr-res-h">Rough interiors budget</p><p class="pr-res">' + inr(total * 0.85) + " – " + inr(total * 1.15) + "</p>" +
        kvh([["Area used", area + " sq ft"], ["Rate assumed", "₹" + rate.toLocaleString("en-IN") + "/sq ft"], ["Scope", Math.round(scope * 100) + "% of full home"]]) +
        '<a class="btn btn-accent" href="#in-form">Get a call</a>';
    };
    box.addEventListener("input", run); box.addEventListener("change", run); run();
  })();
  calc("#pr-rvb", function (v) {
    var n = Math.max(1, v.yrs), dp = v.price * v.dp / 100, L = v.price - dp, r = v.rate / 1200, m = 240, e = emi(L, v.rate, m);
    var bal = L, rent = v.rent, rentPaid = 0, renterPot = dp, buyerPot = 0, i;
    for (i = 0; i < n * 12; i++) {
      if (i && i % 12 === 0) rent *= 1 + v.ri / 100;
      var monthlyEmi = i < m ? e : 0; if (i < m) bal = bal * (1 + r) - e;
      rentPaid += rent; renterPot = renterPot * (1 + v.inv / 1200) + Math.max(0, monthlyEmi - rent);
      buyerPot = buyerPot * (1 + v.inv / 1200) + Math.max(0, rent - monthlyEmi);
    }
    var home = v.price * Math.pow(1 + v.pg / 100, n), buyNet = home - Math.max(0, bal) + buyerPot, rentNet = renterPot;
    var win = buyNet >= rentNet ? "Buying" : "Renting";
    return '<p class="pr-res-h">After ' + n + " years, " + win.toLowerCase() + " leaves you better off by</p><p class=\"pr-res\">" + inr(Math.abs(buyNet - rentNet)) + "</p>" +
      kvh([["Home loan EMI", inr(e) + "/month"], ["Home value then", inr(home)], ["Loan still owed", inr(Math.max(0, bal))], ["Buyer's net worth", inr(buyNet)],
        ["Total rent paid", inr(rentPaid)], ["Renter's invested savings", inr(rentNet)]]);
  });
})();
