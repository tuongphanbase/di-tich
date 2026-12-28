# Bản đồ di tích quốc gia

Bản đồ tĩnh các **di tích quốc gia** và **di tích quốc gia đặc biệt** của Việt Nam. Lọc theo tỉnh, thành (34 đơn vị từ 1/7/2025), theo thời kỳ, theo cấp xếp hạng, và tìm theo tên. Bấm một chấm để xem tỉnh, nơi, năm, ảnh và đường dẫn tới Wikidata, Wikipedia, OpenStreetMap.

Trang: https://tuongphanbase.github.io/di-tich/

## Dữ liệu lấy từ đâu

Trang không gọi Wikidata hay Wikipedia. Workflow `Build heritage data` chạy mỗi tháng (02:17 sáng ngày 3, giờ Việt Nam), và khi đổi mã trong `tools/`. Mỗi lần chạy gọi khoảng 8 lần, có ghi User-Agent của dự án, nghỉ 1 giây giữa các lần gọi Wikipedia:

1. **Wikidata:** tìm các danh hiệu di sản (P1435) đang gắn cho địa điểm ở Việt Nam, chọn những danh hiệu có tên "di tích quốc gia" hoặc "di tích quốc gia đặc biệt" (bỏ bảo vật quốc gia, vườn quốc gia, di tích cấp tỉnh, di sản thế giới), rồi lấy mọi địa điểm ở Việt Nam mang các danh hiệu đó (bỏ khẳng định bị đánh dấu sai hoặc có ngày kết thúc).
2. **Wikipedia tiếng Việt:** đọc các bài trong thể loại "Di tích quốc gia đặc biệt" và "Di tích quốc gia Việt Nam" (kèm thể loại con một bậc), lấy toạ độ và ảnh của bài, rồi hỏi Wikidata thêm một lần để lấy năm, tỉnh cho các bài đó.

Hai nguồn được gộp theo mã Wikidata, cấp cao hơn thắng. Danh hiệu và thể loại đã dùng được ghi trong `data/di-tich.json` (mục `designations`, `categories`). Lỗi thì dừng, không gọi lại. Nếu số di tích ít hơn 60% bản cũ thì không ghi đè.

| Phần | Nguồn | Giấy phép |
|---|---|---|
| Danh sách, cấp xếp hạng, toạ độ, năm, tỉnh | Wikidata | CC0 |
| Bài thuộc thể loại di tích, toạ độ trong bài | Wikipedia tiếng Việt | CC BY-SA 4.0 |
| Ảnh | Wikimedia Commons | theo từng ảnh |
| Nền bản đồ | OpenStreetMap | ODbL |

## Phần nào chưa kiểm

- **Cấp xếp hạng:** chỉ chỗ mà khẳng định trên Wikidata có kèm nguồn mới không ghi "chưa kiểm". Bài chỉ nằm trong thể loại Wikipedia, hay khẳng định Wikidata không có nguồn, đều ghi "chưa kiểm" vì chưa đối chiếu với quyết định xếp hạng. Bộ lọc "Có nguồn" chỉ hiện chỗ có nguồn.
- **Tỉnh:** dò theo tên các cấp hành chính (tối đa 4 bậc) trên Wikidata, đổi tên tỉnh cũ sang tỉnh mới theo bảng trong `lib.js`. Nếu chỉ đoán được từ cấp ngay trên, hoặc các bậc cho ra hai tỉnh khác nhau, trang ghi "tỉnh chưa kiểm".
- **Đoán từ thể loại:** khi Wikidata không cho tỉnh hay năm, bản dựng đọc tên các thể loại của bài Wikipedia (ví dụ "Chùa tại Bắc Giang", "Kiến trúc thời Lý", "Công trình xây dựng thế kỷ 15") để đoán tỉnh và thời kỳ. Chỗ đoán như vậy ghi "tỉnh chưa kiểm" hay "đoán từ thể loại".
- **Thời kỳ:** tính từ năm sớm nhất trong các thuộc tính năm khởi dựng (P571), thời điểm (P585), bắt đầu (P580). Đó có thể là năm dựng lần đầu hay năm sự kiện, không phải năm xếp hạng.
- Wikidata và Wikipedia chưa đủ toàn bộ danh sách của Bộ Văn hóa, Thể thao và Du lịch, nên số di tích trên trang thấp hơn thực tế. Không có dữ liệu nào được biên tập tay trong repo này.

## Chạy và kiểm thử

Không cần build. Mở qua máy chủ tĩnh bất kỳ, ví dụ `python3 -m http.server`.

```
npm test
```

Kiểm thử dùng `node:test`, không cần cài gói. Dựng dữ liệu tay: `npm run build-data` (khoảng 8 lời gọi).

Trang liên quan: [Tên đường kể chuyện](https://tuongphanbase.github.io/ten-duong/), [Bản đồ chữ Nôm](https://tuongphanbase.github.io/ban-do-chu-nom/).
