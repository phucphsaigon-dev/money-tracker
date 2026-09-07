# LỘ TRÌNH TRIỂN KHAI ỨNG DỤNG QUẢN LÝ THU CHI CÁ NHÂN

**Phiên bản:** 1.1
**Ngày:** 07/09/2026
**Căn cứ:** Tài liệu SRS/BRD v1.2 (`TaiLieu_PhanTich_NghiepVu_QuanLyThuChi.md`)

> **Lịch sử chỉnh sửa:**
> - **v1.1** - Thêm mục [10. Trạng thái triển khai](#10-trạng-thái-triển-khai) theo dõi tiến độ thực tế của code so với kế hoạch.

---

## MỤC LỤC

1. [Tổng quan lộ trình](#1-tổng-quan-lộ-trình)
2. [Giai đoạn 0 - Chốt kiến trúc & khởi tạo dự án](#2-giai-đoạn-0)
3. [Giai đoạn 1 - Cốt lõi MVP](#3-giai-đoạn-1)
4. [Giai đoạn 2 - Nâng cao](#4-giai-đoạn-2)
5. [Giai đoạn 3 - Phân tích & nâng cấp UX](#5-giai-đoạn-3)
6. [Giai đoạn 4 - Kiểm thử, bảo mật & triển khai](#6-giai-đoạn-4)
7. [Giai đoạn 5 - Hardening & mở rộng](#7-giai-đoạn-5)
8. [Các quyết định cần chốt trước khi code](#8-các-quyết-định-cần-chốt)
9. [Checklist khởi đầu](#9-checklist-khởi-đầu)

---

## 1. TỔNG QUAN LỘ TRÌNH

**Mục tiêu MVP:** Web app giúp ghi nhận thu/chi nhanh, theo dõi ngân sách, xem báo cáo trực quan — có giá trị dùng ngay từ tuần đầu.

**Nguyên tắc:**
- Làm từng nhóm tính năng khép kín (end-to-end: DB → API → UI → test).
- Ưu tiên chức năng "giảm ma sát nhập liệu" lên trước (Template, Quick Parser).
- Mỗi giai đoạn kết thúc bằng bản chạy được (demo usable), không để dở nợ kỹ thuật.

| Giai đoạn | Nội dung chính | Thời gian ước tính |
|---|---|---|
| **GĐ 0** | Chốt kiến trúc, khởi tạo dự án, CI | 3-5 ngày |
| **GĐ 1** | Cốt lõi MVP (đăng nhập, giao dịch, ví, ngân sách, dashboard) | 2-3 tuần |
| **GĐ 2** | Nâng cao (mục tiêu, định kỳ, đa tiền tệ, thẻ tín dụng) | 2 tuần |
| **GĐ 3** | Phân tích nâng cao, tối ưu UX, xuất dữ liệu | 1-2 tuần |
| **GĐ 4** | Kiểm thử toàn diện, bảo mật, triển khai production | 1-2 tuần |
| **GĐ 5** | Hardening, giám sát, mở rộng (sau launch) | Liên tục |

**Tổng thời gian đến production:** ~ 8-10 tuần (1 người full-stack).

---

## 2. GIAI ĐOẠN 0 — CHỐT KIẾN TRÚC & KHỞI TẠO DỰ ÁN

### Nhiệm vụ
1. **Chốt công nghệ** (xem [mục 8](#8-các-quyết-định-cần-chốt)):
   - Frontend, Backend, Database, Auth.
2. **Dựng base dự án:**
   - Khởi tạo repo (Git), thiết lập branch strategy (`main` + `develop` + feature branches).
   - Cấu trúc thư mục chuẩn (monorepo hoặc frontend/backend tách riêng).
   - Cấu hình lint/format (ESLint/Prettier, Black/Ruff), EditorConfig.
   - Thiết lập CI (GitHub Actions) chạy lint + test + build tự động mỗi lần commit.
3. **Viết Database Schema đầu tiên** (SQL migration #1):
   - Toàn bộ bảng trong SRS mục 7.1, kèm Indexes và Soft Delete.
4. **Thiết kế RESTful API** (spec OpenAPI/Swagger):
   - Liệt kê đầy đủ endpoints cho các nhóm: Auth, Users, Categories, Wallets, Transactions, Budgets, Templates.
   - Định nghĩa request/response mẫu, mã lỗi chuẩn.

### Deliverable
- Repo chạy được (frontend + backend boot lên được).
- Database schema (migration đầu tiên).
- OpenAPI spec cho nhóm tính năng GĐ 1.

### Tiêu chí hoàn thành (DoD)
- `npm run dev` (or equivalent) chạy local thành công cả 2 phía.
- CI xanh trên nhánh `develop`.

---

## 3. GIAI ĐOẠN 1 — CỐT LÕI MVP

### Nhóm tính năng (theo SRS)
- **Auth:** Đăng ký, đăng nhập, đăng xuất, quên mật khẩu (UC-01, UC-02).
- **Danh mục:** CRUD danh mục thu/chi + danh mục mặc định (UC-03).
- **Ví:** CRUD ví (cash/bank/e-wallet), chuyển khoản nội bộ (UC-04).
- **Giao dịch:** Ghi thu/chi/chuyển khoản, sửa/xóa, cập nhật số dư ví (UC-05).
- **Nhập nhanh:** Template giao dịch, **Quick Parser** (`35k ca phe`) (UC-06).
- **Ngân sách:** Đặt hạn mức, cảnh báo 80%/100% (UC-08).
- **Dashboard:** Net Worth, thu/chi tháng, **Pie chart chi tiêu**, giao dịch gần đây (UC-10).
- **Tìm kiếm/lọc:** Theo ngày, danh mục, ví (UC-12) — cơ bản.

### Thứ tự thực hiện
```
1. Auth (đăng ký/đăng nhập)
2. Categories (danh mục) → cần trước giao dịch
3. Wallets (ví) → cần trước giao dịch
4. Transactions (ghi thu/chi) + cập nhật số dư
5. Templates + Quick Parser (giảm ma sát)
6. Budgets (ngân sách + cảnh báo)
7. Dashboard (Net Worth + Pie chart)
8. Tìm kiếm/lọc
```

### Deliverable
- MVP dùng được: tạo tài khoản → ghi thu/chi → xem dashboard + báo cáo pie.
- Unit tests cho backend (nghiệp vụ cập nhật số dư, ngân sách).

### Tiêu chí hoàn thành (DoD)
- Ghi giao dịch xong phản hồi < 1s, số dư ví cập nhật đúng (kiểm tra bằng test).
- Cảnh báo ngân sách 80%/100% hoạt động đúng.
- Không có lỗi làm tròn số tiền (dùng DECIMAL chính xác).

---

## 4. GIAI ĐOẠN 2 — NÂNG CAO

### Nhóm tính năng (theo SRS)
- **Mục tiêu tiết kiệm:** CRUD goal, theo dõi tiến độ (UC-09).
- **Giao dịch định kỳ:** Tạo/nhắc theo chu kỳ, tự sinh giao dịch (UC-07).
- **Đa tiền tệ & tỷ giá:** Ví đa đồng tiền, chuyển khoản liên tiền tệ, tỷ giá tham chiếu (UC-04b, BR-14, BR-15).
- **Thẻ tín dụng:** Dư nợ, hạn mức, Net Worth đúng (UC-04, BR-12, BR-13).
- **Phí chuyển khoản:** Tách giao dịch expense tự động (BR-04).
- **Mở rộng tìm kiếm:** Lọc khoảng tiền, từ khóa ghi chú, địa điểm.

### Thứ tự thực hiện
```
1. Recurring Transactions (định kỳ)
2. Goals (mục tiêu tiết kiệm)
3. Multi-currency (currency per wallet + exchange rate + reference rate)
4. Credit card (asset_type, credit_limit, dư nợ)
5. Fee handling
```

### Deliverable
- V2 chạy được với đầy đủ tính năng nâng cao.
- Backend tests cho đa tiền tệ (chuyển VND ↔ USD, Net Worth đúng).

### Tiêu chí hoàn thành (DoD)
- Chuyển khoản VND → USD cập nhật đúng 2 ví, không ảnh hưởng tổng tài sản sai.
- Net Worth = asset − liability, quy đổi theo tỷ giá tham chiếu.

---

## 5. GIAI ĐOẠN 3 — PHÂN TÍCH & NÂNG CẤP UX

### Nhóm tính năng (theo SRS)
- **Báo cáo nâng cao:** Thống kê theo tháng/năm/danh mục/ví (UC-11).
- **Biểu đồ xu hướng:** So sánh kỳ, xu hướng thu/chi (UC-11).
- **Dự báo chi tiêu & KPI:** Tỷ lệ tiết kiệm, chi bình quân/ngày.
- **Xuất dữ liệu:** Export CSV/Excel (UC-13).
- **Soft Delete & khôi phục:** Trash/Recover (BR-11).
- **Tối ưu UX:** Responsive hoàn thiện, phím tắt, empty states, onboarding ngắn.

### Thứ tự thực hiện
```
1. Báo cáo thống kê + biểu đồ (Reports page)
2. Xu hướng & dự báo
3. Export CSV/Excel
4. Soft delete + Trash UI
5. Polishing UX (responsive, animations, empty states)
```

### Deliverable
- Reports page hoàn chỉnh với biểu đồ, lọc, so sánh.
- Bản v3 demo được cho người dùng thử (beta).

### Tiêu chí hoàn thành (DoD)
- Xuất CSV/Excel đúng dữ liệu, đúng định dạng tiền tệ.
- Dự báo không vượt quá sai số chấp nhận so với giá trị thực tế.
- Hoạt động tốt trên mobile viewport.

---

## 6. GIAI ĐOẠN 4 — KIỂM THỬ, BẢO MẬT & TRIỂN KHAI

### Nhiệm vụ
1. **Kiểm thử toàn diện:**
   - Unit tests (đủ phủ nghiệp vụ số dư, tỷ giá, ngân sách).
   - Integration tests (API → DB).
   - E2E cho luồng chính: đăng nhập → ghi giao dịch → xem báo cáo.
   - Test trên nhiều trình duyệt/thiết bị.
2. **Bảo mật:**
   - Review chuẩn OWASP: Injection, XSS, CSRF, auth session.
   - Kiểm tra mã hóa mật khẩu, JWT expiry/refresh, HTTPS.
   - Rate limiting cho endpoint auth.
3. **Triển khai:**
   - Chuẩn bị production: database, env vars, backup, logging.
   - Deploy lên cloud (xem [mục 8](#8-các-quyết-định-cần-chốt)).
   - Cấu hình domain + HTTPS + monitoring cơ bản.
4. **Redo test bảo mật + smoke test sau deploy.**

### Deliverable
- Ứng dụng production chạy công khai.
- Tài liệu deploy & runbook tối giản.

### Tiêu chí hoàn thành (DoD)
- 100% test critical path xanh trên CI.
- Không có lỗ hổng bảo mật mức High trong scan.
- Uptime ổn định sau 1 tuần chạy thử.

---

## 7. GIAI ĐOẠN 5 — HARDENING & MỞ RỘNG (SAU LAUNCH)

- **Giám sát:** Error tracking (Sentry), performance monitoring.
- **Backup định kỳ** tự động; test khôi phục.
- **Thu thập phản hồi** từ người dùng thật → tinh chỉnh UX.
- **Mở rộng tiềm năng** (ngoài MVP, SRS mục 3.2):
  - Đồng bộ ngân hàng (Open Banking).
  - Tự động phân loại giao dịch bằng AI.
  - Hỗ trợ gia đình/nhóm.
  - Ứng dụng mobile (React Native) dùng chung backend.

---

## 8. CÁC QUYẾT ĐỊNH CẦN CHỐT

Trước khi bắt đầu GĐ 0, cần chốt các lựa chọn dưới đây (SRS cũng đã đề xuất phương án mặc định):

| Vấn đề | Lựa chọn mặc định (đề xuất) | Ghi chú |
|---|---|---|
| **Frontend** | React + Next.js (TypeScript) | SSR tốt cho SEO, hệ sinh thái lớn |
| **Backend** | Node.js + NestJS hoặc Python + FastAPI | Chọn theo team quen thuộc |
| **Database** | PostgreSQL | Schema phức tạp, cần transaction & index tốt |
| **ORM** | Prisma (Node) / SQLAlchemy (Python) | Migration + type-safe |
| **Auth** | JWT + bcrypt | Có thể thêm refresh token |
| **Hosting** | Vercel (FE) + Railway/Render (BE) + Neon (DB) | MVP giá rẻ, deploy nhanh |
| **Deploy** | CI/CD qua GitHub Actions | |

*Nếu chỉ 1 người full-stack, gợi ý:* **Next.js (API routes) + Prisma + PostgreSQL** — một codebase duy nhất, đơn giản hơn cho MVP.

---

## 9. CHECKLIST KHỞI ĐẦU

Khi sẵn sàng bắt tay vào code, xác nhận đã có:

- [x] Chốt công nghệ (mục 8).
- [x] Chốt tên app, màu sắc thương hiệu cơ bản (Money Tracker).
- [x] Repo Git khởi tạo, CI cấu hình.
- [x] Database schema migration #1 sẵn sàng.
- [ ] OpenAPI spec cho GĐ 1 sẵn sàng. *(Không thực hiện — dùng Server Actions, xem [mục 10](#10-trạng-thái-triển-khai).)*
- [x] Môi trường dev chạy local ổn định.

---

## 10. TRẠNG THÁI TRIỂN KHAI (cập nhật 07/09/2026 — app v0.3.0)

> Mục này ghi nhận tiến độ thực tế của code so với kế hoạch. Các giai đoạn chưa đánh dấu hoàn tất = chưa triển khai.

### Công nghệ đã chốt & áp dụng
**Next.js 16 (App Router + Server Actions) + TypeScript + Prisma 7 + PostgreSQL + JWT/bcrypt + Tailwind CSS 4 + GitHub Actions.**
Khác đề xuất ở [mục 8](#8-các-quyết-định-cần-chốt) một điểm: dùng **Server Actions** thay cho REST API/OpenAPI spec — phù hợp app đơn người dùng, giảm boilerplate, toàn bộ logic nghiệp vụ đặt trong `lib/transactions.ts`.

### Tiến độ theo giai đoạn

| Giai đoạn | Trạng thái | Ghi chú |
|---|---|---|
| **GĐ 0** — Kiến trúc & khởi tạo | ✅ Hoàn tất | Repo Git, `.gitignore`, CI GitHub Actions (lint/typecheck/test/build + Postgres service), Prisma schema + migrations, env mẫu. *Không làm OpenAPI spec (→ Server Actions).* |
| **GĐ 1** — Cốt lõi MVP | ✅ Hoàn tất | Auth (UC-01), Danh mục CRUD (UC-03), Ví + chuyển khoản + thẻ tín dụng (UC-04, BR-04/BR-12), Giao dịch + lọc (UC-05/UC-12), Quick Parser + Template (UC-06), Ngân sách + cảnh báo (UC-08, BR-06), Dashboard Net Worth + Pie chart (UC-10). |
| **GĐ 2 (kế hoạch) — Nâng cao** | ⏳ Chưa làm | Goals (UC-09), Recurring (UC-07), Đa tiền tệ/tỷ giá + Settings tỷ giá tham chiếu (UC-04b, BR-13/BR-15), Hồ sơ/Settings (UC-02), Reports nâng cao (UC-11), Export CSV/Excel (UC-13). |
| **GĐ 2b — Khoá sổ + Báo cáo kỳ (mới)** | ✅ Hoàn tất (app v0.3.0) | Ngoài SRS nhưng theo yêu cầu vận hành: khoá sổ theo tháng, kỳ đã đóng chặn sửa/xoá, snapshot số dư đầu/cuối kỳ mỗi ví; báo cáo thu/chi kỳ + in PDF (`/reports`). |
| **GĐ 3** — Phân tích & UX | ⏳ Chưa bắt đầu | — |
| **GĐ 4** — Kiểm thử, bảo mật & deploy | ⏳ Chưa bắt đầu | CI đã sẵn sàng (chạy mỗi push). |
| **GĐ 5** — Hardening & mở rộng | ⏳ Chưa bắt đầu | — |

### Lưu ý điều chỉnh so với kế hoạch
- Đã triển khai thêm **"GĐ2-CRUD"** (nằm ngoài thứ tự SRS, là phần lõi còn thiếu của GĐ1): sửa giao dịch (đảo hiệu ứng cũ → áp hiệu ứng mới trong `$transaction`), sửa danh mục/ví/ngân sách/template, xóa mềm ví có ràng buộc (BR-10) + khôi phục.
- Đã triển khai thêm **"GĐ2b — Khoá sổ & Báo cáo kỳ"** (theo yêu cầu vận hành, ngoài SRS): khoá sổ theo tháng (`/bookkeeping`, bảng `book_closures` + `book_closure_snapshots`), guard `assertBookOpen` chặn tạo/sửa/xoá giao dịch kỳ đã đóng; báo cáo thu/chi kỳ `/reports` tính số dư đầu/cuối kỳ từng ví + tổng thu/chi + Net Worth, in PDF bằng `window.print()` + CSS `@media print`.
- Schema đã có sẵn `users.currency`, bảng `goals`, `recurring_transactions` cho các giai đoạn sau. Hiện tại Net Worth tính theo tiền gốc (mặc định VND) — **chưa có** UI Settings tỷ giá tham chiếu (BR-15).

---

*Lộ trình có thể điều chỉnh linh hoạt theo tiến độ thực tế và phản hồi người dùng.*