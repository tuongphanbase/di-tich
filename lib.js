// Phần dùng chung cho trang, công cụ dựng dữ liệu và kiểm thử. Không gọi mạng ở đây.

export const fold = (s) => String(s || '')
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// 34 tỉnh, thành từ 1/7/2025, kèm các tỉnh cũ đã nhập vào.
export const PROVINCES = [
  ['Hà Nội', ['Hà Tây']], ['Huế', ['Thừa Thiên Huế']], ['Lai Châu', []], ['Điện Biên', []],
  ['Sơn La', []], ['Lạng Sơn', []], ['Quảng Ninh', []], ['Thanh Hóa', []], ['Nghệ An', []],
  ['Hà Tĩnh', []], ['Cao Bằng', []],
  ['Tuyên Quang', ['Hà Giang']], ['Lào Cai', ['Yên Bái']], ['Thái Nguyên', ['Bắc Kạn', 'Bắc Cạn']],
  ['Phú Thọ', ['Vĩnh Phúc', 'Hòa Bình']], ['Bắc Ninh', ['Bắc Giang']], ['Hưng Yên', ['Thái Bình']],
  ['Hải Phòng', ['Hải Dương']], ['Ninh Bình', ['Hà Nam', 'Nam Định']], ['Quảng Trị', ['Quảng Bình']],
  ['Đà Nẵng', ['Quảng Nam']], ['Quảng Ngãi', ['Kon Tum']], ['Gia Lai', ['Bình Định']],
  ['Khánh Hòa', ['Ninh Thuận']], ['Lâm Đồng', ['Đắk Nông', 'Bình Thuận']], ['Đắk Lắk', ['Phú Yên']],
  ['TP. Hồ Chí Minh', ['Bình Dương', 'Bà Rịa – Vũng Tàu']], ['Đồng Nai', ['Bình Phước']],
  ['Tây Ninh', ['Long An']], ['Cần Thơ', ['Sóc Trăng', 'Hậu Giang']],
  ['Vĩnh Long', ['Bến Tre', 'Trà Vinh']], ['Đồng Tháp', ['Tiền Giang']], ['Cà Mau', ['Bạc Liêu']],
  ['An Giang', ['Kiên Giang']],
];

export function provKey(name) {
  let k = fold(name).trim();
  k = k.replace(/^(tinh|thanh pho|tp\.?)\s+/, '').replace(/\s+(province|city|municipality)$/, '');
  k = k.replace(/^(province of|city of)\s+/, '');
  k = k.replace(/[^a-z]/g, '');
  return k === 'hochiminhcity' ? 'hochiminh' : k;
}

const PROV_INDEX = new Map();
for (const [now, olds] of PROVINCES) {
  const nk = provKey(now);
  PROV_INDEX.set(nk, { p: now, old: '' });
  for (const o of olds) PROV_INDEX.set(provKey(o), { p: now, old: o });
}
PROV_INDEX.set('hochiminh', { p: 'TP. Hồ Chí Minh', old: '' });
PROV_INDEX.set('hue', { p: 'Huế', old: '' });

// Trả về { p: tỉnh mới, old: tỉnh cũ nếu đã nhập } hoặc null.
export function normProvince(name) {
  if (!name) return null;
  return PROV_INDEX.get(provKey(name)) || null;
}

// Đoán tỉnh và thời kỳ từ tên các thể loại của một bài Wikipedia. Kết quả luôn là "chưa kiểm".
const PROV_NAMES = PROVINCES.flatMap(([now, olds]) => [now, ...olds])
  .filter((n) => n !== 'TP. Hồ Chí Minh')
  .map((n) => [` ${fold(n)} `, normProvince(n)])
  .concat([[' thanh pho ho chi minh ', normProvince('Hồ Chí Minh')], [' sai gon ', normProvince('Hồ Chí Minh')]])
  .sort((a, b) => b[0].length - a[0].length);
const ROMAN = { I: 1, V: 5, X: 10, L: 50 };
const roman = (r) => [...r].reduce((t, c, i, a) => (ROMAN[c] < (ROMAN[a[i + 1]] || 0) ? t - ROMAN[c] : t + ROMAN[c]), 0);
const DYN = [['tien le', 'nd'], ['dinh', 'nd'], ['ngo', 'nd'], ['ly', 'ly'], ['tran', 'tr'], ['ho', 'tr'], ['hau le', 'le'], ['le so', 'le'], ['le trung hung', 'le'], ['le', 'le'],
  ['mac', 'le'], ['tay son', 'tson'], ['nguyen', 'ng'], ['phap thuoc', 'pt'], ['bac thuoc', 'bt']];

export function categoryInfo(cats) {
  const votes = new Map();
  let year = null, pdk = null;
  for (const c of cats || []) {
    const t = ` ${fold(String(c).replace(/^Thể loại:/, '')).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ')} `;
    for (const [name, hit] of PROV_NAMES) {
      if (t.includes(name)) { votes.set(hit.p, (votes.get(hit.p) || { n: 0, hit })); votes.get(hit.p).n++; break; }
    }
    const raw = String(c);
    let m = raw.match(/thế kỷ (\d{1,2}|[IVXL]+)( TCN)?/i);
    if (m) {
      const cen = /^\d+$/.test(m[1]) ? Number(m[1]) : roman(m[1].toUpperCase());
      const y = m[2] ? -(cen * 100 - 50) : (cen - 1) * 100 + 50;
      if (year === null || y < year) year = y;
    }
    m = raw.match(/(?:năm|Khởi đầu năm|xây dựng năm|thành lập năm)\s+(\d{3,4})\b/i);
    if (m) { const y = Number(m[1]); if (year === null || y < year) year = y; }
    const tt = fold(raw);
    m = tt.match(/(?:thoi|trieu dai) (tien le|hau le|le so|le trung hung|tay son|phap thuoc|bac thuoc|dinh|ngo|ly|tran|ho|le|mac|nguyen)\b/);
    if (m && !pdk) pdk = DYN.find(([k]) => k === m[1])[1];
  }
  let best = null;
  for (const v of votes.values()) if (!best || v.n > best.n) best = v;
  return { prov: best ? best.hit : null, year, pd: pdk || (year !== null ? periodOf(year) : null) };
}

export const RANKS = { db: 'Di tích quốc gia đặc biệt', qg: 'Di tích quốc gia' };

export const PERIODS = [
  ['ts', 'Trước Công nguyên', -1e6, -1],
  ['bt', 'Năm 1 – 938', 0, 938],
  ['nd', 'Ngô, Đinh, Tiền Lê (939 – 1008)', 939, 1008],
  ['ly', 'Lý (1009 – 1225)', 1009, 1225],
  ['tr', 'Trần, Hồ (1226 – 1407)', 1226, 1407],
  ['le', 'Lê, Mạc (1408 – 1788)', 1408, 1788],
  ['tson', 'Tây Sơn (1789 – 1801)', 1789, 1801],
  ['ng', 'Nguyễn (1802 – 1884)', 1802, 1884],
  ['pt', 'Thời Pháp thuộc (1885 – 1945)', 1885, 1945],
  ['hd', 'Từ 1946', 1946, 1e6],
];
export const PERIOD_UNKNOWN = ['unk', 'Chưa rõ năm'];

export function periodOf(year) {
  if (year === null || year === undefined || year === '' || !Number.isFinite(Number(year))) return 'unk';
  const y = Number(year);
  for (const [k, , a, b] of PERIODS) if (y >= a && y <= b) return k;
  return 'unk';
}
export const periodLabel = (k) => (PERIODS.find((p) => p[0] === k) || PERIOD_UNKNOWN)[1];

// Chọn các mục "danh hiệu di sản" (P1435) trên Wikidata ứng với hai cấp di tích quốc gia.
// rows: [{ id, vi, en, n }]. Trả về Map id -> 'db' | 'qg'.
export function pickDesignations(rows) {
  const out = new Map();
  for (const r of rows) {
    const vi = fold(r.vi), en = String(r.en || '').toLowerCase();
    if (/bao vat|vuon quoc gia|khu bao ton|cap tinh|cap thanh pho|tinh lo/.test(vi)) continue;
    if (/treasure|park|provincial|world heritage|reserve/.test(en)) continue;
    const viSite = /di tich/.test(vi), enSite = /monument|relic|heritage site|historic site/.test(en);
    if (/quoc gia dac biet/.test(vi) || (enSite && /special national/.test(en))) out.set(r.id, 'db');
    else if ((viSite && /quoc gia/.test(vi)) || (enSite && /\bnational\b/.test(en) && !/international/.test(en))) out.set(r.id, 'qg');
  }
  return out;
}

const qid = (uri) => (String(uri || '').match(/Q\d+$/) || [''])[0];
export function parsePoint(wkt) {
  const m = String(wkt || '').match(/Point\(\s*(-?[\d.]+)\s+(-?[\d.]+)\s*\)/i);
  if (!m) return null;
  const lon = Number(m[1]), lat = Number(m[2]);
  if (!(lat > 7 && lat < 24.5 && lon > 101 && lon < 118)) return null; // ngoài khung Việt Nam
  return [Math.round(lat * 1e5) / 1e5, Math.round(lon * 1e5) / 1e5];
}
const yearOf = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const m = String(v).match(/^(-?\d{1,6})/);
  return m ? Number(m[1]) : null;
};
const commonsFile = (uri) => {
  const m = String(uri || '').match(/Special:FilePath\/(.+)$/);
  return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : '';
};
const wikiTitle = (uri) => {
  const m = String(uri || '').match(/^https:\/\/vi\.wikipedia\.org\/wiki\/(.+)$/);
  return m ? decodeURIComponent(m[1]).replace(/_/g, ' ') : '';
};

// Gộp các dòng kết quả SPARQL (đã GROUP BY) thành danh sách di tích.
// rankOf(b) trả về 'db' | 'qg' cho mỗi dòng, hoặc rỗng để bỏ dòng đó.
// Mặc định rankOf đọc cột ?d theo bảng designations (Map id danh hiệu -> cấp).
export function buildSites(bindings, designations, rankOf, via = 'wd') {
  const v = (b, k) => (b[k] ? b[k].value : '');
  rankOf = rankOf || ((b) => designations.get(qid(v(b, 'd'))));
  const byId = new Map();
  for (const b of bindings) {
    const id = qid(v(b, 'item'));
    const rank = rankOf(b, id);
    if (!id || !rank) continue;
    let s = byId.get(id);
    if (!s) {
      s = { id, n: v(b, 'nameVi') || v(b, 'nameEn') || id, r: rank, src: false, provs: new Set(), admins: new Set() };
      byId.set(id, s);
    }
    if (rank === 'db') s.r = 'db';
    if (v(b, 'hasRef') === 'true' || v(b, 'hasRef') === '1') s.src = true;
    const pt = parsePoint(v(b, 'coord'));
    if (pt && !s.ll) s.ll = pt;
    const y = yearOf(v(b, 'year'));
    if (y !== null && (s.y === undefined || y < s.y)) s.y = y;
    for (const p of v(b, 'provs').split('|').filter(Boolean)) s.provs.add(p);
    for (const a of v(b, 'admins').split('|').filter(Boolean)) s.admins.add(a);
    if (!s.img && v(b, 'img')) s.img = commonsFile(v(b, 'img'));
    if (!s.w && v(b, 'article')) s.w = wikiTitle(v(b, 'article'));
    if (!s.d && v(b, 'descVi')) s.d = v(b, 'descVi');
  }
  const out = [];
  for (const s of byId.values()) {
    const fromChain = [...s.provs].map(normProvince).filter(Boolean);
    const fromAdmin = [...s.admins].map(normProvince).filter(Boolean);
    const distinct = new Set(fromChain.map((x) => x.p));
    let hit = fromChain[0], pc = fromChain.length > 0 && distinct.size === 1;
    if (!hit) { hit = fromAdmin[0]; pc = false; }
    const rec = { id: s.id, n: s.n, r: s.r, via: [via] };
    if (s.ll) { rec.lat = s.ll[0]; rec.lon = s.ll[1]; }
    rec.p = hit ? hit.p : '';
    if (hit && hit.old) rec.po = hit.old;
    rec.pc = pc;
    const admin = [...s.admins].filter((a) => !normProvince(a)).sort((x, y) => Number(/^[\x00-\x7f]*$/.test(x)) - Number(/^[\x00-\x7f]*$/.test(y)))[0];
    if (admin) rec.a = admin;
    if (s.y !== undefined) rec.y = s.y;
    rec.pd = periodOf(s.y);
    rec.src = s.src;
    if (s.w) rec.w = s.w;
    if (s.img) rec.img = s.img;
    if (s.d) rec.d = s.d;
    if (isPersonDesc(s.d)) continue;
    out.push(rec);
  }
  return sortSites(out);
}

export const sortSites = (list) => list.sort((a, b) => a.n.localeCompare(b.n, 'vi'));

// Bài chung trong thể loại (danh sách, bài về một loại công trình), không phải một di tích.
const TOPIC_TITLES = /^(Danh sách |Di tích (Việt Nam|quốc gia|về thời )|(Đình|Chùa|Đền|Miếu|Lăng|Phủ|Nhà thờ|Di tích)$)/i;
// Mục Wikidata là một người (có khi bị gắn nhầm danh hiệu di tích): mô tả kiểu "Nhân vật lịch sử ...".
export const isPersonDesc = (desc = '') =>
  /^(nhân vật|nhà (thơ|văn|sử|cách mạng|nho|giáo)|vua |hoàng đế|danh tướng|tướng |chính khách|anh hùng)/i.test(String(desc || '').trim());

export const isTopicPage = (title, desc = '') =>
  TOPIC_TITLES.test(String(title || '').trim()) || /danh sách Wikimedia/i.test(desc || '');

// Bài Wikipedia tiếng Việt trong thể loại di tích quốc gia.
// pages: [{ title, qid, lat, lon, rank, img }]; details: kết quả buildSites cho các qid đó (có thể thiếu).
export function wikiSites(pages, details) {
  const byId = new Map(details.map((d) => [d.id, d]));
  const out = [];
  for (const pg of pages) {
    const d = pg.qid ? byId.get(pg.qid) : null;
    if (isTopicPage(pg.title, d && d.d)) continue;
    const pt = pg.lat !== undefined ? parsePoint(`Point(${pg.lon} ${pg.lat})`) : null;
    const rec = d ? { ...d, r: pg.rank === 'db' || d.r === 'db' ? 'db' : 'qg', via: ['wp'] }
      : { id: pg.qid || `wp:${pg.title}`, n: pg.title, r: pg.rank, via: ['wp'], p: '', pc: false, pd: 'unk', src: false };
    if (pt) { rec.lat = pt[0]; rec.lon = pt[1]; }
    else if (pg.lat !== undefined) { delete rec.lat; delete rec.lon; }
    rec.w = pg.title;
    if (!rec.img && pg.img) rec.img = pg.img;
    const ci = categoryInfo(pg.cats);
    if (!rec.p && ci.prov) { rec.p = ci.prov.p; rec.pc = false; if (ci.prov.old) rec.po = ci.prov.old; }
    if (rec.pd === 'unk' && ci.pd) { rec.pd = ci.pd; rec.pdc = true; if (rec.y === undefined && ci.year !== null) { rec.y = ci.year; rec.yc = true; } }
    out.push(rec);
  }
  return out;
}

// Gộp hai nguồn theo mã mục; cấp cao hơn thắng, giữ toạ độ và chi tiết có sẵn.
export function mergeSites(...lists) {
  const byId = new Map();
  for (const list of lists) {
    for (const s of list) {
      const o = byId.get(s.id);
      if (!o) { byId.set(s.id, { ...s, via: [...s.via] }); continue; }
      if (s.r === 'db') o.r = 'db';
      o.src = o.src || s.src;
      for (const x of s.via) if (!o.via.includes(x)) o.via.push(x);
      for (const k of ['lat', 'lon', 'w', 'img', 'd', 'a']) if (o[k] === undefined && s[k] !== undefined) o[k] = s[k];
      if (!o.p && s.p) { o.p = s.p; o.pc = s.pc; if (s.po) o.po = s.po; }
      if (o.pd === 'unk' && s.pd !== 'unk') { o.pd = s.pd; o.y = s.y; for (const k of ['pdc', 'yc']) if (s[k]) o[k] = true; }
    }
  }
  return sortSites([...byId.values()]);
}

export function filterSites(sites, f = {}) {
  const q = fold(f.q || '').trim();
  return sites.filter((s) => {
    if (f.p && (f.p === '?' ? s.p : s.p !== f.p)) return false;
    if (f.pd && s.pd !== f.pd) return false;
    if (f.ranks && !f.ranks.includes(s.r)) return false;
    if (f.srcOnly && !s.src) return false;
    if (q && !fold(`${s.n} ${s.a || ''} ${s.po || ''}`).includes(q)) return false;
    return true;
  });
}

export function counts(sites, key) {
  const m = new Map();
  for (const s of sites) m.set(s[key] || '', (m.get(s[key] || '') || 0) + 1);
  return m;
}

// Trạng thái lọc <-> chuỗi sau dấu # trên địa chỉ trang.
export function encodeState(f) {
  const u = new URLSearchParams();
  if (f.p) u.set('tinh', f.p);
  if (f.pd) u.set('thoi', f.pd);
  if (f.ranks && f.ranks.length === 1) u.set('cap', f.ranks[0]);
  if (f.srcOnly) u.set('nguon', '1');
  if (f.q) u.set('q', f.q);
  if (f.id) u.set('id', f.id);
  return u.toString();
}
export function decodeState(hash) {
  const u = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  const cap = u.get('cap');
  return {
    p: u.get('tinh') || '', pd: u.get('thoi') || '',
    ranks: cap && RANKS[cap] ? [cap] : ['db', 'qg'],
    srcOnly: u.get('nguon') === '1', q: u.get('q') || '', id: u.get('id') || '',
  };
}

const commonsThumb = (file, w = 360) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file.replace(/ /g, '_'))}?width=${w}`;

export function sourceNote(s) {
  const via = s.via || ['wd'];
  const bits = [];
  if (via.includes('wd')) bits.push(s.src ? 'Wikidata, có dẫn nguồn' : 'Wikidata, chưa có dẫn nguồn');
  if (via.includes('wp')) bits.push('thể loại trên Wikipedia tiếng Việt');
  return `Cấp xếp hạng theo: ${bits.join('; ')}.${s.src ? '' : ' Chưa kiểm với văn bản xếp hạng.'}`;
}

export function detailHtml(s) {
  const tag = (t, cls = '') => `<span class="tag ${cls}">${esc(t)}</span>`;
  const parts = [`<h2>${esc(s.n)}</h2>`, `<p>${tag(RANKS[s.r], s.r)}${s.src ? '' : tag('chưa kiểm', 'warn')}</p>`];
  if (s.d) parts.push(`<p class="desc">${esc(s.d)}</p>`);
  const where = s.p
    ? `${esc(s.p)}${s.po ? ` (trước 7/2025: ${esc(s.po)})` : ''}${s.pc ? '' : ' ' + tag('tỉnh chưa kiểm', 'warn')}`
    : 'Chưa rõ tỉnh';
  parts.push('<dl>', `<dt>Tỉnh, thành</dt><dd>${where}</dd>`);
  if (s.a) parts.push(`<dt>Nơi</dt><dd>${esc(s.a)}</dd>`);
  const yr = s.y === undefined ? '' : (s.yc ? `khoảng ${s.y < 0 ? `${-s.y} TCN` : s.y}` : (s.y < 0 ? `${-s.y} TCN` : String(s.y)));
  const when = s.pd === 'unk' ? 'Chưa rõ' : [yr, periodLabel(s.pd)].filter(Boolean).join(' · ');
  parts.push(`<dt>Năm</dt><dd>${esc(when)}${s.pdc ? ' ' + tag('đoán từ thể loại', 'warn') : ''}</dd>`, '</dl>');
  if (s.img) parts.push(`<img class="thumb" loading="lazy" alt="" src="${esc(commonsThumb(s.img))}">`);
  const links = /^Q\d+$/.test(s.id) ? [`<a href="https://www.wikidata.org/wiki/${esc(s.id)}" target="_blank" rel="noopener">Wikidata</a>`] : [];
  if (s.w) links.push(`<a href="https://vi.wikipedia.org/wiki/${esc(encodeURIComponent(s.w.replace(/ /g, '_')))}" target="_blank" rel="noopener">Wikipedia</a>`);
  if (s.lat !== undefined) links.push(`<a href="https://www.openstreetmap.org/?mlat=${s.lat}&amp;mlon=${s.lon}#map=17/${s.lat}/${s.lon}" target="_blank" rel="noopener">OpenStreetMap</a>`);
  if (s.p === 'Hà Nội') links.push('<a href="https://tuongphanbase.github.io/ban-do-chu-nom/" target="_blank" rel="noopener">Bản đồ chữ Nôm</a>');
  parts.push(`<p class="links">${links.join(' · ')}</p>`);
  parts.push(`<p class="note">${esc(sourceNote(s))}</p>`);
  return parts.join('');
}
