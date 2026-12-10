/* Kofvi usage + bug signals for the private dashboard (kofvi.com/planner/stats/).
   What it sends: "this planner was opened today" (plus phone/tablet/computer and Home Screen app yes/no),
   anonymous demo opens, and short JavaScript error messages. It never reads or sends anything buyers
   write in their planners. Loaded by /planner/config.js on every page. */
(function () {
  "use strict";
  var CFG = window.KOFVI_CONFIG || {};
  if (!CFG.supabaseUrl || !CFG.supabaseKey || window.__kofviUsage) return;
  window.__kofviUsage = true;

  var path = location.pathname;
  var PRODUCTS = { adhd: "adhd-planner", life: "life-atlas", wedding: "wedding-planner", social: "social-media-planner", books: "book-tracker" };
  var m = path.match(/^\/planner\/([a-z]+)\//);
  var product = m ? PRODUCTS[m[1]] : null;
  if (!product) {
    if (/^\/rsvp\//.test(path)) product = "wedding-rsvp";
    else if (path === "/planner/" || path === "/planner/index.html") product = "planner-hub";
  }
  if (!product) return;                       // admin pages (ideas, stats) and the shop homepage send nothing
  var isPlanner = !!(m && PRODUCTS[m[1]]);
  var isDemo = /[?&]demo\b/.test(location.search);

  var ref = (CFG.supabaseUrl.match(/^https:\/\/([^.]+)\./) || [])[1];
  function token() {
    try {
      var raw = localStorage.getItem("sb-" + ref + "-auth-token");
      if (!raw) return null;
      var s = JSON.parse(raw); s = s && (s.currentSession || s);
      if (!s || !s.access_token) return null;
      if (s.expires_at && s.expires_at * 1000 < Date.now() + 30000) return null;   // the app refreshes it soon
      return s.access_token;
    } catch (e) { return null; }
  }
  function rpc(fn, body, tok) {
    try {
      return fetch(CFG.supabaseUrl + "/rest/v1/rpc/" + fn, {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json", apikey: CFG.supabaseKey, Authorization: "Bearer " + (tok || CFG.supabaseKey) },
        body: JSON.stringify(body)
      }).catch(function () {});
    } catch (e) {}
  }

  function device() {
    var w = Math.min(screen.width, screen.height), coarse = matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints > 1;
    if (!coarse) return "computer";
    return w < 600 ? "phone" : "tablet";
  }
  var installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

  /* ---- opens ---- */
  function logOpen() {
    if (!isPlanner) return;
    if (isDemo) { rpc("log_demo_open", { p_product: product }); return; }
    var tries = 0;
    (function attempt() {
      var t = token();
      if (t) { rpc("log_planner_open", { p_product: product, p_device: device(), p_installed: installed }, t); return; }
      if (++tries < 14) setTimeout(attempt, tries < 4 ? 3000 : 10000);   // wait up to ~2 min for sign-in
    })();
  }
  setTimeout(logOpen, 2500);
  // A Home Screen app that comes back after 30+ minutes counts as another open.
  var hiddenAt = 0;
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 30 * 60 * 1000) { hiddenAt = 0; logOpen(); }
  });

  /* ---- errors ---- */
  var sent = {}, count = 0;
  function clean(s) {
    return String(s || "")
      .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
      .replace(/https?:\/\/[^\s)'"]+/g, function (u) { return u.split(/[?#]/)[0]; })
      .replace(/\d{4,}/g, "#")
      .replace(/\s+/g, " ").trim().slice(0, 300);
  }
  function report(msg, src, line, col) {
    msg = clean(msg);
    if (!msg || /^Script error\.?$/i.test(msg) || /ResizeObserver loop/i.test(msg)) return;
    if (src && /^(chrome|moz|safari|safari-web)-extension:|^webkit-masked-url:/i.test(src)) return;   // browser add-ons, not us
    var file = src ? String(src).split(/[?#]/)[0].split("/").pop() || "page" : "";
    var where = file ? file + (line ? ":" + line + (col ? ":" + col : "") : "") : "";
    var key = msg + "|" + where;
    if (sent[key] || count >= 10) return;
    sent[key] = 1; count++;
    rpc("log_app_error", { p_product: isDemo ? product + "-demo" : product, p_message: msg, p_source: where, p_device: device() }, isDemo ? null : token());
  }
  function fromEvent(e) {
    if (e.type === "unhandledrejection") {
      var r = e.reason;
      report("Unhandled promise: " + (r && (r.message || r.toString && r.toString()) || "rejected"), r && r.fileName, r && r.lineNumber);
    } else if (e.error || e.message) {
      report(e.message || (e.error && e.error.message), e.filename, e.lineno, e.colno);
    }
  }
  (window.__kofviErr || []).forEach(fromEvent);
  window.__kofviErr = { push: fromEvent };   // config.js's listeners now hand errors straight to us
  // Planners can also report a problem they caught themselves: KofviUsage.report("Save failed: ...")
  window.KofviUsage = { report: function (msg) { report(msg, "app"); } };
})();
