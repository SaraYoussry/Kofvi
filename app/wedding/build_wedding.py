#!/usr/bin/env python3
"""Build The Wedding Edit for kofvi.com.
  app/wedding/app.html  = the planner itself (same file as the claude.ai preview)
  app/wedding/cloud.js  = Kofvi account layer (sign-in, access code, sync, RSVP publishing + replies)
  app/wedding/rsvp.html = the guest RSVP page template (the planner's CSS is copied in)
Writes planner/wedding/index.html (+ manifest, service worker), rsvp/index.html and 404.html (routes kofvi.com/rsvp/<names>-<code>).
Run from the repo root: python3 app/wedding/build_wedding.py"""
from pathlib import Path
import re, json
root = Path(__file__).resolve().parents[2]
src = (root / "app/wedding/app.html").read_text(encoding="utf-8")
cloud = (root / "app/wedding/cloud.js").read_text(encoding="utf-8")
out = root / "planner/wedding"
out.mkdir(parents=True, exist_ok=True)

def sub(old, new, s, count=1):
    assert s.count(old) == count, (s.count(old), old[:70])
    return s.replace(old, new)

head = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#161614">\n'
        '<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" type="image/png" href="icon-192.png">\n'
        '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<meta name="apple-mobile-web-app-title" content="Wedding Edit">\n'
        '<meta name="description" content="The Wedding Edit by Kofvi: your whole wedding in one calm place.">\n'
        '<script src="/planner/config.js"></script>\n'
        '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>\n')
# languages (1.2): app/wedding/i18n/*.tsv -> window.KI18N_DATA + i18n.js, loaded before the planner and the RSVP page
def i18n_data():
    langs = ["uk", "fr", "es"]
    data = {l: {"x": {}, "t": {}, "h": {}, "s": {}, "r": []} for l in langs}
    ph = lambda t: sorted(re.findall(r"\{(?:\d|T?\d|[a-z]\w*)\}|\$\d", t))
    for f in sorted((root / "app/wedding/i18n").glob("*.tsv")):
        for ln, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if not line.strip() or line.startswith("#"):
                continue
            cols = line.split("\t")
            assert len(cols) >= 4 and all(c.strip() for c in cols[:4]), f"{f.name}:{ln} needs English + 3 translations: {line!r}"
            en, flags = cols[0].replace("\\n", "\n"), (cols[4] if len(cols) > 4 else "")
            for l, v in zip(langs, cols[1:4]):
                v = v.replace("\\n", "\n")
                if en.startswith("re:"):
                    re.compile(en[3:])
                    data[l]["r"].append([en[3:], v])
                    continue
                if "‖" not in v:
                    assert ph(en) == ph(v), f"{f.name}:{ln} {l}: placeholders differ: {en!r} -> {v!r}"
                kind = "s" if "s" in flags else "h" if "<" in en else "t" if re.search(r"\{\d\}", en) else "x"
                data[l][kind][en] = v
    return "window.KI18N_DATA=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n"
I18N = "<script>\n" + i18n_data() + (root / "app/wedding/i18n.js").read_text(encoding="utf-8") + "\n</script>\n"

s = src
s = sub('<script>\n{\nconst KI=', I18N + '<script>\n{\nconst KI=', s)
s = sub('<title>The Wedding Edit</title>', '<title>The Wedding Edit · Kofvi</title>\n' + head, s)
s = sub("const K='kofvi-wedding-edit-v4';", "const K=/[?&]demo\\b/.test(location.search)?'kofvi-wedding-demo':'kofvi-wedding-v1';", s)
# the untouched starting state, used for a brand-new account
s = sub("const save=()=>{", "const save=()=>{setTimeout(()=>window.__kofviPush&&window.__kofviPush(),0);", s)
s = sub("$('#side').innerHTML=sideHTML(p);", "$('#side').innerHTML=sideHTML(p)+(window.__kAcct?window.__kAcct():'');", s)
s = sub("render();if(!S.seen)setTimeout(welcome,400);", cloud + "\nrender();if(!S.seen&&!KCLOUD)setTimeout(welcome,400);", s)
(out / "index.html").write_text(s, encoding="utf-8")

# guest RSVP page: copy the planner's CSS in
css = re.search(r"<style>(.*?)</style>", src, re.S).group(1)
rsvp = (root / "app/wedding/rsvp.html").read_text(encoding="utf-8").replace("/*APPCSS*/", css)
rsvp = sub("<script>\n(()=>{", I18N + "<script>\n(()=>{", rsvp)
(root / "rsvp").mkdir(exist_ok=True)
(root / "rsvp/index.html").write_text(rsvp, encoding="utf-8")

(out / "manifest.webmanifest").write_text('''{
  "name": "The Wedding Edit",
  "short_name": "Wedding Edit",
  "start_url": "/planner/wedding/",
  "scope": "/planner/wedding/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#161614",
  "icons": [
    {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
    {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"},
    {"src": "icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}
  ]
}
''', encoding="utf-8")
(out / "sw.js").write_text('''// The Wedding Edit: opens offline. Pages: network first. Photos and icons: cache first.
const C = "wedding-edit-v1";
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

# GitHub Pages serves 404.html for unknown paths: send /rsvp/<names>-<code> to the RSVP page.
(root / "404.html").write_text('''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kofvi</title>
<script>
(function(){var p=location.pathname;
 if(/^\\/rsvp\\/[^/]+\\/?$/.test(p)){location.replace("/rsvp/?"+encodeURIComponent(p.replace(/^\\/rsvp\\//,"").replace(/\\/$/,"")));}
})();
</script>
<style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#2b2420;text-align:center}a{color:inherit}</style>
</head><body><div><h1>Page not found</h1><p><a href="/">Go to kofvi.com</a></p></div></body></html>
''', encoding="utf-8")
print("built planner/wedding/index.html", round(len(s) / 1024), "KB; rsvp/index.html; 404.html")
