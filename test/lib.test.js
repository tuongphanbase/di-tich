import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fold, esc, normProvince, PROVINCES, periodOf, periodLabel, pickDesignations, parsePoint, buildSites,
  filterSites, isTopicPage, isPersonDesc, encodeState, decodeState, detailHtml, counts, wikiSites, mergeSites, sourceNote, categoryInfo,
} from '../lib.js';
import { DESIG_ROWS, ROWS } from './fixture.js';

test('fold bỏ dấu và chữ đ', () => {
  assert.equal(fold('Đình Đình Bảng'), 'dinh dinh bang');
});

test('có đủ 34 tỉnh, thành, không trùng tỉnh cũ', () => {
  assert.equal(PROVINCES.length, 34);
  const olds = PROVINCES.flatMap(([, o]) => o);
  assert.equal(new Set(olds).size, olds.length);
  // 63 - 34 = 29 tỉnh đã nhập, thêm Thừa Thiên Huế đổi tên thành Huế
  assert.equal(olds.filter((o) => o !== 'Hà Tây' && o !== 'Bắc Cạn').length, 30);
});

test('đổi tên tỉnh cũ, nhiều cách viết', () => {
  assert.deepEqual(normProvince('Tỉnh Hà Giang'), { p: 'Tuyên Quang', old: 'Hà Giang' });
  assert.deepEqual(normProvince('Thành phố Hồ Chí Minh'), { p: 'TP. Hồ Chí Minh', old: '' });
  assert.deepEqual(normProvince('Ho Chi Minh City'), { p: 'TP. Hồ Chí Minh', old: '' });
  assert.equal(normProvince('Thừa Thiên Huế').p, 'Huế');
  assert.equal(normProvince('Bà Rịa-Vũng Tàu').p, 'TP. Hồ Chí Minh');
  assert.equal(normProvince('Hoà Bình').p, 'Phú Thọ');
  assert.equal(normProvince('Hanoi').p, 'Hà Nội');
  assert.equal(normProvince('Đống Đa'), null);
  assert.equal(normProvince(''), null);
  for (const [p] of PROVINCES) assert.equal(normProvince(p).p, p);
});

test('xếp năm vào thời kỳ', () => {
  assert.equal(periodOf(1070), 'ly');
  assert.equal(periodOf(-200), 'ts');
  assert.equal(periodOf(1802), 'ng');
  assert.equal(periodOf(1975), 'hd');
  assert.equal(periodOf(undefined), 'unk');
  assert.equal(periodOf('abc'), 'unk');
  assert.equal(periodLabel('unk'), 'Chưa rõ năm');
});

test('chọn đúng danh hiệu di tích quốc gia', () => {
  const m = pickDesignations(DESIG_ROWS);
  assert.deepEqual([...m.entries()].sort(), [['Q100', 'db'], ['Q101', 'qg']]);
});

test('đọc toạ độ, bỏ điểm ngoài Việt Nam', () => {
  assert.deepEqual(parsePoint('Point(105.8355 21.0293)'), [21.0293, 105.8355]);
  assert.equal(parsePoint('Point(2.35 48.85)'), null);
  assert.equal(parsePoint(''), null);
});

test('gộp dòng thành di tích', () => {
  const sites = buildSites(ROWS, pickDesignations(DESIG_ROWS));
  const by = Object.fromEntries(sites.map((s) => [s.id, s]));
  assert.equal(sites.length, 4, 'bỏ bảo vật quốc gia');
  assert.equal(by.Q1.r, 'db', 'cấp cao hơn thắng');
  assert.equal(by.Q1.src, true);
  assert.equal(by.Q1.p, 'Hà Nội');
  assert.equal(by.Q1.pc, true);
  assert.equal(by.Q1.a, 'Đống Đa');
  assert.equal(by.Q1.pd, 'ly');
  assert.equal(by.Q1.w, 'Văn Miếu');
  assert.equal(by.Q1.img, 'Van Mieu.jpg');
  assert.equal(by.Q2.p, 'Bắc Ninh');
  assert.equal(by.Q3.n, 'Dinh Doc Lap', 'không có tên tiếng Việt thì dùng tiếng Anh');
  assert.equal(by.Q3.p, 'TP. Hồ Chí Minh');
  assert.equal(by.Q3.po, 'Bình Dương');
  assert.equal(by.Q3.pc, false, 'tỉnh chỉ đoán từ cấp ngay trên');
  assert.equal(by.Q3.lat, undefined);
  assert.equal(by.Q5.lat, undefined, 'toạ độ ngoài Việt Nam bị bỏ');
  assert.equal(by.Q5.pc, false, 'các bậc cho ra hai tỉnh khác nhau');
  assert.equal(by.Q5.pd, 'ts');
});

test('lọc theo tỉnh, thời kỳ, cấp, nguồn, tên', () => {
  const sites = buildSites(ROWS, pickDesignations(DESIG_ROWS));
  assert.equal(filterSites(sites, { p: 'Hà Nội' }).length, 1);
  assert.equal(filterSites(sites, { pd: 'ly' }).length, 1);
  assert.equal(filterSites(sites, { ranks: ['qg'] }).length, 3);
  assert.equal(filterSites(sites, { srcOnly: true }).length, 1);
  assert.equal(filterSites(sites, { q: 'dinh bang' }).length, 1);
  assert.equal(filterSites(sites, { q: 'binh duong' }).length, 1, 'tìm cả tên tỉnh cũ');
  assert.equal(counts(sites, 'p').get('Hà Nội'), 1);
});

test('trạng thái lọc lưu trên địa chỉ', () => {
  const f = { p: 'Hà Nội', pd: 'ly', ranks: ['db'], srcOnly: true, q: 'văn', id: 'Q1' };
  assert.deepEqual(decodeState('#' + encodeState(f)), f);
  assert.deepEqual(decodeState('').ranks, ['db', 'qg']);
  assert.deepEqual(decodeState('#cap=xx').ranks, ['db', 'qg']);
});

test('thẻ chi tiết thoát ký tự và ghi chưa kiểm', () => {
  const html = detailHtml({ id: 'Q9', n: '<b>x</b>', r: 'qg', p: '', pc: false, pd: 'unk', src: false });
  assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'));
  assert.ok(html.includes('chưa kiểm'));
  assert.ok(html.includes('Chưa rõ tỉnh'));
  const sites = buildSites(ROWS, pickDesignations(DESIG_ROWS));
  const vm = detailHtml(sites.find((s) => s.id === 'Q1'));
  assert.ok(vm.includes('wikidata.org/wiki/Q1'));
  assert.ok(vm.includes('Bản đồ chữ Nôm'));
  assert.ok(!vm.includes('class="tag warn"'));
  assert.equal(esc(`"'&`), '&quot;&#39;&amp;');
});

test('bài Wikipedia trong thể loại thành di tích, gộp với Wikidata', () => {
  const wd = buildSites(ROWS, pickDesignations(DESIG_ROWS));
  const details = buildSites([{ item: { value: 'http://www.wikidata.org/entity/Q7' }, year: { value: '1428' }, provs: { value: 'Thanh Hóa' } }],
    null, () => 'qg', 'wp');
  const wp = wikiSites([
    { title: 'Lam Kinh', qid: 'Q7', lat: 19.9, lon: 105.4, rank: 'db', img: 'Lam Kinh.jpg' },
    { title: 'Đình Đình Bảng', qid: 'Q2', rank: 'qg' },
    { title: 'Không mã', rank: 'qg', lat: 48, lon: 2 },
  ], details);
  const all = mergeSites(wd, wp);
  const by = Object.fromEntries(all.map((s) => [s.id, s]));
  assert.equal(by.Q7.r, 'db');
  assert.equal(by.Q7.p, 'Thanh Hóa');
  assert.equal(by.Q7.pd, 'le');
  assert.equal(by.Q7.lat, 19.9);
  assert.equal(by.Q7.img, 'Lam Kinh.jpg');
  assert.deepEqual(by.Q2.via, ['wd', 'wp']);
  assert.equal(by.Q2.lat, 21.11, 'giữ toạ độ Wikidata');
  assert.equal(by['wp:Không mã'].lat, undefined, 'toạ độ ngoài Việt Nam bị bỏ');
  assert.ok(!detailHtml(by['wp:Không mã']).includes('wikidata.org'));
  assert.match(sourceNote(by.Q2), /Wikidata, chưa có dẫn nguồn; thể loại trên Wikipedia/);
  assert.equal(all.length, wd.length + 2);
});

test('đoán tỉnh và thời kỳ từ thể loại', () => {
  let c = categoryInfo(['Thể loại:Chùa tại Bắc Giang', 'Thể loại:Chùa thời Lý', 'Thể loại:Di tích quốc gia Việt Nam']);
  assert.deepEqual(c.prov, { p: 'Bắc Ninh', old: 'Bắc Giang' });
  assert.equal(c.pd, 'ly');
  c = categoryInfo(['Thể loại:Công trình xây dựng thế kỷ 15', 'Thể loại:Lạng Sơn']);
  assert.equal(c.prov.p, 'Lạng Sơn');
  assert.equal(c.year, 1450);
  assert.equal(c.pd, 'le');
  c = categoryInfo(['Thể loại:Khởi đầu năm 1802']);
  assert.equal(c.year, 1802);
  assert.equal(categoryInfo(['Thể loại:Kiến trúc thế kỷ XI']).year, 1050);
  assert.equal(categoryInfo(['Thể loại:Di tích về Hồ Chí Minh']).prov, null, 'tên người không phải tỉnh');
  assert.equal(categoryInfo(['Thể loại:Nhà Hồ Chí Minh']).pd, null);
  assert.equal(categoryInfo(['Thể loại:Quận 1, Thành phố Hồ Chí Minh']).prov.p, 'TP. Hồ Chí Minh');
  assert.equal(categoryInfo([]).prov, null);
});

test('bài Wikipedia không có tỉnh, năm thì lấy từ thể loại và ghi chưa kiểm', () => {
  const [s] = wikiSites([{ title: 'Ải Chi Lăng', rank: 'qg', cats: ['Thể loại:Lạng Sơn', 'Thể loại:Di tích thời Lê sơ'] }], []);
  assert.equal(s.p, 'Lạng Sơn');
  assert.equal(s.pc, false);
  assert.equal(s.pd, 'le');
  assert.equal(s.pdc, true);
  assert.ok(detailHtml(s).includes('đoán từ thể loại'));
});

test('bỏ bài chung trong thể loại (danh sách, loại công trình)', () => {
  for (const t of ['Danh sách Di tích quốc gia Việt Nam', 'Di tích Việt Nam', 'Di tích quốc gia đặc biệt (Việt Nam)', 'Di tích về thời Đinh', 'Đình'])
    assert.ok(isTopicPage(t), t);
  for (const t of ['Đình Tây Đằng', 'Di tích khảo cổ Gò Cây Thị', 'Chùa Dâu', 'ATK2', 'Cổ Loa'])
    assert.ok(!isTopicPage(t), t);
  assert.ok(isTopicPage('Gì đó', 'bài viết danh sách Wikimedia'));
  const out = wikiSites([{ title: 'Đình', qid: 'Q9', rank: 'db' }, { title: 'Chùa Dâu', rank: 'qg' }], []);
  assert.deepEqual(out.map((s) => s.n), ['Chùa Dâu']);
});

test('bỏ mục Wikidata là một người', () => {
  assert.ok(isPersonDesc('Nhân vật lịch sử Việt Nam thời Lê, Chánh Đề Lãnh phủ Quảng Nghĩa'));
  assert.ok(!isPersonDesc('bảo tàng tưởng niệm Quang Trung và Phong trào Tây Sơn'));
  assert.ok(!isPersonDesc('đền thờ Trần Hưng Đạo'));
  const out = buildSites([
    { item: { value: 'http://www.wikidata.org/entity/Q1' }, nameVi: { value: 'Huỳnh Công Thiệu' }, descVi: { value: 'Nhân vật lịch sử Việt Nam thời Lê' } },
    { item: { value: 'http://www.wikidata.org/entity/Q2' }, nameVi: { value: 'Đền Hùng' } },
  ], null, () => 'qg');
  assert.deepEqual(out.map((s) => s.id), ['Q2']);
});
