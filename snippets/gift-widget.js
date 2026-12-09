/* Megasite Business Gifts 2027 — плаваючий віджет-коробка для основного сайту.
   Один файл, без залежностей. Стилі ізольовані у Shadow DOM і не конфліктують зі стилями сайту.

   Підключення (перед </body>):
   <script src="/path/gift-widget.js" defer
           data-url-ua="/gifts-2027/" data-url-ru="/ru/gifts-2027/"></script>

   Атрибути (усі необов'язкові, крім адреси):
     data-url            адреса лендингу (якщо одна для обох мов)
     data-url-ua / -ru   адреси лендингу для кожної мови
     data-lang           ua | ru (за замовчуванням — з <html lang> або з /ru/ в адресі)
     data-end            дата завершення акції, ISO (за замовчуванням 15.01.2027 23:59 Київ)
     data-right / data-bottom   відступи від країв, px (за замовчуванням 20) — якщо в куті вже є чат

   Режим «у банері» — коробка стоїть усередині блоку (головний банер), а не висить у куті екрана:
     data-target         CSS-селектор блоку-банера, напр. ".main_banner"
     data-place          left | right | top — зліва від кнопки, справа від кнопки, справа вгорі
     data-pos            точне положення замість data-place, напр. "left:8%;bottom:14%"
   Текст поруч із коробкою видно завжди; на екранах до 1100px він компактніший.
*/
(function () {
  'use strict';
  if (window.__mgGiftWidget) return;
  window.__mgGiftWidget = true;

  var script = document.currentScript || document.querySelector('script[src*="gift-widget"]');
  var cfg = (script && script.dataset) || {};

  var END = new Date(cfg.end || '2027-01-15T23:59:59+02:00');
  if (new Date() > END) return;                                   // акція завершилась — віджет не показуємо

  function store(key, val) {
    try {
      if (val === undefined) return window.sessionStorage.getItem(key);
      window.sessionStorage.setItem(key, val);
    } catch (e) { return null; }
  }

  var htmlLang = (document.documentElement.lang || '').toLowerCase();
  var lang = (cfg.lang || '').toLowerCase();
  if (lang !== 'ru' && lang !== 'ua') {
    lang = htmlLang.indexOf('ru') === 0 || /^\/ru(\/|$)/.test(location.pathname) ? 'ru' : 'ua';
  }
  var url = (lang === 'ru' ? cfg.urlRu : cfg.urlUa) || cfg.url;
  if (!url) { if (window.console) console.warn('[gift-widget] не задано data-url'); return; }

  var T = {
    ua: { title: 'Новорічні подарунки', text: 'для вашого бізнесу — до 15 січня', cta: 'Відкрити', close: 'Закрити',
          aria: 'Новорічні подарунки для вашого бізнесу — перейти до акції' },
    ru: { title: 'Новогодние подарки', text: 'для вашего бизнеса — до 15 января', cta: 'Открыть', close: 'Закрыть',
          aria: 'Новогодние подарки для вашего бизнеса — перейти к акции' }
  }[lang];

  var CSS = [
    ':host{all:initial}',
    '*,*::before,*::after{box-sizing:border-box}',
    '.w{position:fixed;right:var(--r,20px);bottom:calc(var(--b,20px) + env(safe-area-inset-bottom,0px));z-index:2147483000;',
    '  font-family:Gilroy,"Helvetica Neue",Arial,sans-serif;line-height:1.25;animation:in .7s cubic-bezier(.34,1.56,.64,1) 1.2s backwards}',
    '.link{position:relative;display:block;color:#fff;text-decoration:none;outline:0;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.stage{position:relative;display:block;width:108px;height:116px;transform-origin:60% 92%;transition:scale .4s cubic-bezier(.34,1.56,.64,1);animation:bob 2.6s ease-in-out infinite}',
    '.link:focus-visible .stage{outline:2px solid #ffd7a1;outline-offset:2px}',

    /* сяйво під коробкою */
    '.halo,.halo::after{position:absolute;left:50%;top:60%;width:150%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;pointer-events:none}',
    '.halo{background:radial-gradient(closest-side,rgba(253,0,55,.5),rgba(253,0,55,.16) 55%,transparent);animation:halo 3.2s ease-in-out infinite}',
    '.halo::after{content:"";left:50%;top:50%;width:100%;background:radial-gradient(closest-side,rgba(255,215,161,.75),rgba(255,215,161,.2) 55%,transparent);opacity:0;transition:opacity .4s}',

    /* коробка (CSS 3D) */
    '.box{--w:100px;--s:calc(var(--w)*.54);--h:calc(var(--s)*.86);--L:calc(var(--s)*1.1);--lh:calc(var(--s)*.25);--ly:calc(var(--h)/-2 - var(--lh)*.08);',
    '  --yaw:-34deg;--pitch:-21deg;--paper:#d4002e;--ribbon:#f6f2ea;--pattern:repeating-linear-gradient(45deg,rgba(255,255,255,.08) 0 2px,transparent 2px 9px);',
    '  position:absolute;left:4px;top:2px;display:block;width:var(--w);height:calc(var(--w)*1.12);perspective:calc(var(--w)*5);perspective-origin:50% 28%;',
    '  transform-origin:50% 88%;animation:shake 3.2s ease-in-out 1.9s infinite}',
    '.scene{position:absolute;left:50%;top:66%;width:0;height:0;transform-style:preserve-3d;transform:rotateX(var(--pitch)) rotateY(var(--yaw))}',
    '.body,.lid,.bow{position:absolute;left:0;top:0;width:0;height:0;transform-style:preserve-3d}',
    '.box i{position:absolute;display:block}',
    '.f{--rv:linear-gradient(90deg,transparent 40.5%,rgba(255,255,255,.38) 42%,rgba(255,255,255,0) 47%,rgba(0,0,0,0) 53%,rgba(0,0,0,.2) 58.5%,transparent 59.5%),linear-gradient(90deg,transparent 40%,var(--ribbon) 40% 60%,transparent 60%);',
    '  --light:linear-gradient(transparent,transparent);backface-visibility:hidden;outline:1px solid transparent;',
    '  background:var(--light),var(--rv),var(--pattern),var(--paper);box-shadow:inset 0 0 0 1px rgba(255,255,255,.07),0 0 0 .7px var(--paper)}',
    '.body .f{width:var(--s);height:var(--h);left:calc(var(--s)/-2);top:calc(var(--h)/-2)}',
    '.body .front{transform:translateZ(calc(var(--s)/2));--light:linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,.12) 16%,transparent 30%),linear-gradient(0deg,rgba(0,0,0,.3),transparent 22%),linear-gradient(105deg,rgba(255,255,255,.14),transparent 55%)}',
    '.body .right{transform:rotateY(90deg) translateZ(calc(var(--s)/2));--light:linear-gradient(180deg,rgba(0,0,0,.5),rgba(0,0,0,.12) 16%,transparent 30%),linear-gradient(0deg,rgba(0,0,0,.3),transparent 22%),linear-gradient(90deg,rgba(0,0,0,.26),rgba(0,0,0,.46))}',
    '.body .inside{width:var(--s);height:var(--s);top:calc(var(--s)/-2);transform:translateY(calc(var(--h)/-2 + 1px)) rotateX(90deg);backface-visibility:visible;box-shadow:inset 0 0 calc(var(--s)*.2) #000;',
    '  background:radial-gradient(circle,#23090f,#060606 75%)}',
    '.body .inside::after{content:"";position:absolute;inset:0;opacity:0;transition:opacity .45s .1s;animation:peek 3.2s ease-in-out 1.9s infinite;background:radial-gradient(circle,#fffbe9,#ffd98c 38%,#c9791e 72%,#5a2c0c)}',
    '.lid{transform:translateY(var(--ly));transition:transform .6s cubic-bezier(.34,1.45,.5,1);animation:hop 3.2s ease-in-out 1.9s infinite}',
    '.lid .f{width:var(--L);height:var(--lh);left:calc(var(--L)/-2);top:calc(var(--lh)/-2)}',
    '.lid .front{transform:translateZ(calc(var(--L)/2));--light:linear-gradient(105deg,rgba(255,255,255,.2),transparent 60%),linear-gradient(0deg,rgba(0,0,0,.22),transparent 40%)}',
    '.lid .right{transform:rotateY(90deg) translateZ(calc(var(--L)/2));--light:linear-gradient(90deg,rgba(0,0,0,.24),rgba(0,0,0,.42))}',
    '.lid .left{transform:rotateY(-90deg) translateZ(calc(var(--L)/2));--light:linear-gradient(rgba(0,0,0,.3),rgba(0,0,0,.3))}',
    '.lid .back{transform:rotateY(180deg) translateZ(calc(var(--L)/2));--light:linear-gradient(rgba(0,0,0,.4),rgba(0,0,0,.4))}',
    '.lid .top{height:var(--L);top:calc(var(--L)/-2);transform:translateY(calc(var(--lh)/-2)) rotateX(90deg);',
    '  background:linear-gradient(135deg,rgba(255,255,255,.26),rgba(255,255,255,0) 55%,rgba(0,0,0,.12)),radial-gradient(circle,rgba(0,0,0,.35) 0 9%,transparent 22%),var(--rv),linear-gradient(0deg,transparent 40%,var(--ribbon) 40% 60%,transparent 60%),var(--pattern),var(--paper)}',
    /* внутрішні стінки кришки — лише коли вона піднята */
    '.lid .in{visibility:hidden;transition:visibility 0s .6s;background:linear-gradient(rgba(0,0,0,.3),rgba(0,0,0,.48)),var(--paper);box-shadow:inset 0 0 0 1px rgba(0,0,0,.18)}',
    '.lid .in-front{transform:translateZ(calc(var(--L)/2 - .5px)) rotateY(180deg)}',
    '.lid .in-back{transform:rotateY(180deg) translateZ(calc(var(--L)/2 - .5px)) rotateY(180deg)}',
    '.lid .in-right{transform:rotateY(90deg) translateZ(calc(var(--L)/2 - .5px)) rotateY(180deg)}',
    '.lid .in-left{transform:rotateY(-90deg) translateZ(calc(var(--L)/2 - .5px)) rotateY(180deg)}',
    '.lid .in-top{height:var(--L);top:calc(var(--L)/-2);transform:translateY(calc(var(--lh)/-2 + .5px)) rotateX(-90deg);background:radial-gradient(circle,rgba(0,0,0,.36),rgba(0,0,0,.6)),var(--paper)}',
    '.bow{transform:translateY(calc(var(--lh)/-2 - var(--s)*.035)) rotateY(calc(var(--yaw)*-1))}',
    '.loop{width:calc(var(--s)*.46);height:calc(var(--s)*.33);top:calc(var(--s)*-.33);',
    '  background:radial-gradient(ellipse at 38% 26%,rgba(255,255,255,.7),rgba(255,255,255,0) 42%),radial-gradient(ellipse 34% 26% at 54% 62%,rgba(0,0,0,.34) 0 55%,rgba(0,0,0,.12) 80%,transparent 100%),linear-gradient(160deg,transparent 55%,rgba(0,0,0,.28)),var(--ribbon);',
    '  box-shadow:inset 0 -1px 2px rgba(0,0,0,.3),0 2px 3px rgba(0,0,0,.35)}',
    '.loop.l{left:calc(var(--s)*-.46);border-radius:58% 42% 12% 62%/62% 58% 30% 46%;transform-origin:100% 100%;transform:rotate(14deg)}',
    '.loop.r{left:0;border-radius:42% 58% 62% 12%/58% 62% 46% 30%;transform-origin:0 100%;transform:rotate(-14deg)}',
    '.knot{width:calc(var(--s)*.17);height:calc(var(--s)*.15);left:calc(var(--s)*-.085);top:calc(var(--s)*-.14);border-radius:38%;',
    '  background:radial-gradient(ellipse at 35% 28%,rgba(255,255,255,.6),transparent 55%),linear-gradient(180deg,transparent 40%,rgba(0,0,0,.3)),var(--ribbon);box-shadow:0 1px 2px rgba(0,0,0,.4)}',
    '.shadow{width:calc(var(--s)*2.3);height:calc(var(--s)*2.3);left:calc(var(--s)*-1.05);top:calc(var(--s)*-1.25);transform:translateY(calc(var(--h)/2)) rotateX(90deg);',
    '  background:radial-gradient(closest-side,rgba(0,0,0,.6) 28%,rgba(0,0,0,.25) 52%,transparent 76%)}',
    '.beam{width:calc(var(--s)*1.9);height:calc(var(--s)*1.5);left:calc(var(--s)*-.95);top:calc(var(--h)/-2 - var(--s)*1.5);transform:rotateY(calc(var(--yaw)*-1));',
    '  background:linear-gradient(0deg,rgba(255,224,160,.9),rgba(255,215,161,.25) 45%,transparent 92%);clip-path:polygon(30% 100%,70% 100%,100% 0,0 0);filter:blur(2px);opacity:0;transition:opacity .45s .1s;pointer-events:none}',

    /* іскри, що вилітають з коробки при наведенні */
    '.sparks{position:absolute;left:50%;top:44%;width:0;height:0;pointer-events:none}',
    '.sparks i{position:absolute;left:0;top:0;width:10px;height:10px;margin:-5px;opacity:0;background:#ffd7a1;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}',
    '.sparks i:nth-child(1){--x:-26px;--y:-46px}.sparks i:nth-child(2){--x:6px;--y:-62px;width:13px;height:13px;animation-delay:.25s!important}',
    '.sparks i:nth-child(3){--x:30px;--y:-40px;background:#fff;animation-delay:.5s!important}.sparks i:nth-child(4){--x:-10px;--y:-74px;width:7px;height:7px;background:#fff;animation-delay:.75s!important}',
    '.sparks i:nth-child(5){--x:22px;--y:-70px;width:8px;height:8px;animation-delay:1s!important}',

    /* підказка */
    '.tip{position:absolute;right:100%;bottom:12px;margin-right:4px;width:max-content;max-width:min(250px,calc(100vw - 150px));padding:12px 14px 11px;',
    '  background:#111;border:1px solid rgba(255,255,255,.16);border-left:3px solid #FD0037;box-shadow:0 16px 40px -14px rgba(0,0,0,.7);',
    '  opacity:0;translate:14px 0;pointer-events:none;transition:opacity .3s,translate .4s cubic-bezier(.22,1,.36,1)}',
    '.tip b{display:block;font-weight:600;font-size:15px;letter-spacing:-.01em;color:#fff}',
    '.tip span{display:block;margin-top:2px;font-size:13px;color:rgba(255,255,255,.72)}',
    '.tip em{display:inline-flex;align-items:center;gap:6px;margin-top:9px;font-style:normal;font-weight:700;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#ffd7a1}',
    '.tip em::after{content:"";width:14px;height:8px;background:currentColor;clip-path:polygon(0 42%,72% 42%,72% 0,100% 50%,72% 100%,72% 58%,0 58%);transition:translate .3s}',

    /* закрити */
    '.close{position:absolute;right:-6px;top:-2px;width:24px;height:24px;padding:0;border:1px solid rgba(255,255,255,.25);border-radius:50%;background:#111;cursor:pointer;',
    '  opacity:0;scale:.6;transition:opacity .25s,scale .25s,background-color .2s;-webkit-tap-highlight-color:transparent}',
    '.close::before,.close::after{content:"";position:absolute;left:50%;top:50%;width:10px;height:1.5px;margin:-.75px -5px;background:#fff;rotate:45deg}',
    '.close::after{rotate:-45deg}',
    '.close:hover{background:#FD0037;border-color:#FD0037}',
    '.close:focus-visible{outline:2px solid #ffd7a1;outline-offset:2px}',

    /* наведення / фокус: кришка злітає, з коробки б\'є світло */
    '.w:hover .close,.w:focus-within .close{opacity:1;scale:1}',
    '.w:hover .tip,.w:focus-within .tip,.w.is-tip .tip{opacity:1;translate:0 0}',
    '.link:hover .tip em::after{translate:4px 0}',
    '.link:hover .stage,.link:focus-visible .stage{scale:1.1}',
    '.link:hover .box,.link:focus-visible .box{animation:none}',
    '.link:hover .stage,.link:focus-visible .stage{animation:none}',
    '.link:hover .inside::after,.link:focus-visible .inside::after{animation:none}',
    '.link:hover .lid,.link:focus-visible .lid{animation:none;transform:translateY(calc(var(--ly) - var(--s)*.56)) translateX(calc(var(--s)*-.3)) rotateZ(-20deg) rotateX(44deg)}',
    '.link:hover .lid .in,.link:focus-visible .lid .in{visibility:visible;transition-delay:0s}',
    '.link:hover .beam,.link:focus-visible .beam{opacity:.95}',
    '.link:hover .inside::after,.link:focus-visible .inside::after{opacity:1}',
    '.link:hover .halo::after,.link:focus-visible .halo::after{opacity:1}',
    '.link:hover .sparks i,.link:focus-visible .sparks i{animation:spark 1.25s ease-out infinite}',
    '.link:active .stage{scale:1.02}',

    /* ---- режим «у банері» ---- */
    '.w.w--banner{position:absolute;right:auto;bottom:auto;z-index:auto;pointer-events:auto}',
    '.w.w--left{left:9%;bottom:11%}.w.w--right{left:62%;bottom:11%}.w.w--top{right:5%;top:23%}',
    '.w--banner .link{display:flex;align-items:center;flex-direction:row-reverse}',
    '.w--top .link{flex-direction:row}',
    '.w--banner .tip{position:static;margin:0 0 0 2px;max-width:200px;opacity:1;translate:none;background:rgba(17,17,17,.86);backdrop-filter:blur(6px);transition:border-color .3s,background-color .3s}',
    '.w--top .tip{margin:0 2px 0 0}',
    '.w--banner .link:hover .tip,.w--banner .link:focus-visible .tip{background:#111;border-color:rgba(255,215,161,.55);border-left-color:#FD0037}',
    '@media (min-width:1100px){.w--banner .stage{width:130px;height:140px}.w--banner .box{--w:122px}}',
    '@media (max-width:1099px){',
    '  .w--banner .tip{max-width:min(190px,calc(100vw - 140px))}',
    '  .w--right .link{flex-direction:row}.w--right .tip{margin:0 2px 0 0}',
    '  .w.w--left{left:4%;bottom:5%}.w.w--right{left:auto;right:4%;bottom:5%}.w.w--top{right:4%;top:17%}}',

    '@keyframes in{from{opacity:0;translate:0 40px;scale:.5}}',
    '@keyframes halo{0%,100%{opacity:.7;scale:.92}50%{opacity:1;scale:1.06}}',
    /* коробка здригається, кришка підстрибує — кожні ~3 секунди, з-під кришки блимає світло */
    '@keyframes bob{0%,100%{translate:0 0}50%{translate:0 -5px}}',
    '@keyframes shake{0%,52%,100%{transform:none}57%{transform:translateY(-10px) rotate(-9deg)}63%{transform:translateY(0) rotate(8deg)}69%{transform:translateY(-7px) rotate(-7deg)}75%{transform:translateY(0) rotate(5deg)}81%{transform:translateY(-3px) rotate(-3deg)}87%{transform:rotate(2deg)}93%{transform:none}}',
    '@keyframes hop{0%,52%,100%{transform:translateY(var(--ly))}58%{transform:translateY(calc(var(--ly) - var(--s)*.42)) rotateZ(-12deg)}65%{transform:translateY(calc(var(--ly) - var(--s)*.04)) rotateZ(5deg)}71%{transform:translateY(calc(var(--ly) - var(--s)*.28)) rotateZ(-8deg)}78%{transform:translateY(calc(var(--ly) - var(--s)*.02)) rotateZ(3deg)}84%{transform:translateY(calc(var(--ly) - var(--s)*.1)) rotateZ(-3deg)}91%{transform:translateY(var(--ly))}}',
    '@keyframes peek{0%,52%,93%,100%{opacity:0}58%,71%{opacity:1}65%,78%{opacity:.5}}',
    '@keyframes spark{0%{opacity:0;translate:0 0;scale:.2;rotate:0deg}25%{opacity:1}100%{opacity:0;translate:var(--x) var(--y);scale:1;rotate:120deg}}',

    '@media (hover:none){.close{opacity:1;scale:1}}',
    '@media (max-width:560px){',
    '  .w{right:var(--r,10px);bottom:calc(var(--b,12px) + env(safe-area-inset-bottom,0px))}',
    '  .stage{width:84px;height:90px}.box{--w:78px;left:3px}',
    '  .tip{bottom:6px;padding:10px 12px}.tip b{font-size:14px}.tip span{font-size:12px}',
    '  .close{right:-4px;top:-6px}}',
    '@media (prefers-reduced-motion:reduce){.w,.stage,.box,.lid,.halo,.body .inside::after{animation:none}.link:hover .sparks i{animation:none}.stage,.lid,.tip{transition:none}}',
    '@media print{.w{display:none}}'
  ].join('\n');

  var BOX =
    '<span class="box"><span class="scene"><i class="shadow"></i>' +
    '<span class="body"><i class="f right"></i><i class="f front"></i><i class="f inside"></i></span>' +
    '<i class="beam"></i>' +
    '<span class="lid"><i class="f back"></i><i class="f left"></i><i class="f right"></i><i class="f front"></i><i class="f top"></i>' +
    '<i class="f in in-back"></i><i class="f in in-left"></i><i class="f in in-right"></i><i class="f in in-front"></i><i class="f in in-top"></i>' +
    '<span class="bow"><i class="loop l"></i><i class="loop r"></i><i class="knot"></i></span></span>' +
    '</span></span>';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function mount() {
    if (document.getElementById('mg-gifts')) return;              // на самому лендингу віджет не потрібен
    var banner = !!cfg.target;
    var target = banner ? document.querySelector(cfg.target) : document.body;
    if (!target) return;                                          // на цій сторінці банера немає
    if (!banner && store('mgw_closed')) return;                   // користувач закрив віджет у цій сесії
    var host = document.createElement('div');
    host.id = 'mg-gift-widget';
    if (banner) {
      if (window.getComputedStyle(target).position === 'static') target.style.position = 'relative';
      host.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:' + (parseInt(cfg.z, 10) || 5);
    }
    var root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
    var place = { left: 'left', right: 'right', top: 'top' }[cfg.place] || 'left';
    var pos = banner
      ? (cfg.pos ? 'left:auto;right:auto;top:auto;bottom:auto;' + String(cfg.pos).replace(/[^a-z0-9%:;.,()\s-]/gi, '') : '')
      : (cfg.right ? '--r:' + parseFloat(cfg.right) + 'px;' : '') + (cfg.bottom ? '--b:' + parseFloat(cfg.bottom) + 'px;' : '');
    root.innerHTML = '<style>' + CSS + '</style>' +
      '<div class="w' + (banner ? ' w--banner w--' + place : '') + '" style="' + pos + '">' +
      '<a class="link" href="' + esc(url) + '" aria-label="' + esc(T.aria) + '">' +
      '<span class="tip" aria-hidden="true"><b>' + esc(T.title) + '</b><span>' + esc(T.text) + '</span><em>' + esc(T.cta) + '</em></span>' +
      '<span class="stage" aria-hidden="true"><span class="halo"></span>' + BOX + '<span class="sparks"><i></i><i></i><i></i><i></i><i></i></span></span>' +
      '</a>' +
      (banner ? '' : '<button class="close" type="button" aria-label="' + esc(T.close) + '"></button>') +
      '</div>';
    target.appendChild(host);
    if (banner) return;

    var w = root.querySelector('.w');
    root.querySelector('.close').addEventListener('click', function () {
      store('mgw_closed', '1');
      host.remove();
    });

    // один раз за сесію показуємо підказку самі — на телефоні наведення немає
    if (!store('mgw_tip')) {
      setTimeout(function () {
        w.classList.add('is-tip');
        store('mgw_tip', '1');
        setTimeout(function () { w.classList.remove('is-tip'); }, 6500);
      }, 3200);
    }
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
})();
