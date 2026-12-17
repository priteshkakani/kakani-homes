/* SAMPLE property listings for illustration only. They are not real properties, not for sale or rent, and carry a
   SAMPLE label wherever shown. Set window.KW_SHOW_SAMPLES = false to hide them once real owner listings exist. */
(function () {
  "use strict";
  window.KW_SHOW_SAMPLES = true;
  // city: [base price per sq ft (sale), [locality, lat, lng, price factor]]
  var C = {
    Mumbai: [24000, [["Andheri West", 19.1364, 72.8296, 1.2], ["Bandra West", 19.0596, 72.8295, 1.9], ["Powai", 19.1176, 72.906, 1.15], ["Goregaon East", 19.1653, 72.8526, 0.95],
      ["Malad West", 19.1871, 72.8486, 0.9], ["Chembur", 19.0522, 72.9005, 1.0], ["Worli", 19.0176, 72.8162, 2.0], ["Borivali West", 19.2307, 72.8567, 0.85],
      ["Kandivali East", 19.2047, 72.8686, 0.8], ["Mulund West", 19.1726, 72.9425, 0.85], ["Wadala", 19.017, 72.857, 1.05], ["Juhu", 19.1075, 72.8263, 1.7]]],
    Thane: [13000, [["Ghodbunder Road", 19.259, 72.969, 1.0], ["Majiwada", 19.2245, 72.9785, 1.05], ["Kolshet Road", 19.2302, 72.9845, 0.95]]],
    "Navi Mumbai": [11000, [["Kharghar", 19.0474, 73.0699, 1.0], ["Vashi", 19.0771, 72.9986, 1.35], ["Ulwe", 18.9711, 73.0291, 0.75]]],
    Pune: [9000, [["Baner", 18.559, 73.7868, 1.3], ["Wakad", 18.5987, 73.765, 1.0], ["Hinjewadi", 18.5913, 73.7389, 0.95], ["Kharadi", 18.5515, 73.9348, 1.2],
      ["Kothrud", 18.5074, 73.8077, 1.35], ["Hadapsar", 18.5089, 73.926, 0.9]]],
    Ahilyanagar: [4200, [["Savedi", 19.117, 74.727, 1.0], ["Bhingar", 19.096, 74.769, 0.85], ["Kedgaon", 19.085, 74.705, 0.8]]],
    Nashik: [5200, [["Gangapur Road", 20.0059, 73.7629, 1.1], ["Indira Nagar", 19.9784, 73.7802, 1.0]]],
    Bengaluru: [8500, [["Whitefield", 12.9698, 77.75, 1.05], ["Sarjapur Road", 12.91, 77.687, 1.0], ["Electronic City", 12.8452, 77.6602, 0.8], ["Hebbal", 13.0358, 77.597, 1.2]]],
    Hyderabad: [7500, [["Gachibowli", 17.4401, 78.3489, 1.2], ["Kondapur", 17.46, 78.357, 1.1], ["Kukatpally", 17.4948, 78.3996, 0.95]]]
  };
  var CONF = [[1, 450, 650], [2, 650, 1050], [2, 750, 1100], [3, 1050, 1600], [1, 400, 550], [4, 1700, 2600]];
  var FURN = ["Unfurnished", "Semi-furnished", "Furnished"], AGE = ["Under construction", "0–1 years", "1–5 years", "5–10 years", "10+ years"];
  var FAC = ["Lift", "Parking", "Security", "Power backup", "Gym", "Swimming pool", "Club house", "Children's play area", "Garden", "Gated community"];
  var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
  var out = [], n = 0;
  Object.keys(C).forEach(function (city) {
    var base = C[city][0];
    C[city][1].forEach(function (L) {
      for (var k = 0; k < 3; k++) {
        var c = CONF[Math.floor(rnd() * CONF.length)], area = Math.round((c[1] + rnd() * (c[2] - c[1])) / 5) * 5;
        var rent = k === 2, villa = c[0] >= 4 && rnd() > 0.5, psf = base * L[3] * (0.9 + rnd() * 0.2);
        var sale = Math.round(area * psf / 50000) * 50000, price = rent ? Math.round(sale * 0.0027 / 500) * 500 : sale;
        n++;
        out.push({ id: "sample-" + n, sample: true, purpose: rent ? "rent" : "sell", ptype: villa ? "Independent house / villa" : "Flat / apartment", city: city, locality: L[0],
          lat: +(L[1] + (rnd() - 0.5) * 0.012).toFixed(5), lng: +(L[2] + (rnd() - 0.5) * 0.012).toFixed(5), bhk: c[0], area: area, price: price,
          furnish: FURN[Math.floor(rnd() * 3)], age: AGE[Math.floor(rnd() * AGE.length)], floor: villa ? "G+1" : (2 + Math.floor(rnd() * 18)) + " of " + (20 + Math.floor(rnd() * 15)),
          facing: ["East", "West", "North", "North-East"][Math.floor(rnd() * 4)], bath: Math.max(1, c[0] - (rnd() > 0.6 ? 1 : 0)), parking: rnd() > 0.3 ? "1 covered" : "None",
          amenities: FAC.filter(function () { return rnd() > 0.5; }).slice(0, 6),
          about: "SAMPLE listing for illustration only. Not a real property and not available for " + (rent ? "rent" : "sale") + ".",
          postedOn: "2026-12-" + String(1 + Math.floor(rnd() * 17)).padStart(2, "0") });
      }
    });
  });
  window.KW_PROP_SAMPLES = out;
})();
