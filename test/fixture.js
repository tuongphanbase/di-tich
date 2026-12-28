// Dòng giả theo đúng dạng kết quả SPARQL JSON của truy vấn sitesQuery.
const lit = (value) => ({ type: 'literal', value });
const uri = (value) => ({ type: 'uri', value });
export const DESIG_ROWS = [
  { id: 'Q100', vi: 'Di tích quốc gia đặc biệt', en: 'Special National Monument', n: 120 },
  { id: 'Q101', vi: 'Di tích lịch sử – văn hóa cấp quốc gia', en: 'National Monument of Vietnam', n: 2000 },
  { id: 'Q102', vi: 'Bảo vật quốc gia', en: 'National Treasure of Vietnam', n: 50 },
  { id: 'Q103', vi: 'Di tích cấp tỉnh', en: 'Provincial Monument', n: 300 },
  { id: 'Q104', vi: 'Di sản thế giới', en: 'World Heritage Site', n: 8 },
  { id: 'Q105', vi: '', en: 'national park of Vietnam', n: 30 },
];
const W = 'http://www.wikidata.org/entity/';
export const ROWS = [
  { item: uri(W + 'Q1'), d: uri(W + 'Q101'), nameVi: lit('Văn Miếu – Quốc Tử Giám'), coord: lit('Point(105.8355 21.0293)'),
    year: lit('1070'), provs: lit('Đống Đa|Hà Nội'), admins: lit('Đống Đa'), hasRef: lit('true'),
    img: uri('http://commons.wikimedia.org/wiki/Special:FilePath/Van%20Mieu.jpg'), article: uri('https://vi.wikipedia.org/wiki/V%C4%83n_Mi%E1%BA%BFu'), descVi: lit('đền thờ Khổng Tử') },
  { item: uri(W + 'Q1'), d: uri(W + 'Q100'), nameVi: lit('Văn Miếu – Quốc Tử Giám'), provs: lit('Hà Nội'), hasRef: lit('false') },
  { item: uri(W + 'Q2'), d: uri(W + 'Q101'), nameVi: lit('Đình Đình Bảng'), coord: lit('Point(105.95 21.11)'),
    provs: lit('Từ Sơn|Bắc Ninh'), hasRef: lit('false') },
  { item: uri(W + 'Q3'), d: uri(W + 'Q101'), nameEn: lit('Dinh Doc Lap'), year: lit('1962'), provs: lit(''), admins: lit('Tỉnh Bình Dương'), hasRef: lit('false') },
  { item: uri(W + 'Q4'), d: uri(W + 'Q102'), nameVi: lit('Trống đồng'), coord: lit('Point(105 21)') },
  { item: uri(W + 'Q5'), d: uri(W + 'Q101'), nameVi: lit('Chỗ lạ'), coord: lit('Point(2.35 48.85)'), provs: lit('Quảng Nam|Đà Nẵng|Huế'), year: lit('-200') },
];
