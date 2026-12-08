// Локальний сервер для перевірки лендингу: статика + мок-обробник заявок.
// Запуск: node server.mjs  →  http://localhost:4127
// Заявки пишуться в leads.jsonl. Це заглушка замість CRM — у продакшн не йде.
import { createServer } from 'node:http';
import { readFile, appendFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const PORT = Number(process.env.PORT) || 4127;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json; charset=utf-8'
};
const GIFTS = ['dev', 'ai', 'design', 'ads'];

function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

async function lead(req, res) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 20000) return json(res, 413, { ok: false });
  }
  let d;
  try { d = JSON.parse(raw); } catch { return json(res, 400, { ok: false, error: 'bad json' }); }
  if (d.website) return json(res, 200, { ok: true }); // honeypot: бота тихо ігноруємо
  const gifts = Array.isArray(d.gifts) ? d.gifts.filter((g) => g && GIFTS.includes(g.id)) : [];
  if (!String(d.name || '').trim() || !String(d.contact || '').trim() || !gifts.length || d.consent !== true) {
    return json(res, 422, { ok: false, error: 'validation' });
  }
  if (process.env.FAIL === '1') return json(res, 500, { ok: false }); // FAIL=1 node server.mjs — перевірка помилки
  delete d.website;
  await appendFile(join(ROOT, 'leads.jsonl'), JSON.stringify({ ...d, gifts }) + '\n');
  console.log('lead:', d.name, '|', d.contact, '|', gifts.map((g) => g.id).join(','), '|', d.lang);
  json(res, 200, { ok: true });
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/lead') {
      if (req.method !== 'POST') return json(res, 405, { ok: false });
      return await lead(req, res);
    }
    let path = decodeURIComponent(url.pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(ROOT, path));
    if (!file.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep) || /leads\.jsonl$|server\.mjs$/.test(file)) {
      res.writeHead(403); return res.end('Forbidden');
    }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
}).listen(PORT, () => console.log(`Megasite Business Gifts 2027: http://localhost:${PORT}`));
