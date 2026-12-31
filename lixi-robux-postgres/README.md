# Website lì xì Robux – giao diện Tết đỏ vàng (Node.js + PostgreSQL)

## Chạy thử trên máy
1. Cài Node.js phiên bản LTS.
2. Tạo database PostgreSQL.
3. Sao chép `.env.example` thành `.env`, điền `DATABASE_URL` và `ADMIN_PASSWORD`.
4. Mở terminal trong thư mục dự án, chạy:
   ```bash
   npm install
   npm start
   ```
5. Mở `http://localhost:3000`. Trang quản trị: `http://localhost:3000/admin.html`.

## Deploy miễn phí (Render + Neon)
1. Tạo PostgreSQL project trên Neon và sao chép connection string.
2. Đưa toàn bộ nội dung thư mục này lên một GitHub repository riêng tư hoặc công khai.
3. Trên Render tạo Web Service, kết nối repository.
4. Build command: `npm install`; Start command: `npm start`.
5. Thêm Environment Variables:
   - `DATABASE_URL`: connection string Neon
   - `ADMIN_PASSWORD`: mật khẩu quản trị dài, riêng tư
   - `SHOP_NAME`: tên shop muốn hiển thị
   - `MAX_PARTICIPANTS`: `850`
   - `NODE_ENV`: `production`
6. Deploy. Mở URL Render được cấp.

## Lưu ý quan trọng
- Không upload file `.env` hoặc chia sẻ `ADMIN_PASSWORD` / `DATABASE_URL`.
- Giới hạn một lượt theo Discord username đã nhập (không xác minh danh tính Discord). Muốn chặn chắc chắn theo tài khoản Discord thật cần Discord OAuth.
- Các khoản tiền troll chỉ là nội dung đùa, không phải tiền thật.
- Gói miễn phí của nhà cung cấp có thể ngủ, giới hạn tài nguyên hoặc thay đổi điều khoản. Hãy xuất CSV sao lưu danh sách.
- Không dùng trang này để thu tiền hoặc yêu cầu người tham gia chuyển khoản.

## Âm thanh
- Nhạc nền xuân là giai điệu tổng hợp nguyên bản bằng Web Audio API, không sử dụng bản thu âm có bản quyền.
- Có nút bật/tắt; âm thanh bắt đầu sau thao tác của khách do chính sách autoplay của trình duyệt.
- Khi mở bao có tiếng giấy sột soạt và chuông; khi hiện giải có hiệu ứng ting ting.


### Nhạc nền YouTube
Website thử tự phát nhạc nền khi tải trang. Một số trình duyệt chặn autoplay có tiếng; khách có thể bấm nút âm thanh để bật nhạc. Trình phát được đặt ngoài màn hình, không hiện trong form Discord.
