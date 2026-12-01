/*!
 * Tidewrack 1.4.0 — Chaotic Fish Design Studio
 * Client-side tag filtering, search, sort and reveal for mod_tidewrack.
 * No dependencies. Every module instance on a page runs independently.
 */
(function () {
	'use strict';

	var reduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
	var SORTS = {
		pub_desc: function (a, b) { return b.pub - a.pub || a.i - b.i; },
		pub_asc: function (a, b) { return a.pub - b.pub || a.i - b.i; },
		mod_desc: function (a, b) { return b.mod - a.mod || a.i - b.i; },
		mod_asc: function (a, b) { return a.mod - b.mod || a.i - b.i; },
		title_asc: function (a, b) { return a.title.localeCompare(b.title) || a.i - b.i; },
		order_asc: function (a, b) { return a.ord - b.ord || a.i - b.i; },
		shared_desc: function (a, b) { return b.shared - a.shared || b.pub - a.pub || a.i - b.i; }
	};
	// Address-bar names for each filter row; custom fields keep their own (f12).
	var KEYS = { tag: 'tags', cat: 'cats', year: 'years', author: 'authors' };
	function keyOf(facet) { return KEYS[facet] || facet; }
	function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
	var instances = [];
	var READ_KEY = 'twk-beachcombed';

	/** Read marks live in the visitor's own browser; storage can be missing or blocked, so every access is guarded. */
	var Sand = {
		load: function () {
			try {
				var list = JSON.parse(window.localStorage.getItem(READ_KEY) || '[]');
				return Array.isArray(list) ? list.map(String) : [];
			} catch (e) { return []; }
		},
		add: function (id) {
			var list = this.load();
			if (list.indexOf(id) !== -1) { return; }
			list.push(id);
			try { window.localStorage.setItem(READ_KEY, JSON.stringify(list.slice(-500))); } catch (e) { /* private mode */ }
		},
		clear: function () {
			try { window.localStorage.removeItem(READ_KEY); } catch (e) { /* private mode */ }
		}
	};

	function fmt(str) {
		var args = Array.prototype.slice.call(arguments, 1);
		var n = 0;
		return String(str || '').replace(/%(\d+)\$s|%s/g, function (m, pos) {
			return args[pos ? pos - 1 : n++];
		});
	}

	function Tidewrack(root) {
		this.root = root;
		this.list = root.querySelector('[data-twk-items]');
		this.style = root.getAttribute('data-twk-style') || 'grid';
		this.view = this.style;
		this.initial = parseInt(root.getAttribute('data-twk-initial'), 10) || 0;
		this.step = parseInt(root.getAttribute('data-twk-step'), 10) || 6;
		this.shown = this.initial;
		this.sort = root.getAttribute('data-twk-sort') || 'pub_desc';
		this.mode = root.getAttribute('data-twk-mode') === 'all' ? 'all' : 'any';
		this.useUrl = root.getAttribute('data-twk-url') === '1';
		this.media = root.getAttribute('data-twk-media') || '';
		this.extras = root.getAttribute('data-twk-extras') === '1';
		this.facets = (root.getAttribute('data-twk-facets') || 'tag cat year').split(/\s+/).filter(Boolean);
		this.sel = {};
		var sel = this.sel;
		this.facets.forEach(function (f) { sel[f] = []; });
		if (!sel.tag) { sel.tag = []; }
		this.tags = this.sel.tag;
		this.highlight = root.getAttribute('data-twk-highlight') !== '0';
		this.track = root.getAttribute('data-twk-analytics') === '1';
		this.q = '';
		this.featFirst = root.getAttribute('data-twk-featfirst') === '1';
		this.dateSort = root.getAttribute('data-twk-datesort') === 'mod' ? 'mod' : 'pub';
		this.ajax = root.getAttribute('data-twk-popup') || '';
		this.openId = '';
		this.s = {
			showing: root.getAttribute('data-twk-s-showing') || 'Showing %1$s of %2$s',
			one: root.getAttribute('data-twk-s-showing-one') || 'Showing 1 of 1',
			none: root.getAttribute('data-twk-s-none') || '',
			caught: root.getAttribute('data-twk-s-caught') || '%s',
			gauge: root.getAttribute('data-twk-s-gauge') || '%1$s of %2$s'
		};
		this.readMarks = root.getAttribute('data-twk-readmarks') === '1';

		var facets = this.facets;
		this.cards = Array.prototype.map.call(this.list.querySelectorAll('[data-twk-card]'), function (el, i) {
			var f = {};
			facets.forEach(function (name) {
				f[name] = (el.getAttribute(name === 'tag' ? 'data-twk-tags' : 'data-twk-' + name) || '').trim().split(/\s+/).filter(Boolean);
			});
			var link = el.querySelector('.twk-link');
			var intro = el.querySelector('.twk-intro');
			return {
				el: el,
				i: i,
				f: f,
				tags: f.tag || [],
				// Originals, so search highlighting can be undone exactly.
				marks: [link, intro].concat(Array.prototype.slice.call(el.querySelectorAll('.twk-fields dd,.twk-cell-field'))).filter(Boolean).map(function (n) { return { el: n, html: n.innerHTML }; }),
				shared: +el.getAttribute('data-twk-shared') || 0,
				ord: +el.getAttribute('data-twk-ord') || 0,
				feat: el.getAttribute('data-twk-feat') === '1',
				pub: +el.getAttribute('data-twk-pub') || 0,
				mod: +el.getAttribute('data-twk-mod') || 0,
				title: el.getAttribute('data-twk-title') || '',
				text: el.getAttribute('data-twk-text') || ''
			};
		});

		this.q$ = root.querySelector('[data-twk-q]');
		this.sort$ = root.querySelector('[data-twk-sortsel]');
		this.more$ = root.querySelector('[data-twk-more]');
		this.empty$ = root.querySelector('[data-twk-empty]');
		this.status$ = root.querySelector('[data-twk-status]');
		this.clear$ = root.querySelector('[data-twk-clear]');
		this.cast$ = root.querySelector('[data-twk-cast]');
		this.forget$ = root.querySelector('[data-twk-forget]');
		this.gauge$ = root.querySelector('[data-twk-gauge]');
		this.gaugeText$ = root.querySelector('[data-twk-gauge-text]');

		var bar = root.querySelector('.twk-bar');
		if (bar) { bar.hidden = false; }
		if (this.clear$) {
			// aria-disabled instead of disabled, so the long-press Extras trigger still receives touches.
			this.clear$.disabled = false;
			this.clear$.setAttribute('aria-disabled', 'true');
		}

		this.chips = Array.prototype.map.call(root.querySelectorAll('[data-twk-chip]'), function (el) {
			return { el: el, id: el.getAttribute('data-twk-chip'), facet: el.getAttribute('data-twk-facet') || 'tag', count: el.querySelector('[data-twk-count]') };
		});

		// Start With Filters Picked. A link carrying this board's state replaces it in readUrl().
		this.preset = root.getAttribute('data-twk-preset') || '';
		if (this.preset) { this.applyState(this.preset, false); }
		this.baseState = this.stateParts().join(';');

		this.readUrl();
		this.bind();
		root.classList.add('twk-ready');
		this.apply(false);
		this.watchMasonry();
		this.markRead();
		if (this.openId) { this.openFromUrl(); }
	}

	Tidewrack.prototype.bind = function () {
		var self = this;
		var root = this.root;
		var timer;

		root.addEventListener('click', function (ev) {
			var link = ev.target.closest('.twk-link');
			if (link && self.ajax && ev.button === 0 && !(ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey)) {
				// Read it here: the link still works without the script, or with a modifier key.
				ev.preventDefault();
				self.openPop(self.cardOf(link.closest('[data-twk-card]')));
				return;
			}
			if (link && self.readMarks) { self.remember(link); }
			if (link) { self.emit('open', { id: link.closest('[data-twk-card]').getAttribute('data-twk-card'), title: link.textContent.trim(), how: 'page' }); }

			var t = ev.target.closest('[data-twk-chip],[data-twk-tagbtn],[data-twk-modebtn],[data-twk-view],[data-twk-clear],[data-twk-more],[data-twk-cast],[data-twk-forget],[data-twk-staff],[data-twk-thsort]');
			if (!t || !root.contains(t)) { return; }

			if (t.hasAttribute('data-twk-chip') || t.hasAttribute('data-twk-tagbtn')) {
				ev.preventDefault();
				if (t.getAttribute('aria-disabled') === 'true') { return; }
				self.toggle(t.getAttribute('data-twk-facet') || 'tag', t.getAttribute('data-twk-chip') || t.getAttribute('data-twk-tagbtn'));
			} else if (t.hasAttribute('data-twk-modebtn')) {
				self.mode = t.getAttribute('data-twk-modebtn');
				self.resetShown();
				self.apply(true);
				self.filtered();
			} else if (t.hasAttribute('data-twk-view')) {
				self.setView(t.getAttribute('data-twk-view'));
			} else if (t.hasAttribute('data-twk-clear')) {
				if (t.getAttribute('aria-disabled') === 'true' || self.longPressed) { self.longPressed = false; return; }
				self.facets.forEach(function (f) { self.sel[f].length = 0; });
				self.q = '';
				if (self.q$) { self.q$.value = ''; }
				self.resetShown();
				self.apply(true);
				self.filtered();
			} else if (t.hasAttribute('data-twk-more')) {
				self.showMore();
			} else if (t.hasAttribute('data-twk-staff')) {
				Extras.summon('random', self);
			} else if (t.hasAttribute('data-twk-cast')) {
				self.castLine();
			} else if (t.hasAttribute('data-twk-thsort')) {
				self.headerSort(t.getAttribute('data-twk-thsort'));
			} else if (t.hasAttribute('data-twk-forget')) {
				Sand.clear();
				instances.forEach(function (inst) { inst.markRead(); });
				var first = self.root.querySelector('[data-twk-chip],[data-twk-q],[data-twk-cast],.twk-link');
				if (first) { first.focus(); }
			}
		});

		// Middle-click and "open in new tab" count as reading too.
		root.addEventListener('auxclick', function (ev) {
			var link = ev.target.closest('.twk-link');
			if (link && self.readMarks && ev.button === 1) { self.remember(link); }
		});

		if (this.q$) {
			this.q$.addEventListener('input', function () {
				clearTimeout(timer);
				timer = setTimeout(function () {
					self.q = self.q$.value.trim().toLowerCase();
					self.resetShown();
					self.apply(true);
					self.searched();
				}, 160);
			});
		}

		if (this.q$) {
			this.q$.addEventListener('keydown', function (ev) {
				if (ev.key !== 'Escape' || !self.q$.value) { return; }
				ev.preventDefault();
				clearTimeout(timer);
				self.q$.value = '';
				self.q = '';
				self.resetShown();
				self.apply(true);
			});
		}

		if (this.sort$) {
			this.sort$.addEventListener('change', function () {
				self.sort = SORTS[self.sort$.value] ? self.sort$.value : 'pub_desc';
				self.apply(true);
				self.emit('sort', { sort: self.sort });
			});
		}

		// A shared link pasted into the same page (or the back button) changes only the hash.
		if (this.useUrl) {
			window.addEventListener('hashchange', function () {
				if (window.location.hash.indexOf('#' + root.id + ':') !== 0) { return; }
				self.readUrl(true);
				self.resetShown();
				self.apply(true);
				if (self.openId) { self.openFromUrl(); }
			});
		}
	};

	/** Table headers: Article sorts A–Z; Date flips between newest and oldest. */
	Tidewrack.prototype.headerSort = function (which) {
		if (which === 'title') {
			this.sort = 'title_asc';
		} else {
			this.sort = this.sort === this.dateSort + '_desc' ? this.dateSort + '_asc' : this.dateSort + '_desc';
		}
		this.apply(true);
		this.emit('sort', { sort: this.sort });
	};

	/* ---------- Site statistics: tidewrack:* events, and Google Analytics / Tag Manager / Matomo when switched on ---------- */

	Tidewrack.prototype.emit = function (name, detail) {
		detail = detail || {};
		detail.board = this.root.id;
		try {
			this.root.dispatchEvent(new CustomEvent('tidewrack:' + name, { bubbles: true, detail: detail }));
		} catch (e) { /* very old browsers: no CustomEvent constructor */ }
		if (!this.track) { return; }
		var params = {};
		Object.keys(detail).forEach(function (k) { params['twk_' + k] = String(detail[k]); });
		var label = detail.title || detail.query || detail.sort || detail.picked || '';
		try {
			if (typeof window.gtag === 'function') {
				window.gtag('event', 'tidewrack_' + name, params);
			} else if (window.dataLayer && typeof window.dataLayer.push === 'function') {
				window.dataLayer.push(Object.assign({ event: 'tidewrack_' + name }, params));
			}
			if (window._paq && typeof window._paq.push === 'function') {
				window._paq.push(['trackEvent', 'Tidewrack', name, String(label).slice(0, 200)]);
			}
		} catch (e) { /* statistics must never break the board */ }
	};

	/** One "filter" event once the visitor stops clicking chips for a moment. */
	Tidewrack.prototype.filtered = function () {
		var self = this;
		clearTimeout(this.filterTimer);
		this.filterTimer = setTimeout(function () {
			var picked = self.stateParts().filter(function (p) { return !/^(q|sort|view|open)=/.test(p); }).join(';');
			self.emit('filter', { picked: picked || 'none', results: self.hits.length });
		}, 800);
	};

	/** One "search" event per settled search of two or more letters. */
	Tidewrack.prototype.searched = function () {
		var self = this;
		clearTimeout(this.searchTimer);
		if (this.q.length < 2) { return; }
		this.searchTimer = setTimeout(function () {
			self.emit('search', { query: self.q, results: self.hits.length });
		}, 1200);
	};

	Tidewrack.prototype.cardOf = function (el) {
		for (var i = 0; i < this.cards.length; i++) {
			if (this.cards[i].el === el) { return this.cards[i]; }
		}
		return null;
	};

	Tidewrack.prototype.toggle = function (facet, id) {
		var list = this.sel[facet] || this.sel.tag;
		var at = list.indexOf(id);
		if (at === -1) { list.push(id); } else { list.splice(at, 1); }
		this.resetShown();
		this.apply(true);
		this.filtered();
	};

	Tidewrack.prototype.resetShown = function () {
		this.shown = this.initial;
	};

	Tidewrack.prototype.setView = function (view) {
		this.root.classList.remove('twk--' + this.view);
		this.view = view === 'list' ? 'list' : this.style;
		this.root.classList.add('twk--' + this.view);
		this.apply(true);
	};

	Tidewrack.prototype.matchTags = function (c, tags) {
		if (!tags.length) { return true; }
		return this.mode === 'all'
			? tags.every(function (t) { return c.tags.indexOf(t) !== -1; })
			: tags.some(function (t) { return c.tags.indexOf(t) !== -1; });
	};

	Tidewrack.prototype.matchText = function (c) {
		if (!this.q) { return true; }
		var words = this.q.split(/\s+/);
		for (var i = 0; i < words.length; i++) {
			if (c.title.indexOf(words[i]) === -1 && c.text.indexOf(words[i]) === -1) { return false; }
		}
		return true;
	};

	/** Every row but tags: picked values in one row widen each other (Any). */
	Tidewrack.prototype.matchOne = function (c, facet, list) {
		if (!list.length) { return true; }
		var have = c.f[facet] || [];
		return list.some(function (v) { return have.indexOf(v) !== -1; });
	};

	/** Everything narrows everything else; skip one facet to count what its chips would show. */
	Tidewrack.prototype.matches = function (c, skip) {
		for (var i = 0; i < this.facets.length; i++) {
			var f = this.facets[i];
			if (f === skip) { continue; }
			if (f === 'tag' ? !this.matchTags(c, this.sel.tag) : !this.matchOne(c, f, this.sel[f])) { return false; }
		}
		return this.matchText(c);
	};

	Tidewrack.prototype.anyPicked = function () {
		var sel = this.sel;
		return this.facets.some(function (f) { return sel[f].length > 0; });
	};

	/** Mark the searched words in titles, intros and field values; undone exactly when the search changes. */
	Tidewrack.prototype.markHits = function () {
		var q = this.highlight ? this.q : '';
		if (q === this.marked) { return; }
		this.marked = q;
		var words = q.split(/\s+/).filter(function (w) { return w.length > 1; }).map(escapeRe);
		var re = words.length ? new RegExp('(' + words.join('|') + ')', 'gi') : null;
		this.cards.forEach(function (c) {
			c.marks.forEach(function (m) {
				m.el.innerHTML = m.html;
				if (!re) { return; }
				var walker = document.createTreeWalker(m.el, NodeFilter.SHOW_TEXT);
				var nodes = [];
				while (walker.nextNode()) { nodes.push(walker.currentNode); }
				nodes.forEach(function (n) {
					re.lastIndex = 0;
					if (!re.test(n.nodeValue)) { return; }
					var span = document.createElement('span');
					span.innerHTML = n.nodeValue.replace(/[&<>]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[ch]; })
						.replace(re, '<mark class="twk-hit">$1</mark>');
					while (span.firstChild) { n.parentNode.insertBefore(span.firstChild, n); }
					n.parentNode.removeChild(n);
				});
			});
		});
	};

	/**
	 * Live chip counts: how many articles that tag would show alongside the current search
	 * (and, in All mode, the tags already picked). Unpicked tags that would show nothing are dimmed.
	 */
	Tidewrack.prototype.updateChips = function () {
		var self = this;
		var pools = {};
		this.facets.forEach(function (f) {
			pools[f] = self.cards.filter(function (c) { return self.matches(c, f); });
		});
		if (this.mode === 'all' && this.sel.tag.length) {
			pools.tag = pools.tag.filter(function (c) { return self.matchTags(c, self.sel.tag); });
		}
		this.chips.forEach(function (chip) {
			var n = 0;
			pools[chip.facet].forEach(function (c) {
				if ((c.f[chip.facet] || []).indexOf(chip.id) !== -1) { n++; }
			});
			var on = self.sel[chip.facet].indexOf(chip.id) !== -1;
			var dim = !on && n === 0;
			if (chip.count) { chip.count.textContent = String(n); }
			chip.el.classList.toggle('twk-chip--empty', dim);
			chip.el.setAttribute('aria-disabled', dim ? 'true' : 'false');
		});
	};

	/** Masonry in reading order: a CSS grid of 1px rows, each card spanning its own height. */
	Tidewrack.prototype.layoutMasonry = function () {
		var on = this.view === 'masonry';
		var gap = on ? parseFloat(window.getComputedStyle(this.list).columnGap) || 0 : 0;
		this.cards.forEach(function (c) {
			if (!on || c.el.hidden) { c.el.style.removeProperty('grid-row-end'); return; }
			c.el.style.gridRowEnd = 'span ' + Math.max(1, Math.ceil(c.el.offsetHeight + gap));
		});
	};

	Tidewrack.prototype.watchMasonry = function () {
		var self = this;
		var queued = false;
		if (typeof window.ResizeObserver !== 'function') { return; }
		// Card heights change as images load, fonts swap or the viewport resizes.
		var ro = new window.ResizeObserver(function () {
			if (queued || self.view !== 'masonry') { return; }
			queued = true;
			window.requestAnimationFrame(function () { queued = false; self.layoutMasonry(); });
		});
		this.cards.forEach(function (c) { ro.observe(c.el); });
	};

	/** Tancho or Ziggy, at random, each time the "nothing matches" message appears. */
	Tidewrack.prototype.pickMascot = function () {
		var all = this.empty$.querySelectorAll('[data-twk-mascot]');
		if (all.length < 2) { return; }
		var pick = Math.floor(Math.random() * all.length);
		Array.prototype.forEach.call(all, function (el, i) { el.hidden = i !== pick; });
	};

	/* ---------- Beachcombed marks ---------- */

	Tidewrack.prototype.remember = function (link) {
		var card = link.hasAttribute('data-twk-card') ? link : link.closest('[data-twk-card]');
		if (!card) { return; }
		Sand.add(card.getAttribute('data-twk-card'));
		this.markRead();
	};

	Tidewrack.prototype.markRead = function () {
		if (!this.readMarks) { return; }
		var read = Sand.load();
		var any = false;
		this.cards.forEach(function (c) {
			var on = read.indexOf(c.el.getAttribute('data-twk-card')) !== -1;
			c.el.classList.toggle('twk-card--read', on);
			Array.prototype.forEach.call(c.el.querySelectorAll('[data-twk-readmark]'), function (mark) { mark.hidden = !on; });
			any = any || on;
		});
		if (this.forget$) { this.forget$.hidden = !any; }
	};

	/* ---------- Cast a line: bring a random article from the current filters into view ---------- */

	Tidewrack.prototype.castLine = function () {
		var self = this;
		var pool = this.hits.filter(function (c) { return c !== self.lastCaught; });
		if (!pool.length) { pool = this.hits; }
		if (!pool.length) { return; }

		var c = pool[Math.floor(Math.random() * pool.length)];
		this.lastCaught = c;
		this.bringIntoView(c);
		var link = c.el.querySelector('.twk-link');
		this.emit('cast', { id: c.el.getAttribute('data-twk-card'), title: link ? link.textContent.trim() : '' });
	};

	/** Scroll a card into view (revealing Show More steps if needed), focus it and give it a wiggle. */
	Tidewrack.prototype.bringIntoView = function (c) {
		var at = this.hits.indexOf(c);
		if (at === -1) { return; }

		// Reveal enough Show More steps to include the catch.
		if (this.shown > 0 && at >= this.shown) {
			this.shown = this.initial + Math.ceil((at + 1 - this.initial) / this.step) * this.step;
			this.apply(true);
		}

		var link = c.el.querySelector('.twk-link');
		c.el.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
		if (link) { link.focus({ preventScroll: true }); }
		c.el.classList.remove('twk-caught');
		void c.el.offsetWidth;
		c.el.classList.add('twk-caught');
		setTimeout(function () { c.el.classList.remove('twk-caught'); }, 1600);
		if (this.status$ && link) { this.status$.textContent = fmt(this.s.caught, link.textContent.trim()); }
	};

	Tidewrack.prototype.showMore = function () {
		var before = this.visible.length;
		var btn = this.more$;
		var calm = this.root.classList.contains('twk--calm-more');
		this.shown += this.step;
		// Show More Animation off (twk--calm-more): no wave on the button, new cards just fade in.
		this.stagger = !calm;
		if (btn && !calm && !reduced.matches) {
			btn.classList.remove('twk-more--rolling');
			void btn.offsetWidth;
			btn.classList.add('twk-more--rolling');
			setTimeout(function () { btn.classList.remove('twk-more--rolling'); }, 900);
		}
		this.apply(true);
		this.stagger = false;
		this.emit('more', { shown: this.visible.length, results: this.hits.length });
		// Move focus to the first newly revealed card so keyboard users land on the new content.
		var next = this.visible[before];
		if (next) {
			var link = next.el.querySelector('.twk-link');
			if (link) { link.focus({ preventScroll: false }); }
		}
	};

	Tidewrack.prototype.apply = function (animate) {
		var self = this;
		var motion = animate && !reduced.matches && typeof this.list.animate === 'function';
		var first = new Map();

		if (motion) {
			this.cards.forEach(function (c) {
				if (!c.el.hidden) { first.set(c.el, c.el.getBoundingClientRect()); }
			});
		}

		var by = SORTS[this.sort] || SORTS.pub_desc;
		var hits = this.cards.filter(function (c) { return self.matches(c); }).sort(this.featFirst ? function (a, b) { return (b.feat - a.feat) || by(a, b); } : by);
		var misses = this.cards.filter(function (c) { return hits.indexOf(c) === -1; });
		var limit = this.shown > 0 ? this.shown : hits.length;
		this.hits = hits;
		this.visible = hits.slice(0, limit);

		var frag = document.createDocumentFragment();
		hits.concat(misses).forEach(function (c) { frag.appendChild(c.el); });
		this.list.appendChild(frag);

		this.cards.forEach(function (c) {
			var at = self.visible.indexOf(c);
			c.el.hidden = at === -1;
			c.el.classList.toggle('twk-lead', at === 0);
			c.el.classList.toggle('twk-alt', at % 2 === 1);
			if (at !== -1) {
				c.el.style.setProperty('--twk-frame', '"' + (at + 1) + 'A"');
				c.el.style.setProperty('--twk-row', String(at + 1));
			}
		});

		// Chip and in-card tag button state.
		Array.prototype.forEach.call(this.root.querySelectorAll('[data-twk-chip],[data-twk-tagbtn]'), function (b) {
			var id = b.getAttribute('data-twk-chip') || b.getAttribute('data-twk-tagbtn');
			var list = self.sel[b.getAttribute('data-twk-facet') || 'tag'] || self.sel.tag;
			b.setAttribute('aria-pressed', list.indexOf(id) !== -1 ? 'true' : 'false');
		});
		Array.prototype.forEach.call(this.root.querySelectorAll('[data-twk-th]'), function (th) {
			var which = th.getAttribute('data-twk-th');
			var dir = which === 'title'
				? (self.sort === 'title_asc' ? 'ascending' : '')
				: (self.sort === self.dateSort + '_desc' ? 'descending' : self.sort === self.dateSort + '_asc' ? 'ascending' : '');
			if (dir) { th.setAttribute('aria-sort', dir); } else { th.removeAttribute('aria-sort'); }
		});
		Array.prototype.forEach.call(this.root.querySelectorAll('[data-twk-modebtn]'), function (b) {
			var on = b.getAttribute('data-twk-modebtn') === self.mode;
			b.setAttribute('aria-pressed', on ? 'true' : 'false');
			b.classList.toggle('active', on);
		});
		Array.prototype.forEach.call(this.root.querySelectorAll('[data-twk-view]'), function (b) {
			var on = (b.getAttribute('data-twk-view') === 'list') === (self.view === 'list');
			b.setAttribute('aria-pressed', on ? 'true' : 'false');
			b.classList.toggle('active', on);
		});
		this.updateChips();
		this.markHits();
		this.layoutMasonry();
		if (this.sort$) { this.sort$.value = this.sort; }
		if (this.clear$) { this.clear$.setAttribute('aria-disabled', this.anyPicked() || this.q ? 'false' : 'true'); }
		if (this.gauge$) {
			this.gauge$.style.width = (this.cards.length ? hits.length / this.cards.length * 100 : 0) + '%';
			if (this.gaugeText$) { this.gaugeText$.textContent = fmt(this.s.gauge, hits.length, this.cards.length); }
		}

		if (this.empty$) {
			var wasHidden = this.empty$.hidden;
			this.empty$.hidden = hits.length !== 0;
			if (wasHidden && !this.empty$.hidden) { this.pickMascot(); }
		}
		if (this.cast$) { this.cast$.disabled = hits.length === 0; }
		if (this.more$) { this.more$.hidden = hits.length <= limit; }
		if (this.status$) { this.status$.textContent = !hits.length ? this.s.none : hits.length === 1 ? this.s.one : fmt(this.s.showing, this.visible.length, hits.length); }

		this.writeUrl();

		if (!motion) { return; }

		var fresh = 0;
		var stagger = this.stagger;
		this.visible.forEach(function (c) {
			var was = first.get(c.el);
			if (was) {
				var now = c.el.getBoundingClientRect();
				var dx = was.left - now.left;
				var dy = was.top - now.top;
				if (dx || dy) {
					c.el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
				}
			} else {
				// The next tide rolls in: new cards rise in one after another.
				c.el.animate(
					[{ opacity: 0, transform: stagger ? 'translateY(28px) rotate(-1deg)' : 'translateY(12px) scale(.98)' }, { opacity: 1, transform: 'none' }],
					{ duration: stagger ? 520 : 320, delay: stagger ? fresh++ * 70 : 0, easing: 'cubic-bezier(.2,.9,.3,1.2)', fill: 'backwards' }
				);
			}
		});
	};

	// URL state lives in the hash as  #twk-12:tags=3,7;mode=all;cats=4;authors=62;f12=ab12cd34;q=goat;sort=mod_desc;view=list;open=345
	// A board whose filters were all cleared (when it starts with some picked) writes  #twk-12:-

	/** Apply a state string (a hash body or the admin's preset). */
	Tidewrack.prototype.applyState = function (str, again) {
		var self = this;
		var ids = function (v) { return v.split(',').filter(function (t) { return /^[\w-]+$/.test(t); }); };
		var byKey = {};
		this.facets.forEach(function (f) { byKey[keyOf(f)] = f; });
		if (again) {
			this.facets.forEach(function (f) { self.sel[f].length = 0; });
			this.openId = '';
		}
		str.split(';').forEach(function (pair) {
			var kv = pair.split('=');
			var v = decodeURIComponent(kv[1] || '');
			if (byKey[kv[0]]) { Array.prototype.push.apply(self.sel[byKey[kv[0]]], ids(v)); }
			if (kv[0] === 'open' && /^\d+$/.test(v)) { self.openId = v; }
			if (kv[0] === 'mode') { self.mode = v === 'all' ? 'all' : 'any'; }
			if (kv[0] === 'q') { self.q = v.toLowerCase(); if (self.q$) { self.q$.value = v; } }
			if (kv[0] === 'sort' && SORTS[v]) { self.sort = v; }
			if (kv[0] === 'view' && v === 'list' && self.root.querySelector('[data-twk-view]')) {
				self.root.classList.remove('twk--' + self.view);
				self.view = 'list';
				self.root.classList.add('twk--list');
			}
		});
	};

	Tidewrack.prototype.readUrl = function (again) {
		if (!this.useUrl) { return; }
		var prefix = '#' + this.root.id + ':';
		var hash = window.location.hash;
		if (hash.indexOf(prefix) !== 0) { return; }
		// A link carries the whole state, so it replaces the preset rather than adding to it.
		this.applyState(hash.slice(prefix.length), true);
		var root = this.root;
		if (!again && !this.openId) { window.requestAnimationFrame(function () { root.scrollIntoView({ block: 'start' }); }); }
	};

	/** The current state as hash parts (only what differs from the defaults). */
	Tidewrack.prototype.stateParts = function () {
		var self = this;
		var parts = [];
		this.facets.forEach(function (f) {
			if (!self.sel[f].length) { return; }
			parts.push(keyOf(f) + '=' + self.sel[f].join(','));
			if (f === 'tag' && self.sel.tag.length > 1 && self.mode !== 'any') { parts.push('mode=' + self.mode); }
		});
		if (this.q) { parts.push('q=' + encodeURIComponent(this.q)); }
		if (this.sort !== this.root.getAttribute('data-twk-sort')) { parts.push('sort=' + this.sort); }
		if (this.view !== this.style) { parts.push('view=' + this.view); }
		if (this.openId) { parts.push('open=' + this.openId); }
		return parts;
	};

	Tidewrack.prototype.writeUrl = function () {
		if (!this.useUrl || !window.history.replaceState) { return; }
		var parts = this.stateParts();
		var now = parts.join(';');
		// The board as it starts (preset included) needs no hash; cleared presets need one, or they'd come back.
		if (now === this.baseState) { parts = []; } else if (!parts.length) { parts = ['-']; }

		var prefix = '#' + this.root.id + ':';
		var hash = window.location.hash;
		var ours = hash.indexOf(prefix) === 0;
		var base = window.location.pathname + window.location.search;

		if (parts.length) {
			window.history.replaceState(window.history.state, '', base + prefix + parts.join(';'));
		} else if (ours) {
			window.history.replaceState(window.history.state, '', base);
		}
	};

	/* ---------- Read it here: the article in a pop-up, with Previous and Next ---------- */

	/** A shared link with open=ID: the pop-up when it's on, otherwise the card itself, wiggling. */
	Tidewrack.prototype.openFromUrl = function () {
		var id = this.openId;
		var c = this.cards.filter(function (x) { return x.el.getAttribute('data-twk-card') === id; })[0];
		if (!c) { this.openId = ''; this.writeUrl(); return; }
		if (this.ajax) { this.openPop(c); return; }
		this.openId = '';
		this.writeUrl();
		var self = this;
		window.requestAnimationFrame(function () { self.bringIntoView(c); });
	};

	Tidewrack.prototype.buildPop = function () {
		var self = this;
		var uid = this.root.id + '-pop';
		var s = function (k, def) { return self.root.getAttribute('data-twk-s-' + k) || def; };
		var d = document.createElement('dialog');
		d.className = 'twk-dialog';
		d.setAttribute('aria-labelledby', uid + '-title');
		d.innerHTML =
			'<div class="twk-dialog-inner">' +
				'<div class="twk-dialog-head">' +
					'<p class="twk-dialog-meta"></p>' +
					'<h2 class="twk-dialog-title" id="' + uid + '-title"></h2>' +
					'<button type="button" class="twk-dialog-x" data-pop="close"><span aria-hidden="true">&times;</span><span class="visually-hidden"></span></button>' +
				'</div>' +
				'<div class="twk-dialog-body" tabindex="-1"></div>' +
				'<div class="twk-dialog-foot">' +
					'<div class="twk-dialog-nav">' +
						'<button type="button" class="btn btn-sm btn-outline-secondary" data-pop="prev"><span aria-hidden="true">&lsaquo;</span><span class="visually-hidden"></span></button>' +
						'<span class="twk-dialog-pos"></span>' +
						'<button type="button" class="btn btn-sm btn-outline-secondary" data-pop="next"><span aria-hidden="true">&rsaquo;</span><span class="visually-hidden"></span></button>' +
					'</div>' +
					'<div class="twk-dialog-links">' +
						'<button type="button" class="btn btn-sm btn-link twk-dialog-copy" data-pop="copy"></button>' +
						'<a class="twk-dialog-page"></a>' +
					'</div>' +
					'<span class="visually-hidden" aria-live="polite" data-pop-status></span>' +
				'</div>' +
			'</div>';
		d.querySelector('[data-pop="close"] .visually-hidden').textContent = s('close', 'Close');
		d.querySelector('[data-pop="prev"] .visually-hidden').textContent = s('prev', 'Previous article');
		d.querySelector('[data-pop="next"] .visually-hidden').textContent = s('next', 'Next article');
		d.querySelector('.twk-dialog-page').textContent = s('page', 'Open this article on its own page');
		d.querySelector('[data-pop="copy"]').textContent = s('copy', 'Copy link');
		// Inside the module, so the pop-up picks up its colours and the page's light or dark theme.
		this.root.appendChild(d);

		d.addEventListener('click', function (ev) {
			var b = ev.target.closest('[data-pop]');
			if (ev.target === d || (b && b.getAttribute('data-pop') === 'close')) { d.close(); return; }
			if (b && b.getAttribute('data-pop') === 'copy') { self.copyLink(b); return; }
			if (b) { self.stepPop(b.getAttribute('data-pop') === 'next' ? 1 : -1); }
		});
		d.addEventListener('keydown', function (ev) {
			var el = ev.target;
			if (ev.altKey || ev.ctrlKey || ev.metaKey || (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)))) { return; }
			if (ev.key === 'ArrowRight') { ev.preventDefault(); self.stepPop(1); }
			if (ev.key === 'ArrowLeft') { ev.preventDefault(); self.stepPop(-1); }
		});
		d.addEventListener('close', function () {
			var c = self.popCard;
			self.popCard = null;
			self.openId = '';
			self.writeUrl();
			// Back to the card the reader ended on, not necessarily the one they opened.
			if (c && !c.el.hidden) {
				var link = c.el.querySelector('.twk-link');
				if (link) { link.focus({ preventScroll: true }); }
				c.el.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' });
			}
		});

		this.pop = {
			d: d,
			meta: d.querySelector('.twk-dialog-meta'),
			title: d.querySelector('.twk-dialog-title'),
			body: d.querySelector('.twk-dialog-body'),
			pos: d.querySelector('.twk-dialog-pos'),
			prev: d.querySelector('[data-pop="prev"]'),
			next: d.querySelector('[data-pop="next"]'),
			page: d.querySelector('.twk-dialog-page'),
			cache: {}
		};
	};

	Tidewrack.prototype.openPop = function (c) {
		if (!c) { return; }
		if (!this.pop) { this.buildPop(); }
		var p = this.pop;
		var self = this;
		var id = c.el.getAttribute('data-twk-card');
		var link = c.el.querySelector('.twk-link');
		var href = link ? link.getAttribute('href') : '';
		var meta = [];

		if (typeof p.d.showModal !== 'function') { window.location.href = href; return; }

		this.popCard = c;
		this.openId = id;
		p.title.textContent = link ? link.textContent.trim() : '';
		Array.prototype.forEach.call(c.el.querySelectorAll('.twk-date,.twk-read,.twk-author,.twk-cat,.twk-cell-cat,.twk-cell-author,.twk-cell-read'), function (el) {
			var t = el.textContent.trim();
			if (t && meta.indexOf(t) === -1) { meta.push(t); }
		});
		p.meta.textContent = meta.join(' \u00b7 ');
		p.meta.hidden = !meta.length;
		p.page.href = href;

		var at = this.hits.indexOf(c);
		p.prev.disabled = at <= 0;
		p.next.disabled = at === -1 || at >= this.hits.length - 1;
		p.pos.textContent = at === -1 ? '' : fmt(this.root.getAttribute('data-twk-s-pos') || '%1$s of %2$s', at + 1, this.hits.length);

		if (!p.d.open) { p.d.showModal(); }
		this.emit('open', { id: id, title: p.title.textContent, how: 'popup' });
		p.body.scrollTop = 0;
		if (this.readMarks) { Sand.add(id); this.markRead(); }
		this.writeUrl();

		var show = function (html) {
			if (self.popCard !== c) { return; }
			p.body.removeAttribute('aria-busy');
			p.body.innerHTML = html;
			p.body.scrollTop = 0;
		};

		if (p.cache[id]) { show(p.cache[id]); return; }
		p.body.setAttribute('aria-busy', 'true');
		p.body.innerHTML = '<p class="twk-dialog-wait"><span class="twk-dialog-bob" aria-hidden="true"></span></p>';
		p.body.querySelector('.twk-dialog-wait').appendChild(document.createTextNode(this.root.getAttribute('data-twk-s-loading') || 'Loading…'));

		var failed = function () {
			if (self.popCard !== c) { return; }
			var msg = document.createElement('p');
			var a = document.createElement('a');
			msg.className = 'twk-dialog-fail';
			a.href = href;
			a.textContent = self.root.getAttribute('data-twk-s-failed') || 'Open it on its own page.';
			msg.appendChild(a);
			p.body.removeAttribute('aria-busy');
			p.body.innerHTML = '';
			p.body.appendChild(msg);
		};

		if (!window.fetch) { failed(); return; }
		window.fetch(this.ajax + '&id=' + encodeURIComponent(id), { credentials: 'same-origin', headers: { Accept: 'application/json' } })
			.then(function (r) { return r.ok ? r.json() : null; })
			.then(function (json) {
				var data = json && json.success !== false ? json.data : null;
				// com_ajax wraps a module helper's answer; some setups add one more array level.
				if (Array.isArray(data)) { data = data[0]; }
				if (!data || typeof data.html !== 'string') { failed(); return; }
				p.cache[id] = data.html;
				show(data.html);
			})
			.catch(failed);
	};

	/**
	 * Copy a link to the open article: the board's own address with open=ID when shareable links are on
	 * (it opens the same view), otherwise the article's page.
	 */
	Tidewrack.prototype.copyLink = function (btn) {
		var self = this;
		var url = this.useUrl ? window.location.href : new URL(this.pop.page.getAttribute('href'), window.location.href).href;
		var label = this.root.getAttribute('data-twk-s-copy') || 'Copy link';
		var done = this.root.getAttribute('data-twk-s-copied') || 'Link copied';
		var status = this.pop.d.querySelector('[data-pop-status]');
		var ok = function () {
			btn.textContent = done;
			if (status) { status.textContent = done; }
			clearTimeout(self.copyTimer);
			self.copyTimer = setTimeout(function () { btn.textContent = label; if (status) { status.textContent = ''; } }, 2000);
			self.emit('copy', { id: self.openId, url: url });
		};
		var fallback = function () {
			var t = document.createElement('textarea');
			t.value = url;
			t.setAttribute('readonly', '');
			t.style.position = 'fixed';
			t.style.opacity = '0';
			self.pop.d.appendChild(t);
			t.select();
			try { if (document.execCommand('copy')) { ok(); } } catch (e) { /* nothing more to try */ }
			t.remove();
			btn.focus();
		};
		if (navigator.clipboard && window.isSecureContext) {
			navigator.clipboard.writeText(url).then(ok, fallback);
		} else {
			fallback();
		}
	};

	Tidewrack.prototype.stepPop = function (dir) {
		var at = this.hits.indexOf(this.popCard);
		var c = this.hits[at + dir];
		if (at === -1 || !c) { return; }
		// Keep the board in step, so closing the pop-up lands on a card that's on the page.
		if (this.shown > 0 && at + dir >= this.shown) {
			this.shown = this.initial + Math.ceil((at + dir + 1 - this.initial) / this.step) * this.step;
			this.apply(false);
		}
		this.openPop(c);
		// At either end the pressed button turns off; keep focus on a control that still works.
		if ((dir > 0 ? this.pop.next : this.pop.prev).disabled) { (dir > 0 ? this.pop.prev : this.pop.next).focus(); }
	};

	/* ---------- Extras: the staff occasionally drops by ---------- */

	var Extras = {
		busy: false,
		buffer: '',

		target: function () {
			var best = null;
			var vh = window.innerHeight;
			instances.forEach(function (inst) {
				if (!inst.extras || best) { return; }
				var r = inst.root.getBoundingClientRect();
				if (r.bottom > 0 && r.top < vh) { best = inst; }
			});
			if (!best) {
				instances.some(function (inst) { if (inst.extras) { best = inst; } return !!best; });
			}
			return best;
		},

		onScreenCards: function (inst) {
			var vh = window.innerHeight;
			return inst.visible.filter(function (c) {
				var r = c.el.getBoundingClientRect();
				return r.bottom > 40 && r.top < vh - 40;
			});
		},

		wrasse: function (inst) {
			var root = inst.root;
			var self = this;
			var cards = this.onScreenCards(inst);
			if (!cards.length) { cards = inst.visible.slice(0, 3); }
			if (!cards.length) { return this.done(); }

			var src = root.getAttribute('data-twk-img-wrasse') || inst.media + 'images/cleaner-wrasse.svg';
			var rootBox = root.getBoundingClientRect();
			var w = root.clientWidth;
			var fishW = Math.min(170, Math.max(110, window.innerWidth * 0.14));
			var fishH = fishW * 400 / 989;
			var withMedia = cards.filter(function (c) { return c.el.querySelector('.twk-media'); });
			var lane = (withMedia.length ? withMedia : cards)[Math.floor((withMedia.length || cards.length) / 2)];
			var laneBox = (lane.el.querySelector('.twk-media') || lane.el).getBoundingClientRect();
			// Fish top edge, in module coordinates, centred on the lane card's photo.
			var y = laneBox.top - rootBox.top + laneBox.height / 2 - fishH / 2;
			var dur = Math.max(4200, w * 6);
			var swims = [];

			function fish(top) {
				var img = document.createElement('img');
				img.src = src;
				img.alt = '';
				img.className = 'twk-wrasse';
				img.setAttribute('aria-hidden', 'true');
				img.style.top = top + 'px';
				return img;
			}

			function finish() {
				swims.forEach(function (el) { el.remove(); });
				self.done();
			}

			// He swims "behind" the page: one copy inside each photo in his lane, every copy on the
			// same clock, so he only shows through the photos and vanishes behind margins and text.
			var hosts = [];
			inst.visible.forEach(function (c) {
				var media = c.el.querySelector('.twk-media');
				if (!media) { return; }
				var r = media.getBoundingClientRect();
				var top = r.top - rootBox.top;
				if (y + fishH < top || y > top + r.height) { return; }
				hosts.push({ card: c, media: media, left: r.left - rootBox.left, top: top, width: r.width });
			});

			if (!hosts.length) {
				// Text-only cards: fall back to a free swim across the module.
				var free = fish(y);
				root.appendChild(free);
				swims.push(free);
				hosts.push({ card: null, media: null, left: 0, top: 0, el: free });
			} else {
				hosts.forEach(function (h) {
					var tank = document.createElement('span');
					tank.className = 'twk-swim';
					tank.setAttribute('aria-hidden', 'true');
					h.el = fish(y - h.top);
					tank.appendChild(h.el);
					h.media.appendChild(tank);
					swims.push(tank);
				});
			}

			if (reduced.matches) {
				var hl = hosts.filter(function (h) { return h.card === lane; })[0] || hosts[0];
				hosts.forEach(function (h) { if (h !== hl) { h.el.style.display = 'none'; } });
				hl.el.style.transform = 'translateX(' + ((hl.width || w) / 2 - fishW / 2) + 'px)';
				hl.el.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 2600 })
					.onfinish = finish;
				return;
			}

			// The artwork faces left, so he swims right → left across the whole module.
			hosts.forEach(function (h, i) {
				var o = h.left;
				var anim = h.el.animate([
					{ transform: 'translate(' + (w + 40 - o) + 'px,0)' },
					{ transform: 'translate(' + (w * 0.66 - o) + 'px,-14px)', offset: 0.33 },
					{ transform: 'translate(' + (w * 0.33 - o) + 'px,10px)', offset: 0.66 },
					{ transform: 'translate(' + (-fishW - 50 - o) + 'px,0)' }
				], { duration: dur, easing: 'linear', fill: 'forwards' });
				if (i === 0) { anim.onfinish = finish; }
			});

			// Nibble each photo-card in his lane as his nose passes its middle.
			hosts.forEach(function (h) {
				if (!h.card) { return; }
				var cx = h.left + h.width / 2;
				var at = (w + 40 - cx) / (w + fishW + 90) * dur;
				setTimeout(function () {
					h.card.el.classList.add('twk-nibbled');
					setTimeout(function () { h.card.el.classList.remove('twk-nibbled'); }, 700);
				}, Math.max(0, at));
			});
		},

		kokido: function (inst) {
			var cards = this.onScreenCards(inst);
			if (!cards.length) { cards = inst.visible.slice(0, 3); }
			if (!cards.length) { return this.done(); }

			var card = cards[Math.floor(Math.random() * cards.length)].el;
			// He pops up from the bottom edge of the card's photo; with no photo, over the card's top edge.
			var host = (inst.style !== 'table' && card.querySelector('.twk-media')) || card;
			var box = document.createElement('span');
			var cat = document.createElement('img');
			var self = this;
			var gone = false;

			box.className = 'twk-kokido' + (host === card ? ' twk-kokido--edge' : '');
			box.setAttribute('aria-hidden', 'true');
			box.style.left = (10 + Math.random() * 55) + '%';
			cat.src = inst.root.getAttribute('data-twk-img-kokido') || inst.media + 'images/kokido-peek--240.webp';
			cat.alt = '';
			box.appendChild(cat);
			host.appendChild(box);

			function duck() {
				if (gone) { return; }
				gone = true;
				box.classList.remove('is-up');
				setTimeout(function () { box.remove(); self.done(); }, reduced.matches ? 300 : 450);
			}

			cat.addEventListener('pointerenter', duck);
			cat.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); duck(); });
			// Double rAF so the start position paints before the spring.
			window.requestAnimationFrame(function () {
				window.requestAnimationFrame(function () { box.classList.add('is-up'); });
			});
			setTimeout(duck, 5000);
		},

		img: function (inst, name) {
			return inst.root.getAttribute('data-twk-img-' + name) || inst.media + 'images/' + name + '.svg';
		},

		/** Hawke walks in from the card's right edge, eats a tag chip, and wanders off. The chip grows back. */
		hawke: function (inst) {
			var self = this;
			var visibleTags = function (c) {
				return Array.prototype.filter.call(c.el.querySelectorAll('.twk-tag'), function (t) { return t.offsetParent !== null; });
			};
			var cards = this.onScreenCards(inst).filter(function (c) { return visibleTags(c).length; });
			if (!cards.length) { return this.done(); }

			var pick = cards[Math.floor(Math.random() * cards.length)];
			var card = pick.el;
			var tags = visibleTags(pick);
			var tag = tags[Math.floor(Math.random() * tags.length)];
			var cb = card.getBoundingClientRect();
			var tb = tag.getBoundingClientRect();
			var gw = 46;
			var gh = gw * 24 / 32;
			var goat = document.createElement('img');
			goat.src = this.img(inst, 'hawke');
			goat.alt = '';
			goat.className = 'twk-hawke';
			goat.setAttribute('aria-hidden', 'true');
			goat.style.top = (tb.bottom - cb.top - gh + 2) + 'px';
			card.appendChild(goat);

			var startX = cb.width - gw * 0.4;
			var eatX = tb.right - cb.left - 6;
			var walk = Math.max(500, (startX - eatX) * 9);

			function chomp() {
				tag.classList.add('twk-tag--chomp');
			}
			function regrow() {
				tag.classList.remove('twk-tag--chomp');
				tag.classList.add('twk-tag--regrow');
				setTimeout(function () { tag.classList.remove('twk-tag--regrow'); }, 600);
			}

			if (reduced.matches) {
				goat.style.transform = 'translateX(' + eatX + 'px) scaleX(-1)';
				goat.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 2600 }).onfinish = function () {
					goat.remove(); regrow(); self.done();
				};
				setTimeout(chomp, 700);
				return;
			}

			// The artwork faces right; scaleX(-1) points him left, toward the chip.
			goat.animate([
				{ transform: 'translateX(' + startX + 'px) scaleX(-1)', opacity: 0 },
				{ transform: 'translateX(' + (startX - 12) + 'px) scaleX(-1)', opacity: 1, offset: .1 },
				{ transform: 'translateX(' + eatX + 'px) scaleX(-1)', opacity: 1 }
			], { duration: walk, easing: 'ease-out', fill: 'forwards' }).onfinish = function () {
				goat.classList.add('is-chewing');
				chomp();
				setTimeout(function () {
					goat.classList.remove('is-chewing');
					goat.animate([
						{ transform: 'translateX(' + eatX + 'px) scaleX(1)', opacity: 1 },
						{ transform: 'translateX(' + startX + 'px) scaleX(1)', opacity: 1, offset: .85 },
						{ transform: 'translateX(' + (startX + 10) + 'px) scaleX(1)', opacity: 0 }
					], { duration: walk, easing: 'ease-in', fill: 'forwards' }).onfinish = function () {
						goat.remove();
						setTimeout(function () { regrow(); self.done(); }, 900);
					};
				}, 1300);
			};
		},

		/** Tancho trots down the Tide Line spine, or along the top of the first row he can see, kicking up dust. */
		tancho: function (inst) {
			var self = this;
			var cards = this.onScreenCards(inst);
			if (!cards.length) { cards = inst.visible.slice(0, 1); }
			if (!cards.length) { return this.done(); }

			var root = inst.root;
			var rb = root.getBoundingClientRect();
			var hw = 54;
			var hh = hw * 24 / 32;
			var horse = document.createElement('img');
			var spine = inst.view === 'tideline';
			var from;
			var to;

			horse.src = this.img(inst, 'tancho');
			horse.alt = '';
			horse.className = 'twk-tancho-run';
			horse.setAttribute('aria-hidden', 'true');

			if (spine) {
				var items = inst.list.getBoundingClientRect();
				var line = window.getComputedStyle(inst.list, '::before');
				var x = items.left - rb.left + (parseFloat(line.left) || items.width / 2) - hw / 2;
				var top = Math.max(items.top, 0) - rb.top;
				var bottom = Math.min(items.bottom, window.innerHeight) - rb.top - hh;
				if (window.getComputedStyle(inst.list, '::before').transform !== 'none') { x += 1.5; }
				horse.style.left = x + 'px';
				horse.style.top = '0px';
				from = 'translateY(' + top + 'px)';
				to = 'translateY(' + Math.max(top + 120, bottom) + 'px)';
			} else {
				// Along the top of the cards only, so he never trots across a sidebar.
				var row = cards[0].el.getBoundingClientRect();
				var lb = inst.list.getBoundingClientRect();
				var x0 = lb.left - rb.left;
				horse.style.left = '0px';
				horse.style.top = (row.top - rb.top - hh + 3) + 'px';
				from = 'translateX(' + (x0 - hw) + 'px)';
				to = 'translateX(' + (x0 + lb.width) + 'px)';
			}
			root.appendChild(horse);

			if (reduced.matches) {
				var mid = inst.list.getBoundingClientRect();
				horse.style.transform = spine ? from : 'translateX(' + (mid.left - rb.left + mid.width / 2 - hw / 2) + 'px)';
				horse.animate([{ opacity: 0 }, { opacity: 1, offset: .2 }, { opacity: 1, offset: .8 }, { opacity: 0 }], { duration: 2600 }).onfinish = function () {
					horse.remove(); self.done();
				};
				return;
			}

			var dur = spine ? 3200 : Math.max(3400, root.clientWidth * 4.5);
			horse.animate([{ transform: from }, { transform: to }], { duration: dur, easing: 'linear', fill: 'forwards' }).onfinish = function () {
				horse.remove(); self.done();
			};

			// Dust kicked up behind him every few strides.
			var puffs = 0;
			var timer = setInterval(function () {
				if (!horse.isConnected || puffs++ > 30) { clearInterval(timer); return; }
				var hb = horse.getBoundingClientRect();
				var dust = document.createElement('span');
				dust.className = 'twk-dust';
				dust.setAttribute('aria-hidden', 'true');
				dust.style.left = (spine ? hb.left - rb.left + hw / 2 : hb.left - rb.left + 6) + 'px';
				dust.style.top = (spine ? hb.top - rb.top + 4 : hb.bottom - rb.top - 6) + 'px';
				root.appendChild(dust);
				setTimeout(function () { dust.remove(); }, 800);
			}, 160);
		},

		summon: function (who, inst) {
			inst = inst || this.target();
			if (!inst || this.busy) { return; }
			this.busy = true;
			if (who === 'random') { who = ['wrasse', 'kokido', 'hawke', 'tancho'][Math.floor(Math.random() * 4)]; }
			this[who](inst);
		},

		done: function () { this.busy = false; },

		init: function () {
			var self = this;

			document.addEventListener('keydown', function (ev) {
				var el = ev.target;
				if (ev.ctrlKey || ev.metaKey || ev.altKey || !ev.key || ev.key.length !== 1) { return; }
				if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) { return; }
				self.buffer = (self.buffer + ev.key.toLowerCase()).slice(-12);
				if (/(fishie|claude)$/.test(self.buffer)) { self.buffer = ''; self.summon('wrasse'); }
				else if (/kokido$/.test(self.buffer)) { self.buffer = ''; self.summon('kokido'); }
				else if (/hawke$/.test(self.buffer)) { self.buffer = ''; self.summon('hawke'); }
				else if (/tancho$/.test(self.buffer)) { self.buffer = ''; self.summon('tancho'); }
			});

		},

		/** Touch: long-press the Clear button. Bound once per module instance. */
		longPress: function (inst) {
			var self = this;
			var btn = inst.clear$;
			var timer;
			if (inst.pressBound || !inst.extras || !btn) { return; }
			inst.pressBound = true;
			btn.addEventListener('pointerdown', function () {
				timer = setTimeout(function () { inst.longPressed = true; self.summon('random', inst); }, 650);
			});
			['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) {
				btn.addEventListener(t, function () { clearTimeout(timer); });
			});
			btn.addEventListener('contextmenu', function (ev) { if (inst.longPressed) { ev.preventDefault(); } });
		}
	};

	window.TidewrackBoot = boot;

	function boot() {
		// Instances whose module was taken off the page (a demo swapping layouts, a page builder) are dropped.
		instances = instances.filter(function (inst) { return inst.root.isConnected; });
		Array.prototype.forEach.call(document.querySelectorAll('[data-twk]'), function (root) {
			if (root.twk || !root.querySelector('[data-twk-items]')) { return; }
			root.twk = new Tidewrack(root);
			instances.push(root.twk);
		});
		if (!Extras.ready && instances.some(function (i) { return i.extras; })) { Extras.ready = true; Extras.init(); }
		instances.forEach(function (inst) { Extras.longPress(inst); });
	}

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', boot);
	} else {
		boot();
	}
})();
