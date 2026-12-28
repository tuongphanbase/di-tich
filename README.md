# Bản đồ di tích quốc gia

Bản đồ tĩnh các **di tích quốc gia** và **di tích quốc gia đặc biệt** của Việt Nam. Lọc theo tỉnh, thành (34 đơn vị từ 1/7/2025), theo thời kỳ, theo cấp xếp hạng, và tìm theo tên. Bấm một chấm để xem tỉnh, nơi, năm, ảnh và đường dẫn tới Wikidata, Wikipedia, OpenStreetMap.

Trang: https://tuongphanbase.github.io/di-tich/

## Dữ liệu lấy từ đâu

Trang không gọi Wikidata. Workflow `Build heritage data` chạy mỗi tháng (02:17 sáng ngày 3, giờ Việt Nam), và khi đổi mã trong `tools/`. Mỗi lần chạy gọi Wikidata Query Service đúng 2 lần, có ghi User-Agent của dự án:

1. Tìm các danh hiệu di sản (thuộc tính P1435) đang gắn cho địa điểm ở Việt Nam, rồi chọn những danh hiệu có tên "di tích quốc gia" hoặc "di tích quốc gia đặc biệt" (bỏ bảo vật quốc gia, vườn quốc gia, di tích cấp tỉnh, di sản thế giới). Danh hiệu đã chọn được ghi trong `data/di-tich.json` mục `designations`.
2. Lấy mọi địa điểm mang các danh hiệu đó (bỏ khẳng định đã bị đánh dấu sai hoặc có ngày kết thúc), kèm tên, toạ độ, năm, các cấp hành chính, ảnh và bài Wikipedia tiếng Việt.

Lỗi thì dừng, không gọi lại. Nếu số di tích ít hơn 60% bản cũ thì không ghi đè.

| Phần | Nguồn | Giấy phép |
|---|---|---|
| Danh sách, cấp xếp hạng, toạ độ, năm, tỉnh | Wikidata | CC0 |
| Ảnh | Wikimedia Commons | theo từng ảnh |
| Nền bản đồ | OpenStreetMap | ODbL |

## Phần nào chưa kiểm

- **Cấp xếp hạng không có nguồn:** khi khẳng định trên Wikidata không kèm nguồn, trang ghi "chưa kiểm". Bộ lọc "Có nguồn" chỉ hiện chỗ có nguồn.
- **Tỉnh:** dò theo tên các cấp hành chính (tối đa 4 bậc) trên Wikidata, đổi tên tỉnh cũ sang tỉnh mới theo bảng trong `lib.js`. Nếu chỉ đoán được từ cấp ngay trên, hoặc các bậc cho ra hai tỉnh khác nhau, trang ghi "tỉnh chưa kiểm".
- **Thời kỳ:** tính từ năm sớm nhất trong các thuộc tính năm khởi dựng (P571), thời điểm (P585), bắt đầu (P580). Đó có thể là năm dựng lần đầu hay năm sự kiện, không phải năm xếp hạng.
- Wikidata chưa đủ toàn bộ danh sách của Bộ Văn hóa, Thể thao và Du lịch, nên số di tích trên trang thấp hơn thực tế. Không có dữ liệu nào được biên tập tay trong repo này.

## Chạy và kiểm thử

Không cần build. Mở qua máy chủ tĩnh bất kỳ, ví dụ `python3 -m http.server`.

```
npm test
```

Kiểm thử dùng `node:test`, không cần cài gói. Dựng dữ liệu tay: `npm run build-data` (gọi Wikidata 2 lần).

Trang liên quan: [Tên đường kể chuyện](https://tuongphanbase.github.io/ten-duong/), [Bản đồ chữ Nôm](https://tuongphanbase.github.io/ban-do-chu-nom/).
