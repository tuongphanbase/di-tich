import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PROVINCES, PERIODS } from '../lib.js';

test('dữ liệu dựng sẵn đúng dạng (nếu đã có)', async (t) => {
  let data;
  try { data = JSON.parse(await readFile(new URL('../data/di-tich.json', import.meta.url), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return t.skip('chưa dựng dữ liệu'); throw e; }
  assert.ok(Array.isArray(data.sites) && data.sites.length > 0);
  assert.ok(data.designations.length > 0);
  const provs = new Set(PROVINCES.map(([p]) => p).concat(''));
  const pds = new Set(PERIODS.map(([k]) => k).concat('unk'));
  const ids = new Set();
  for (const s of data.sites) {
    assert.match(s.id, /^(Q\d+|wp:.+)$/);
    assert.ok(Array.isArray(s.via) && s.via.length > 0);
    assert.ok(!ids.has(s.id), `trùng ${s.id}`); ids.add(s.id);
    assert.ok(s.n && typeof s.n === 'string');
    assert.ok(s.r === 'db' || s.r === 'qg');
    assert.ok(provs.has(s.p), `tỉnh lạ ${s.p}`);
    assert.ok(pds.has(s.pd));
    if (s.lat !== undefined) assert.ok(s.lat > 7 && s.lat < 24.5 && s.lon > 101 && s.lon < 118);
  }
});

test('dữ liệu không có bài chung (danh sách, loại công trình)', async (t) => {
  let data;
  try { data = JSON.parse(await readFile(new URL('../data/di-tich.json', import.meta.url), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return t.skip('chưa dựng dữ liệu'); throw e; }
  const { isTopicPage } = await import('../lib.js');
  const bad = data.sites.filter((s) => isTopicPage(s.n, s.d) || (s.w && isTopicPage(s.w)));
  assert.deepEqual(bad.map((s) => s.n), []);
});

test('dữ liệu không có mục là một người', async (t) => {
  let data;
  try { data = JSON.parse(await readFile(new URL('../data/di-tich.json', import.meta.url), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return t.skip('chưa dựng dữ liệu'); throw e; }
  const { isPersonDesc } = await import('../lib.js');
  assert.deepEqual(data.sites.filter((s) => isPersonDesc(s.d)).map((s) => s.n), []);
});
