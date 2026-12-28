// Chạy tay một lần để xem các thể loại trên Wikipedia tiếng Việt có tên bắt đầu bằng "Di tích".
// Chỉ gọi API vài lần, in ra log, không ghi tệp.
const UA = 'di-tich-map/1.0 (https://github.com/tuongphanbase/di-tich)';
const API = 'https://vi.wikipedia.org/w/api.php';
for (const prefix of ['Di tích quốc gia', 'Di tích cấp quốc gia', 'Di tích lịch sử']) {
  const u = new URL(API);
  Object.entries({ action: 'query', format: 'json', formatversion: '2', list: 'allcategories', acprefix: prefix, aclimit: '500', acprop: 'size' })
    .forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { headers: { 'User-Agent': UA } });
  const j = await r.json();
  console.log(`== ${prefix}: ${j.query?.allcategories?.length ?? 'lỗi ' + r.status}${j.continue ? ' (còn nữa)' : ''}`);
  for (const c of j.query?.allcategories || []) console.log(`${c.category}\tbài=${c.pages}\ttl=${c.subcats}`);
  await new Promise((res) => setTimeout(res, 1500));
}
