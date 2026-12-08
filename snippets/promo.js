/* Акційні вставки для основного сайту (п. 9 ТЗ).
   Розмітка:
     <div class="mg-promo" data-mg-promo="banner" hidden></div>            — банер на головну
     <div class="mg-promo" data-mg-promo="plaque" data-gift="dev" hidden></div>  — плашка на сторінку послуги
       data-gift: dev | ai | design | ads
   Необов'язково: data-lang="ua|ru" (інакше береться з <html lang>), data-href="/шлях/до/лендингу".
   Потребує js/config.js та js/i18n.js. Після завершення акції вставки не показуються. */
(function () {
  'use strict';
  var CFG = window.MG_CONFIG, I18N = window.MG_I18N;
  if (!CFG || !I18N) return;
  if (Date.now() > new Date(CFG.promoEnd).getTime()) return; // після 15 січня плашки вимкнено

  function text(tag, cls, value) {
    var n = document.createElement(tag);
    n.className = cls;
    n.textContent = value;
    return n;
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-mg-promo]'), function (node) {
    var htmlLang = (document.documentElement.lang || '').toLowerCase();
    var lang = node.dataset.lang || (htmlLang.indexOf('ru') === 0 ? 'ru' : 'ua');
    var L = I18N[lang] || I18N.ua;
    var base = (node.dataset.href || '../index.html') + '?lang=' + lang;
    var cta = document.createElement('a');
    cta.className = 'mg-promo__cta';

    if (node.dataset.mgPromo === 'banner') {
      node.classList.add('mg-banner');
      var body = document.createElement('div');
      body.appendChild(text('span', 'mg-banner__label', L.ui['hero.dates']));
      body.appendChild(text('p', 'mg-banner__title', L.promo.banner));
      cta.href = base;
      cta.textContent = L.promo.bannerCta;
      node.appendChild(body);
    } else {
      var gift = L.gifts[node.dataset.gift];
      if (!gift) return;
      node.classList.add('mg-plaque');
      var box = text('div', 'mg-plaque__body', '');
      box.appendChild(text('span', 'mg-plaque__tag', gift.tag));
      box.appendChild(text('span', 'mg-plaque__title', gift.title));
      cta.href = base + '#gift-' + node.dataset.gift; // лендинг відкриє саме цей бокс
      cta.textContent = L.promo.plaqueCta;
      node.appendChild(box);
    }
    node.appendChild(cta);
    node.hidden = false;
  });
})();
