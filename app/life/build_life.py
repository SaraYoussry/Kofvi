#!/usr/bin/env python3
"""Build Life Atlas 2027 for kofvi.com.
  app/life/app.html = the planner itself (same single file as the claude.ai preview, photos inlined)
  app/life/cloud.js = Kofvi account layer (code sign-in, access code, sync, your own photos)
Writes planner/life/index.html, planner/life/img/*.webp, manifest and service worker.
Run from the repo root: python3 app/life/build_life.py"""
from pathlib import Path
import base64, json, re
root = Path(__file__).resolve().parents[2]
src = (root / "app/life/app.html").read_text(encoding="utf-8")
cloud = (root / "app/life/cloud.js").read_text(encoding="utf-8")
# Safe sync (Life 1.13, 2026-12-29): shared engine with ADHD and Book Tracker
cloud = (root / "app/shared/ksafe.js").read_text(encoding="utf-8") + "\n" + cloud
out = root / "planner/life"
(out / "img").mkdir(parents=True, exist_ok=True)

def sub(old, new, s, count=1):
    assert s.count(old) == count, (s.count(old), old[:70])
    return s.replace(old, new)

# photos: inline base64 -> files
m = re.search(r"<script>window\.IMG=(\{.*?\});</script>", src, re.S)
imgs = json.loads(m.group(1))
paths = {}
for k, v in imgs.items():
    (out / "img" / f"{k}.webp").write_bytes(base64.b64decode(v.split(",", 1)[1]))
    paths[k] = f"img/{k}.webp"
s = src.replace(m.group(0), "<script>window.IMG=" + json.dumps(paths) + ";</script>")

head = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#F7F1EA">\n'
        '<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" type="image/png" href="icon-192.png">\n'
        '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<meta name="apple-mobile-web-app-title" content="Life Atlas">\n'
        '<meta name="description" content="Life Atlas 2027 by Kofvi: your whole life in one calm place.">\n'
        '<script src="/planner/config.js"></script>\n'
        '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>\n'
        '<style>#pv{display:none!important}#frame.desk{max-width:none}</style>\n')
s = sub('<title>Life Atlas 2027</title>', '<title>Life Atlas 2027 · Kofvi</title>\n' + head, s)
s = sub("const K='kofvi-life-sample-v4';", "const K=/[?&]demo\\b/.test(location.search)?'kofvi-life-demo':'kofvi-life-v1';", s)
s = sub("const save=(msg)=>{", "const save=(msg)=>{setTimeout(()=>window.__kofviPush&&window.__kofviPush(),0);", s)
# the sample preview bar is not part of the real app
s = sub("/* preview toggle */\n$$(", "/* preview toggle */\nif(0)$$(", s)
s = sub("$('#pv [data-reset]').onclick=", "if(0)$('#pv [data-reset]').onclick=", s)
# Calendar sync (Sara 2026-12-10): app/life/calsync/, runs inside the cloud script so it can reach the account.
csd = root / "app/life/calsync"
gshot = "data:image/webp;base64," + base64.b64encode((csd / "google-secret.webp").read_bytes()).decode()
calsync = (csd / "calsync.js").read_text(encoding="utf-8").replace("__GSHOT__", gshot)
# Repeats (Life 1.14, 2026-12-30): app/life/recur/, before the cloud layer so the first render already has them
recur = (root / "app/life/recur/recur.js").read_text(encoding="utf-8")
# Easier planning (Life 1.15, 2026-12-30): app/life/plan/ = one-line add, move to any day, missed repeats
recur += "\n" + (root / "app/life/plan/plan.js").read_text(encoding="utf-8")
s = sub("render();if(!S.seen)setTimeout(welcome,400);", recur + "\n" + cloud + "\n" + calsync + "\nrender();if(!S.seen&&!KCLOUD)setTimeout(welcome,400);", s)
s = s.replace("</head>", '<style id="recur">' + (root / "app/life/recur/recur.css").read_text(encoding="utf-8") + "</style>\n</head>", 1)
s = s.replace("</head>", '<style id="plan">' + (root / "app/life/plan/plan.css").read_text(encoding="utf-8") + "</style>\n</head>", 1)
s = s.replace("</head>", '<style id="calsync">' + (csd / "calsync.css").read_text(encoding="utf-8") + "</style>\n</head>", 1)
(out / "index.html").write_text(s, encoding="utf-8")

(out / "manifest.webmanifest").write_text('''{
  "name": "Life Atlas 2027",
  "short_name": "Life Atlas",
  "start_url": "/planner/life/",
  "scope": "/planner/life/",
  "display": "standalone",
  "background_color": "#F7F1EA",
  "theme_color": "#F7F1EA",
  "icons": [
    {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
    {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
    {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}
  ]
}
''', encoding="utf-8")
(out / "sw.js").write_text('''// Life Atlas: opens offline. Pages: network first. Photos and icons: cache first.
const C = "life-atlas-v1";
self.addEventListener("install", e => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || !u.pathname.startsWith("/planner/")) return;
  if (/\\.(webp|png|jpg|svg)$/.test(u.pathname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(C).then(x => x.put(e.request, c)); return res; })));
    return;
  }
  e.respondWith(fetch(e.request).then(res => { const c = res.clone(); caches.open(C).then(x => x.put(e.request, c)); return res; }).catch(() => caches.match(e.request)));
});
''', encoding="utf-8")
print("built planner/life/index.html", round(len(s) / 1024), "KB;", len(paths), "photos")
