"""Chambray edition: build-time recolour of the app's hard-coded CSS colours (Sara 2026-12-08).
Every CSS rule in app.html that uses a fixed colour gets a twin rule under body[data-theme="chambray"]
with that colour moved into the palette: cool hues -> Chambray/Glacier blues, warm hues -> Bisque/Clay,
dark inks -> Espresso. Greys stay. The same mapping runs in chambray.js for inline style="" colours."""
import re, colorsys, sys
sys.dont_write_bytecode = True

def mapc(r, g, b):
    mx, mn = max(r, g, b), min(r, g, b)
    if mx - mn < 16: return None  # neutral grey: keep
    h, l, s = colorsys.rgb_to_hls(r/255, g/255, b/255); H = h*360
    cool = 75 <= H <= 300
    if not cool and (H < 15 or H > 335) and s > 0.5 and 0.35 < l < 0.8: l -= 0.18  # reds (overdue, over budget) stay a clear warning
    if l < 0.30:  # dark ink -> espresso (navy blacks too)
        nh, ns = 14/360, 0.40
    elif cool:
        nh = 205/360; ns = 0.38 if l > 0.85 else (0.36 if l > 0.55 else 0.30)
    else:
        nh = (24 if l > 0.6 else 20)/360; ns = 0.60 if l > 0.78 else (0.32 if l > 0.55 else 0.22)
    nr, ng, nb = colorsys.hls_to_rgb(nh, l, ns)
    return round(nr*255), round(ng*255), round(nb*255)

HEX = re.compile(r'#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b')
RGB = re.compile(r'rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)\s*(?:[,/]\s*([\d.]+%?)\s*)?\)')

def recolor_value(v):
    def hx(m):
        t = m.group(1)
        if len(t) in (3, 4): t = ''.join(c*2 for c in t)
        r, g, b = int(t[0:2], 16), int(t[2:4], 16), int(t[4:6], 16)
        n = mapc(r, g, b)
        if not n: return m.group(0)
        return '#%02X%02X%02X' % n + (t[6:8] if len(t) == 8 else '')
    def rg(m):
        n = mapc(int(m.group(1)), int(m.group(2)), int(m.group(3)))
        if not n: return m.group(0)
        a = m.group(4)
        return 'rgba(%d,%d,%d,%s)' % (*n, a) if a else 'rgb(%d,%d,%d)' % n
    return RGB.sub(rg, HEX.sub(hx, v))

W = ':where([data-theme="chambray"])'
def scope(sel):
    """Same specificity as the original selector (:where adds none), so the twin rule only beats its own original."""
    out = []
    for s in sel.split(','):
        s = s.strip()
        if not s: continue
        m = re.match(r'(html\s+)?body((?:\[[^\]]*\]|:not\([^)]*\)|\.[\w-]+)*)', s)
        if m: s = s[:m.end()] + W + s[m.end():]
        elif s.startswith(':root') or s.startswith('html'): continue
        else: s = ':where(body[data-theme="chambray"]) ' + s
        out.append(s)
    return ','.join(out)

def walk(css):
    """Return override CSS for one stylesheet text."""
    out, i, n = [], 0, len(css)
    while i < n:
        j = css.find('{', i)
        if j < 0: break
        head = css[i:j].strip()
        # strip comments in head
        head = re.sub(r'/\*.*?\*/', '', head, flags=re.S).strip()
        # find matching brace
        depth, k = 1, j+1
        while k < n and depth:
            if css[k] == '{': depth += 1
            elif css[k] == '}': depth -= 1
            k += 1
        body = css[j+1:k-1]
        if head.startswith('@media') or head.startswith('@supports'):
            inner = walk(body)
            if inner: out.append(head + '{' + inner + '}')
        elif head.startswith('@'):
            pass  # keyframes, font-face: leave
        else:
            decls = []
            # palette variables: keep the light/dark split. Base (:root/body) variables are remapped for the light look only;
            # variables set by other looks (day/night/peach, OS dark) are left alone; class-scoped ones (.lemon{--x}) are remapped.
            base = re.fullmatch(r'\s*(:root|html|body)(\[[^\]]*\]|:not\([^)]*\))*\s*(,\s*(:root|html|body)(\[[^\]]*\]|:not\([^)]*\))*\s*)*', head) is not None
            var_ok = (not base) or ('data-look="pers' in head) or head.strip() in (':root', 'body', ':root,body', 'html')
            vhead = 'body[data-look="pers"]' if base and head.strip() in (':root', 'body', ':root,body', 'html') else head
            for d in body.split(';'):
                if ':' not in d: continue
                p, v = d.split(':', 1)
                if p.strip().startswith('--') and not var_ok: continue
                nv = recolor_value(v)
                if nv != v: decls.append(p.strip() + ':' + nv.strip())
            sc = scope(vhead if all(x.split(':',1)[0].strip().startswith('--') for x in decls) else head) if head else ''
            if decls and sc: out.append(sc + '{' + ';'.join(decls) + '}')
        i = k
    return ''.join(out)

def build(html):
    parts = re.findall(r'<style[^>]*>(.*?)</style>', html, flags=re.S)
    return '\n'.join(filter(None, (walk(p) for p in parts)))
