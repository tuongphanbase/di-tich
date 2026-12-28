// Dựng data/di-tich.json từ Wikidata. Chạy mỗi tháng trên GitHub Actions.
// Gọi rất ít: 1 truy vấn tìm danh hiệu, 1 truy vấn lấy di tích. Lỗi thì dừng, không gọi lại.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pickDesignations, buildSites } from '../lib.js';
import { DESIGNATIONS_QUERY, sitesQuery } from './queries.mjs';

const UA = 'di-tich-map/1.0 (https://github.com/tuongphanbase/di-tich)';
const ENDPOINT = 'https://query.wikidata.org/sparql';
const OUT = new URL('../data/di-tich.json', import.meta.url);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function sparql(query) {
  const r = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ query }),
    signal: AbortSignal.timeout(120000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return (await r.json()).results.bindings;
}

const v = (b, k) => (b[k] ? b[k].value : '');

async function main() {
  const drows = (await sparql(DESIGNATIONS_QUERY)).map((b) => ({
    id: (v(b, 'd').match(/Q\d+$/) || [''])[0], vi: v(b, 'vi'), en: v(b, 'en'), n: Number(v(b, 'n')),
  }));
  const picked = pickDesignations(drows);
  const used = drows.filter((r) => picked.has(r.id)).map((r) => ({ ...r, rank: picked.get(r.id) }));
  log('danh hiệu chọn được:', JSON.stringify(used));
  if (!used.length) throw new Error('Không tìm thấy danh hiệu di tích quốc gia nào trên Wikidata');

  const rows = await sparql(sitesQuery([...picked.keys()]));
  const sites = buildSites(rows, picked);
  log('số di tích:', sites.length, 'có toạ độ:', sites.filter((s) => s.lat !== undefined).length);

  let old = null;
  try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* chưa có */ }
  const oldN = old?.sites?.length || 0;
  if (sites.length < 20 || sites.length < oldN * 0.6) {
    throw new Error(`Chỉ có ${sites.length} di tích (bản cũ ${oldN}), giữ nguyên dữ liệu cũ`);
  }
  const data = {
    built: new Date().toISOString(),
    source: 'Wikidata (CC0), query.wikidata.org',
    designations: used.map(({ id, vi, en, rank }) => ({ id, vi, en, rank })),
    sites,
  };
  await mkdir(new URL('.', OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(data) + '\n');
  log('đã ghi', OUT.pathname);
}

main().catch((e) => { console.error(e); process.exit(1); });
