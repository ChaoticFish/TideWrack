#!/usr/bin/env python3
"""Tidewrack cheat sheet: HTML -> PDF with Chromium."""
import base64
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent  # repo root; docs/cheatsheet/ -> docs/ -> root
MOD = ROOT / 'media/images'
LOGO = HERE / 'assets/logo-mark.png'


def uri(p, mime):
    return 'data:%s;base64,%s' % (mime, base64.b64encode(Path(p).read_bytes()).decode())


IMG = {
    'logo': uri(LOGO, 'image/png'),
    'word': uri(HERE / 'assets/logo-word.png', 'image/png'),
    'wrasse': uri(MOD / 'cleaner-wrasse.svg', 'image/svg+xml'),
    'hawke': uri(MOD / 'hawke.svg', 'image/svg+xml'),
    'kokido': uri(MOD / 'kokido-peek--240.webp', 'image/webp'),
    'tancho': uri(MOD / 'tancho-face.webp', 'image/webp'),
    'ziggy': uri(MOD / 'ziggy-face.webp', 'image/webp'),
}
ART = (HERE / 'assets/art.svg').read_text().strip()

TITLE = 'Tidewrack Cheat Sheet: Writing Articles'
VER = 'Tidewrack 1.5.0'


def page(n, body, total=2):
    return f'''<section class="page">
<header class="run"><span>Chaotic Fish Design</span></header>
{body}
<footer class="run foot"><span>{TITLE} · {VER}</span><span>Page <b>{n}</b> of {total}</span></footer>
</section>'''


P1 = f'''
<div class="hero">
  <img class="logo" src="{IMG['logo']}" alt=""><img class="word" src="{IMG['word']}" alt="Chaotic Fish Design Studio">
  <svg class="surf" viewBox="0 0 816 90" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 40q68-22 136 0t136 0t136 0t136 0t136 0t136 0V90H0Z" fill="#721A82"/>
    <path d="M0 56q68-18 136 0t136 0t136 0t136 0t136 0t136 0V90H0Z" fill="#F77605"/>
    <path d="M0 70q68-14 136 0t136 0t136 0t136 0t136 0t136 0V90H0Z" fill="#fff"/>
  </svg>
</div>

<div class="titleblock">
  <p class="eyebrow">Cheat sheet · keep it by the keyboard</p>
  <h1>Writing articles for Tidewrack</h1>
  <p class="sub">For people who write the articles the news board shows</p>
  <p class="ver">{VER} · 16 December 2026</p>
</div>

<div class="intro-row">
  <p class="lead"><b>Tidewrack is the news board</b> on the site: the wall of cards with tag chips, a search box and a
  <i>Bring in the next tide</i> button. It has no content of its own. Every card is an article you wrote in Joomla.
  This sheet shows which part of your article ends up where, so the card looks the way you meant. It uses the default seaside wording (<i>Fresh catch</i>, <i>Beachcombed</i>); your site may use its own words and its own <b>Look</b> (colours and style); the parts below stay put.</p>
</div>

<h2>Anatomy of a card</h2>
<div class="anatomy">
  <div class="mock-wrap">
    <article class="mock">
      <i class="pin p-badge">2</i><i class="pin p-img">1</i>
      <div class="m-media">{ART}
        <span class="badge fresh">Fresh catch</span><span class="badge feat">Featured</span>
      </div>
      <div class="m-body">
        <h3><i class="pin">3</i>The pier reopens this Saturday</h3>
        <p class="m-meta"><i class="pin">4</i>17 Nov 2026 · Tancho · 3 min read</p>
        <p class="m-intro"><i class="pin">5</i><b>Big news:</b> after six months of repairs, the old pier opens again at
        <i>9 o'clock sharp</i> on Saturday. Bring a coat, bring a friend, and watch out for…</p>
        <p class="m-tags"><i class="pin">6</i><span>Events</span><span>Harbour</span></p>
      </div>
    </article>
    <p class="caption">A card in the Grid layout. Other layouts move things about, but the parts are the same.</p>
  </div>

  <table class="where">
    <thead><tr><th></th><th>Where in Joomla</th><th>What Tidewrack does with it</th></tr></thead>
    <tbody>
      <tr><td><i class="pin">1</i></td><td><b>Images and Links</b> tab › <b>Intro Image</b>, plus its <b>Image Description (Alt Text)</b></td>
          <td>The card picture. No Intro Image? It tries the Full Article Image, then the first picture in your text, then draws
          wave art (always the same waves for that article).</td></tr>
      <tr><td><i class="pin">2</i></td><td><b>Featured</b> switch on the Content tab · <b>Start Publishing</b> on the Publishing tab</td>
          <td><b>Featured</b> badge when Featured is on. <b>Fresh catch</b> when Start Publishing is within the last 14 days
          (the number is a board setting).</td></tr>
      <tr><td><i class="pin">3</i></td><td><b>Title</b></td><td>The card heading and the link. Search looks here.</td></tr>
      <tr><td><i class="pin">4</i></td><td><b>Start Publishing</b> · <b>Created by</b> or <b>Author's Alias</b> · <b>Category</b></td>
          <td>The date line. Reading time is counted from the whole article. Which bits show is up to the board.</td></tr>
      <tr><td><i class="pin">5</i></td><td>Your <b>text above the Read More</b> line (or the start of the article if there's no Read More)</td>
          <td>About the first 180 characters, cut at a whole word with “…”. Search looks here too.</td></tr>
      <tr><td><i class="pin">6</i></td><td><b>Tags</b> on the Content tab</td>
          <td>Tag chips on the card and the filter buttons up top. Only tags on the board's list show.</td></tr>
    </tbody>
  </table>
</div>


<h2>Words on this sheet</h2>
<dl class="gloss">
  <div><dt>Board</dt><dd>One Tidewrack on a page. A site can have several, each reading its own categories.</dd></div>
  <div><dt>Card</dt><dd>One article's tile on the board.</dd></div>
  <div><dt>Chip</dt><dd>A filter button: tags, and on some boards categories and years.</dd></div>
  <div><dt>The board's tag list</dt><dd>The tags the site admin chose to show. Other tags stay on the article, unseen.</dd></div>
  <div><dt>Read More</dt><dd>The line you insert in the editor. Text above it is the intro.</dd></div>
  <div><dt>Extras</dt><dd>The board's easter eggs. See the back.</dd></div>
</dl>

<div class="over"><span>Over the page: the intro wash, a Save checklist, and where lost articles go</span>
  <svg viewBox="0 0 60 30" aria-hidden="true"><path d="M2 15q10-10 20 0t20 0" fill="none" stroke="#F77605" stroke-width="3" stroke-linecap="round"/><path d="M44 7l12 8-12 8" fill="none" stroke="#F77605" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
</div>
'''

P2 = f'''
<h2 class="first">The intro text, washed and dried</h2>
<div class="wash">
  <div class="tide before">
    <p class="lab">What you type</p>
    <p class="src"><b>Big news:</b> the <u class="lnk">old pier</u> opens <i>Saturday</i>.<br>
    <span class="h">A heading</span> <span class="pic">[picture]</span> <span class="plug">{{loadmodule…}}</span> <span class="red">red text</span></p>
  </div>
  <div class="arrow" aria-hidden="true">
    <svg viewBox="0 0 60 30"><path d="M2 15q10-10 20 0t20 0" fill="none" stroke="#F77605" stroke-width="3" stroke-linecap="round"/><path d="M44 7l12 8-12 8" fill="none" stroke="#F77605" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
  </div>
  <div class="tide after">
    <p class="lab">What the card shows</p>
    <p class="src"><b>Big news:</b> the old pier opens <i>Saturday</i>.<br>A heading red text</p>
  </div>
  <ul class="keeps">
    <li class="ok"><b>Keeps</b> bold, italic and line breaks.</li>
    <li class="no"><b>Washes out</b> links (the words stay), headings, pictures, colours, and plugin tags like <code>{{loadmodule}}</code>.</li>
    <li class="tip"><b>So:</b> put the hook in the first sentence. Nobody sees past character 180 on the card.</li>
  </ul>
</div>

<div class="two">
  <div class="check">
    <h2>Before you press Save</h2>
    <ul>
      <li>Intro Image set, with an Image Description</li>
      <li>Picture lives in the site's <b>images</b> folder (it gets quick-loading sizes)</li>
      <li>The first sentence makes sense on its own</li>
      <li>Tags picked from the board's list</li>
      <li>Start Publishing is right: it sets the order and Fresh catch</li>
      <li>Featured only if it really is</li>
      <li>Access is <b>Public</b>, unless it's meant for members</li>
      <li>Category is one the board shows</li>
      <li>Custom fields filled in, if the board uses them</li>
    </ul>
  </div>
  <div class="visitors">
    <h2>What visitors can do</h2>
    <dl>
      <dt>Chips</dt><dd>Tags (<i>Any</i> or <i>All</i>), and on some boards categories and years. Numbers show what's left.</dd>
      <dt>Search</dt><dd>Every word must be in the title or intro.</dd>
      <dt>Read it here</dt><dd>Some boards open the whole article in a pop-up, with Previous and Next.</dd>
      <dt>Beachcombed</dt><dd>A small mark on cards they've opened, kept only in their browser.</dd>
      <dt>Share</dt><dd>The address bar keeps their filters (and the open article), so a copied link opens the same view.</dd>
    </dl>
  </div>
</div>

<div class="pics">
  <h2>Pictures that sit well</h2>
  <p>Layouts crop the picture anywhere from <b>square</b> to <b>wide (2:1)</b>, from the middle. Keep the subject near the centre,
  keep words out of the picture, and use one at least <b>1000 px</b> wide. On a <b>picture-only</b> board the picture is the whole card, and the title shows only on hover. The Image Description is what screen readers say: describe the picture, not the article.</p>
</div>

<div class="sortnote">
  <img src="{IMG['kokido']}" alt="" class="kokido">
  <p><b>Order on the board:</b> newest <b>Start Publishing</b> date first. Change that date and the card moves.
  Some boards sort by last modified instead (every save floats the article to the top), or by the order set by dragging articles in Content: Articles.</p>
</div>

<h2>Where did my article go?</h2>
<table class="where trouble">
  <thead><tr><th>You see</th><th>Probably because</th><th>Try this</th></tr></thead>
  <tbody>
    <tr><td>It's not on the board at all</td>
        <td>Unpublished; Start Publishing is in the future; Finish Publishing has passed; it's in a category the board doesn't read;
        or the board has hit its limit (60 newest by default)</td>
        <td>Check Status and both dates on the Publishing tab, and the Category</td></tr>
    <tr><td>I see it, others don't</td><td>Access is Registered (or the category is). You're logged in; visitors aren't</td>
        <td>Set Access to Public, or log out and look again</td></tr>
    <tr><td>My tag isn't a filter</td><td>It isn't on the board's tag list</td><td>Ask the site admin to add it</td></tr>
    <tr><td>Wrong picture, or waves</td><td>Intro Image is empty, so it borrowed another one or drew art</td><td>Set the Intro Image</td></tr>
    <tr><td>It's in the wrong place</td><td>The order follows Start Publishing (or last modified)</td><td>Fix the date, not the title</td></tr>
  </tbody>
</table>

<div class="crew">
  <div class="mascot">
    <img src="{IMG['ziggy']}" alt="">
    <span class="bubble">No treasure here.</span>
  </div>
  <p><b>Meet the crew.</b> When the filters match nothing, Tancho (“Found mud.”) or Ziggy reports in. Nothing's broken: clear a tag or two.
  A fish swimming behind the cards, a hawk eating a tag chip, Kokido peeking out of a photo? Those are <b>Extras</b>, the board's
  easter eggs. They never touch your article. And if the board has a button that says <b>Do not press</b>… well.</p>
  <img class="hawke" src="{IMG['hawke']}" alt="">
</div>
<img class="wrasse" src="{IMG['wrasse']}" alt="">
'''

CSS = '''
@page { size: Letter; margin: 0 }
:root { --ink:#1F1F1C; --purple:#721A82; --orange:#F77605; --cream:#F7F3EF; --grey:#55554F; --line:#E2DAD2 }
* { box-sizing:border-box }
html,body { margin:0; background:#fff }
body { color:var(--ink); font:10pt/1.38 Calibri, Carlito, sans-serif; -webkit-print-color-adjust:exact; print-color-adjust:exact }
.page { height:11in; overflow:hidden; padding:.62in .7in .6in; position:relative; width:8.5in; page-break-after:always }
.page:last-child { page-break-after:auto }
.run { color:var(--purple); font:700 8pt Calibri, Carlito, sans-serif; left:.7in; position:absolute; right:.7in; text-align:right; top:.32in }
.foot { bottom:.3in; color:var(--grey); display:flex; font-weight:400; justify-content:space-between; top:auto }
h1,h2,h3 { font-family:Arial, "Liberation Sans", sans-serif; margin:0 }
h2 { color:var(--purple); font-size:14pt; margin:13px 0 6px }
h2.first { margin-top:4px }
b { font-weight:700 }

/* page 1 hero */
.page.one { padding-top:0 }
.page.one .run { color:#fff; z-index:2 }
.hero { background:#000; height:2.12in; padding-top:.2in; margin:0 -.7in; position:relative; text-align:center }
.logo { display:block; height:1.02in; margin:0 auto }
.word { display:block; height:.42in; margin:.06in auto 0 }
.surf { bottom:-1px; height:.36in; left:0; position:absolute; width:100% }
.titleblock { margin:6px 0 4px; text-align:center }
.eyebrow { color:var(--orange); font:700 8.5pt Arial, "Liberation Sans", sans-serif; letter-spacing:.14em; margin:0 0 4px; text-transform:uppercase }
h1 { font-size:23pt; letter-spacing:-.01em; line-height:1.1 }
.sub { color:var(--purple); font-size:13pt; margin:4px 0 2px }
.ver { color:var(--grey); font-size:8.5pt; margin:0 }
.lead { background:var(--cream); border-left:4px solid var(--orange); border-radius:0 8px 8px 0; margin:9px 0 0; padding:8px 13px }

.anatomy { align-items:start; display:grid; gap:16px; grid-template-columns:2.45in 1fr }
.mock { position:relative; background:#fff; border:1px solid var(--line); border-radius:10px; box-shadow:0 6px 16px rgba(31,31,28,.12); overflow:visible }
.m-media { aspect-ratio:16/10; border-radius:10px 10px 0 0; overflow:hidden; position:relative; --twk-hue:30 }
.m-media svg { display:block; height:100%; left:0; position:absolute; top:0; width:100% }
.twk-art-sun{fill:hsl(calc(var(--twk-hue) + 50) 95% 88%)}
.twk-art-w1{fill:hsl(calc(var(--twk-hue) + 160) 45% 55% / .55)}
.twk-art-w2{fill:hsl(calc(var(--twk-hue) + 175) 45% 42% / .7)}
.twk-art-w3{fill:hsl(calc(var(--twk-hue) + 190) 50% 30% / .9)}
.m-media { background:hsl(calc(var(--twk-hue) + 170) 40% 90%) }
.badge { border-radius:999px; font:700 7pt Arial, "Liberation Sans", sans-serif; padding:3px 8px; position:absolute; top:8px; z-index:2 }
.fresh { background:#fff; color:var(--ink); left:8px }
.feat { background:var(--orange); color:#fff; right:8px }
.m-body { padding:10px 12px 12px }
.m-body > * { position:relative }
.mock h3 { font-size:11.5pt; line-height:1.2; margin-bottom:4px }
.m-meta { color:var(--grey); font-size:8pt; margin:0 0 5px }
.m-intro { font-size:8.8pt; margin:0 0 7px }
.m-tags { margin:0 }
.m-tags span { border:1px solid var(--purple); border-radius:999px; color:var(--purple); display:inline-block; font-size:7.5pt; margin-right:4px; padding:1px 8px }
.pin { background:var(--orange); border:2px solid #fff; border-radius:50%; box-shadow:0 1px 3px rgba(0,0,0,.3); color:#fff;
  display:inline-grid; font:700 8pt/1 Arial, "Liberation Sans", sans-serif; font-style:normal; height:19px; place-items:center; width:19px }
.mock .pin { left:-24px; position:absolute; top:-1px; z-index:3 }
.mock .p-img { top:70px }
.mock .p-badge { top:5px }
.caption { color:var(--grey); font-size:8pt; font-style:italic; margin:7px 2px 0 }

table.where { border-collapse:separate; border-spacing:0; font-size:8.6pt; line-height:1.3; width:100% }
.where th { background:var(--ink); color:#fff; font:700 8pt Arial, "Liberation Sans", sans-serif; padding:5px 7px; text-align:left }
.where th:first-child { border-radius:6px 0 0 0 } .where th:last-child { border-radius:0 6px 0 0 }
.where td { border-bottom:1px solid var(--line); padding:4px 7px; vertical-align:top }
.where tbody tr:nth-child(odd) td { background:var(--cream) }
.where td:first-child { padding-right:0; width:22px }
.where td:nth-child(2) { width:36% }

.sortnote { align-items:center; background:var(--cream); border-radius:10px; display:flex; gap:12px; margin-top:12px; overflow:hidden; padding:0 14px 0 0 }
.sortnote p { margin:8px 0 }
.gloss { display:grid; gap:6px 18px; grid-template-columns:1fr 1fr 1fr; margin:0 }
.gloss div { border-left:3px solid var(--purple); padding-left:8px }
.gloss dt { font-weight:700 } .gloss dd { font-size:8.6pt; line-height:1.3; margin:0 }
.pics p { margin:0 }
.over { align-items:center; border-top:2px dotted var(--line); color:var(--purple); display:flex; font:700 9.5pt Arial, "Liberation Sans", sans-serif; gap:8px; justify-content:flex-end; margin-top:22px; padding-top:10px }
.over svg { width:34px }
.kokido { align-self:flex-end; height:62px; margin-bottom:-4px }

/* page 2 */
.wash { align-items:stretch; display:grid; gap:8px 10px; grid-template-columns:1fr 46px 1fr }
.tide { border-radius:10px; padding:8px 12px }
.before { background:var(--cream); border:1px dashed #BDB3A8 }
.after { background:#fff; border:2px solid var(--purple) }
.lab { color:var(--purple); font:700 7.5pt Arial, "Liberation Sans", sans-serif; letter-spacing:.1em; margin:0 0 3px; text-transform:uppercase }
.src { margin:0 }
.lnk { color:#1a5fb4 }
.h { font:700 10.5pt Arial, "Liberation Sans", sans-serif }
.pic { background:#cfe3ea; border-radius:3px; font-size:8pt; padding:0 4px }
.plug { font-family:Consolas, "Liberation Mono", monospace; font-size:8pt }
.red { color:#BA2121 }
.arrow { align-self:center } .arrow svg { width:46px }
.keeps { margin-bottom:4px !important; display:grid; gap:6px; grid-column:1 / -1; grid-template-columns:1fr 1.5fr 1.3fr; list-style:none; margin:2px 0 0; padding:0 }
.keeps li { border-top:3px solid; font-size:8.8pt; padding-top:4px }
.ok { border-color:#2e8540 } .no { border-color:#BA2121 } .tip { border-color:var(--orange) }
code { font-family:Consolas, "Liberation Mono", monospace; font-size:8pt }

.two { display:grid; gap:18px; grid-template-columns:1.05fr 1fr }
.check ul { list-style:none; margin:0; padding:0 }
.check li { font-size:9.2pt; margin:0 0 4px; padding-left:22px; position:relative }
.check li::before { border:1.6px solid var(--ink); border-radius:3px; content:""; height:11px; left:0; position:absolute; top:2px; width:11px }
.visitors dl { display:grid; gap:3px 9px; grid-template-columns:auto 1fr; margin:0 }
.visitors dt { color:var(--purple); font-weight:700 } .visitors dd { margin:0 }
.visitors { font-size:9pt }

.trouble td:first-child { font-weight:700; padding-right:7px; width:24% }
.trouble td:nth-child(2) { width:44% }

.crew { align-items:center; background:var(--ink); border-radius:12px; color:#fff; display:grid; gap:14px;
  grid-template-columns:auto 1fr; gap:26px; margin-top:18px; padding:14px 18px 16px 14px; position:relative }
.crew p { font-size:9pt; line-height:1.4; margin:0 }
.crew b { color:#FFB36B }
.mascot { position:relative }
.mascot img { border:3px solid var(--orange); border-radius:50%; display:block; height:72px; width:72px }
.bubble { background:#fff; border-radius:10px; bottom:-12px; color:var(--ink); font:700 7.5pt Arial, "Liberation Sans", sans-serif;
  left:50%; padding:3px 7px; position:absolute; transform:translateX(-50%); white-space:nowrap }
.hawke { height:26px; position:absolute; right:14px; top:-19px }
.wrasse { bottom:.47in; height:26px; opacity:.9; position:absolute; right:1.3in; transform:scaleX(-1) }
'''

html = f'''<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>{TITLE}</title><style>{CSS}</style></head>
<body>{page(1, P1).replace('class="page"', 'class="page one"', 1)}{page(2, P2)}</body></html>'''

out = HERE / 'cheat.html'
out.write_text(html, encoding='utf-8')
pdf = HERE.parent / ('Tidewrack-Cheat-Sheet-Writing-Articles-' + VER.split()[-1] + '.pdf')
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page()
    pg.goto(out.as_uri())
    pg.wait_for_timeout(300)
    # Overflow check: content must fit each page above the footer.
    over = pg.evaluate('''() => [...document.querySelectorAll('.page')].map((s, i) => {
        const foot = s.querySelector('.foot').getBoundingClientRect().top;
        let low = 0; s.querySelectorAll(':scope > *:not(.run):not(.wrasse)').forEach(e => { low = Math.max(low, e.getBoundingClientRect().bottom) });
        return {page: i + 1, gap: Math.round(foot - low)};
    })''')
    print(over)
    pg.pdf(path=str(pdf), prefer_css_page_size=True, print_background=True)
    b.close()
print(pdf)
