(function () {
  'use strict';

  var CFG = window.MG_CONFIG;
  var I18N = window.MG_I18N;
  var GIFTS = [
    { id: 'dev', box: 'red' },
    { id: 'ai', box: 'white' },
    { id: 'design', box: 'graphite' },
    { id: 'ads', box: 'wine' }
  ];
  var GIFT_IDS = GIFTS.map(function (g) { return g.id; });
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- сховище (не падаємо, якщо воно недоступне) ---------- */
  function store(kind) {
    try { return window[kind]; } catch (e) { return null; }
  }
  function sget(kind, key) { try { var s = store(kind); return s ? s.getItem(key) : null; } catch (e) { return null; } }
  function sset(kind, key, val) { try { var s = store(kind); if (s) s.setItem(key, val); } catch (e) { /* ignore */ } }

  /* ---------- стан ---------- */
  var params = new URLSearchParams(location.search);
  var state = {
    lang: pickLang(),
    selected: loadSelected(),
    opened: {},
    sending: false,
    sent: false
  };

  function pickLang() {
    var q = (params.get('lang') || '').toLowerCase();
    if (q === 'uk') q = 'ua';
    if (I18N[q]) return q;
    var root = document.getElementById('mg-gifts');
    var fromPage = root ? (root.getAttribute('data-lang') || '').toLowerCase() : '';
    if (fromPage === 'uk') fromPage = 'ua';
    if (I18N[fromPage]) return fromPage;          // на основному сайті мову задає сторінка
    var saved = sget('localStorage', 'mg_lang');
    if (I18N[saved]) return saved;
    return CFG.defaultLang;
  }
  function loadSelected() {
    var out = {};
    try {
      JSON.parse(sget('sessionStorage', 'mg_gifts') || '[]').forEach(function (id) {
        if (GIFT_IDS.indexOf(id) > -1) out[id] = true;
      });
    } catch (e) { /* ignore */ }
    return out;
  }
  function selectedIds() { return GIFT_IDS.filter(function (id) { return state.selected[id]; }); }
  function t(key) { return I18N[state.lang].ui[key] || ''; }

  /* ---------- UTM ---------- */
  function collectUtm() {
    var saved = {};
    try { saved = JSON.parse(sget('sessionStorage', 'mg_utm') || '{}') || {}; } catch (e) { saved = {}; }
    var fresh = {};
    UTM_KEYS.forEach(function (k) { var v = params.get(k); if (v) fresh[k] = v.slice(0, 200); });
    if (Object.keys(fresh).length) { saved = fresh; sset('sessionStorage', 'mg_utm', JSON.stringify(saved)); }
    return saved;
  }
  var utm = collectUtm();

  /* ---------- побудова боксів ---------- */
  var grid = $('#gifts-grid');
  var formGifts = $('#form-gifts');

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* 3D-коробка: корпус, кришка з бантом, світло зсередини */
  var BOX_HTML = '<span class="box__scene">' +
    '<i class="box__shadow"></i>' +
    '<span class="box__body"><i class="f f--right"></i><i class="f f--front"></i><i class="f f--inside"></i></span>' +
    '<i class="box__beam"></i>' +
    '<span class="box__lid"><i class="f f--back"></i><i class="f f--left"></i><i class="f f--right"></i><i class="f f--front"></i><i class="f f--top"></i><i class="f fi fi--back"></i><i class="f fi fi--left"></i><i class="f fi fi--right"></i><i class="f fi fi--front"></i><i class="f fi fi--top"></i>' +
    '<span class="box__bow"><i class="loop loop--l"></i><i class="loop loop--r"></i><i class="knot"></i></span></span>' +
    '</span>';


  /* Ялинка (SVG): яруси хвої, гірлянди з вогниками, кулі, зірка */
  var treeCount = 0;
  function treeSVG() {
    var id = 'mgt' + (++treeCount), cx = 200, out = [], lights = [[], [], []];
    var tiers = [
      { top: 62, bot: 196, w: 80 },
      { top: 132, bot: 284, w: 116 },
      { top: 214, bot: 372, w: 150 },
      { top: 300, bot: 462, w: 184 }
    ];
    var bulbs = ['#ffd7a1', '#ff3b63', '#ffffff'];
    function tierPath(t) {
      var n = 7, step = 2 * t.w / n, d = 'M' + cx + ',' + t.top +
        ' Q' + (cx + t.w * 0.34) + ',' + (t.top + (t.bot - t.top) * 0.56) + ' ' + (cx + t.w) + ',' + t.bot;
      for (var k = 1; k <= n; k++) {
        var x = cx + t.w - k * step;
        d += ' Q' + (x + step / 2) + ',' + (t.bot + 20) + ' ' + x + ',' + (t.bot - (k === n ? 0 : 7));
      }
      return d + ' Q' + (cx - t.w * 0.34) + ',' + (t.top + (t.bot - t.top) * 0.56) + ' ' + cx + ',' + t.top + 'Z';
    }
    out.push('<svg viewBox="0 0 400 540" aria-hidden="true" focusable="false"><defs>' +
      '<linearGradient id="' + id + 'g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#2c8a58"/><stop offset=".45" stop-color="#17603c"/><stop offset="1" stop-color="#082a1c"/></linearGradient>' +
      '<linearGradient id="' + id + 's" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".5" stop-color="#000" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="' + id + 't" x1="0" x2="1"><stop offset="0" stop-color="#6b4226"/><stop offset="1" stop-color="#2e1a0e"/></linearGradient>' +
      '<radialGradient id="' + id + 'r" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8aa3"/><stop offset=".45" stop-color="#e3002f"/><stop offset="1" stop-color="#6d0018"/></radialGradient>' +
      '<radialGradient id="' + id + 'o" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3cf"/><stop offset=".45" stop-color="#dcb56a"/><stop offset="1" stop-color="#7a5a22"/></radialGradient>' +
      '<radialGradient id="' + id + 'w" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e9e4da"/><stop offset="1" stop-color="#8f8a80"/></radialGradient>' +
      '<radialGradient id="' + id + 'h"><stop offset="0" stop-color="#ffe9b0" stop-opacity=".9"/><stop offset="1" stop-color="#ffe9b0" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id + 'f"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '</defs>');
    out.push('<ellipse cx="200" cy="512" rx="170" ry="22" fill="url(#' + id + 'f)"/>');
    out.push('<rect x="184" y="448" width="32" height="64" rx="3" fill="url(#' + id + 't)"/>');
    for (var i = tiers.length - 1; i >= 0; i--) {
      var t = tiers[i], d = tierPath(t);
      out.push('<path d="' + d + '" fill="url(#' + id + 'g)"/>');
      if (i > 0) out.push('<path d="' + d + '" fill="url(#' + id + 's)"/>');
      /* гірлянда: провисла нитка з вогниками */
      var hgt = t.bot - t.top, y0 = t.top + hgt * 0.62, y1 = t.top + hgt * 0.9;
      var wl = t.w * ((y0 - t.top) / hgt) * 0.8, wr = t.w * ((y1 - t.top) / hgt) * 0.86;
      if (i % 2) { var tmp = y0; y0 = y1; y1 = tmp; tmp = wl; wl = wr; wr = tmp; }
      var p0 = [cx - wl, y0], p2 = [cx + wr, y1], p1 = [cx, (y0 + y1) / 2 + 20];
      out.push('<path d="M' + p0 + ' Q' + p1 + ' ' + p2 + '" fill="none" stroke="#ffd7a1" stroke-opacity=".35" stroke-width="1.4"/>');
      var count = 4 + i * 2;
      for (var k = 0; k <= count; k++) {
        var u = k / count, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
        var x = (a * p0[0] + b * p1[0] + c * p2[0]).toFixed(1), y = (a * p0[1] + b * p1[1] + c * p2[1]).toFixed(1);
        var col = bulbs[(k + i) % 3], delay = ((k * 0.37 + i * 0.53) % 2.4).toFixed(2);
        out.push('<circle cx="' + x + '" cy="' + y + '" r="3.8" fill="' + col + '" opacity=".28"/>');
        lights[(k + i) % 3].push('<g><circle cx="' + x + '" cy="' + y + '" r="10" fill="' + col + '" opacity=".22"/><circle cx="' + x + '" cy="' + y + '" r="3.8" fill="' + col + '"/></g>');
      }
    }
    [[158, 236, 10, 'r'], [246, 262, 9, 'o'], [128, 322, 11, 'w'], [228, 342, 11, 'r'], [286, 352, 9, 'o'],
     [96, 414, 11, 'r'], [176, 436, 12, 'o'], [262, 428, 11, 'w'], [322, 440, 10, 'r'], [206, 168, 8, 'o']].forEach(function (b) {
      out.push('<line x1="' + b[0] + '" y1="' + (b[1] - b[2] - 7) + '" x2="' + b[0] + '" y2="' + (b[1] - b[2]) + '" stroke="#dcb56a" stroke-width="1.2"/>' +
        '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="' + b[2] + '" fill="url(#' + id + b[3] + ')"/>');
    });
    var pts = [];
    for (var s = 0; s < 10; s++) {
      var rad = s % 2 ? 13 : 31, ang = -Math.PI / 2 + s * Math.PI / 5;
      pts.push((200 + rad * Math.cos(ang)).toFixed(1) + ',' + (50 + rad * Math.sin(ang)).toFixed(1));
    }
    var star = ('<g><circle cx="200" cy="50" r="62" fill="url(#' + id + 'h)"/><polygon points="' + pts.join(' ') + '" fill="url(#' + id + 'o)" stroke="#fff3cf" stroke-width="1"/></g>');
    out.push('</svg>');
    /* вогники блимають трьома групами: кожна група — окремий шар, у якого змінюється лише прозорість,
       тож браузер не перемальовує ялинку щокадру */
    var open = '<svg viewBox="0 0 400 540" aria-hidden="true" focusable="false" class="';
    lights.forEach(function (group, n) {
      out.push(open + 'tree__lights tree__lights--' + (n + 1) + '">' + group.join('') + '</svg>');
    });
    out.push(open + 'tree__star">' + star + '</svg>');
    return out.join('');
  }

  var COMBO_ICONS = {
    dev: 'M9 7l-6 5 6 5M15 7l6 5-6 5M13.5 4l-3 16',
    ai: 'M11 3l2 5.6L18.6 11 13 13l-2 5.6L9 13l-5.6-2L9 8.600zM18.500 15l.9 2.600 2.600.9-2.600.9-.9 2.600-.9-2.600-2.600-.9 2.600-.9z',
    design: 'M3.500 5h17v14h-17zM3.500 9.500h17M9 9.500V19',
    ads: 'M4 20h16M7 17v-5M12 17V6M17 17V9M14.500 8.500L17 6l2.500 2.500'
  };

  function buildGifts() {
    GIFTS.forEach(function (g) {
      var li = el('li', 'gift');
      li.id = 'gift-' + g.id;
      li.dataset.gift = g.id;
      li.style.setProperty('--i', GIFT_IDS.indexOf(g.id));

      var toggle = el('button', 'gift__toggle');
      toggle.type = 'button';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', 'gift-' + g.id + '-content');

      var art = el('span', 'gift__art');
      art.setAttribute('aria-hidden', 'true');
      art.innerHTML = '<span class="box box--' + g.box + '">' + BOX_HTML + '</span>';
      toggle.appendChild(art);
      toggle.appendChild(el('span', 'gift__tag'));
      toggle.appendChild(el('span', 'gift__open-label'));

      var content = el('div', 'gift__content');
      content.id = 'gift-' + g.id + '-content';
      content.hidden = true;
      content.appendChild(el('h3', 'gift__title'));
      content.appendChild(el('p', 'gift__text'));
      content.appendChild(el('div', 'gift__actions'));

      var check = el('span', 'gift__check');
      check.setAttribute('aria-hidden', 'true');

      var num = el('span', 'gift__num', '0' + (GIFT_IDS.indexOf(g.id) + 1));
      num.setAttribute('aria-hidden', 'true');
      li.appendChild(num);
      li.appendChild(toggle);
      li.appendChild(content);
      li.appendChild(check);
      grid.appendChild(li);

      /* чекбокс у формі */
      var label = el('label', 'check');
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.name = 'gifts';
      input.value = g.id;
      var boxEl = el('span', 'check__box');
      boxEl.setAttribute('aria-hidden', 'true');
      label.appendChild(input);
      label.appendChild(boxEl);
      label.appendChild(el('span', 'check__text'));
      formGifts.appendChild(label);
    });
  }

  function renderActions(li, focusAfter) {
    var id = li.dataset.gift;
    var wrap = $('.gift__actions', li);
    var on = !!state.selected[id];
    wrap.textContent = '';
    if (on) {
      var added = el('span', 'gift__added', t('btn.added'));
      added.setAttribute('role', 'status');
      wrap.appendChild(added);
    }
    var btn = el('button', 'button' + (on ? ' button--ghost' : ''));
    btn.type = 'button';
    btn.dataset.action = on ? 'remove' : 'add';
    btn.appendChild(el('span', 'button__inner', t(on ? 'btn.remove' : 'btn.add')));
    wrap.appendChild(btn);
    if (focusAfter) btn.focus({ preventScroll: true });
  }

  function renderGift(li, focusAfter) {
    var id = li.dataset.gift;
    var d = I18N[state.lang].gifts[id];
    var open = !!state.opened[id];
    var on = !!state.selected[id];
    li.classList.toggle('gift--open', open);
    li.classList.toggle('gift--selected', on);
    $('.gift__tag', li).textContent = d.tag;
    $('.gift__open-label', li).textContent = t('btn.open');
    $('.gift__title', li).textContent = d.title;
    $('.gift__text', li).textContent = d.text;
    var toggle = $('.gift__toggle', li);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', d.tag + (open ? '' : ' — ' + t('btn.open')) + (on ? ' (' + t('btn.added') + ')' : ''));
    $('.gift__content', li).hidden = !open;
    renderActions(li, focusAfter);
  }

  function renderAllGifts() {
    $$('.gift', grid).forEach(function (li) { renderGift(li); });
    $$('input[name="gifts"]', formGifts).forEach(function (input) {
      input.checked = !!state.selected[input.value];
      input.parentNode.querySelector('.check__text').textContent = I18N[state.lang].gifts[input.value].option;
    });
    updateCta();
  }

  /* Усі відкриті картки мають висоту найвищої з можливих (відкрита й додана) —
     тож картка не змінює розмір залежно від того, які ще відкрито. */
  function equalizeGifts() {
    if (!grid) return;
    grid.style.removeProperty('--gift-open-h');
    if (window.getComputedStyle(grid).gridTemplateColumns.split(' ').length < 2) return;   // в одну колонку вирівнювати нічого
    grid.classList.add('gifts__grid--measure');
    var max = 0;
    $$('.gift', grid).forEach(function (li) {
      var id = li.dataset.gift, wasOpen = !!state.opened[id], wasOn = !!state.selected[id];
      state.opened[id] = true; state.selected[id] = true;
      renderGift(li);
      max = Math.max(max, li.offsetHeight);
      state.opened[id] = wasOpen; state.selected[id] = wasOn;
      if (!wasOpen) delete state.opened[id];
      if (!wasOn) delete state.selected[id];
      renderGift(li);
    });
    void grid.offsetHeight;
    grid.classList.remove('gifts__grid--measure');
    if (max) grid.style.setProperty('--gift-open-h', Math.ceil(max) + 'px');
  }
  var eqTimer;
  window.addEventListener('resize', function () { clearTimeout(eqTimer); eqTimer = setTimeout(equalizeGifts, 150); });
  window.addEventListener('load', equalizeGifts);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(equalizeGifts);

  function setSelected(id, on, focusAfter) {
    if (on) state.selected[id] = true; else delete state.selected[id];
    sset('sessionStorage', 'mg_gifts', JSON.stringify(selectedIds()));
    var li = $('#gift-' + id);
    renderGift(li, focusAfter);
    var input = $('input[name="gifts"][value="' + id + '"]', formGifts);
    if (input) input.checked = !!on;
    if (selectedIds().length) $('#f-gifts').classList.remove('is-invalid');
    updateCta();
    document.dispatchEvent(new CustomEvent('mg:select', { detail: { id: id, on: !!on, user: !!focusAfter } }));
  }

  function setOpened(id, open) {
    if (open) state.opened[id] = true; else delete state.opened[id];
    renderGift($('#gift-' + id));
    document.dispatchEvent(new CustomEvent('mg:open', { detail: { id: id, open: !!open } }));
  }

  grid.addEventListener('click', function (e) {
    var li = e.target.closest('.gift');
    if (!li) return;
    var id = li.dataset.gift;
    var action = e.target.closest('[data-action]');
    if (action) {
      setSelected(id, action.dataset.action === 'add', true);
      return;
    }
    if (e.target.closest('.gift__toggle')) setOpened(id, !state.opened[id]);
  });

  formGifts.addEventListener('change', function (e) {
    if (e.target.name === 'gifts') setSelected(e.target.value, e.target.checked, false);
  });

  /* ---------- плаваюча CTA ---------- */
  var ctaBar = $('#cta-bar');
  var formInView = false;
  /* Блок сумісності: 4 плитки подарунків, які можна вмикати й вимикати */
  var comboList = $('#combo-list');
  function buildCombo() {
    if (!comboList) return;
    GIFTS.forEach(function (g, i) {
      var li = el('li', 'combo__item');
      li.style.setProperty('--i', i);
      var b = el('button', 'combo__tile');
      b.type = 'button';
      b.dataset.gift = g.id;
      var art = el('span', 'combo__icon');
      art.setAttribute('aria-hidden', 'true');
      art.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + COMBO_ICONS[g.id] + '" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      b.appendChild(art);
      b.appendChild(el('span', 'combo__tag'));
      b.appendChild(el('span', 'combo__value'));
      var mark = el('span', 'combo__mark');
      mark.setAttribute('aria-hidden', 'true');
      b.appendChild(mark);
      li.appendChild(b);
      comboList.appendChild(li);
    });
    comboList.addEventListener('click', function (e) {
      var b = e.target.closest('.combo__tile');
      if (b) setSelected(b.dataset.gift, !state.selected[b.dataset.gift], false);
    });
  }
  function renderCombo() {
    if (!comboList) return;
    $$('.combo__tile', comboList).forEach(function (b) {
      var d = I18N[state.lang].gifts[b.dataset.gift];
      var on = !!state.selected[b.dataset.gift];
      var cut = d.option.indexOf(' - ');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('.combo__tag', b).textContent = d.tag;
      $('.combo__value', b).textContent = cut < 0 ? d.option : d.option.slice(cut + 3);
    });
  }

  function updateCta() {
    renderCombo();
    $('#request').classList.toggle('has-gifts', selectedIds().length > 0);
    var n = selectedIds().length;
    $('#cta-count').textContent = n;
    ctaBar.hidden = false;
    ctaBar.classList.toggle('is-away', !n || formInView || state.sent || promoEnded());
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      formInView = entries[0].isIntersecting;
      updateCta();
    }, { threshold: 0.12 }).observe($('#request'));
  }

  /* ---------- прокрутка ---------- */
  function scrollToTarget(target) {
    if (!target) return;
    target.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    if (target.hasAttribute('tabindex')) target.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-scroll]');
    if (!a) return;
    var target = $(a.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    scrollToTarget(target);
  });

  /* Перехід із плашок на сторінках послуг: index.html#gift-dev відкриває потрібний бокс */
  function openFromHash() {
    var m = /^#gift-(\w+)$/.exec(location.hash);
    if (!m || GIFT_IDS.indexOf(m[1]) < 0) return;
    setOpened(m[1], true);
    var li = $('#gift-' + m[1]);
    var go = function () {
      setTimeout(function () {
        li.scrollIntoView({ behavior: 'instant', block: 'center' });
        $('.gift__toggle', li).focus({ preventScroll: true });
      }, 50);
    };
    /* чекаємо повного завантаження, інакше браузер скине позицію прокрутки */
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }
  window.addEventListener('hashchange', openFromHash);

  /* ---------- мова ---------- */
  function renderFaq() {
    var list = $('#faq-list');
    var openIdx = $$('.faq__item', list).map(function (d) { return d.open; });
    list.textContent = '';
    I18N[state.lang].faq.forEach(function (qa, i) {
      var d = el('details', 'faq__item');
      if (openIdx[i]) d.open = true;
      d.appendChild(el('summary', '', qa[0]));
      d.appendChild(el('p', '', qa[1]));
      list.appendChild(d);
    });
  }
  function renderTerms() {
    var list = $('#terms-list');
    list.textContent = '';
    I18N[state.lang].terms.forEach(function (line) { list.appendChild(el('li', '', line)); });
  }

  function renderCases() {
    var list = $('#cases-grid');
    if (!list || !window.MG_CASES) return;
    list.textContent = '';
    window.MG_CASES.forEach(function (c) {
      var li = el('li', 'case');
      li.setAttribute('data-reveal', '');
      li.classList.add('is-in');
      var a = el('a', 'case__link');
      a.href = (state.lang === 'ua' ? 'https://megasite.ua/ua/' : 'https://megasite.ua/') + c.id;
      a.target = '_blank';
      a.rel = 'noopener';
      if (c.video) a.dataset.video = c.video;
      a.appendChild(el('h3', 'case__title', c.title));
      var media = el('span', 'case__media');
      var img = document.createElement('img');
      img.src = 'img/cases/' + c.id + '.webp';
      img.width = 740; img.height = 510; img.loading = 'lazy'; img.alt = '';
      media.appendChild(img);
      a.appendChild(media);
      li.appendChild(a);
      li.appendChild(el('p', 'case__text', c.text[state.lang]));
      list.appendChild(li);
    });
  }

  function renderMarquee() {
    var track = $('#marquee-track');
    if (!track) return;
    track.textContent = '';
    for (var i = 0; i < 8; i++) {
      track.appendChild(el('span', '', 'Megasite Business Gifts 2027'));
      track.appendChild(el('b', '', '✱'));
      track.appendChild(el('span', 'marquee__accent', t('hero.dates')));
      track.appendChild(el('b', '', '✱'));
    }
  }

  function applyLang() {
    var L = I18N[state.lang];
    if (CFG.standalone !== false) {
      document.documentElement.lang = state.lang === 'ua' ? 'uk' : 'ru';
      document.title = L.meta.title;
      var md = $('meta[name="description"]');
      if (md) md.setAttribute('content', L.meta.description);
    }
    var rootEl = $('#mg-gifts');
    if (rootEl) rootEl.lang = state.lang === 'ua' ? 'uk' : 'ru';
    $$('[data-i18n]').forEach(function (n) {
      var text = t(n.dataset.i18n), acc = L.accent && L.accent[n.dataset.i18n];
      var at = acc ? text.indexOf(acc) : -1;
      n.textContent = at < 0 ? text : text.slice(0, at);
      if (at < 0) return;
      n.appendChild(el('span', 'accent', acc));          // червоний акцент, як у заголовках megasite.ua
      n.appendChild(document.createTextNode(text.slice(at + acc.length)));
    });
    renderCases();
    renderMarquee();
    $$('[data-i18n-aria]').forEach(function (n) { n.setAttribute('aria-label', t(n.dataset.i18nAria)); });
    $$('[data-link]').forEach(function (n) { n.setAttribute('href', L.links[n.dataset.link]); });
    $$('.lang__link').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === state.lang ? 'true' : 'false'); });
    $('.terms').setAttribute('aria-label', t('terms.title'));
    renderAllGifts();
    equalizeGifts();
    renderFaq();
    renderTerms();
    var err = $('#form-error');
    if (!err.hidden && err.dataset.key) err.textContent = t(err.dataset.key);
  }

  /* перемикач мови із заглушки шапки (на сайті мову перемикає штатна шапка — переходом на іншу URL) */
  var langNav = $('.lang');
  if (langNav) langNav.addEventListener('click', function (e) {
    var b = e.target.closest('.lang__link');
    if (!b || b.dataset.lang === state.lang) return;
    state.lang = b.dataset.lang;
    sset('localStorage', 'mg_lang', state.lang);
    try {
      var url = new URL(location.href);
      url.searchParams.set('lang', state.lang);
      history.replaceState(null, '', url);
    } catch (err) { /* ignore */ }
    applyLang();
  });

  /* ---------- форма ---------- */
  var form = $('#gift-form');
  var errBox = $('#form-error');
  var submitBtn = $('#form-submit');

  function promoEnded() { return Date.now() > new Date(CFG.promoEnd).getTime(); }

  function contactType(v) {
    v = v.trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'email';
    if (/^\+?[\d\s().-]+$/.test(v)) {
      var digits = v.replace(/\D/g, '').length;
      if (digits >= 9 && digits <= 15) return 'phone';
    }
    return null;
  }

  function showError(key) {
    errBox.dataset.key = key;
    errBox.textContent = t(key);
    errBox.hidden = false;
  }
  function clearError() { errBox.hidden = true; errBox.textContent = ''; delete errBox.dataset.key; }

  function mark(node, wrap, bad) {
    wrap.classList.toggle('is-invalid', bad);
    if (bad) node.setAttribute('aria-invalid', 'true'); else node.removeAttribute('aria-invalid');
  }

  function validate() {
    var firstBad = null;
    var name = form.elements.name, contact = form.elements.contact, consent = form.elements.consent;
    var badName = name.value.trim().length < 2;
    var badContact = !contactType(contact.value);
    var badGifts = !selectedIds().length;
    var badConsent = !consent.checked;
    mark(name, name.closest('.field'), badName);
    mark(contact, contact.closest('.field'), badContact);
    $('#f-gifts').classList.toggle('is-invalid', badGifts);
    mark(consent, $('#f-consent-wrap'), badConsent);
    if (badName) firstBad = name;
    else if (badContact) firstBad = contact;
    else if (badGifts) firstBad = $('input[name="gifts"]', formGifts);
    else if (badConsent) firstBad = consent;
    return firstBad;
  }

  form.addEventListener('input', function (e) {
    var wrap = e.target.closest('.field, .check--consent');
    if (wrap && wrap.classList.contains('is-invalid')) {
      wrap.classList.remove('is-invalid');
      e.target.removeAttribute('aria-invalid');
    }
  });

  function buildPayload() {
    var L = I18N[state.lang];
    var contact = form.elements.contact.value.trim();
    return {
      campaign: CFG.campaign,
      name: form.elements.name.value.trim(),
      contact: contact,
      contact_type: contactType(contact),
      gifts: selectedIds().map(function (id) { return { id: id, label: L.gifts[id].option }; }),
      comment: form.elements.comment.value.trim(),
      lang: state.lang,
      utm: utm,
      consent: true,
      page: location.href,
      referrer: document.referrer || '',
      sent_at: new Date().toISOString(),
      website: form.elements.website.value
    };
  }

  function send(payload) {
    var ctrl = 'AbortController' in window ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, CFG.timeout) : null;
    return fetch(CFG.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json().catch(function () { return {}; });
    }).then(function (data) {
      if (data && data.ok === false) throw new Error('rejected');
      return data;
    }).finally(function () { if (timer) clearTimeout(timer); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (state.sending) return;
    if (promoEnded()) { showEnded(); return; }
    clearError();
    var bad = validate();
    if (bad) {
      showError('form.invalid');
      bad.focus();
      return;
    }
    state.sending = true;
    submitBtn.disabled = true;
    submitBtn.classList.add('is-loading');
    form.setAttribute('aria-busy', 'true');

    send(buildPayload()).then(function () {
      /* успіх показуємо лише після фактичного підтвердження від сервера */
      state.sent = true;
      form.hidden = true;
      var ok = $('#form-success');
      ok.hidden = false;
      ok.focus({ preventScroll: true });
      $('#request').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
      sset('sessionStorage', 'mg_gifts', '[]');
      updateCta();
      document.dispatchEvent(new CustomEvent('mg:sent'));
    }).catch(function () {
      showError('form.failed');
      errBox.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
    }).then(function () {
      state.sending = false;
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-loading');
      form.removeAttribute('aria-busy');
    });
  });

  function showEnded() {
    form.hidden = true;
    $('#form-ended').hidden = false;
    updateCta();
  }

  /* ---------- старт ---------- */
  buildGifts();
  buildCombo();
  $$('.tree').forEach(function (n) { n.innerHTML = treeSVG(); });
  $$('.hero__box, .request__box').forEach(function (n) { n.innerHTML = BOX_HTML; });
  applyLang();
  if (promoEnded()) showEnded();
  openFromHash();
})();
