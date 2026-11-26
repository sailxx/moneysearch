[English](README.md) · [العربية](README.ar.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [Čeština](README.cs.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Ελληνικά](README.el.md) · [Bahasa Indonesia](README.id.md) · [Gaeilge](README.ga.md) · [Italiano](README.it.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Polski](README.pl.md) · [Română](README.ro.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Українська](README.uk.md) · [اردو](README.ur.md) · [ئۇيغۇرچە](README.ug.md) · **Tiếng Việt**

# Moneysearch

**Tìm khách hàng mới.** Moneysearch tìm kiếm các doanh nghiệp có trang web cần cải thiện và giúp bạn quản lý từng khách hàng tiềm năng thông qua thỏa thuận đã ký kết. Nó chạy miễn phí trên máy tính của bạn, không cần đăng ký trả phí hoặc khóa API và hơn 30 danh mục doanh nghiệp sẵn sàng để tìm kiếm.

## Nó hoạt động như thế nào

1. **Tìm kiếm.** Tìm doanh nghiệp trên danh sách bản đồ theo thành phố và ngành.
2. **Ôn tập.** Cho điểm mỗi trang web từ 0 đến 100 dựa trên tốc độ, bố cục trên thiết bị di động và cách khách truy cập có thể gửi yêu cầu.
3. **Quản lý khách hàng tiềm năng.** Theo dõi các giai đoạn giao dịch, tương tác và lời nhắc trong CRM.
4. **Tiếp cận.** Chuẩn bị thông báo và kiểm tra trang web PDF phù hợp với từng khách hàng tiềm năng.

## Đặc trưng

- Giữ một bản ghi duy nhất cho mỗi công ty và lọc ra các tổ chức công như phòng khám và trường học.
- Xem lại điểm số trang web và ảnh chụp màn hình điện thoại di động.
- Thu thập địa chỉ email và hồ sơ xã hội từ các trang web của công ty.
- Xem những giao dịch nào đã quá hạn và cần liên hệ với ai tiếp theo.
- Xuất sang Excel và Google Trang tính.
- Mở Moneysearch dưới dạng ứng dụng trên điện thoại của bạn.
- Chia sẻ quá trình kiểm tra trang web PDF với khách hàng tiềm năng.

<details>
<summary>Bắt đầu</summary>

1. **Chuẩn bị máy tính của bạn.** Cài đặt [Node.js 24](https://nodejs.org/).
2. **Cài đặt các phụ thuộc.**

   ```bash
   npm install
   npm run browsers
   ```

   Lệnh thứ hai tải xuống trình duyệt Moneysearch sử dụng để xem xét các trang web. Chạy nó một lần.

3. **Khởi động Moneysearch.**

   ```bash
   npm start
   ```

4. **Mở** [http://localhost:5180](http://localhost:5180). Bạn có thể truy cập nó từ cùng một máy tính mà không cần đăng nhập.

### Thiết lập tùy chọn

- **Phím tắt và biểu tượng.** Chạy `powershell -ExecutionPolicy Bypass -File scripts/shortcut.ps1` để thêm phím tắt Moneysearch vào màn hình nền và menu Bắt đầu.
- **Bắt đầu với Windows.** Chạy `powershell -ExecutionPolicy Bypass -File scripts/autostart.ps1`.
- **Truy cập từ điện thoại của bạn.** Chạy `tailscale serve --bg 5180`, sau đó mở địa chỉ Tailscale cung cấp trên Chrome và chọn **Cài đặt ứng dụng**.
- **Các email được hỗ trợ bởi AI.** Cài đặt Ollama để Moneysearch xem xét thiết kế trang web từ ảnh chụp màn hình và viết lại bản nháp email.

Nhìn thấy [tài liệu/ DEVELOPMENT.md](docs/DEVELOPMENT.md) để biết thêm chi tiết.

</details>
