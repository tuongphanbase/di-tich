// Hai truy vấn SPARQL gửi tới Wikidata Query Service. Khai báo PREFIX đầy đủ để kiểm cú pháp được ở máy khác.
const PREFIX = `PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX p: <http://www.wikidata.org/prop/>
PREFIX ps: <http://www.wikidata.org/prop/statement/>
PREFIX pq: <http://www.wikidata.org/prop/qualifier/>
PREFIX wikibase: <http://wikiba.se/ontology#>
PREFIX prov: <http://www.w3.org/ns/prov#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX schema: <http://schema.org/>
`;

// Các danh hiệu di sản (P1435) đang được dùng cho địa điểm ở Việt Nam (Q881), kèm tên tiếng Việt, tiếng Anh.
export const DESIGNATIONS_QUERY = `${PREFIX}SELECT ?d ?vi ?en (COUNT(DISTINCT ?item) AS ?n) WHERE {
  ?item wdt:P17 wd:Q881 ; wdt:P1435 ?d .
  OPTIONAL { ?d rdfs:label ?vi . FILTER(LANG(?vi) = "vi") }
  OPTIONAL { ?d rdfs:label ?en . FILTER(LANG(?en) = "en") }
}
GROUP BY ?d ?vi ?en`;

const DETAILS = `
  OPTIONAL { ?item rdfs:label ?nv . FILTER(LANG(?nv) = "vi") }
  OPTIONAL { ?item rdfs:label ?ne . FILTER(LANG(?ne) = "en") }
  OPTIONAL { ?item schema:description ?dv . FILTER(LANG(?dv) = "vi") }
  OPTIONAL { ?item wdt:P625 ?c }
  OPTIONAL { ?item wdt:P571|wdt:P585|wdt:P580 ?t . BIND(YEAR(?t) AS ?yr) }
  OPTIONAL { ?item wdt:P131 ?admin . ?admin rdfs:label ?adminLabel . FILTER(LANG(?adminLabel) IN ("vi", "en")) }
  OPTIONAL { ?item wdt:P131/wdt:P131?/wdt:P131?/wdt:P131? ?up . ?up rdfs:label ?upLabel . FILTER(LANG(?upLabel) IN ("vi", "en")) }
  OPTIONAL { ?item wdt:P18 ?im }
  OPTIONAL { ?art schema:about ?item ; schema:isPartOf <https://vi.wikipedia.org/> }`;

const SELECT = `(SAMPLE(?nv) AS ?nameVi) (SAMPLE(?ne) AS ?nameEn) (SAMPLE(?c) AS ?coord)
  (MIN(?yr) AS ?year) (GROUP_CONCAT(DISTINCT ?upLabel; separator="|") AS ?provs)
  (GROUP_CONCAT(DISTINCT ?adminLabel; separator="|") AS ?admins)
  (SAMPLE(?im) AS ?img) (SAMPLE(?art) AS ?article) (SAMPLE(?dv) AS ?descVi)`;

// Mọi địa điểm ở Việt Nam mang một trong các danh hiệu đã chọn. Tỉnh được dò bằng tên các cấp hành chính
// bên trên (tối đa 4 bậc P131); chỉ giữ những tên trùng danh sách tỉnh, thành.
export function sitesQuery(ids) {
  const values = ids.map((id) => `wd:${id}`).join(' ');
  return `${PREFIX}SELECT ?item ?d ${SELECT}
  (COUNT(?ref) > 0 AS ?hasRef)
WHERE {
  VALUES ?d { ${values} }
  ?item wdt:P17 wd:Q881 ; p:P1435 ?st . ?st ps:P1435 ?d .
  FILTER NOT EXISTS { ?item wdt:P31 wd:Q5 }
  FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
  FILTER NOT EXISTS { ?st pq:P582 ?ended }
  OPTIONAL { ?st prov:wasDerivedFrom ?ref }${DETAILS}
}
GROUP BY ?item ?d`;
}

// Chi tiết (toạ độ, năm, tỉnh, ảnh) cho các mục Wikidata của bài Wikipedia nằm trong thể loại di tích quốc gia.
export function itemsQuery(qids) {
  const values = qids.map((id) => `wd:${id}`).join(' ');
  return `${PREFIX}SELECT ?item ${SELECT}
WHERE {
  VALUES ?item { ${values} }${DETAILS}
}
GROUP BY ?item`;
}
