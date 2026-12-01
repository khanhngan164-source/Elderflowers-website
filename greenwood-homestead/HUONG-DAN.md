# Greenwood Homestead: hướng dẫn chỉnh sửa trang

Trang báo cáo "Nghiên cứu thị trường và chiến lược thương hiệu" đã được tách từ một file HTML 7,6 MB
(ảnh nhúng sẵn bên trong) thành các file riêng để dễ sửa:

```
greenwood-homestead/
  index.html          toàn bộ nội dung chữ (mở trực tiếp bằng trình duyệt)
  assets/style.css    giao diện: màu, font, bố cục
  assets/main.js      mục lục, tab Dư/Thiếu/Cần, thanh tiến độ đọc
  assets/editor.js    trình chỉnh sửa trực quan (chỉ hiện khi bật chế độ sửa)
  images/             6 ảnh của trang
```

## Cách 1: sửa trực tiếp trên trang (không cần biết code)

1. Mở `index.html` bằng **Chrome hoặc Edge**, thêm `#edit` vào cuối địa chỉ rồi tải lại trang
   (ví dụ `.../greenwood-homestead/index.html#edit`). Hoặc bấm **Ctrl+Shift+E** (Mac: Cmd+Shift+E).
2. **Sửa chữ:** bấm vào bất kỳ chữ nào và gõ. Dùng thanh công cụ ở dưới để in đậm, in nghiêng, gắn liên kết.
   Dán chữ từ Word hoặc từ web sẽ tự bỏ định dạng thừa.
3. **Thay ảnh:** bấm vào ảnh, chọn ảnh từ máy (hoặc dán đường dẫn), sửa mô tả ảnh, bấm **Áp dụng**.
   Chú thích dưới ảnh thì sửa như chữ bình thường.
4. **Thêm/bớt khối:** đặt con trỏ vào một thẻ số liệu, một dòng bảng, một mục danh sách... rồi bấm
   **Nhân đôi** hoặc **Xóa khối** (khối bị tác động được viền vàng khi rê chuột lên nút).
5. **Lưu:** bấm **Lưu** (hoặc Ctrl+S). Lần đầu, trình duyệt hỏi thư mục: chọn thư mục `greenwood-homestead`
   và cho phép ghi. `index.html` được ghi đè, ảnh mới được chép vào `images/`.
   - Trên Firefox / Safari: trang sẽ tải `index.html` (và ảnh mới) về máy; chép chúng đè vào thư mục này.
6. Tab "Đang DƯ / THIẾU / CẦN gì?" vẫn bấm được trong lúc sửa, để sửa cả ba tab.

Lưu ý:
- Nên **sao lưu** (hoặc commit Git) trước khi sửa nhiều. Xóa khối không hoàn tác được bằng Ctrl+Z; nếu lỡ tay,
  tải lại trang khi chưa lưu.
- Ảnh nên rộng khoảng 2000px, dưới 500 KB, định dạng `.webp` hoặc `.jpg`. Ảnh chụp điện thoại 5 MB sẽ làm trang
  tải rất chậm; nén trước bằng [squoosh.app](https://squoosh.app).
- **Biểu đồ** (cột ngang, cột dọc SVG) không sửa số liệu bằng cách gõ được, vì độ dài cột là thông số riêng.
  Xem Cách 2.

## Cách 2: sửa bằng trình soạn thảo code (VS Code...)

- Chữ: mở `index.html`, tìm (Ctrl+F) đoạn cần sửa. Mỗi phần có chú thích `<!-- ============ 3. KHÁCH HÀNG ============ -->`.
- Ảnh: chép ảnh mới vào `images/`, đổi `src="images/..."` trong `index.html`. Hoặc giữ nguyên tên file và chép đè.
- Biểu đồ cột ngang: mỗi cột là `<div class="fill" style="width:62.9%">` kèm con số `<span class="v">`.
  Sửa cả hai cho khớp.
- Biểu đồ SVG: sửa `width`/`height` của `<rect>` và chữ trong `<text>` tương ứng.
- Màu và font: các biến ở đầu `assets/style.css` (`--green`, `--gold`...).

## Thay đổi so với file gốc

- Nội dung chữ giữ nguyên 100% (đã đối chiếu tự động).
- Ảnh: tách khỏi HTML; ảnh hero vốn lưu dạng PNG 1,9 MB được chuyển sang WebP, các ảnh lớn hơn 2000px được
  thu nhỏ. Tổng dung lượng ảnh từ ~5,6 MB còn ~2,1 MB, nhìn bằng mắt không khác.
- Sửa lỗi CSS có sẵn trong file gốc (bị mất dấu phẩy): bóng đổ dưới ảnh không hiện; trên điện thoại các lưới
  2-3 cột (thẻ khách hàng, USP, trụ cột Big Idea, tagline, đọc nhanh) **không** co về 1 cột nên chữ bị ép hẹp;
  khoảng cách cuối các khung cảnh báo và cỡ chữ trong thẻ khách hàng không áp dụng.
