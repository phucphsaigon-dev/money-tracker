# Chính sách bảo mật

Cảm ơn bạn đã quan tâm và dành thời gian giúp dự án an toàn hơn.

## Báo cáo lỗ hổng bảo mật

Kính đề nghị bạn **không tạo issue công khai** cho các vấn đề bảo mật. Thay vào đó, bạn vui lòng gửi báo cáo riêng qua một trong hai kênh sau:

1. **GitHub Security Advisory** (ưu tiên): https://github.com/phucphsaigon-dev/money-tracker/security/advisories/new
2. Hoặc liên hệ trực tiếp tác giả qua email: `phucph.saigon@gmail.com`

### Nội dung gợi ý cho báo cáo

- Mô tả ngắn gọn lỗ hổng và mức độ ảnh hưởng thực tế.
- Các bước tái hiện (request, tài khoản demo, phiên bản commit nếu có).
- Phạm vi ảnh hưởng ước tính (dữ liệu nào, bao nhiêu người dùng).
- Đề xuất hướng khắc phục nếu bạn đã có.

### Thời gian phản hồi dự kiến

- Trong vòng **3 ngày làm việc**, tác giả sẽ gửi phản hồi tiếp nhận.
- Trong vòng **7–14 ngày**, tác giả sẽ thông báo đánh giá và kế hoạch xử lý (tuỳ mức độ phức tạp).
- Báo cáo hợp lệ sẽ được ghi nhận trong ghi chú phát hành, trừ khi bạn muốn giữ ẩn danh.

## Phạm vi

Các vấn đề bảo mật trong phạm vi bao gồm:

- Xác thực / phân quyền (đăng ký, đăng nhập, session JWT, cookie).
- Rò rỉ dữ liệu giữa các tài khoản (ví, giao dịch, ngân sách, mục tiêu…).
- Các lỗi cho phép sửa/xoá dữ liệu trái phép hoặc cập nhật sai số dư.
- Các vấn đề ở Server Actions, Prisma query và cấu trúc API nội bộ.

Các vấn đề ngoài phạm vi (xin lưu ý): lỗi giao diện không ảnh hưởng bảo mật, thiếu header bảo mật mức thấp, hoặc tấn đề trong thư viện bên thứ ba chưa có hướng khai thác thực tế.

## Khuyến nghị triển khai

- Không commit `.env`, `DATABASE_URL` hay `AUTH_SECRET` lên kho mã.
- Dùng `AUTH_SECRET` đủ dài, sinh ngẫu nhiên.
- Tài khoản demo công khai (`demo@money.local`) chỉ dùng cho mục đích trải nghiệm; trước khi dùng dữ liệu thật, vui lòng đổi mật khẩu hoặc xoá tài khoản demo và dùng database riêng.
- Bật **Private vulnerability reporting** trong GitHub → Settings → Code security để nhận báo cáo kín trực tiếp trên repo.
