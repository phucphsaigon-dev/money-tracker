# CHANGELOG

Tất cả thay đổi đáng chú ý của dự án Money Tracker.

## [0.4.1] — 28/12/2026

### Added
- `scripts/seed-demo.ts` + lệnh `npm run seed:demo`: seed dữ liệu demo tái lập được (16 danh mục, 5 ví, 42 giao dịch, 7 ngân sách, 3 mục tiêu, 4 mẫu nhanh, 5 giao dịch định kỳ, 1 kỳ khoá sổ + 5 snapshot), idempotent và hỗ trợ `--reset`; CI chạy thử 2 lần để kiểm tra tính idempotent.
- Bổ sung ghi chú bảo mật rõ ràng cho tài khoản demo công khai (`demo@money.local`) trong README và `SECURITY.md`.

### Fixed
- Sửa lỗi Prisma `P1010` / `DatabaseAccessDenied` (SSL/TLS required) trên Vercel production bằng cách dùng External Database URL của Render PostgreSQL kèm `?sslmode=verify-full`; cập nhật `DATABASE_URL` cho cả môi trường **Production** và **Preview**, loại bỏ cảnh báo SSL trong log deploy.
- Đồng bộ dữ liệu demo đầy đủ lên PostgreSQL Render dùng chung với Business OS.

### Changed
- Nâng cấp bảo mật dependencies: `next` 16.3.4 → 16.5.3, `eslint-config-next` 16.5.3, `@prisma/client`/`@prisma/adapter-pg`/`prisma` 7.10.0 → 7.10.1 và các gói phụ trong phạm vi cho phép; `npm audit` giảm từ 34 xuống còn 4 cảnh báo high (chuỗi bắc cầu `prisma`/`mysql2`/`effect` — chờ nâng cấp Prisma 8 tương thích).
- `.gitignore` chặn commit `.env*` và `.vercel`.
- Tài liệu README bổ sung hướng dẫn seed demo, cấu hình env Production/Preview và lưu ý `sslmode=verify-full`.

## [0.4.0] — 09/09/2026

### Added — Giao dịch định kỳ + Mục tiêu tiết kiệm
- **Giao dịch định kỳ** (UC-07, `/recurring`): tạo/sửa/xoá mềm, bật/tắt; chu kỳ ngày/tuần/tháng/năm; xử lý các kỳ đến hạn (`processDueRecurrings`) tự sinh transaction thật và dời `nextRunDate` sang kỳ kế tiếp.
- **Mục tiêu tiết kiệm** (UC-09, `/goals`): tạo/sửa/xoá mềm mục tiêu (tên, số tiền đích, hạn), góp tiền vào mục tiêu, theo dõi tiến độ %, đánh dấu đạt.
- Schema: thêm model `Goal`, `RecurringTransaction` + enum `GoalStatus`, `RecurringFrequency`.

### Tests
- `npm test` bổ sung kịch bản giao dịch định kỳ và mục tiêu tiết kiệm.

## [0.3.0] — 07/09/2026

### Added — GĐ3: Khoá sổ + Báo cáo thu/chi PDF
- Khoá sổ theo tháng (`/bookkeeping`): đóng/mở khoá kỳ, kỳ đã đóng **chặn tạo/sửa/xoá giao dịch** (giống kế toán), snapshot **số dư đầu/cuối kỳ mỗi ví** + tổng thu/chi (`book_closures` + `book_closure_snapshots`).
- Báo cáo thu/chi theo kỳ (`/reports`): tổng thu/chi/chênh lệch, bảng ví (số dư đầu kỳ, thu, chi, số dư cuối kỳ), tổng tài sản/nợ/Net Worth; chuyển kỳ ◀▶, nút **In PDF** (`window.print()` + CSS `@media print`).
- Cửa khẩu tập trung: guard `assertBookOpen` trong `createTransaction`/`updateTransaction`/`deleteTransaction` (áp dụng cả Quick Add, Template, Chuyển khoản).

### Changed
- Tách `applyDelta`/`isLiability` sang `lib/effects.ts` để tránh import vòng `lib/book.ts ↔ lib/transactions.ts`.

### Tests
- `npm test` thêm kịch bản khoá sổ: số dư đầu/cuối kỳ tính đúng, chặn tạo/sửa/xoá kỳ đã đóng, kỳ hiện tại vẫn ghi được, mở khoá → sửa lại được.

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