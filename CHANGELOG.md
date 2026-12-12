# Changelog

All notable changes to Tidewrack (mod_tidewrack).

## 1.5.0 — 2026-12-12 (test build, not released)

### Added
- **Look** (Theme and Wording tab): *Standard* (as before, the default), *Clean Chaos* and *Appropriate Chaos*.
  - **Clean Chaos**: Chaotic Fish Design orange and purple, a coloured top edge on each card, soft shadows, Space Mono labels, handwritten sidebar and pop-up titles; follows light and dark mode.
  - **Appropriate Chaos**: Amy's hand-made style. Cream paper cards with ink borders, hard coloured offset shadows (orange, purple, teal, yellow), a small tilt that straightens on hover and focus, Caveat titles, lopsided tags, paper chip buttons, a striped gauge, wavy link underlines, an ink-headed pop-up and Table header, brand-coloured No-Image Art. Always cream paper, even in dark mode.
  - Contact Sheet keeps its dark film strip in every look. Beach Decorations, reduced motion and the pop-up follow the look.
- **Load the Look's Fonts** (on by default): Caveat, Space Mono and Atkinson Hyperlegible from Google Fonts for the two Chaos looks; the CFD kit's own fonts win when the site has them.
- Look names are forgiving: `chaos`, `chaotic`, `clean`, `Clean Chaos` and `clean-chaos` all mean Clean Chaos; `appropriate` means Appropriate Chaos; anything unknown is Standard.

### Changed
- Text on the accent colour (picked chips and tags, badges) now comes from `--twk-on-accent` (default white), so a look can use dark text on a light accent.

## 1.4.0 — 2026-12-01

### Added
- **More Like This** (Source tab): on an article page, the board shows only articles that share a tag with the article being read, most tags in common first, leaving that article out. A new sort, *Most in common*, is the default there. *On Other Pages* shows the normal board or nothing.
- **Custom Fields** tab: pick Joomla article fields to **show on cards** (as *Label: value* under the intro, and as Table columns) and to **use as filters** (a chip row each, with live counts). Text, Textarea, Integer, URL, Email, Telephone, Colour, Calendar, List, Radio and Checkboxes fields; list-type fields show their option names. Search also looks in field values. Only published fields the visitor's access level allows.
- **Author Filters:** a row of author chips (Author's Alias counts as its own author).
- **Start With Filters Picked:** tags, categories and years already picked when the page opens. Visitors can clear them; a shared link with its own filters wins. A board with its presets cleared writes `#twk-12:-` so the cleared view can be shared too.
- **Search highlighting:** searched words are marked in titles, intros and field values (*Highlight Search Words*, on by default).
- **Site statistics:** the board always fires `tidewrack:filter`, `tidewrack:search`, `tidewrack:sort`, `tidewrack:open`, `tidewrack:cast`, `tidewrack:more` and `tidewrack:copy` browser events. *Send to Site Statistics* also sends them to Google Analytics (gtag), Google Tag Manager (dataLayer) or Matomo (_paq), whichever the site already loads.
- **Copy link** in the pop-up: copies a link that opens the board on that article (or the article's own page when shareable links are off), with a "Link copied" confirmation.
- Wording boxes for *Copy link*, *Link copied* and *Most in common*.

### Changed
- Filter rows are handled the same way whatever they are (tags, categories, years, authors, fields), so any row's chips count against all the others.

## 1.3.0 — 2026-12-01

### Added
- **Theme and Wording tab**, for sites that don't follow the beach theme:
  - **Beach Decorations** (on by default): the wavy edges on the sidebar and pop-up, the hook, shell and sparkle icons, the bobber while an article loads, and the sea-coloured gauge. Off gives plain edges and no icons.
  - **Show More Animation** (on by default): the wave on the Show More button and the cards rising in turn. Off: new cards just fade in.
  - **Result Gauge** (on by default) for the sidebar.
  - **Wording:** your own text for the Featured and Fresh catch badges, the Beachcombed mark, *Smooth the sand*, *Cast a line* and what screen readers hear when it picks an article, *Bring in the next tide*, the nothing-matches and no-articles messages, the pop-up's loading and failed messages, the search box placeholder and the filter heading. Empty boxes keep the default, shown inside each box.
- Every other seaside feature already had its own switch: New Article Badge days (0 = off), Read Marks, Cast a Line, No-Image Art (Gradient = plain), Extras and the staff button.

### Changed
- **Sidebar columns:** with the filters in a sidebar, Columns is now a maximum. Cards keep the number you chose and only drop a column when each would be narrower than about 13rem (`--twk-card-min`). In 1.2.0 the sidebar always took one (3 became 2, 4 became 3).
- **Picture-only Magazine List** follows Magazine List Columns: one or two columns of wide pictures, instead of borrowing the Columns setting the settings screen hides for that layout.
- New Article Badge is the setting's name for what the board shows as *Fresh catch* by default.

## 1.2.0 — 2026-11-24

### Added
- **Read it here:** *When a Card Is Clicked* can open the article in a pop-up on the page instead of going to it. The article is fetched when clicked (through `com_ajax`), run through Joomla's content plugins, and checked against the same rules as the cards (state, dates, access, every parent category, this module's categories). Previous and Next step through the articles that match the current filters, also with the arrow keys; *Open this article on its own page* is always there. Ctrl/Cmd-click and middle-click still open the page, and without JavaScript the cards are plain links.
- **Links to one article:** the address can name an open article (`#twk-12:open=345`). A shared link opens it in the pop-up, or brings its card into view with a wiggle when the pop-up is off.
- **Table layout:** rows of title, date, category, author, reading time and tags (each column follows its Display setting), with a small thumbnail. The Article and Date headers sort. On phones each row becomes a labelled block.
- **Picture-only cards** (*Card Content*): just the picture, with the title shown over it on hover or keyboard focus, and always on touch screens. Works with every layout except Table. *Badges on Pictures* keeps or hides Featured, Fresh catch and Beachcombed.
- **Filters on the side** (*Filter Position*): Left or Right sidebar from 992px wide, sticky while scrolling (with a top offset for sticky headers), with a tide gauge showing how many articles match. Cards drop a column to make room. Narrower screens put the filters back on top.
- **Category filters** and **Year filters**: extra chip rows with live counts. *Year Filter Uses* picks Published, Created or Modified dates. Picked values in one row widen each other; rows narrow each other.
- **Article order** sort: the order set by dragging in Content: Articles, category by category. *Oldest published* was already there.
- **Featured First:** featured articles stay at the top whatever the sort.
- Errors loading the articles go to `mod_tidewrack.errors.php` in the site's log folder. Visitors see nothing broken; Super Users see a one-line note.
- **Install check:** the installer compares every file with the list made when the zip was built and installs nothing if one is missing or changed, naming the files.

### Changed
- Tancho trots along the top of the cards only, so he never crosses a sidebar. Hawke only picks tag chips that are showing.
- The demo switches every new setting live, including the pop-up and the Table layout.

## 1.1.1 — 2026-11-10

### Changed
- When nothing matches, a round photo of **Tancho** ("Found mud.") or **Ziggy** in his pirate hat ("No treasure here.") reports in, picked at random each time, in place of the drawn Tancho. Same for an empty category. Both portraits are small WebPs (8 and 10 KB) that only load when shown.

## 1.1.0 — 2026-11-10

### Added
- **No-image art:** articles with no image get a generated picture instead of a plain wash: *Tide* (layered waves that drift while you hover the card) or *Shoreline* (sun, hills and birds). Shapes and colours vary by article and stay the same for each. *Gradient* keeps the old look. Default: Tide.
- **Fresh catch badge** on articles published within a set number of days (default 14; 0 turns it off). A grease-pencil star in Contact Sheet.
- **Cast a line:** a button that picks a random article from the current filters, brings it into view, gives it a wiggle and announces it.
- **Bring in the next tide:** Show More is renamed, a wave rolls across the button, and new cards rise in one after another.
- **Beachcombed marks:** articles a visitor has opened get a small mark, stored only in their browser; *Smooth the sand* clears them.
- **Magazine List columns:** one or two (two drop back to one below 992px).
- **Tancho reports in** when nothing matches the filters ("Found mud."), and when a category is empty. Part of Extras.
- **Extras:** Hawke walks onto a card and eats a tag chip (it grows back); Tancho trots down the Tide Line spine, or along the top of the cards in other layouts. Type `hawke` or `tancho`.
- **Staff button:** a visible button, labelled *Do not press* by default (the wording is a setting), that sends a random member of the staff through.

### Changed
- `build.py` renders the demo from the real template (`demo/render.php`, `demo/shell.html`, `demo/sample.json`) and uses terser and csso when installed, like Wayfin's build.

## 1.0.3 — 2026-11-10

### Fixed
- **Layout wouldn't save.** The Layout setting was named `style`, the same name as Joomla's own Module Style field on the Advanced tab, which Joomla adds to every module after the module's settings. On save Joomla's value won, so every layout fell back to Grid. The setting is now `twk_layout`. After updating, open the module, pick the layout again and save; the Module Style field is Joomla's again and works normally.

## 1.0.2 — 2026-11-10

### Added
- Install checks: Tidewrack refuses PHP below 8.2 and Joomla below 5, with a plain message, before anything is installed.
- CFD update server: updates arrive through Joomla's updater.
- `LICENSE.txt` (GPL v2), which the manifest already pointed to.
- `build.py`: version check, CSS order check, minify, demo refresh, install and source zips, update-server release.
- High Contrast and Reading Overlay support for A11y Toolbar: pressed chips, tags, buttons and the Featured badge stay visible, and Contact Sheet stays readable under the overlay.

### Changed
- Contact Sheet's handwriting uses Caveat when the site loads it, with sizes evened out across fallback fonts. Override with `--twk-scrawl`.
- Dimmed tag chips get a dashed border as well as fading.
- Kokido is a WebP now (15 KB instead of 72 KB).
- The demo page ships beside the install zip instead of inside it.
- Docs say Joomla 5 and 6, PHP 8.2+.

### Fixed
- ShrinkRay `srcset` now follows ShrinkRay's real layout (`images/_sized/<path inside images>/name--333.webp`), so images in subfolders get their copies. Copies are found by listing the folder, so the widths no longer need to be typed in; the width list is now an optional filter. Sites upgrading from 1.0.1 keep their saved `333,666,1000`, which still works; clear it to use every copy.

## 1.0.1 — 2026-10-09

### Fixed
- Intro text sits above the card's click area, so point-and-read tools (A11y Toolbar's Read Aloud) read it instead of only the link, and the text can be selected. Clicking the intro no longer opens the article; the photo, title and meta still do.
- Active Any/All and Cards/List buttons now always use white text, even when a template restyles Bootstrap's outline buttons.

## 1.0.0 — 2026-10-09

Stable.

### Added
- **Live tag counts:** each chip shows how many articles it would show with the current search and picked tags; chips that would show nothing are dimmed and can't be picked.
- **Featured badge** on featured articles, with a grease-pencil version in Contact Sheet. On by default.
- <kbd>Esc</kbd> clears the search box.
- Minified script and stylesheet; readable sources ship alongside.

### Changed
- **Masonry now reads across the rows** instead of down each column, while keeping natural card heights. It falls back to CSS columns without JavaScript.

## 0.1.1 — 2026-10-09

### Changed
- The wrasse now swims behind the page: he shows only through the card photos in his lane and disappears behind margins and text. Falls back to a free swim when images are off.
- Kokido sits 15% lower when he peeks, so the angled bottom of the cutout stays hidden below the photo edge.

### Fixed
- Live status said "Showing 1 of 1 articles"; now "Showing 1 of 1 article".

### Docs
- Masonry's down-the-column reading order is called out in the README, the layouts table and the demo page.

## 0.1.0 — 2026-10-09

First build.

### Added
- Articles from multiple categories, with optional subcategories, featured filter, language matching and a 1–100 cap.
- Access control in SQL: article state, publish window, article access, and published state + access of the category and every ancestor category. No module caching option.
- Admin tag whitelist for filter chips and card tags.
- Visitor tag filtering (Any/All), search, sort menu, clear button and Show More.
- Default sort by published (`publish_up`), modified, or title; visitor sort menu optional.
- Shareable filter state in the URL hash via `history.replaceState`.
- Six layouts: Grid, Front Page, Contact Sheet, Tide Line, Magazine List, Masonry; optional visitor Cards/List toggle.
- Animated reshuffle on filter and sort changes, disabled under reduced motion.
- Intro text cleaning: keeps bold, italic and line breaks; strips links, attributes and `{plugin tags}`; cuts at a word with an ellipsis and balanced tags.
- Image fallback chain: intro → full text → first body image → gradient.
- ShrinkRay `srcset` when `--<width>.webp` copies exist.
- Reading time, date, author and category meta.
- Extras: the cleaner wrasse (`fishie` / `claude`) and Kokido (`kokido`), plus a long-press trigger for touch. Admin switch to turn them off.
- Standalone demo page.
