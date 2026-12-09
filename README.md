# Megasite Business Gifts 2027 — лендинг (UA / RU)

Статический лендинг по ТЗ: первый экран → 4 подарочных бокса → совместимость → форма заявки → FAQ → условия акции.
Без сборки и зависимостей: HTML + CSS + JS.

## Запуск локально

```bash
node server.mjs
```

Откроется на http://localhost:4127. Сервер отдаёт статику и принимает заявки на `POST /api/lead`
(заглушка вместо CRM, пишет в `leads.jsonl`). Проверка ошибки отправки: `FAIL=1 node server.mjs`.

- Лендинг: `/` (`?lang=ua` | `?lang=ru`)
- Виджет-коробка для основного сайта: `/snippets/` (демо)

## Структура

| Файл | Что внутри |
| --- | --- |
| `index.html` | разметка страницы |
| `css/style.css` | стили (айдентика megasite.ua: Gilroy, `#111` / `#fff` / `#FD0037`) |
| `js/i18n.js` | все тексты UA / RU из ТЗ |
| `js/config.js` | endpoint формы, дата окончания акции, язык по умолчанию |
| `js/app.js` | боксы, выбор подарков, переключение языка, форма |
| `css/box.css` | 3D-коробки на CSS |
| `css/scenes.css` | фоны секций, бегущая строка, блок кейсов |
| `css/effects.css`, `js/effects.js` | снег, анимации, конфетти, видео кейсов по наведению |
| `img/cases/` | превью первых 4 кейсов с megasite.ua/portfolio (видео по наведению грузится с megasite.ua) |
| `snippets/gift-widget.js` | плавающий виджет-коробка для страниц megasite.ua, ведёт на лендинг |
| `server.mjs` | локальный сервер и мок приёма заявок (в продакшн не идёт) |

## Что уходит в заявке

`POST` JSON на `MG_CONFIG.endpoint`:

```json
{
  "campaign": "business-gifts-2027",
  "name": "…",
  "contact": "…",
  "contact_type": "phone | email",
  "gifts": [{ "id": "dev | ai | design | ads", "label": "…" }],
  "comment": "…",
  "lang": "ua | ru",
  "utm": { "utm_source": "…", "utm_medium": "…", "utm_campaign": "…", "utm_term": "…", "utm_content": "…" },
  "consent": true,
  "page": "…",
  "referrer": "…",
  "sent_at": "ISO-8601"
}
```

Успех показывается только при ответе `2xx` (и не `{"ok": false}`). UTM-метки берутся из URL и хранятся до конца сессии.

## Встраивание в megasite.ua

Шапка и подвал на сайте штатные. В `index.html` они оставлены только как заглушки для превью
(помечены комментариями, стили — в `css/preview-shell.css`); на сайт не переносятся.

1. Перенести блок `<main class="mg-gifts" id="mg-gifts">…</main>` целиком — это весь лендинг,
   включая снег, плавающую кнопку «Перейти до заявки» и выключатель снега.
2. Подключить `css/style.css`, `css/effects.css`, `css/box.css`, `css/scenes.css` и
   `js/config.js`, `js/i18n.js`, `js/app.js`, `js/effects.js` (в этом порядке). `css/preview-shell.css` не подключать.
3. В `<head>` добавить `<script>document.documentElement.classList.add("mg-js")</script>` — без него блоки просто не анимируются при прокрутке.
4. Язык задаёт страница: `data-lang="ua"` или `data-lang="ru"` на `.mg-gifts`. Переключатель языка — штатный в шапке
   (переход на другую URL); выбранные подарки при этом сохраняются (sessionStorage).
5. В `js/config.js`: `standalone: false` (тогда лендинг не трогает `<html lang>`, `<title>`, description) и реальный `endpoint`.
6. Пути к `fonts/` и `img/` в CSS/JS относительные — поправить под структуру сайта. Gilroy на сайте уже есть;
   лендингу дополнительно нужен вес 700 (`@font-face` в начале `css/style.css`).

Все стили лендинга ограничены обёрткой `.mg-gifts`, имена анимаций — с префиксом `mg-`, так что с классами сайта
(`.button`, `.container` и т. п.) они не конфликтуют. Проверка: `_integration-test.html` — лендинг, поверх которого
подключён настоящий `index.css` с megasite.ua (заглушка шапки там выглядит сломанной — это ожидаемо).

## Виджет для основного сайта

`snippets/gift-widget.js` — коробка в правом нижнем углу, которая ведёт на лендинг. Один файл без зависимостей,
стили изолированы в Shadow DOM. Подключается на страницах сайта перед `</body>`:

```html
<script src="/path/gift-widget.js" defer
        data-url-ua="/gifts-2027/" data-url-ru="/ru/gifts-2027/"></script>
```

- язык берётся из `data-lang`, иначе из `<html lang>` или `/ru/` в адресе;
- `data-right` / `data-bottom` — отступы в px, если в углу уже стоит чат;
- крестик прячет виджет до конца сессии; после `data-end` (по умолчанию 15.01.2027 23:59 Киев) он не показывается;
- на самом лендинге (где есть `#mg-gifts`) виджет не появляется.

## Перед публикацией

- Подключить реальный обработчик CRM: заменить `endpoint` в `js/config.js`.
- Подтвердить текст согласия на обработку данных (`form.consent` в `js/i18n.js`) — в ТЗ его нет, на сайте в формах отдельного чекбокса нет.
- После `promoEnd` (15.01.2027 23:59 Киев) форма закрывается, виджет `snippets/gift-widget.js` перестаёт показываться автоматически.
