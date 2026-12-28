import {
  PROVINCES, PERIODS, PERIOD_UNKNOWN, RANKS, esc, filterSites, counts, encodeState, decodeState, detailHtml,
} from './lib.js?v=2';

const $ = (id) => document.getElementById(id);
const LIST_MAX = 300;
const COLORS = { db: '#b3261e', qg: '#c77700' };

const map = L.map('map', { preferCanvas: true, zoomControl: true }).setView([16.2, 106.3], 5);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
const layer = L.layerGroup().addTo(map);

let sites = [];
let byId = new Map();
let state = decodeState(location.hash);
let markers = new Map();

function readForm() {
  const ranks = ['db', 'qg'].filter((r) => $(`r-${r}`).checked);
  return { q: $('q').value.trim(), p: $('prov').value, pd: $('period').value, ranks, srcOnly: $('src').checked, id: state.id };
}

function writeForm(f) {
  $('q').value = f.q; $('prov').value = f.p; $('period').value = f.pd;
  $('r-db').checked = f.ranks.includes('db'); $('r-qg').checked = f.ranks.includes('qg');
  $('src').checked = f.srcOnly;
}

function fillSelects() {
  const pc = counts(sites, 'p');
  const opts = ['<option value="">Mọi tỉnh, thành</option>'];
  for (const [name] of PROVINCES) opts.push(`<option value="${esc(name)}">${esc(name)} (${pc.get(name) || 0})</option>`);
  if (pc.get('')) opts.push(`<option value="?">Chưa rõ tỉnh (${pc.get('')})</option>`);
  $('prov').innerHTML = opts.join('');
  const dc = counts(sites, 'pd');
  $('period').innerHTML = ['<option value="">Mọi thời kỳ</option>']
    .concat([...PERIODS, PERIOD_UNKNOWN].map(([k, label]) => `<option value="${k}">${esc(label)} (${dc.get(k) || 0})</option>`))
    .join('');
}

function select(id, fly = true) {
  const s = byId.get(id);
  state.id = s ? id : '';
  $('detail').innerHTML = s ? `<button type="button" class="close" aria-label="Đóng">×</button>${detailHtml(s)}` : '';
  if (s) {
    $('detail').querySelector('.close').onclick = () => select('');
    if (fly && s.lat !== undefined) map.flyTo([s.lat, s.lon], Math.max(map.getZoom(), 14), { duration: 0.6 });
    $('panel').scrollTop = 0;
  }
  for (const [mid, m] of markers) m.setStyle({ weight: mid === state.id ? 3 : 1, color: mid === state.id ? '#111' : '#fff' });
  history.replaceState(null, '', '#' + encodeState(state));
}

function render() {
  state = readForm();
  const shown = filterSites(sites, state);
  layer.clearLayers();
  markers = new Map();
  let onMap = 0;
  for (const s of shown) {
    if (s.lat === undefined) continue;
    onMap++;
    const m = L.circleMarker([s.lat, s.lon], {
      radius: s.r === 'db' ? 7 : 5, fillColor: COLORS[s.r], fillOpacity: 0.85, color: '#fff', weight: 1,
    }).bindTooltip(s.n).on('click', () => select(s.id, false));
    m.addTo(layer);
    markers.set(s.id, m);
  }
  const noLoc = shown.length - onMap;
  $('count').textContent = `${shown.length} di tích` + (noLoc ? `, ${noLoc} chưa có toạ độ nên không hiện trên bản đồ` : '');
  $('list').innerHTML = shown.slice(0, LIST_MAX).map((s) =>
    `<li><button type="button" data-id="${esc(s.id)}"><span class="dot ${s.r}"></span>${esc(s.n)}`
    + `<small>${esc(s.p || 'Chưa rõ tỉnh')}${s.lat === undefined ? ' · không có toạ độ' : ''}${s.src ? '' : ' · chưa kiểm'}</small></button></li>`).join('')
    + (shown.length > LIST_MAX ? `<li class="more">và ${shown.length - LIST_MAX} di tích nữa, lọc thêm để xem</li>` : '');
  if (state.p && state.p !== '?') {
    const pts = shown.filter((s) => s.lat !== undefined).map((s) => [s.lat, s.lon]);
    if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: 12 });
  }
  select(byId.has(state.id) ? state.id : '', false);
}

$('list').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-id]');
  if (b) select(b.dataset.id);
});
let t;
$('filters').addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 200); });
$('filters').addEventListener('submit', (e) => e.preventDefault());

fetch('data/di-tich.json', { cache: 'no-cache' })
  .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
  .then((data) => {
    sites = data.sites || [];
    byId = new Map(sites.map((s) => [s.id, s]));
    if (data.built) $('built').textContent = `, lần dựng gần nhất ${new Date(data.built).toLocaleDateString('vi-VN')}`;
    fillSelects();
    writeForm(state);
    render();
    const s = byId.get(state.id);
    if (s && s.lat !== undefined) map.setView([s.lat, s.lon], 14);
  })
  .catch(() => { $('count').textContent = 'Chưa có dữ liệu. Dữ liệu được dựng sẵn mỗi tháng, hãy quay lại sau ít phút.'; });
