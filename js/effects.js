/* Megasite Business Gifts 2027 — сніг, поява блоків, паралакс, конфеті.
   Декоративний шар: нічого з логіки вибору подарунків і форми тут немає. */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }

  /* ================= Сніг ================= */
  var canvas = $('#snow');
  var toggle = $('#snow-toggle');
  var ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
  var flakes = [];
  var W = 0, H = 0, dpr = 1, raf = 0, last = 0, wind = 0, windTarget = 0;
  var pointer = { x: -9999, y: -9999 };
  var lastScroll = window.scrollY;
  var saved = lsGet('mg_snow');
  var snowOn = saved ? saved === 'on' : !reduced.matches;

  var BAND_ALPHA = [0.3, 0.45, 0.65, 0.85];

  function makeFlake(fromTop) {
    var depth = Math.random();                    // 0 — далеко, 1 — близько
    return {
      x: Math.random() * W,
      y: fromTop ? -10 - Math.random() * 40 : Math.random() * H,
      r: 0.7 + depth * 2.6,
      vy: 18 + depth * 46,                        // px/с
      sway: 6 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.9,
      band: Math.min(3, Math.floor(depth * 4)),   // 4 рівні прозорості — малюємо чотирма заливками
      depth: depth,
      px: 0, py: 0                                // поштовх від курсора
    };
  }

  function resize() {
    dpr = 1;                                      // сніжинки й так м'які: подвійна роздільність лише вчетверо збільшує полотно
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = W < 600 ? Math.max(18, Math.round(W * H / 15000))   // на телефоні снігу менше, щоб не заважав читати
      : Math.max(36, Math.min(110, Math.round(W * H / 11000)));
    while (flakes.length < want) flakes.push(makeFlake(false));
    flakes.length = want;
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    var dt = Math.min((now - last) / 1000, 0.05) || 0.016;
    last = now;
    wind += (windTarget - wind) * 0.02;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.phase += f.speed * dt;
      f.y += f.vy * dt + f.py * dt;
      f.x += (Math.sin(f.phase) * f.sway + wind * (0.4 + f.depth)) * dt + f.px * dt;
      f.px *= 0.94; f.py *= 0.94;

      /* сніжинки розлітаються від курсора */
      var dx = f.x - pointer.x, dy = f.y - pointer.y;
      var d2 = dx * dx + dy * dy;
      if (d2 < 8100) {
        var d = Math.sqrt(d2) || 1, force = (1 - d / 90) * 520;
        f.px += dx / d * force * dt * 6;
        f.py += dy / d * force * dt * 6;
      }

      if (f.y > H + 12) { flakes[i] = makeFlake(true); continue; }
      if (f.x < -12) f.x = W + 10; else if (f.x > W + 12) f.x = -10;
    }
    for (var b = 0; b < 4; b++) {
      ctx.globalAlpha = BAND_ALPHA[b];
      ctx.beginPath();
      for (var j = 0; j < flakes.length; j++) {
        var s = flakes[j];
        if (s.band !== b) continue;
        ctx.moveTo(s.x + s.r, s.y);
        ctx.arc(s.x, s.y, s.r, 0, 6.2832);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function startSnow() {
    if (!ctx || raf) return;
    resize();
    last = performance.now();
    raf = requestAnimationFrame(frame);
    canvas.classList.add('is-on');
  }
  function stopSnow() {
    cancelAnimationFrame(raf); raf = 0;
    if (canvas) canvas.classList.remove('is-on');
  }
  function setSnow(on, remember) {
    snowOn = on;
    if (toggle) toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (remember) lsSet('mg_snow', on ? 'on' : 'off');
    if (on && !document.hidden) startSnow(); else stopSnow();
  }

  if (ctx) {
    window.addEventListener('resize', function () { if (raf) resize(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopSnow(); else if (snowOn) startSnow();
    });
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      pointer.x = e.clientX; pointer.y = e.clientY;
      windTarget = (e.clientX / (W || 1) - 0.5) * 60;   // легкий вітер у бік курсора
    }, { passive: true });
    document.addEventListener('pointerleave', function () { pointer.x = pointer.y = -9999; });
    window.addEventListener('scroll', function () {
      var dy = window.scrollY - lastScroll;
      lastScroll = window.scrollY;
      if (!raf) return;
      for (var i = 0; i < flakes.length; i++) flakes[i].y -= dy * 0.12 * (0.3 + flakes[i].depth);
    }, { passive: true });
    if (toggle) toggle.addEventListener('click', function () { setSnow(!snowOn, true); });
    setSnow(snowOn, false);
  } else if (toggle) {
    toggle.hidden = true;
  }

  /* ================= Поява блоків ================= */
  var revealEls = $$('[data-reveal]').concat($$('#gifts-grid'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (n) { io.observe(n); });
  } else {
    revealEls.forEach(function (n) { n.classList.add('is-in'); });
  }

  /* ================= Анімації поза екраном — на паузі ================= */
  if ('IntersectionObserver' in window) {
    var offIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-off', !en.isIntersecting); });
    }, { rootMargin: '120px 0px' });
    $$('#mg-gifts > section, #mg-gifts > .marquee').forEach(function (n) { offIo.observe(n); });
  }

  /* ================= Паралакс першого екрана ================= */
  var hero = $('.hero');
  if (hero && finePointer.matches && !reduced.matches) {
    var pending = false, hx = 0, hy = 0;
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      hx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      hy = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () {
        pending = false;
        hero.style.setProperty('--px', hx.toFixed(3));
        hero.style.setProperty('--py', hy.toFixed(3));
      });
    });
    hero.addEventListener('pointerleave', function () {
      hero.style.setProperty('--px', 0);
      hero.style.setProperty('--py', 0);
    });
  }

  /* ================= Нахил коробки за курсором ================= */
  var grid = $('#gifts-grid');
  if (grid && finePointer.matches && !reduced.matches) {
    grid.addEventListener('pointermove', function (e) {
      var li = e.target.closest('.gift');
      if (!li) return;
      var box = $('.box', li), r = li.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      box.style.setProperty('--ry', (x * 26).toFixed(1) + 'deg');
      box.style.setProperty('--rx', (-y * 16).toFixed(1) + 'deg');
    });
    grid.addEventListener('pointerout', function (e) {
      var li = e.target.closest('.gift');
      if (!li || li.contains(e.relatedTarget)) return;
      var box = $('.box', li);
      box.style.setProperty('--ry', '0deg');
      box.style.setProperty('--rx', '0deg');
    });
  }

  /* ================= Кейси: відео під час наведення (як у портфоліо на сайті) ================= */
  var casesGrid = $('#cases-grid');
  if (casesGrid && finePointer.matches && !reduced.matches) {
    casesGrid.addEventListener('pointerover', function (e) {
      var a = e.target.closest('.case__link[data-video]');
      if (!a || a.contains(e.relatedTarget)) return;
      var media = $('.case__media', a), v = $('video', media);
      if (!v) {
        v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('aria-hidden', 'true');
        v.src = a.dataset.video;
        v.addEventListener('playing', function () { v.classList.add('is-playing'); });
        media.appendChild(v);
      }
      var p = v.play();
      if (p && p.catch) p.catch(function () { /* відео недоступне — лишається картинка */ });
    });
    casesGrid.addEventListener('pointerout', function (e) {
      var a = e.target.closest('.case__link[data-video]');
      if (!a || a.contains(e.relatedTarget)) return;
      var v = $('video', a);
      if (v) { v.pause(); v.classList.remove('is-playing'); }
    });
  }

  /* ================= Конфеті ================= */
  var COLORS = ['#FD0037', '#ffffff', '#e6c27a', '#ffd7a1', '#ff5a7d'];
  function confetti(x, y, count, power) {
    if (reduced.matches || !document.body.animate) return;
    for (var i = 0; i < count; i++) {
      var p = document.createElement('i');
      p.className = 'confetti';
      var size = 5 + Math.random() * 6;
      var round = Math.random() < 0.3;
      p.style.cssText = 'width:' + size + 'px;height:' + (round ? size : size * 0.45) + 'px;background:' +
        COLORS[i % COLORS.length] + ';border-radius:' + (round ? '50%' : '1px');
      (document.getElementById('mg-gifts') || document.body).appendChild(p);
      var angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
      var dist = power * (0.45 + Math.random() * 0.75);
      var dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist;
      var rot = (Math.random() - 0.5) * 900;
      var anim = p.animate([
        { transform: 'translate(' + x + 'px,' + y + 'px) rotate(0deg) scale(.4)', opacity: 1 },
        { transform: 'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) rotate(' + rot * 0.6 + 'deg) scale(1)', opacity: 1, offset: 0.35 },
        { transform: 'translate(' + (x + dx * 1.25) + 'px,' + (y + dy + power * 1.1) + 'px) rotate(' + rot + 'deg) scale(.9)', opacity: 0 }
      ], { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.15,.7,.3,1)' });
      anim.onfinish = anim.oncancel = (function (node) { return function () { node.remove(); }; })(p);
    }
  }
  function centerOf(node) {
    var r = node.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  document.addEventListener('mg:select', function (e) {
    var count = $('.cta-bar__count');
    if (count) {
      count.classList.remove('is-bump');
      void count.offsetWidth;                     // перезапуск анімації
      count.classList.add('is-bump');
    }
    if (!e.detail.on) return;
    var li = $('#gift-' + e.detail.id);
    if (!li) return;
    li.classList.remove('is-burst');
    void li.offsetWidth;
    li.classList.add('is-burst');
    if (e.detail.user) {
      var c = centerOf($('.box', li));
      confetti(c.x, c.y, 26, 130);
    }
  });

  document.addEventListener('mg:sent', function () {
    var mark = $('.form__success-mark');
    if (!mark) return;
    setTimeout(function () {
      var c = centerOf(mark);
      confetti(c.x, c.y, 60, 220);
    }, 250);
  });
})();
