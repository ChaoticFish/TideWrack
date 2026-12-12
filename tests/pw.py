"""Shared Playwright setup: the demo with Bootstrap and the look fonts served locally."""
import pathlib
from playwright.sync_api import sync_playwright
A = pathlib.Path('/tmp/assets')
DEMO = pathlib.Path('/home/claude/look/src/dist/tidewrack-demo.html').as_uri()
FONTCSS = ''.join(
    "@font-face{font-family:'%s';font-weight:%s;src:url(https://fonts.local/%s)}" % (fam, w, f)
    for fam, w, f in [('Caveat', 700, 'fontsource-caveat-5.3.1/package/files/caveat-latin-700-normal.woff2'),
                      ('Space Mono', 700, 'fontsource-space-mono-5.3.1/package/files/space-mono-latin-700-normal.woff2'),
                      ('Atkinson Hyperlegible', 400, 'fontsource-atkinson-hyperlegible-5.3.1/package/files/atkinson-hyperlegible-latin-400-normal.woff2'),
                      ('Atkinson Hyperlegible', 700, 'fontsource-atkinson-hyperlegible-5.3.1/package/files/atkinson-hyperlegible-latin-700-normal.woff2')])

def route(r):
    u = r.request.url
    if 'bootstrap' in u and u.endswith('.css'):
        return r.fulfill(path=str(A / 'bootstrap-5.3.3/package/dist/css/bootstrap.min.css'), content_type='text/css')
    if 'fonts.googleapis.com' in u:
        return r.fulfill(body=FONTCSS, content_type='text/css')
    if u.startswith('https://fonts.local/'):
        return r.fulfill(path=str(A / u.split('fonts.local/')[1]), content_type='font/woff2')
    if u.startswith('file:') or u.startswith('data:'):
        return r.continue_()
    return r.abort()

def browser(p):
    return p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

def open_demo(b, width=1280, height=900, reduced=False):
    pg = b.new_page(viewport={'width': width, 'height': height}, reduced_motion='reduce' if reduced else 'no-preference')
    pg.route('**/*', route)
    pg.goto(DEMO)
    pg.wait_for_selector('.twk[data-twk]')
    pg.evaluate('document.fonts.ready')
    return pg

def setc(pg, **kw):
    for k, v in kw.items():
        pg.select_option('#demo-' + k, str(v))
    pg.wait_for_timeout(250)
