"""Standard look in 1.5.0 must draw exactly like 1.4.0: same demo page, 1.4.0 stylesheet swapped in, pixels compared."""
import sys, io
sys.path.insert(0, '/home/claude/look/tests')
import pw
from pw import *
from PIL import Image, ImageChops
OLD = open('/tmp/old/x/media/css/tidewrack.min.css', encoding='utf-8').read()
NEW = open('/home/claude/look/src/media/css/tidewrack.min.css', encoding='utf-8').read()
bad = 0
with sync_playwright() as p:
    b = browser(p)
    for theme in ('light', 'dark'):
        for style in ('grid', 'frontpage', 'contactsheet', 'tideline', 'list', 'masonry', 'table'):
            for side in ('', 'left'):
                if style == 'table' and side: continue
                for attempt in range(3):  # the staff (Extras) wander in at random moments, so a mismatch gets two retries
                  shots = []
                  for css in (OLD, NEW):
                    pg = open_demo(b, width=1200)
                    pg.add_init_script('Math.random = () => 0.5')
                    pg.evaluate("css => { const s=[...document.querySelectorAll('style')].find(x=>x.textContent.includes('.twk{')); s.textContent = css + s.textContent.slice(s.textContent.indexOf('.demo-panel')); }", css)
                    kw = dict(theme=theme, style=style)
                    if side: kw['side'] = side
                    setc(pg, **kw)
                    pg.locator('.twk-card .twk-link').first.click(); pg.wait_for_timeout(700)
                    shots.append(Image.open(io.BytesIO(pg.screenshot(full_page=True, animations='disabled'))).convert('RGB'))
                    pg.close()
                  a, c = shots
                  same = a.size == c.size and ImageChops.difference(a, c).getbbox() is None
                  if same: break
                bad += not same
                print(('ok   ' if same else 'DIFF ') + 'Standard %s %s %s (pop-up open): 1.5.0 draws the same as 1.4.0' % (style, side or 'top', theme))
    b.close()
print('Standard unchanged' if not bad else '%d differ' % bad)
sys.exit(1 if bad else 0)
