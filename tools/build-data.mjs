// Dựng data/di-tich.json. Chạy mỗi tháng trên GitHub Actions.
// Hai nguồn, gọi ít và lỗi thì dừng, không gọi lại:
// - Wikidata Query Service: 1 truy vấn tìm danh hiệu, 1 truy vấn lấy di tích, 1 truy vấn chi tiết cho bài Wikipedia.
// - Wikipedia tiếng Việt: vài lời gọi đọc thể loại "Di tích quốc gia Việt Nam" và "Di tích quốc gia đặc biệt".
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { pickDesignations, buildSites, wikiSites, mergeSites } from '../lib.js';
import { DESIGNATIONS_QUERY, sitesQuery, itemsQuery } from './queries.mjs';

const UA = 'di-tich-map/1.0 (https://github.com/tuongphanbase/di-tich)';
const ENDPOINT = 'https://query.wikidata.org/sparql';
const WIKI = 'https://vi.wikipedia.org/w/api.php';
export const CATEGORIES = [
  ['Thể loại:Di tích quốc gia đặc biệt', 'db'],
  ['Thể loại:Di tích quốc gia Việt Nam', 'qg'],
];
const OUT = new URL('../data/di-tich.json', import.meta.url);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;

async function sparql(query) {
  calls++;
  const r = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ query }),
    signal: AbortSignal.timeout(120000),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return (await r.json()).results.bindings;
}

async function wiki(params) {
  calls++;
  const u = new URL(WIKI);
  Object.entries({ action: 'query', format: 'json', formatversion: '2', maxlag: '5', ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${u}`);
  const j = await r.json();
  if (j.error) throw new Error(`${j.error.code}: ${j.error.info}`);
  await sleep(1000);
  return j;
}

// Mọi bài trong một thể loại (không gồm thể loại con), kèm toạ độ, mã Wikidata và ảnh đại diện.
async function categoryPages(cat) {
  const pages = new Map();
  let cont = {};
  for (let i = 0; i < 40; i++) {
    const j = await wiki({
      generator: 'categorymembers', gcmtitle: cat, gcmnamespace: '0', gcmlimit: '500',
      prop: 'coordinates|pageprops|pageimages|categories', clshow: '!hidden', cllimit: 'max', coprimary: 'primary', colimit: '500', ppprop: 'wikibase_item', piprop: 'name', pilimit: '500',
      ...cont,
    });
    for (const p of j.query?.pages || []) {
      const o = pages.get(p.pageid) || { title: p.title, cats: [] };
      for (const c of p.categories || []) o.cats.push(c.title);
      if (p.pageprops?.wikibase_item) o.qid = p.pageprops.wikibase_item;
      if (p.coordinates?.[0]) { o.lat = p.coordinates[0].lat; o.lon = p.coordinates[0].lon; }
      if (p.pageimage) o.img = p.pageimage.replace(/_/g, ' ');
      pages.set(p.pageid, o);
    }
    if (!j.continue) break;
    cont = j.continue;
  }
  return [...pages.values()];
}

async function subcats(cat) {
  const j = await wiki({ list: 'categorymembers', cmtitle: cat, cmtype: 'subcat', cmlimit: '100' });
  return (j.query?.categorymembers || []).map((c) => c.title);
}

const v = (b, k) => (b[k] ? b[k].value : '');

async function fromWikidata() {
  const drows = (await sparql(DESIGNATIONS_QUERY)).map((b) => ({
    id: (v(b, 'd').match(/Q\d+$/) || [''])[0], vi: v(b, 'vi'), en: v(b, 'en'), n: Number(v(b, 'n')),
  }));
  const picked = pickDesignations(drows);
  const used = drows.filter((r) => picked.has(r.id)).map((r) => ({ ...r, rank: picked.get(r.id) }));
  log('danh hiệu chọn được:', JSON.stringify(used));
  if (!used.length) return { sites: [], used };
  const sites = buildSites(await sparql(sitesQuery([...picked.keys()])), picked);
  log('Wikidata:', sites.length, 'di tích');
  return { sites, used };
}

async function fromWikipedia() {
  const cats = [];
  for (const [cat, rank] of CATEGORIES) {
    cats.push([cat, rank]);
    for (const sc of await subcats(cat)) {
      // Chỉ lấy thể loại con nói về di tích; bỏ "Di sản thế giới…" vì đó không phải cấp xếp hạng trong nước.
      if (/^Thể loại:Di tích/i.test(sc) && !cats.some(([c]) => c === sc)) cats.push([sc, /đặc biệt/i.test(sc) ? 'db' : rank]);
    }
  }
  log('thể loại:', JSON.stringify(cats));
  const byTitle = new Map();
  for (const [cat, rank] of cats) {
    for (const p of await categoryPages(cat)) {
      const o = byTitle.get(p.title);
      if (!o) byTitle.set(p.title, { ...p, rank });
      else if (rank === 'db') o.rank = 'db';
    }
  }
  const pages = [...byTitle.values()];
  const qids = [...new Set(pages.map((p) => p.qid).filter(Boolean))];
  const ranks = new Map(pages.filter((p) => p.qid).map((p) => [p.qid, p.rank]));
  const details = qids.length ? buildSites(await sparql(itemsQuery(qids)), null, (b, id) => ranks.get(id), 'wp') : [];
  const sites = wikiSites(pages, details);
  log('Wikipedia:', pages.length, 'bài,', qids.length, 'có mã Wikidata');
  return { sites, cats: cats.map(([c, r]) => ({ cat: c, rank: r })) };
}

async function main() {
  const wd = await fromWikidata();
  const wp = await fromWikipedia();
  const sites = mergeSites(wd.sites, wp.sites);
  log('tổng:', sites.length, 'di tích, có toạ độ:', sites.filter((s) => s.lat !== undefined).length, 'số lời gọi:', calls);

  let old = null;
  try { old = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* chưa có */ }
  const oldN = old?.sites?.length || 0;
  if (sites.length < 20 || sites.length < oldN * 0.6) {
    throw new Error(`Chỉ có ${sites.length} di tích (bản cũ ${oldN}), giữ nguyên dữ liệu cũ`);
  }
  const data = {
    built: new Date().toISOString(),
    source: 'Wikidata (CC0) và thể loại trên Wikipedia tiếng Việt',
    designations: wd.used.map(({ id, vi, en, rank }) => ({ id, vi, en, rank })),
    categories: wp.cats,
    sites,
  };
  await mkdir(new URL('.', OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(data) + '\n');
  log('đã ghi', OUT.pathname);
}

main().catch((e) => { console.error(e); process.exit(1); });
