# CHANGELOG

Tất cả thay đổi đáng chú ý của dự án Money Tracker.

## [0.2.0] — 07/09/2026

### Added — GĐ2: Hoàn thiện CRUD (sửa + xóa mềm/khôi phục)
- Sửa giao dịch: trang `/transactions/[id]/edit`, nút ✏️ trên danh sách; đổi loại/ví/số tiền có **đảo hiệu ứng cũ → áp hiệu ứng mới** trong `$transaction`.
- Sửa danh mục (tên/icon/màu, chống trùng tên), sửa ví (tên/hạn mức thẻ), sửa ngân sách, sửa template.
- Xóa mềm ví với ràng buộc (số dư = 0 và không còn giao dịch), nút khôi phục ví đã lưu trữ.
- Xóa giao dịch chuyển khoản hoàn lại đủ **tiền + phí** (BR-04), có test bảo vệ.

### Fixed
- `updateTransaction` cập nhật sai số dư khi sửa cùng một ví (đọc balance lỗi thời trước khi undo) — nay đọc lại số dư sau undo.

### Changed
- Seed `createDefaultData` idempotent (không trùng danh mục/ví khi gọi lại).
- Serialize `Decimal → number` trước khi truyền xuống Client Components.
- Tách phí chuyển khoản thành giao dịch EXPENSE riêng đúng BR-04.
- Kiểm tra hạn mức thẻ tín dụng đúng dấu (BR-12).

### Tests
- `npm test` mở rộng: cover sửa giao dịch (đổi loại + ví, cùng ví, thẻ tín dụng, chặn vượt hạn mức) và xóa TRANSFER.
- `scripts/make-session.ts` — helper tạo user demo + session JWT.
- CI GitHub Actions (Postgres 16 + Node 22: generate/migrate/typecheck/lint/test/build).

## [0.1.0] — 07/09/2026

### Added — GĐ1: Cốt lõi MVP
- Auth: đăng ký/đăng nhập/đăng xuất (bcrypt + JWT cookie session).
- Quản lý danh mục thu/chi (CRUD, icon/màu, danh mục mặc định, xóa mềm gán về "Khác").
- Quản lý ví (4 loại + asset/liability), chuyển khoản giữa ví, phí chuyển khoản.
- Thẻ tín dụng: dư nợ liability + hạn mức `credit_limit` (BR-12).
- Giao dịch thu/chi/chuyển khoản, xóa mềm, lọc theo loại/danh mục/ví/tháng/từ khóa.
- Quick Parser (`35k ca phe`) + Template giao dịch 1-click.
- Ngân sách theo tháng + cảnh báo ≥80%/≥100%.
- Dashboard: Net Worth, thu/chi tháng, Pie chart, giao dịch gần đây.
- Unit test nghiệp vụ + lint/typecheck.