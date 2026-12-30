#!/usr/bin/env python3
"""Build planner/adhd/ (ADHD Life Planner web app) from app/adhd/app.html.
app.html is the built planner from Claude's v4 sources (the same file as the claude.ai preview).
This script adds the Kofvi account layer: config + Supabase, the install manifest and the offline service worker.
Run from the repo root: python3 app/adhd/build_adhd.py"""
from pathlib import Path
root = Path(__file__).resolve().parents[1].parent
src = (root / "app/adhd/app.html").read_text(encoding="utf-8")
out_dir = root / "planner/adhd"
head = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#3E95E0">\n'
        '<link rel="apple-touch-icon" href="icon-180.png">\n<link rel="icon" type="image/png" href="icon-192.png">\n'
        '<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-status-bar-style" content="default">\n<meta name="apple-mobile-web-app-title" content="Kofvi Planner">\n')
libs = ('<script src="/planner/config.js"></script>\n'
        '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>\n')
assert src.startswith('<meta charset="utf-8">')
# Period tracker (Sara 2026-12-08): Wellness > Period tracker, optional (app/adhd/cycle/).
cyd=root/"app/adhd/cycle"
assert src.count('\nreadHash();\n')==1
src=src.replace('\nreadHash();\n','\n'+(cyd/"cycle.js").read_text(encoding="utf-8")+'\nreadHash();\n')
src+='\n<style id="cycle">'+(cyd/"cycle.css").read_text(encoding="utf-8")+'</style>'
# Symptoms log, Workout log, Plants & pets (Sara 2026-12-08): app/adhd/extras/
exd=root/"app/adhd/extras"
src=src.replace('\nreadHash();\n','\n'+(exd/"extras.js").read_text(encoding="utf-8")+'\nreadHash();\n')
src+='\n<style id="extras">'+(exd/"extras.css").read_text(encoding="utf-8")+'</style>'
# Repeats 1.3 (Sara 2026-12-28): every few days, routine step schedules, planned chores in the to-do list (app/adhd/recur/).
rcd=root/"app/adhd/recur"
src=src.replace('\nreadHash();\n','\n'+(rcd/"recur.js").read_text(encoding="utf-8")+'\nreadHash();\n')
src+='\n<style id="recur">'+(rcd/"recur.css").read_text(encoding="utf-8")+'</style>'
_rr='if(RR[t.rec])L.push("RRULE:"+RR[t.rec])'
assert src.count(_rr)==1
src=src.replace(_rr,'{const rr=t.rec==="every"?"FREQ=DAILY;INTERVAL="+Math.max(2,Math.round(+t.n)||3):t.rec==="days"&&t.days?"FREQ=WEEKLY;BYDAY="+String(t.days).split(",").filter(x=>/^[0-6]$/.test(x)).map(x=>["SU","MO","TU","WE","TH","FR","SA"][x]).join(","):RR[t.rec];if(rr){L.push("RRULE:"+rr);(t.skip||[]).forEach(x=>{if(/^\\d{4}-\\d{2}-\\d{2}$/.test(x))L.push(hasAt(t)?"EXDATE:"+dt(parse(x),+t.at):"EXDATE;VALUE=DATE:"+x.replace(/-/g,""))})}}')
# Safe sync (ADHD 1.5, 2026-12-29): app/shared/ksafe.js, shared with Life Atlas and Book Tracker.
_ks='const KPRODUCT="adhd-planner"'
assert src.count(_ks)==1
src=src.replace(_ks,(root/"app/shared/ksafe.js").read_text(encoding="utf-8")+'\n'+_ks)
# What's new pop-up for people already using the planner (Sara 2026-12-08): app/adhd/whatsnew/
wnd=root/"app/adhd/whatsnew"
src=src.replace('\nreadHash();\n','\n'+(wnd/"whatsnew.js").read_text(encoding="utf-8")+'\nreadHash();\n')
src+='\n<style id="whatsnew">'+(wnd/"whatsnew.css").read_text(encoding="utf-8")+'</style>'
# Calendar sync (Sara 2026-12-09): link Google/Outlook/Apple calendars in, private calendar link out,
# better .ics file import, and a "use it like an app" bar on phones (app/adhd/calsync/).
csd=root/"app/adhd/calsync"
for a,b in [('<button data-act="icsout">${I("down",15)} Send to my phone calendar</button>',
             '<button data-cs="open">${I("plan",15)} Sync with Google, Outlook or Apple</button><button data-act="icsout">${I("down",15)} Send to my phone calendar</button>'),
            ('<b>Phone, Google or Outlook calendar</b><span>Download a calendar file of your plan, or import events</span></div><button class="btn sm" data-act="icsout">Export</button><label class="btn ghost sm" style="cursor:pointer">Import<input type="file" accept=".ics,text/calendar" id="icsIn" hidden></label>',
             '<b>Google, Outlook or Apple Calendar</b><span>See your calendars here, and your planner in your calendar</span></div><button class="btn sm" data-cs="open">Set up sync</button>'),
            ('Plan page → Add to my calendar, or import a .ics file','Settings → Calendar sync: link Google, Outlook or Apple Calendar')]:
    assert src.count(a)==1, a
    src=src.replace(a,b)
import base64
gshot='data:image/webp;base64,'+base64.b64encode((csd/"google-secret.webp").read_bytes()).decode()
src=src.replace('\nreadHash();\n','\n'+(csd/"calsync.js").read_text(encoding="utf-8").replace('__GSHOT__',gshot)+'\nreadHash();\n')
src+='\n<style id="calsync">'+(csd/"calsync.css").read_text(encoding="utf-8")+'</style>'
# Chambray colour theme (Sara 2026-12-08): add it to the theme picker and layer its look on top (app/adhd/chambray/).
T='["sun","Sunshine","#D99A00","#FFF3CC","#FFFCF0","#FFC93C"]]'
assert src.count(T)==1
src=src.replace(T,'["sun","Sunshine","#D99A00","#FFF3CC","#FFFCF0","#FFC93C"],["chambray","Chambray","#79A3C3","#E4EDF3","#F6F3EF","#8DB3D0"]]')
chd=root/"app/adhd/chambray"
R='\nreadHash();\n'
assert src.count(R)==1
src=src.replace(R,'\n'+(chd/"chambray.js").read_text(encoding="utf-8")+R)
# 1.6 (2026-12-30): fresh days, real history (no made-up stats for buyers), body check-ins, flexible income (app/adhd/real/).
rld=root/"app/adhd/real"
src=src.replace(R,'\n'+(rld/"real.js").read_text(encoding="utf-8")+R)
src+='\n<style id="real">'+(rld/"real.css").read_text(encoding="utf-8")+'</style>'
import sys; sys.dont_write_bytecode = True; sys.path.insert(0, str(chd)); import recolor
src+='\n<style id="chambray-auto">'+recolor.build(src)+'</style>'
src+='\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;1,400;1,500;1,600&display=swap">\n<style id="chambray">'+(chd/"chambray.css").read_text(encoding="utf-8")+'</style>\n'
body = src.replace('<title>ADHD Life Planner App</title>', '<title>ADHD Life Planner · Kofvi</title>\n' + head, 1)
i = body.index('<script>\n(functio')
body = body[:i] + libs + body[i:]
# Speed: move every inline base64 image/sound into its own file (cached by the browser and the service worker),
# so the page itself is small and opens fast. Files are named by content hash, so they never go stale.
import re, base64, hashlib
asset_dir = out_dir / "a"
asset_dir.mkdir(exist_ok=True)
for old in asset_dir.iterdir(): old.unlink()
EXT = {"image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "audio/mpeg": "mp3"}
def _ext(m):
    mime, data = m.group(1), m.group(2)
    if mime not in EXT or len(data) < 2000: return m.group(0)
    raw = base64.b64decode(data); name = hashlib.sha1(raw).hexdigest()[:16] + "." + EXT[mime]
    (asset_dir / name).write_bytes(raw)
    return "/planner/adhd/a/" + name
body = re.sub(r'data:([a-z]+/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=]+)', _ext, body)
(out_dir / "index.html").write_text('<!doctype html>\n<html lang="en">\n<head>\n' + body + "\n</html>\n", encoding="utf-8")
print("built planner/adhd/index.html", round(len(body) / 1024), "KB")
