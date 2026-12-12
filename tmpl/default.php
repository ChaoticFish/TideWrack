<?php

/**
 * @package     Tidewrack
 * @copyright   (C) 2026 Chaotic Fish Design Studio
 * @license     GNU General Public License version 2 or later
 *
 * @var  object                    $module
 * @var  \Joomla\Registry\Registry $params
 * @var  array                     $items
 * @var  array                     $tags
 * @var  string                    $media
 * @var  array                     $cats
 * @var  array                     $years
 * @var  string                    $ajax
 * @var  bool                      $failed
 * @var  array                     $authors
 * @var  array                     $fieldRows
 * @var  bool                      $related
 */

use ChaoticFishDesign\Module\Tidewrack\Site\Helper\TidewrackHelper;
use Joomla\CMS\HTML\HTMLHelper;
use Joomla\CMS\Factory;
use Joomla\CMS\Language\Text;

\defined('_JEXEC') or die;

$e = static fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES | ENT_HTML5, 'UTF-8');

$extras = (int) $params->get('extras', 1);
// Nothing matches: Tancho or Ziggy reports in (one at random; the script re-picks each time it appears).
$mascots = static function (array $lines) use ($e, $media): string {
    $pick = array_rand($lines);
    $html = '<div class="twk-empty twk-empty--mascot">';

    foreach ($lines as $who => [$lead, $text]) {
        $html .= '<div class="twk-mascot" data-twk-mascot="' . $who . '"' . ($who === $pick ? '' : ' hidden') . '>'
            . '<img src="' . $e($media) . 'images/' . $who . '-face.webp" alt="" width="120" height="120">'
            . '<p><strong>' . $lead . '</strong> ' . $text . '</p></div>';
    }

    return $html . '</div>';
};

/** Wording: the admin's text from the Theme and Wording tab, or the (beach-themed) default. Raw, for data attributes. */
$wRaw = static function (string $param, string $key) use ($params): string {
    $text = trim((string) $params->get($param, ''));

    return $text !== '' ? $text : Text::_($key);
};
/** The same, ready for HTML: admin text is escaped, language strings are used as they are. */
$w = static function (string $param, string $key) use ($params, $e): string {
    $text = trim((string) $params->get($param, ''));

    return $text !== '' ? $e($text) : Text::_($key);
};

$look      = TidewrackHelper::look($params->get('look', 'standard'));
$lookClass = $look === 'standard' ? '' : ' twk--look-' . $look;

if (!empty($failed)) {
    // Something broke loading the articles (details in mod_tidewrack.errors.php). Only Super Users are told.
    $viewer = Factory::getApplication()->getIdentity();

    if ($viewer && $viewer->authorise('core.admin')) {
        echo '<div class="twk twk--none' . $lookClass . '"><p class="alert alert-warning">' . Text::_('MOD_TIDEWRACK_FAILED') . '</p></div>';
    }

    return;
}

if (!$items) {
    echo '<div class="twk twk--none' . $lookClass . '">' . ($extras
        ? $mascots([
            'tancho' => [$w('txt_no_items', 'MOD_TIDEWRACK_NO_ITEMS'), Text::_('MOD_TIDEWRACK_NO_ITEMS_TANCHO')],
            'ziggy'  => [$w('txt_no_items', 'MOD_TIDEWRACK_NO_ITEMS'), Text::_('MOD_TIDEWRACK_NO_ITEMS_ZIGGY')],
        ])
        : '<p class="twk-empty">' . $w('txt_no_items', 'MOD_TIDEWRACK_NO_ITEMS') . '</p>') . '</div>';

    return;
}

$uid        = 'twk-' . (int) $module->id;
// The setting is twk_layout: Joomla's own Module Style field (Advanced tab) is named "style" and overwrote it.
$layouts    = ['grid', 'frontpage', 'contactsheet', 'tideline', 'list', 'masonry', 'table'];
$style      = (string) $params->get('twk_layout', '');
$style      = in_array($style, $layouts, true) ? $style : (in_array($params->get('style'), $layouts, true) ? $params->get('style') : 'grid');
$isTable    = $style === 'table';
$imgOnly    = !$isTable && $params->get('card_content', 'full') === 'image';
$imgBadges  = !$imgOnly || (int) $params->get('image_badges', 1);
$popup      = $params->get('click_action', 'page') === 'popup';
$side       = in_array($params->get('filter_position', 'top'), ['left', 'right'], true) ? $params->get('filter_position') : '';
$cols       = max(2, min(4, (int) $params->get('columns', 3)));
$hLevel     = max(2, min(4, (int) $params->get('heading_level', 3)));
$filtersOn  = (int) $params->get('show_filters', 1);
$cats       = $filtersOn && isset($cats) && count($cats) > 1 ? $cats : [];
$years      = $filtersOn && isset($years) && count($years) > 1 ? $years : [];
$authors    = $filtersOn && isset($authors) && count($authors) > 1 ? $authors : [];
$fieldRows  = $filtersOn && isset($fieldRows) ? $fieldRows : [];
$related    = !empty($related);
$showFilter = $filtersOn && $tags;
$showSearch = $filtersOn && (int) $params->get('show_search', 1);
$showSort   = (int) $params->get('sort_visitor', 1);
$showView   = !in_array($style, ['list', 'table'], true) && (int) $params->get('view_toggle', 0);
$modeToggle = $showFilter && (int) $params->get('mode_toggle', 1);
$showCounts = (int) $params->get('show_counts', 1);
$hasChips   = $showFilter || $cats || $years || $authors || $fieldRows;
$showClear  = ($hasChips || $showSearch) && (int) $params->get('show_clear', 1);
$tagMode    = $params->get('tag_mode', 'any') === 'all' ? 'all' : 'any';
// More Like This orders by most tags in common (the visitor can still re-sort).
$sort       = $related ? 'shared_desc' : $params->get('sort_default', 'pub_desc');
$dateType   = $params->get('date_type', 'published');
$dateFmt    = $params->get('date_format', 'M j, Y') ?: 'M j, Y';
$showTags   = (int) $params->get('show_tags', 1);
$showRead   = (int) $params->get('show_readtime', 1);
$showAuthor = (int) $params->get('show_author', 0);
$showCat    = (int) $params->get('show_category', 0);
$listCols   = (int) $params->get('list_columns', 1) === 2 ? 2 : 1;
$art        = in_array($params->get('fallback_art', 'tide'), ['gradient', 'tide', 'shore'], true) ? $params->get('fallback_art', 'tide') : 'tide';
$freshDays  = max(0, (int) $params->get('fresh_days', 14));
$freshFrom  = $freshDays ? time() - $freshDays * 86400 : PHP_INT_MAX;
$freshText  = $w('txt_fresh', 'MOD_TIDEWRACK_FRESH_BADGE');
$showCast   = (int) $params->get('cast_line', 1);
$readMarks  = (int) $params->get('read_marks', 1);
$staffBtn   = $extras && (int) $params->get('extras_button', 1);
$staffText  = trim((string) $params->get('extras_button_text', '')) !== '' ? $e(trim((string) $params->get('extras_button_text'))) : Text::_('MOD_TIDEWRACK_STAFF');
$showImg    = $imgOnly || (int) $params->get('show_image', 1);
$showBadge  = (int) $params->get('featured_badge', 1);
$badgeText  = $w('txt_featured', 'MOD_TIDEWRACK_FEATURED_BADGE');
$hasBar     = $hasChips || $showSearch || $showSort || $showView || $showCast || $readMarks || $staffBtn;
$hasEndRow  = $modeToggle || $showClear || $readMarks || $staffBtn;
$side       = $hasBar ? $side : '';
$groupCount = (int) (bool) $showFilter + (int) (bool) $cats + (int) (bool) $years + (int) (bool) $authors + count($fieldRows);

// Custom fields shown on cards (and as Table columns), in the order picked: [id => label].
$showFields = [];

foreach (array_map('intval', (array) $params->get('fields_show', [])) as $fid) {
    foreach ($items as $item) {
        if (isset($item->fields[$fid])) {
            $showFields[$fid] = $item->fields[$fid]->label;
            break;
        }
    }
}

// Facets the script filters on; each card carries data-twk-<facet> (tags: data-twk-tags).
$facets = array_merge(['tag', 'cat', 'year', 'author'], array_map(static fn ($r) => 'f' . $r->id, $fieldRows));

// Start With Filters Picked, in the same form as a shared link's hash.
$preset = [];
$pTags  = array_values(array_filter(array_map('intval', (array) $params->get('preset_tags', []))));
$pCats  = array_values(array_filter(array_map('intval', (array) $params->get('preset_cats', []))));
$pYears = array_values(array_filter(array_map('intval', preg_split('/[^0-9]+/', (string) $params->get('preset_years', '')))));

if ($pTags && $showFilter) {
    $preset[] = 'tags=' . implode(',', $pTags);
}

if ($pCats && $cats) {
    $preset[] = 'cats=' . implode(',', $pCats);
}

if ($pYears && $years) {
    $preset[] = 'years=' . implode(',', $pYears);
}

// From 992px a sidebar takes roughly a quarter of the width; Columns stays the maximum (see the stylesheet).
$cardVw = floor(($side ? 72 : 100) / $cols);
$sizes = [
    'grid'         => '(min-width: 992px) ' . $cardVw . 'vw, (min-width: 576px) 50vw, 100vw',
    'masonry'      => '(min-width: 992px) ' . $cardVw . 'vw, (min-width: 576px) 50vw, 100vw',
    'contactsheet' => '(min-width: 992px) ' . $cardVw . 'vw, (min-width: 576px) 50vw, 100vw',
    'frontpage'    => '(min-width: 992px) ' . $cardVw . 'vw, (min-width: 576px) 50vw, 100vw',
    'tideline'     => '(min-width: 768px) 45vw, 100vw',
    'list'         => $imgOnly ? ($listCols === 2 ? '(min-width: 992px) 50vw, 100vw' : '100vw') : ($listCols === 2 ? '(min-width: 992px) 20vw, (min-width: 576px) 240px, 100vw' : '(min-width: 576px) 240px, 100vw'),
    'table'        => '96px',
][$style];

$caught = $wRaw('txt_caught', 'MOD_TIDEWRACK_JS_CAUGHT');
$strings = [
    'showing'     => Text::_('MOD_TIDEWRACK_JS_SHOWING'),
    'showing-one' => Text::_('MOD_TIDEWRACK_JS_SHOWING_ONE'),
    'none'        => $wRaw('txt_none', 'MOD_TIDEWRACK_JS_NONE'),
    'filter-on'   => Text::_('MOD_TIDEWRACK_JS_FILTER_ON'),
    'caught'      => strpos($caught, '%s') === false ? $caught . ' %s' : $caught,
    'gauge'       => Text::_('MOD_TIDEWRACK_GAUGE'),
];

if ($popup) {
    $strings += [
        'close'   => Text::_('MOD_TIDEWRACK_POP_CLOSE'),
        'prev'    => Text::_('MOD_TIDEWRACK_POP_PREV'),
        'next'    => Text::_('MOD_TIDEWRACK_POP_NEXT'),
        'page'    => Text::_('MOD_TIDEWRACK_POP_PAGE'),
        'loading' => $wRaw('txt_loading', 'MOD_TIDEWRACK_POP_LOADING'),
        'failed'  => $wRaw('txt_failed', 'MOD_TIDEWRACK_POP_FAILED'),
        'pos'     => Text::_('MOD_TIDEWRACK_POP_POS'),
        'copy'    => $wRaw('txt_copy', 'MOD_TIDEWRACK_POP_COPY'),
        'copied'  => $wRaw('txt_copied', 'MOD_TIDEWRACK_POP_COPIED'),
    ];
}

$sortOptions = ($related ? ['shared_desc' => ''] : []) + [
    'pub_desc'  => 'MOD_TIDEWRACK_SORT_PUB_DESC',
    'pub_asc'   => 'MOD_TIDEWRACK_SORT_PUB_ASC',
    'mod_desc'  => 'MOD_TIDEWRACK_SORT_MOD_DESC',
    'mod_asc'   => 'MOD_TIDEWRACK_SORT_MOD_ASC',
    'title_asc' => 'MOD_TIDEWRACK_SORT_TITLE_ASC',
    'order_asc' => 'MOD_TIDEWRACK_SORT_ORDER_ASC',
];

$classes = ['twk', 'twk--' . $style, 'twk--cols-' . $cols, trim($lookClass)];
$classes[] = $listCols === 2 ? 'twk--lcols-2' : '';
$classes[] = $imgOnly ? 'twk--imgonly' : '';
$classes[] = $imgOnly && !$imgBadges ? 'twk--nobadges' : '';
$classes[] = $side ? 'twk--side twk--side-' . $side : '';
$classes[] = $groupCount > 1 ? 'twk--groups' : '';
$classes[] = $popup ? 'twk--popup' : '';
$classes[] = (int) $params->get('deco', 1) ? '' : 'twk--plain';
$classes[] = (int) $params->get('more_motion', 1) ? '' : 'twk--calm-more';
$classes[] = (int) $params->get('gauge', 1) ? '' : 'twk--nogauge';
$classes[] = (string) $params->get('moduleclass_sfx', '');

/** One row of filter chips: tags, categories or years. */
$chipGroup = static function (string $facet, string $label, string $aria, array $list) use ($e, $uid, $showCounts): string {
    $html = '<div class="twk-group twk-group--' . $facet . '">'
        . '<p class="twk-group-label" id="' . $uid . '-g-' . $facet . '">' . $e($label) . '</p>'
        . '<div class="twk-chips" role="group" aria-label="' . $e($aria) . '">';

    foreach ($list as $t) {
        $html .= '<button type="button" class="twk-chip" data-twk-chip="' . $e($t->id) . '" data-twk-facet="' . $facet . '" aria-pressed="false">'
            . $e($t->title) . ($showCounts ? ' <span class="twk-count" data-twk-count>' . (int) $t->count . '</span>' : '') . '</button>';
    }

    return $html . '</div></div>';
};

/** The picture area: photo, generated art or gradient, with badges. */
$readText = $w('txt_readmark', 'MOD_TIDEWRACK_READMARK');

$mediaHtml = static function ($item, int $i, bool $fresh, string $extraClass = '') use ($e, $art, $sizes, $showBadge, $badgeText, $freshText, $readMarks, $readText): string {
    $img  = $item->image;
    $html = '<div class="twk-media' . $extraClass . (!$img && $art !== 'gradient' ? ' twk-media--art' : '') . '" style="--twk-hue:' . (($item->id * 47) % 360) . '">';

    if ($showBadge && $item->featured) {
        $html .= '<span class="twk-badge">' . $badgeText . '</span>';
    }

    if ($fresh) {
        $html .= '<span class="twk-badge twk-badge--fresh">' . $freshText . '</span>';
    }

    if ($readMarks) {
        // Picture-only cards have no meta line, so the Beachcombed mark sits on the picture (hidden otherwise).
        $html .= '<span class="twk-readmark twk-readmark--pic" data-twk-readmark hidden>' . $readText . '</span>';
    }

    if ($img) {
        $html .= '<img src="' . $e($img->src) . '" alt="' . $e($img->alt) . '"'
            . ($img->width ? ' width="' . $img->width . '"' : '')
            . ($img->height ? ' height="' . $img->height . '"' : '')
            . ($img->srcset ? ' srcset="' . $e($img->srcset) . '" sizes="' . $e($sizes) . '"' : ' data-shrinkray-sizes="' . $e($sizes) . '"')
            . ' loading="' . ($i < 3 ? 'eager' : 'lazy') . '" decoding="async">';
    } elseif ($art !== 'gradient') {
        $html .= TidewrackHelper::art($art, $item->id);
    } else {
        $html .= '<span class="twk-media-fallback" aria-hidden="true"></span>';
    }

    return $html . '</div>';
};

$readmarkHtml = '<span class="twk-readmark" data-twk-readmark hidden><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2C4.5 2 2 5 2 8.5 2 11 3.6 13 5 14h6c1.4-1 3-3 3-5.5C14 5 11.5 2 8 2Zm0 0v12M5 4.2 6.4 14M11 4.2 9.6 14"/></svg>' . $readText . '</span>';

$tagList = static function ($item) use ($e, $showFilter): string {
    $html = '<ul class="twk-tags">';

    foreach ($item->tags as $t) {
        $html .= $showFilter
            ? '<li><button type="button" class="twk-tag" data-twk-tagbtn="' . (int) $t->id . '" aria-label="' . $e(Text::sprintf('MOD_TIDEWRACK_TAG_FILTER', $t->title)) . '">' . $e($t->title) . '</button></li>'
            : '<li><span class="twk-tag">' . $e($t->title) . '</span></li>';
    }

    return $html . '</ul>';
};

/** Data the script filters and sorts on, shared by cards and table rows. */
$cardData = static function ($item) use ($e): string {
    return ' data-twk-card="' . $item->id . '"'
        . ' data-twk-tags=" ' . implode(' ', array_map(static fn ($t) => (int) $t->id, $item->tags)) . ' "'
        . ' data-twk-cat="' . (int) $item->catid . '"'
        . ' data-twk-year="' . (int) $item->year . '"'
        . ' data-twk-ord="' . (int) $item->ord . '"'
        . ' data-twk-author="' . $e($item->authorKey) . '"'
        . ' data-twk-shared="' . (int) ($item->shared ?? 0) . '"'
        . implode('', array_map(static fn ($f) => ' data-twk-f' . $f->id . '=" ' . implode(' ', $f->keys) . ' "', array_values($item->fields ?? [])))
        . ' data-twk-feat="' . ($item->featured ? 1 : 0) . '"'
        . ' data-twk-pub="' . $item->pubTs . '"'
        . ' data-twk-mod="' . $item->modTs . '"'
        . ' data-twk-title="' . $e(mb_strtolower($item->title)) . '"'
        . ' data-twk-text="' . $e(mb_strtolower(mb_substr($item->search, 0, 1500))) . '"';
};
?>
<div class="<?php echo $e(trim(implode(' ', array_filter($classes)))); ?>"
    id="<?php echo $uid; ?>"
<?php if ($side) : ?>
    style="--twk-sticky-top:<?php echo max(0, (int) $params->get('sticky_offset', 16)); ?>px"
<?php endif; ?>
    data-twk
    data-twk-style="<?php echo $style; ?>"
    data-twk-initial="<?php echo (int) $params->get('initial_count', 9); ?>"
    data-twk-step="<?php echo max(1, (int) $params->get('more_step', 6)); ?>"
    data-twk-sort="<?php echo $e($sort); ?>"
    data-twk-mode="<?php echo $tagMode; ?>"
    data-twk-url="<?php echo (int) $params->get('url_state', 1); ?>"
    data-twk-extras="<?php echo $extras; ?>"
    data-twk-readmarks="<?php echo $readMarks; ?>"
    data-twk-featfirst="<?php echo (int) $params->get('featured_first', 0); ?>"
    data-twk-datesort="<?php echo $dateType === 'modified' ? 'mod' : 'pub'; ?>"
    data-twk-facets="<?php echo implode(' ', $facets); ?>"
    data-twk-highlight="<?php echo (int) $params->get('highlight', 1); ?>"
    data-twk-analytics="<?php echo (int) $params->get('analytics', 0); ?>"
<?php if ($preset) : ?>
    data-twk-preset="<?php echo $e(implode(';', $preset)); ?>"
<?php endif; ?>
<?php if ($popup) : ?>
    data-twk-popup="<?php echo $e($ajax ?? ''); ?>"
<?php endif; ?>
    data-twk-media="<?php echo $e($media); ?>"
<?php foreach ($strings as $k => $v) : ?>
    data-twk-s-<?php echo $k; ?>="<?php echo $e($v); ?>"
<?php endforeach; ?>
>
<?php if ($hasBar) : ?>
    <div class="twk-bar" role="region" aria-labelledby="<?php echo $uid; ?>-bar" hidden>
        <div class="twk-bar-head">
            <p class="twk-bar-title" id="<?php echo $uid; ?>-bar"><?php echo $w('txt_bar', 'MOD_TIDEWRACK_BAR_LABEL'); ?></p>
            <div class="twk-gauge" aria-hidden="true"><span class="twk-gauge-text" data-twk-gauge-text></span><span class="twk-gauge-tank"><span class="twk-gauge-water" data-twk-gauge></span></span></div>
        </div>
        <div class="twk-bar-row">
<?php if ($showSearch) : ?>
            <div class="twk-search">
                <label class="visually-hidden" for="<?php echo $uid; ?>-q"><?php echo $w('txt_search', 'MOD_TIDEWRACK_SEARCH_PLACEHOLDER'); ?></label>
                <input class="form-control form-control-sm" type="search" id="<?php echo $uid; ?>-q" data-twk-q placeholder="<?php echo $e($wRaw('txt_search', 'MOD_TIDEWRACK_SEARCH_PLACEHOLDER')); ?>" autocomplete="off">
            </div>
<?php endif; ?>
<?php if ($showSort) : ?>
            <div class="twk-sort">
                <label class="visually-hidden" for="<?php echo $uid; ?>-sort"><?php echo Text::_('MOD_TIDEWRACK_SORT_LABEL'); ?></label>
                <select class="form-select form-select-sm" id="<?php echo $uid; ?>-sort" data-twk-sortsel>
<?php foreach ($sortOptions as $val => $key) : ?>
                    <option value="<?php echo $val; ?>"<?php echo $val === $sort ? ' selected' : ''; ?>><?php echo $val === 'shared_desc' ? $w('txt_related', 'MOD_TIDEWRACK_SORT_SHARED') : Text::_($key); ?></option>
<?php endforeach; ?>
                </select>
            </div>
<?php endif; ?>
<?php if ($showView) : ?>
            <div class="twk-view btn-group btn-group-sm" role="group" aria-label="<?php echo $e(Text::_('MOD_TIDEWRACK_VIEW_LABEL')); ?>">
                <button type="button" class="btn btn-outline-secondary" data-twk-view="<?php echo $style; ?>" aria-pressed="true"><?php echo Text::_('MOD_TIDEWRACK_VIEW_CARDS'); ?></button>
                <button type="button" class="btn btn-outline-secondary" data-twk-view="list" aria-pressed="false"><?php echo Text::_('MOD_TIDEWRACK_VIEW_LIST'); ?></button>
            </div>
<?php endif; ?>
<?php if ($showCast) : ?>
            <button type="button" class="btn btn-sm btn-outline-secondary twk-cast" data-twk-cast><svg class="twk-cast-hook" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M9 1v8.5a3.5 3.5 0 1 1-7 0V8l2 2"/><circle cx="9" cy="1.6" r="1.1"/></svg><?php echo $w('txt_cast', 'MOD_TIDEWRACK_CAST'); ?></button>
<?php endif; ?>
        </div>
<?php if ($showFilter) : ?>
        <?php echo $chipGroup('tag', Text::_('MOD_TIDEWRACK_GROUP_TAGS'), Text::_('MOD_TIDEWRACK_FILTER_LABEL'), $tags); ?>

<?php endif; ?>
<?php if ($cats) : ?>
        <?php echo $chipGroup('cat', Text::_('MOD_TIDEWRACK_GROUP_CATS'), Text::_('MOD_TIDEWRACK_FILTER_CATS'), $cats); ?>

<?php endif; ?>
<?php if ($years) : ?>
        <?php echo $chipGroup('year', Text::_('MOD_TIDEWRACK_GROUP_YEARS'), Text::_('MOD_TIDEWRACK_FILTER_YEARS'), $years); ?>

<?php endif; ?>
<?php if ($authors) : ?>
        <?php echo $chipGroup('author', Text::_('MOD_TIDEWRACK_GROUP_AUTHORS'), Text::_('MOD_TIDEWRACK_FILTER_AUTHORS'), $authors); ?>

<?php endif; ?>
<?php foreach ($fieldRows as $row) : ?>
        <?php echo $chipGroup('f' . $row->id, $row->label, Text::sprintf('MOD_TIDEWRACK_FILTER_FIELD', $row->label), $row->values); ?>

<?php endforeach; ?>
<?php if ($hasEndRow) : ?>
        <div class="twk-bar-row twk-bar-row--end">
<?php if ($modeToggle) : ?>
            <div class="twk-mode btn-group btn-group-sm" role="group" aria-label="<?php echo $e(Text::_('MOD_TIDEWRACK_TAGMODE_LABEL')); ?>">
                <button type="button" class="btn btn-outline-secondary" data-twk-modebtn="any" aria-pressed="<?php echo $tagMode === 'any' ? 'true' : 'false'; ?>"><?php echo Text::_('MOD_TIDEWRACK_TAGMODE_ANY_SHORT'); ?></button>
                <button type="button" class="btn btn-outline-secondary" data-twk-modebtn="all" aria-pressed="<?php echo $tagMode === 'all' ? 'true' : 'false'; ?>"><?php echo Text::_('MOD_TIDEWRACK_TAGMODE_ALL_SHORT'); ?></button>
            </div>
<?php endif; ?>
<?php if ($showClear) : ?>
            <button type="button" class="btn btn-sm btn-link twk-clear" data-twk-clear disabled><?php echo Text::_('MOD_TIDEWRACK_CLEAR'); ?></button>
<?php endif; ?>
<?php if ($staffBtn) : ?>
            <button type="button" class="btn btn-sm btn-link twk-staff" data-twk-staff><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.5 9.4 6.6 14.5 8 9.4 9.4 8 14.5 6.6 9.4 1.5 8 6.6 6.6Z"/></svg><?php echo $staffText; ?></button>
<?php endif; ?>
<?php if ($readMarks) : ?>
            <button type="button" class="btn btn-sm btn-link twk-forget" data-twk-forget hidden><?php echo $w('txt_forget', 'MOD_TIDEWRACK_FORGET'); ?><span class="visually-hidden"> <?php echo Text::_('MOD_TIDEWRACK_FORGET_SR'); ?></span></button>
<?php endif; ?>
        </div>
<?php endif; ?>
    </div>
<?php endif; ?>

<?php if ($isTable) : ?>
    <div class="twk-table-wrap">
        <table class="twk-table">
            <caption class="visually-hidden"><?php echo Text::_('MOD_TIDEWRACK_TABLE_CAPTION'); ?></caption>
            <thead>
                <tr>
                    <th scope="col" data-twk-th="title"><button type="button" class="twk-th-sort" data-twk-thsort="title"><?php echo Text::_('MOD_TIDEWRACK_TH_TITLE'); ?><svg viewBox="0 0 10 12" aria-hidden="true" focusable="false"><path d="M5 1 8.5 5h-7Zm0 10L1.5 7h7Z"/></svg></button></th>
<?php if ($dateType !== 'none') : ?>
                    <th scope="col" data-twk-th="date"><button type="button" class="twk-th-sort" data-twk-thsort="date"><?php echo Text::_('MOD_TIDEWRACK_TH_DATE'); ?><svg viewBox="0 0 10 12" aria-hidden="true" focusable="false"><path d="M5 1 8.5 5h-7Zm0 10L1.5 7h7Z"/></svg></button></th>
<?php endif; ?>
<?php if ($showCat) : ?>
                    <th scope="col"><?php echo Text::_('MOD_TIDEWRACK_TH_CATEGORY'); ?></th>
<?php endif; ?>
<?php if ($showAuthor) : ?>
                    <th scope="col"><?php echo Text::_('MOD_TIDEWRACK_TH_AUTHOR'); ?></th>
<?php endif; ?>
<?php if ($showRead) : ?>
                    <th scope="col"><?php echo Text::_('MOD_TIDEWRACK_TH_READ'); ?></th>
<?php endif; ?>
<?php foreach ($showFields as $label) : ?>
                    <th scope="col"><?php echo $e($label); ?></th>
<?php endforeach; ?>
<?php if ($showTags) : ?>
                    <th scope="col"><?php echo Text::_('MOD_TIDEWRACK_TH_TAGS'); ?></th>
<?php endif; ?>
                </tr>
            </thead>
            <tbody class="twk-items" data-twk-items>
<?php foreach ($items as $i => $item) :
    $date  = $dateType === 'modified' ? $item->mod : $item->pub;
    $fresh = $item->pubTs >= $freshFrom;
    ?>
                <tr class="twk-card twk-row<?php echo $item->featured ? ' twk-card--featured' : ''; ?><?php echo $fresh ? ' twk-card--fresh' : ''; ?>"<?php echo $cardData($item); ?>>
                    <th scope="row" class="twk-cell-title">
                        <div class="twk-row-head">
<?php if ($showImg) : ?>
                            <?php echo $mediaHtml((object) (['featured' => false] + (array) $item), $i, false, ' twk-thumb'); ?>

<?php endif; ?>
                            <div class="twk-row-text">
                                <a class="twk-link stretched-link" href="<?php echo $e($item->link); ?>"><?php echo $e($item->title); ?></a>
<?php if (($showBadge && $item->featured) || $fresh || $readMarks) : ?>
                                <span class="twk-badges">
<?php if ($showBadge && $item->featured) : ?>
                                    <span class="twk-badge twk-badge--inline"><?php echo $badgeText; ?></span>
<?php endif; ?>
<?php if ($fresh) : ?>
                                    <span class="twk-badge twk-badge--inline twk-badge--fresh"><?php echo $freshText; ?></span>
<?php endif; ?>
<?php if ($readMarks) : ?>
                                    <?php echo $readmarkHtml; ?>

<?php endif; ?>
                                </span>
<?php endif; ?>
                            </div>
                        </div>
                    </th>
<?php if ($dateType !== 'none') : ?>
                    <td class="twk-cell-date" data-label="<?php echo $e(Text::_('MOD_TIDEWRACK_TH_DATE')); ?>"><time class="twk-date" datetime="<?php echo $e(HTMLHelper::date($date, 'c')); ?>"><?php echo $e(HTMLHelper::date($date, $dateFmt)); ?></time></td>
<?php endif; ?>
<?php if ($showCat) : ?>
                    <td class="twk-cell-cat" data-label="<?php echo $e(Text::_('MOD_TIDEWRACK_TH_CATEGORY')); ?>"><?php echo $e($item->category); ?></td>
<?php endif; ?>
<?php if ($showAuthor) : ?>
                    <td class="twk-cell-author" data-label="<?php echo $e(Text::_('MOD_TIDEWRACK_TH_AUTHOR')); ?>"><?php echo $e($item->author); ?></td>
<?php endif; ?>
<?php if ($showRead) : ?>
                    <td class="twk-cell-read" data-label="<?php echo $e(Text::_('MOD_TIDEWRACK_TH_READ')); ?>"><?php echo Text::sprintf('MOD_TIDEWRACK_READTIME', $item->readtime); ?></td>
<?php endif; ?>
<?php foreach ($showFields as $fid => $label) : ?>
                    <td class="twk-cell-field" data-label="<?php echo $e($label); ?>"><?php echo isset($item->fields[$fid]) ? $e(implode(', ', $item->fields[$fid]->values)) : ''; ?></td>
<?php endforeach; ?>
<?php if ($showTags) : ?>
                    <td class="twk-cell-tags" data-label="<?php echo $e(Text::_('MOD_TIDEWRACK_TH_TAGS')); ?>"><?php echo $item->tags ? $tagList($item) : ''; ?></td>
<?php endif; ?>
                </tr>
<?php endforeach; ?>
            </tbody>
        </table>
    </div>
<?php else : ?>
    <div class="twk-items" data-twk-items>
<?php foreach ($items as $i => $item) :
    $date  = $dateType === 'modified' ? $item->mod : $item->pub;
    $fresh = $item->pubTs >= $freshFrom;
    ?>
        <article class="twk-card<?php echo $item->featured ? ' twk-card--featured' : ''; ?><?php echo $showImg && !$item->image ? ' twk-card--noimg' : ''; ?><?php echo $showImg ? '' : ' twk-card--textonly'; ?><?php echo $fresh ? ' twk-card--fresh' : ''; ?>"<?php echo $cardData($item); ?>>
<?php if ($showImg) : ?>
            <?php echo $mediaHtml($item, $i, $fresh); ?>

<?php endif; ?>
            <div class="twk-body">
<?php if (($showBadge && $item->featured || $fresh) && !$showImg) : ?>
                <p class="twk-badges">
<?php if ($showBadge && $item->featured) : ?>
                    <span class="twk-badge twk-badge--inline"><?php echo $badgeText; ?></span>
<?php endif; ?>
<?php if ($fresh) : ?>
                    <span class="twk-badge twk-badge--inline twk-badge--fresh"><?php echo $freshText; ?></span>
<?php endif; ?>
                </p>
<?php endif; ?>
<?php if ($dateType !== 'none' || $showRead || $showAuthor || $showCat || $readMarks) : ?>
                <p class="twk-meta">
<?php if ($dateType !== 'none') : ?>
                    <time class="twk-date" datetime="<?php echo $e(HTMLHelper::date($date, 'c')); ?>"><?php echo $e(HTMLHelper::date($date, $dateFmt)); ?></time>
<?php endif; ?>
<?php if ($showRead) : ?>
                    <span class="twk-read"><?php echo Text::sprintf('MOD_TIDEWRACK_READTIME', $item->readtime); ?></span>
<?php endif; ?>
<?php if ($showAuthor && $item->author) : ?>
                    <span class="twk-author"><?php echo $e($item->author); ?></span>
<?php endif; ?>
<?php if ($showCat) : ?>
                    <span class="twk-cat"><?php echo $e($item->category); ?></span>
<?php endif; ?>
<?php if ($readMarks) : ?>
                    <?php echo $readmarkHtml; ?>

<?php endif; ?>
                </p>
<?php endif; ?>
                <h<?php echo $hLevel; ?> class="twk-title"><a class="twk-link stretched-link" href="<?php echo $e($item->link); ?>"><?php echo $e($item->title); ?></a></h<?php echo $hLevel; ?>>
<?php if ($item->intro !== '') : ?>
                <div class="twk-intro"><?php echo $item->intro; ?></div>
<?php endif; ?>
<?php if ($showFields && array_intersect_key($item->fields, $showFields)) : ?>
                <dl class="twk-fields">
<?php foreach ($showFields as $fid => $label) : ?>
<?php if (isset($item->fields[$fid])) : ?>
                    <div><dt><?php echo $e($label); ?></dt><dd><?php echo $e(implode(', ', $item->fields[$fid]->values)); ?></dd></div>
<?php endif; ?>
<?php endforeach; ?>
                </dl>
<?php endif; ?>
<?php if ($showTags && $item->tags) : ?>
                <?php echo $tagList($item); ?>

<?php endif; ?>
            </div>
        </article>
<?php endforeach; ?>
    </div>
<?php endif; ?>

<?php if ($extras) : ?>
    <div class="twk-empty-wrap" data-twk-empty hidden><?php echo $mascots([
        'tancho' => [Text::_('MOD_TIDEWRACK_NONE_LEAD'), trim((string) $params->get('txt_none', '')) !== '' ? $w('txt_none', '') : Text::_('MOD_TIDEWRACK_NONE_TANCHO')],
        'ziggy'  => [Text::_('MOD_TIDEWRACK_NONE_ZIGGY_LEAD'), trim((string) $params->get('txt_none', '')) !== '' ? $w('txt_none', '') : Text::_('MOD_TIDEWRACK_NONE_ZIGGY')],
    ]); ?></div>
<?php else : ?>
    <p class="twk-empty" data-twk-empty hidden><?php echo $w('txt_none', 'MOD_TIDEWRACK_JS_NONE'); ?></p>
<?php endif; ?>
    <div class="twk-more-wrap">
        <button type="button" class="btn btn-outline-primary twk-more" data-twk-more hidden><?php echo $w('txt_more', 'MOD_TIDEWRACK_JS_MORE'); ?></button>
    </div>
    <p class="visually-hidden" aria-live="polite" data-twk-status></p>
</div>
