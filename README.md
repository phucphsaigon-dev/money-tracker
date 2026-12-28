# Money Tracker — Quản lý thu chi cá nhân

Personal finance web app (Vietnamese UI) — Next.js 16, Prisma 7, PostgreSQL.

Web app quản lý tài chính cá nhân: ghi thu/chi nhanh (Quick Parser + Template), quản lý nhiều ví (tiền mặt, ngân hàng, ví điện tử, thẻ tín dụng), theo dõi ngân sách, giao dịch định kỳ, mục tiêu tiết kiệm và xem tổng quan bằng Dashboard.

Xây dựng theo bộ tài liệu phân tích trong [`doc/`](./doc):
- `TaiLieu_PhanTich_NghiepVu_QuanLyThuChi.md` — SRS/BRD v1.2
- `LoTrinh_TrienKhai_QuanLyThuChi.md` — Lộ trình triển khai v1.0

## Ảnh chụp màn hình

![Tổng quan — Dashboard](docs/screenshots/dashboard.jpg)

| | |
|---|---|
| ![Giao dịch](docs/screenshots/transactions.jpg) | ![Ngân sách](docs/screenshots/budgets.jpg) |
| ![Mục tiêu tiết kiệm](docs/screenshots/goals.jpg) | ![Giao dịch định kỳ](docs/screenshots/recurring.jpg) |
| ![Báo cáo thu chi](docs/screenshots/reports.jpg) | ![Khoá sổ](docs/screenshots/bookkeeping.jpg) |
| ![Ví](docs/screenshots/wallets.jpg) | ![Mẫu nhanh](docs/screenshots/templates.jpg) |
| ![Danh mục](docs/screenshots/categories.jpg) | |

## Tính năng đã có

| Mảng | Chi tiết |
|---|---|
| **Auth** (UC-01) | Đăng ký / đăng nhập / đăng xuất, session JWT lưu cookie, mật khẩu bcrypt |
| **Danh mục** (UC-03) | CRUD đầy đủ, icon + màu, danh mục mặc định, xóa mềm gán về "Khác" (BR-07) |
| **Ví** (UC-04) | CRUD, 4 loại ví + asset/liability, chuyển khoản giữa ví, phí tách giao dịch EXPENSE riêng (BR-04), lưu trữ/khôi phục/xóa mềm có ràng buộc (BR-10) |
| **Thẻ tín dụng** (BR-12) | Dư nợ = liability, hạn mức `credit_limit`, chặn chi tiêu vượt hạn mức |
| **Giao dịch** (UC-05) | Ghi thu/chi/chuyển khoản, **sửa** (đảo hiệu ứng cũ → áp hiệu ứng mới), xóa mềm (BR-11), cập nhật số dư ví tự động (BR-03), lọc theo loại/danh mục/ví/tháng/từ khóa |
| **Nhập nhanh** (UC-06) | Quick Parser: `35k ca phe` → 35,000 + gợi ý danh mục "Ăn uống"; hỗ trợ `1m5`, `2tr`, `500.000`; Template 1-click "Dùng ngay" |
| **Ngân sách** (UC-08) | Hạn mức theo danh mục/ tổng, thanh tiến trình, cảnh báo ≥80% / ≥100% (BR-06) |
| **Dashboard** (UC-10) | Net Worth (asset − liability), thu/chi tháng, chênh lệch, Pie chart chi tiêu theo danh mục, giao dịch gần đây |
| **Khoá sổ** | (`/bookkeeping`) đóng/mở khoá theo tháng; kỳ đã đóng **chặn tạo/sửa/xoá giao dịch** (giống kế toán); snapshot số dư đầu/cuối kỳ mỗi ví + tổng thu/chi |
| **Báo cáo PDF** | (`/reports`) báo cáo thu/chi theo kỳ: tổng thu/chi/chênh lệch, bảng ví (số dư đầu kỳ → cuối kỳ), tài sản/nợ/Net Worth; nút **In PDF** → "Save as PDF" |
| **Giao dịch định kỳ** (UC-07) | (`/recurring`) thu/chi lặp theo ngày/tuần/tháng/năm, tự động ghi nhận khi đến hạn (tạo transaction thật + dời kỳ kế tiếp), bật/tắt, xoá mềm |
| **Mục tiêu tiết kiệm** (UC-09) | (`/goals`) mục tiêu có tên, số tiền đích, hạn tuỳ chọn; góp tiền vào mục tiêu, theo dõi tiến độ %, đánh dấu đạt, sửa/xoá |

### Chưa làm (GĐ nâng cao theo SRS)
Settings/hồ sơ (UC-02), tỷ giá tham chiếu & quy đổi ngoại tệ (BR-13/BR-15), báo cáo nâng cao (UC-11), xuất CSV/Excel (UC-13).

## Tài khoản dùng thử (Demo)

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Người dùng demo | `demo@money.local` | `demo123456` |

> **Lưu ý bảo mật:** Đây là tài khoản demo **công khai** trong repo công khai và đã được seed **đầy đủ dữ liệu mẫu** (ví, giao dịch, ngân sách, mục tiêu, định kỳ, báo cáo) trên môi trường demo.
> - Chỉ dùng để kiểm thử / giới thiệu — **không nhập dữ liệu cá nhân hay dữ liệu thật**.
> - Trước khi dùng cho production thật, vui lòng đổi mật khẩu hoặc xoá tài khoản demo, đồng thời dùng database riêng và tạo tài khoản riêng qua trang **/register** (dữ liệu của mỗi user hoàn toàn riêng biệt).

## Công nghệ

- **Framework:** Next.js 16 (App Router, Server Actions, Turbopack), React 19, TypeScript
- **Database:** PostgreSQL + Prisma 7 (driver adapter `@prisma/adapter-pg`, `DECIMAL(15,2)` cho tiền tệ)
- **Auth:** bcryptjs + jose (JWT HS256, cookie `session`)
- **UI:** Tailwind CSS 4, font Geist
- **Chất lượng:** ESLint, `tsc`, unit test nghiệp vụ (tsx), CI GitHub Actions

## Yêu cầu

- Node.js ≥ 20
- PostgreSQL (local hoặc container)

## Bắt đầu chạy

```bash
# 1. Cài dependencies
npm install

# 2. Tạo .env từ mẫu và điền giá trị
cp .env.example .env
#   DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/money_tracker?schema=public
#   AUTH_SECRET=<sinh bằng: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">

# 3. Tạo/migrate database
npx prisma migrate dev

# 4. Chạy dev server
npm run dev
# Mở http://localhost:3000
```

## Scripts

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Dev server (hot reload) |
| `npm run build` | Build production |
| `npm start` | Chạy bản build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit test nghiệp vụ (parser, cập nhật số dư, chuyển khoản + phí, hạn mức thẻ, sửa/xóa, khoá sổ) |
| `npm run seed:demo` | Seed dữ liệu demo cho user `demo@money.local` (idempotent) |

### Test nghiệp vụ
```bash
npm test
```
`scripts/test-transactions.ts` chạy các kịch bản trực tiếp trên DB test: Quick Parser, EXPENSE/INCOME, thẻ tín dụng + hạn mức (BR-12), chuyển khoản + phí tách giao dịch (BR-04), sửa giao dịch đảo hiệu ứng, xóa mềm & khôi phục số dư, khoá sổ (chặn sửa/xoá kỳ đã đóng, số dư đầu/cuối kỳ).

### Helper dev
```bash
npx tsx scripts/make-session.ts [email] [password]
```
Tạo user demo (mặc định `demo@money.local` / `demo123456`) + in JWT session hợp lệ để test thủ công qua cookie.

### Seed dữ liệu demo
```bash
npm run seed:demo             # seed nếu user demo chưa có giao dịch
npm run seed:demo -- --reset  # xoá dữ liệu cũ của user demo rồi seed lại
```
Script `scripts/seed-demo.ts` tạo đủ dữ liệu mẫu: 16 danh mục, 5 ví, 42 giao dịch (tháng trước + tháng hiện tại), 7 ngân sách, 3 mục tiêu, 4 mẫu nhanh, 5 giao dịch định kỳ và khoá sổ tháng trước kèm snapshot. Dữ liệu được tính theo tháng hiện tại khi chạy; có thể tuỳ chỉnh `DEMO_EMAIL`, `DEMO_PASSWORD` qua biến môi trường. Script **idempotent** (bỏ qua nếu user demo đã có giao dịch) và chỉ xoá dữ liệu của đúng user demo khi dùng `--reset`.

## CI/CD

`.github/workflows/ci.yml`: Postgres 16 service + Node 22, chạy `prisma generate` → `migrate deploy` → `typecheck` → `lint` → `test` → `seed:demo` (2 lần để kiểm tra idempotent) → `build` trên mỗi push/PR.

## Deploy

Cấu hình biến môi trường `DATABASE_URL` và `AUTH_SECRET` trên môi trường **Production** và **Preview** (Vercel/Railway/Neon...). Với Render PostgreSQL, dùng **External Database URL** kèm `?sslmode=verify-full` (ví dụ `postgresql://USER:PASSWORD@HOST/DB?sslmode=verify-full`) để tránh lỗi SSL/`P1010`. Chạy `npx prisma migrate deploy` trước khi khởi động app.

## Đóng góp

Issue và Pull Request luôn được hoan nghênh. Trước khi gửi PR, bạn vui lòng chạy `npm run typecheck`, `npm run lint` và `npm test` để bảo đảm các kiểm tra đều đạt.

Nếu phát hiện vấn đề bảo mật, bạn vui lòng xem [SECURITY.md](./SECURITY.md) và gửi báo cáo qua GitHub Security Advisory của repo (hoặc liên hệ riêng với tác giả) thay vì tạo issue công khai — rất cảm ơn sự hợp tác của bạn.

## Giấy phép

Dự án phát hành theo giấy phép [MIT](./LICENSE) © 2026 Phan Hồng Phúc.