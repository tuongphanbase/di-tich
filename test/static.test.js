import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';

const read = (p) => readFile(new URL(`../${p}`, import.meta.url), 'utf8');

test('trang trỏ tới đúng tệp có thật', async () => {
  const html = await read('index.html');
  for (const f of ['style.css', 'app.js']) {
    assert.ok(html.includes(f));
    await access(new URL(`../${f}`, import.meta.url));
  }
  for (const id of ['map', 'list', 'detail', 'count', 'q', 'prov', 'period', 'r-db', 'r-qg', 'src', 'built', 'filters']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.ok(html.includes('name="viewport"'));
});

test('trang không gọi Wikidata trực tiếp', async () => {
  const app = await read('app.js');
  assert.ok(!/query\.wikidata|wikidata\.org\/w\/api/.test(app));
  assert.ok(app.includes("fetch('data/di-tich.json'"));
  const ids = [...app.matchAll(/\$\('([\w-]+)'\)/g)].map((m) => m[1]);
  const html = await read('index.html');
  for (const id of new Set(ids)) assert.ok(html.includes(`id="${id}"`), `thiếu #${id}`);
});

test('workflow chạy mỗi tháng và có kiểm thử', async () => {
  const y = await read('.github/workflows/build-data.yml');
  assert.match(y, /cron: '\d+ \d+ \d+ \* \*'/);
  assert.ok(y.includes('node --test'));
  assert.ok(y.includes('contents: write'));
});
