/* Kakani Homes interior cost calculators: step-by-step wizards. Rates are Kakani Homes' own rough planning assumptions
   (shown on screen), not quotes. The estimate is sent with the enquiry so the team can follow up. */
(function () {
  "use strict";
  var root = document.querySelector("[data-khcalc]"); if (!root) return;
  var $ = function (s, r) { return (r || root).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || root).querySelectorAll(s)); };
  var KIND = root.dataset.khcalc;
  function inr(n) { n = Math.round(n / 1000) * 1000; if (n >= 1e7) return "₹" + +(n / 1e7).toFixed(2) + " Cr"; if (n >= 1e5) return "₹" + +(n / 1e5).toFixed(2) + " L"; return "₹" + n.toLocaleString("en-IN"); }
  var num = function (v) { return Math.max(0, +String(v || "").replace(/[^\d.]/g, "") || 0); };

  var PKG = {
    essential: { name: "Essential", kitchen: 1500, wardrobe: 1200, ceiling: 95, note: "MDF / HDHMR board, laminate finish, granite top, basic hardware" },
    premium: { name: "Premium", kitchen: 2200, wardrobe: 1800, ceiling: 130, note: "BWP plywood, high-gloss laminate, granite or quartz top, soft-close hardware" },
    luxury: { name: "Luxury", kitchen: 3200, wardrobe: 2800, ceiling: 180, note: "BWP plywood, acrylic or PU finish, quartz top, premium hardware" }
  };
  var SHAPES = {
    straight: { walls: 1, label: "Straight", def: [10] },
    l: { walls: 2, label: "L-shaped", def: [10, 8] },
    u: { walls: 3, label: "U-shaped", def: [8, 10, 8] },
    parallel: { walls: 2, label: "Parallel", def: [10, 10] },
    island: { walls: 2, label: "Island", def: [10, 8] }
  };
  var ADDON = { kitchen: { chimney: ["Chimney and hob", 45000], tall: ["Tall unit (pantry or appliance)", 40000], loft: ["Loft cabinets above", 25000], acc: ["Accessories (cutlery, corner, bottle pull-outs)", 30000] },
               wardrobe: { inner: ["Inner accessories (drawers, pull-outs, locker)", 15000], mirror: ["Mirror on a shutter", 8000], light: ["Profile lights inside", 6000] } };

  var st = { step: 0, shape: "l", walls: [10, 8], pkg: "premium", addons: {}, wtype: "sliding", width: 6, height: 7, loft: true, count: 1, bhk: "2", rooms: {}, area: 120 };
  var steps = $$(".kc-step"), dots = $$(".kc-dot");

  function go(i) {
    st.step = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach(function (s, j) { s.hidden = j !== st.step; });
    dots.forEach(function (d, j) { d.classList.toggle("is-on", j === st.step); d.classList.toggle("is-done", j < st.step); d.setAttribute("aria-current", j === st.step ? "step" : "false"); });
    $(".kc-back").hidden = st.step === 0;
    var last = st.step === steps.length - 1; $(".kc-next").hidden = last;
    if (last) result();
    if (window.kwEvent) window.kwEvent("calculator_use", { label: KIND + ":step" + (st.step + 1) });
    var top = root.getBoundingClientRect().top + window.scrollY - 90; if (window.scrollY > top) window.scrollTo({ top: top, behavior: "smooth" });
  }
  function valid() {
    var err = "";
    if (KIND === "kitchen" && st.step === 1) { if (st.walls.some(function (w) { return !(w >= 3 && w <= 40); })) err = "Enter each wall length between 3 and 40 ft."; }
    if (KIND === "wardrobe" && st.step === 1) { if (!(st.width >= 2 && st.width <= 30) || !(st.height >= 5 && st.height <= 10)) err = "Width 2–30 ft and height 5–10 ft, please."; }
    if (KIND === "ceiling" && st.step === 0) { if (!(st.area >= 20 && st.area <= 5000)) err = "Enter an area between 20 and 5,000 sq ft."; }
    $(".kc-err").textContent = err; return !err;
  }
  $(".kc-next").addEventListener("click", function () { if (valid()) go(st.step + 1); });
  $(".kc-back").addEventListener("click", function () { go(st.step - 1); });
  dots.forEach(function (d, j) { d.addEventListener("click", function () { if (j < st.step || valid()) go(j); }); });

  // option cards
  root.addEventListener("click", function (e) {
    var o = e.target.closest("[data-opt]"); if (!o) return;
    var k = o.dataset.opt, v = o.dataset.val;
    $$('[data-opt="' + k + '"]').forEach(function (x) { x.classList.toggle("is-on", x === o); x.setAttribute("aria-checked", x === o); });
    if (k === "shape") { st.shape = v; st.walls = SHAPES[v].def.slice(); drawWalls(); }
    else if (k === "pkg") st.pkg = v;
    else if (k === "wtype") st.wtype = v;
    else if (k === "bhk") { st.bhk = v; drawRooms(); }
    if (o.dataset.auto) setTimeout(function () { go(st.step + 1); }, 150);
  });
  root.addEventListener("change", function (e) {
    var t = e.target;
    if (t.dataset.addon) st.addons[t.dataset.addon] = t.checked;
    if (t.dataset.room) st.rooms[t.dataset.room] = t.type === "checkbox" ? t.checked : num(t.value);
    if (t.name === "loft") st.loft = t.checked;
  });
  root.addEventListener("input", function (e) {
    var t = e.target;
    if (t.dataset.wall != null) st.walls[+t.dataset.wall] = num(t.value);
    if (t.name === "width") st.width = num(t.value);
    if (t.name === "height") st.height = num(t.value);
    if (t.name === "count") st.count = Math.max(1, Math.min(6, num(t.value) || 1));
    if (t.name === "area") st.area = num(t.value);
    if (t.dataset.room) st.rooms[t.dataset.room] = num(t.value);
  });

  function drawWalls() {
    var box = $("#kc-walls"); if (!box) return;
    var names = ["Wall A", "Wall B", "Wall C"];
    box.innerHTML = st.walls.map(function (w, i) { return '<label>' + names[i] + ' (ft)<input type="number" inputmode="decimal" min="3" max="40" step="0.5" data-wall="' + i + '" value="' + w + '"></label>'; }).join("") +
      '<p class="small-note">Measure along the wall where base cabinets will go. ' + (st.shape === "island" ? "Wall B is the island length." : st.shape === "parallel" ? "Wall B is the opposite counter." : "") + "</p>";
    $(".kc-shape-name") && ($(".kc-shape-name").textContent = SHAPES[st.shape].label);
  }
  var ROOMS = {
    kitchen: ["Modular kitchen", { "1": 1, "2": 1, "3": 1, "4": 1 }], wardrobe: ["Wardrobes", { "1": 1, "2": 2, "3": 3, "4": 4 }], tv: ["TV unit", { "1": 1, "2": 1, "3": 1, "4": 2 }],
    bed: ["Beds with storage", { "1": 1, "2": 2, "3": 3, "4": 4 }], ceiling: ["False ceiling (rooms)", { "1": 2, "2": 3, "3": 4, "4": 5 }], study: ["Study unit", { "1": 0, "2": 0, "3": 1, "4": 1 }],
    pooja: ["Pooja unit", { "1": 0, "2": 1, "3": 1, "4": 1 }], shoe: ["Shoe rack and foyer", { "1": 1, "2": 1, "3": 1, "4": 1 }], crockery: ["Crockery unit", { "1": 0, "2": 1, "3": 1, "4": 1 }], paint: ["Painting (whole home)", { "1": 1, "2": 1, "3": 1, "4": 1 }]
  };
  // unit cost per item at premium level (scaled by package); kitchen and paint scale by BHK
  var UNIT = { kitchen: 220000, wardrobe: 120000, tv: 60000, bed: 70000, ceiling: 45000, study: 45000, pooja: 40000, shoe: 30000, crockery: 50000, paint: 45000 };
  var SCALE = { essential: 0.7, premium: 1, luxury: 1.5 };
  function drawRooms() {
    var box = $("#kc-rooms"); if (!box) return;
    box.innerHTML = Object.keys(ROOMS).map(function (k) {
      var d = ROOMS[k][1][st.bhk]; st.rooms[k] = d;
      return '<label class="kc-room"><span>' + ROOMS[k][0] + '</span><input type="number" min="0" max="8" inputmode="numeric" data-room="' + k + '" value="' + d + '" aria-label="' + ROOMS[k][0] + ' quantity"></label>';
    }).join("");
  }

  function calc() {
    var p = PKG[st.pkg], rows = [], base = 0;
    if (KIND === "kitchen") {
      var run = st.walls.reduce(function (a, b) { return a + b; }, 0), corners = st.shape === "l" ? 1 : st.shape === "u" ? 2 : 0;
      var baseArea = Math.max(0, run - corners * 2) * 2.75, wallArea = (st.shape === "island" ? st.walls[0] : run) * 0.7 * 2.25, area = baseArea + wallArea;
      base = area * p.kitchen; rows.push(["Cabinets (" + Math.round(area) + " sq ft at ₹" + p.kitchen.toLocaleString("en-IN") + ")", base]);
      Object.keys(ADDON.kitchen).forEach(function (k) { if (st.addons[k]) { var c = ADDON.kitchen[k][1] * SCALE[st.pkg]; rows.push([ADDON.kitchen[k][0], c]); base += c; } });
      return { rows: rows, total: base, sum: SHAPES[st.shape].label + " kitchen, walls " + st.walls.join("+") + " ft, " + p.name };
    }
    if (KIND === "wardrobe") {
      var sh = st.width * st.height * st.count, rate = p.wardrobe * (st.wtype === "sliding" ? 1.12 : st.wtype === "walkin" ? 1.25 : 1);
      base = sh * rate; rows.push(["Wardrobe (" + Math.round(sh) + " sq ft of shutter)", base]);
      if (st.loft) { var lf = st.width * 2 * st.count * p.wardrobe * 0.8; rows.push(["Loft above", lf]); base += lf; }
      Object.keys(ADDON.wardrobe).forEach(function (k) { if (st.addons[k]) { var c = ADDON.wardrobe[k][1] * st.count * SCALE[st.pkg]; rows.push([ADDON.wardrobe[k][0], c]); base += c; } });
      return { rows: rows, total: base, sum: st.count + " × " + st.wtype + " wardrobe " + st.width + "×" + st.height + " ft" + (st.loft ? " + loft" : "") + ", " + p.name };
    }
    if (KIND === "ceiling") {
      base = st.area * p.ceiling; rows.push(["False ceiling (" + Math.round(st.area) + " sq ft at ₹" + p.ceiling + ")", base]);
      var lights = Math.ceil(st.area / 40) * 900 * SCALE[st.pkg]; rows.push(["Cove and spot lights (about " + Math.ceil(st.area / 40) + ")", lights]); base += lights;
      return { rows: rows, total: base, sum: Math.round(st.area) + " sq ft false ceiling, " + p.name };
    }
    // full home
    var bhkMul = { "1": 0.75, "2": 1, "3": 1.25, "4": 1.5 }[st.bhk];
    Object.keys(ROOMS).forEach(function (k) {
      var q = st.rooms[k] || 0; if (!q) return;
      var c = UNIT[k] * q * SCALE[st.pkg] * (k === "kitchen" || k === "paint" ? bhkMul : 1); rows.push([ROOMS[k][0] + (q > 1 ? " × " + q : ""), c]); base += c;
    });
    return { rows: rows, total: base, sum: st.bhk + " BHK full home, " + p.name };
  }

  function result() {
    var r = calc(), lo = r.total * 0.85, hi = r.total * 1.15, box = $("#kc-result");
    box.innerHTML = '<p class="kc-res-h">Estimated cost</p><p class="kc-res">' + inr(lo) + " – " + inr(hi) + "</p>" +
      '<p class="kc-res-s">' + r.sum + "</p>" +
      '<table class="kc-break"><tbody>' + r.rows.map(function (x) { return "<tr><td>" + x[0] + "</td><td>" + inr(x[1]) + "</td></tr>"; }).join("") +
      '<tr class="kc-tot"><td>Mid estimate</td><td>' + inr(r.total) + "</td></tr></tbody></table>" +
      '<p class="small-note">Rough planning estimate using Kakani Homes\u2019 own rate assumptions (' + PKG[st.pkg].name + ": " + PKG[st.pkg].note + "). Excludes civil work, electrical and plumbing changes, appliances unless chosen, and GST. A real quote needs a site measurement.</p>";
    var f = $("#kc-form");
    if (f) { f.querySelector("[name=note]").value = ("Estimate " + inr(lo) + "–" + inr(hi) + " | " + r.sum).slice(0, 480); }
    if (window.kwEvent) window.kwEvent("calculator_result", { label: KIND });
    window.khCalcLast = { lo: lo, hi: hi, total: r.total, sum: r.sum };
  }

  drawWalls(); drawRooms(); go(0);
})();
