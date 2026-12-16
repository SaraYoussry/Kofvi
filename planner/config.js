// Public Supabase settings. The anon/publishable key is safe to publish (row level security protects the data).
// NEVER put the service_role or secret key here.
window.KOFVI_CONFIG = {
  supabaseUrl: "https://jnnhvlnheevixtwzgkis.supabase.co",
  supabaseKey: "sb_publishable_OlI5BUgYNIV96v0EsM7KdQ_mSIxDt7X"
};

// Usage + bug signals for the shop's private dashboard: counts opens and catches JavaScript errors.
// Never reads what buyers write. Details in /planner/kofvi-usage.js.
(function () {
  window.__kofviErr = window.__kofviErr || [];
  var keep = function (e) { try { window.__kofviErr.push(e); } catch (_) {} };
  window.addEventListener("error", keep);
  window.addEventListener("unhandledrejection", keep);
  var s = document.createElement("script");
  s.src = "/planner/kofvi-usage.js?v=1"; s.async = true;
  (document.head || document.documentElement).appendChild(s);
})();
