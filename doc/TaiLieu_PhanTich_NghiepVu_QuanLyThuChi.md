# TÀI LIỆU PHÂN TÍCH NGHIỆP VỤ (BRD/SRS)

## ỨNG DỤNG WEB QUẢN LÝ THU CHI TÀI CHÍNH CÁ NHÂN

**Phiên bản:** 1.2
**Ngày:** 07/09/2026
**Nền tảng:** Web App (Responsive - hoạt động tốt trên Desktop & Mobile)

> **Lịch sử chỉnh sửa:**
> - **v1.2** - Chốt cứng: Logic chênh lệch tỷ giá khi báo cáo (Tỷ giá tham chiếu trong Settings), xử lý phí chuyển khoản liên tiền tệ, tách rõ cột `wallet_id`/`category_id` và thêm cột `type` cho bảng `recurring_transactions`.
> - **v1.1** - Bổ sung: Edge Cases nghiệp vụ (đa tiền tệ/tỷ giá, thẻ tín dụng, quy tắc xóa dữ liệu), nâng cấp mô hình dữ liệu (Indexes, DECIMAL/BIGINT, Soft Delete), tối ưu UX nhập liệu (Template giao dịch, Quick Parser), ưu tiên lại kế hoạch MVP.

---

## MỤC LỤC

1. [Tổng quan dự án](#1-tổng-quan-dự-án)
2. [Đối tượng người dùng](#2-đối-tượng-người-dùng)
3. [Mục tiêu & Phạm vi](#3-mục-tiêu--phạm-vi)
4. [Danh sách chức năng (Use Case)](#4-danh-sách-chức-năng-use-case)
5. [Mô tả chi tiết chức năng](#5-mô-tả-chi-tiết-chức-năng)
6. [Luồng nghiệp vụ chính](#6-luồng-nghiệp-vụ-chính)
7. [Mô hình dữ liệu](#7-mô-hình-dữ-liệu)
8. [Quy tắc nghiệp vụ (Business Rules)](#8-quy-tắc-nghiệp-vụ-business-rules)
9. [Yêu cầu phi chức năng](#9-yêu-cầu-phi-chức-năng)
10. [Phân tích nâng cao](#10-phân-tích-nâng-cao)
11. [Kế hoạch triển khai MVP](#11-kế-hoạch-triển-khai-mvp)

---

## 1. TỔNG QUAN DỰ ÁN

### 1.1. Giới thiệu
Ứng dụng web quản lý thu chi tài chính cá nhân giúp người dùng ghi nhận, phân loại, theo dõi và phân tích các khoản thu/chi hàng ngày. Từ đó người dùng có cái nhìn tổng quan về tình hình tài chính, kiểm soát chi tiêu và đạt được các mục tiêu tiết kiệm.

### 1.2. Mục tiêu kinh doanh
- Giúp người dùng ghi nhận giao dịch nhanh chóng, tiện lợi.
- Cung cấp cái nhìn trực quan về tình hình tài chính theo thời gian thực.
- Hỗ trợ ra quyết định chi tiêu thông minh qua phân tích dữ liệu.
- Xây dựng thói quen quản lý tài chính lành mạnh cho cá nhân.

### 1.3. Vai trò hệ thống
| Vai trò | Mô tả |
|---|---|
| **Người dùng (User)** | Người dùng cuối quản lý tài chính cá nhân của mình |

*Lưu ý: Ứng dụng cá nhân - mỗi tài khoản đăng nhập quản lý dữ liệu tài chính riêng.*

---

## 2. ĐỐI TƯỢNG NGƯỜI DÙNG

| Loại người dùng | Đặc điểm & nhu cầu |
|---|---|
| **Người dùng cá nhân** | Cần ghi nhận thu/chi hàng ngày, theo dõi số dư, xem báo cáo tháng |
| **Người muốn tiết kiệm** | Cần đặt ngân sách, mục tiêu tiết kiệm, cảnh báo vượt chi |
| **Người có nhiều nguồn tiền** | Cần quản lý nhiều ví/tài khoản (tiền mặt, thẻ, ngân hàng...) |

---

## 3. MỤC TIÊU & PHẠM VI

### 3.1. Trong phạm vi (In Scope)
- Quản lý tài khoản đăng nhập cá nhân
- Quản lý danh mục thu/chi
- Ghi nhận giao dịch thu/chi
- Quản lý nhiều ví / tài khoản
- Quản lý ngân sách chi tiêu
- Quản lý mục tiêu tiết kiệm
- Giao dịch định kỳ
- Báo cáo & phân tích (biểu đồ, thống kê, dự báo)
- Nhập liệu nhanh

### 3.2. Ngoài phạm vi (Out of Scope - giai đoạn sau)
- Đồng bộ với tài khoản ngân hàng (Open Banking)
- Quản lý thêm người dùng chung / nhóm gia đình
- Thanh toán trực tuyến
- Tích hợp trí tuệ nhân tạo nâng cao (tự động phân loại giao dịch)

---

## 4. DANH SÁCH CHỨC NĂNG (USE CASE)

| ID | Chức năng | Mô tả ngắn |
|---|---|---|
| UC-01 | Đăng ký / Đăng nhập | Xác thực người dùng |
| UC-02 | Quản lý hồ sơ người dùng | Thay đổi thông tin, mật khẩu, đơn vị tiền tệ |
| UC-03 | Quản lý danh mục (Category) | Thêm/sửa/xóa danh mục thu/chi |
| UC-04 | Quản lý ví / tài khoản (Wallet) | Tạo nhiều ví, theo dõi số dư (gồm thẻ tín dụng) |
| UC-04b | Quản lý đa tiền tệ & tỷ giá | Ví nhiều đồng tiền, chuyển khoản theo tỷ giá |
| UC-05 | Ghi nhận giao dịch (Transaction) | Nhập khoản thu/chi |
| UC-06 | Nhập liệu nhanh (Quick Add) | Ghi nhanh giao dịch lặp lại |
| UC-07 | Quản lý giao dịch định kỳ (Recurring) | Tự động tạo giao dịch theo chu kỳ |
| UC-08 | Quản lý ngân sách (Budget) | Đặt hạn mức chi tiêu theo danh mục |
| UC-09 | Quản lý mục tiêu tiết kiệm (Goal) | Đặt mục tiêu tích lũy tiền |
| UC-10 | Xem tổng quan (Dashboard) | Số dư, thu/chi gần đây, biểu đồ nhanh |
| UC-11 | Báo cáo & phân tích (Reports) | Thống kê, biểu đồ, xu hướng, dự báo |
| UC-12 | Tìm kiếm & lọc giao dịch | Tra cứu lịch sử |
| UC-13 | Sao lưu / Xuất dữ liệu | Export CSV/Excel |

---

## 5. MÔ TẢ CHI TIẾT CHỨC NĂNG

### UC-01: Đăng ký / Đăng nhập
- **Mô tả:** Người dùng đăng ký tài khoản mới (email + mật khẩu) hoặc đăng nhập.
- **Luồng chính:**
  1. Người dùng nhập email + mật khẩu.
  2. Hệ thống xác thực và tạo phiên đăng nhập.
  3. Hiển thị màn hình tổng quan.
- **Luồng phụ:** Quên mật khẩu (gửi email reset).
- **Quy tắc:** Mật khẩu ≥ 8 ký tự, tối thiểu 1 chữ và 1 số.
- **Lưu ý:** Cho phép đăng nhập bằng Google (tùy chọn giai đoạn sau).

### UC-02: Quản lý hồ sơ người dùng
- Cập nhật tên, avatar, đơn vị tiền tệ mặc định (VND/USD...).
- Đổi mật khẩu.
- Đăng xuất.

### UC-03: Quản lý danh mục (Category)
- **Mô tả:** Phân loại các khoản thu/chi.
- **Phân loại chính:**
  - **Danh mục CHI:** Ăn uống, Di chuyển, Nhà ở, Hóa đơn (điện/nước/internet), Mua sắm, Giải trí, Y tế, Giáo dục, Du lịch, Khác.
  - **Danh mục THU:** Lương, Thưởng, Đầu tư, Kinh doanh, Lãi/Quà, Khác.
- **Chức năng:** Thêm/sửa/xóa danh mục tùy chỉnh, gán icon + màu sắc.
- **Quy tắc:** Mỗi danh mục thuộc phân loại "Thu" hoặc "Chi".

### UC-04: Quản lý ví / tài khoản (Wallet)
- **Mô tả:** Quản lý nhiều nguồn tiền (Tiền mặt, Thẻ tín dụng, Ví điện tử, Tài khoản ngân hàng...).
- Thuộc tính: Tên ví, **loại ví**, **loại tài sản**, **đơn vị tiền tệ (currency)**, số dư ban đầu, icon, màu sắc.
- **Loại ví (wallet_type):** `cash` (tiền mặt), `bank` (ngân hàng), `e-wallet` (ví điện tử), `credit-card` (thẻ tín dụng).
- **Loại tài sản (asset_type):**
  - `asset` — Ví tài sản (tiền mặt, ngân hàng, ví điện tử).
  - `liability` — Ví khoản nợ (thẻ tín dụng).
  - *Quan trọng:* **Tổng tài sản ròng (Net Worth)** = Tổng ví `asset` − Tổng dư nợ ví `liability`. Không cộng dồn 2 loại lại tránh sai số.
- **Thẻ tín dụng (credit-card):** Số dư mang tính dư nợ (âm) và có **hạn mức (credit_limit)**. Khi chi tiêu = tăng dư nợ, khi trả nợ = giảm dư nợ.
- Hỗ trợ **chuyển tiền giữa các ví** (chuyển nội bộ - không tính vào thu/chi).
- **Quy tắc:** Số dư ví = Số dư ban đầu + Tổng thu - Tổng chi + chuyển khoản.

### UC-04b: Quản lý Đa tiền tệ & Tỷ giá (Multi-currency)
- Mỗi `wallets` có riêng **đơn vị tiền tệ** (ví USD, ví VND).
- **Chuyển khoản giữa 2 ví khác đồng tiền:** Hệ thống yêu cầu xác nhận **tỷ giá (exchange_rate)** tại thời điểm chuyển; lưu cả số tiền nguồn, số tiền đích và tỷ giá đã áp dụng vào giao dịch.
- **Phí chuyển khoản (fee):** Ô nhập "Phí chuyển khoản" ngay trong form Chuyển tiền. Nếu có phí, hệ thống tự trừ vào ví nguồn **và tách thành 1 giao dịch `expense`** thuộc danh mục "Phí dịch vụ/Phí ngân hàng" (đảm bảo phí được phản ánh đúng vào báo cáo chi tiêu).
- **Quy đổi tổng tài sản:** Khi tính tổng tài sản/Net Worth, quy tất cả ví về **đơn vị tiền mặc định** của người dùng (trong `users.currency`) theo **Tỷ giá tham chiếu** (xem quy tắc BR-15).
- **Hiển thị:** Mỗi giao dịch hiển thị tiền tệ gốc; báo cáo tổng hợp quy đổi về đơn vị mặc định.
- **Chống biến động giả tạo:** Báo cáo Dashboard/Kỳ trước dùng tỷ giá tham chiếu cố định, không tự động theo biến động thị trường (tránh số dư đổi dù không có giao dịch phát sinh).

### UC-05: Ghi nhận giao dịch (Transaction)
- **Mô tả:** Chức năng cốt lõi - ghi nhận khoản tiền thu vào hoặc chi ra.
- **Các trường dữ liệu:**
  - Loại giao dịch: **Thu** / **Chi** / **Chuyển khoản**
  - Số tiền
  - Danh mục (category)
  - Ví nguồn (wallet)
  - Ngày giờ
  - Ghi chú (tùy chọn)
  - Địa điểm / người liên quan (tùy chọn)
  - Đính kèm ảnh hóa đơn (tùy chọn)
- **Luồng chính:**
  1. Chọn loại Thu/Chi.
  2. Nhập số tiền.
  3. Chọn danh mục, ví, ngày, ghi chú.
  4. Lưu → Cập nhật số dư ví.
- **Quy tắc:** Số tiền > 0. Sửa/Xóa giao dịch phải cập nhật lại số dư tương ứng.

### UC-06: Nhập liệu nhanh (Quick Add)
- **Template giao dịch:** Lưu các mẫu nhập nhanh (ví dụ: "Cà phê 35k – Ăn uống") để tạo giao dịch chỉ với 1 click. **Đưa lên Phase 1** vì đây là tính năng giảm ma sát nhập liệu quan trọng nhất.
- **Quick Parser (Parse cú pháp nhanh):** Cho phép gõ một chuỗi vào ô nhập liệu, hệ thống tự bóc tách:
  - Ví dụ: gõ `35k ca phe` → hệ thống nhận **Số tiền: 35,000**, **Ghi chú: "ca phe"**, tự **gợi ý Danh mục: "Ăn uống"**.
  - Hỗ trợ các định dạng số tắt: `35k` = 35,000; `1m5` = 1,500,000; `2tr` = 2,000,000.
- Hỗ trợ nhập liệu bằng giọng nói (tùy chọn, giai đoạn sau).

### UC-07: Giao dịch định kỳ (Recurring)
- **Mô tả:** Tự động nhắc nhở/tạo giao dịch theo chu kỳ (hàng ngày, tuần, tháng, năm).
- Ví dụ: Tiền thuê nhà hàng tháng, lương hàng tháng, hóa đơn internet.
- Hệ thống tạo giao dịch tự động hoặc nhắc người dùng xác nhận.

### UC-08: Quản lý ngân sách (Budget)
- **Mô tả:** Đặt hạn mức chi tiêu cho từng danh mục hoặc tổng chi theo tháng.
- Cảnh báo khi chi tiêu vượt 80% / 100% ngân sách.
- Hiển thị tiến độ sử dụng ngân sách (thanh tiến trình).

### UC-09: Mục tiêu tiết kiệm (Goal)
- **Mô tả:** Đặt mục tiêu tích lũy một khoản tiền trong thời gian nhất định.
- Ví dụ: Tiết kiệm 50 triệu trong 1 năm để du lịch.
- Hiển thị tiến độ, số tiền cần tích lũy mỗi tháng.

### UC-10: Xem tổng quan (Dashboard)
- **Hiển thị:**
  - **Tổng tài sản ròng (Net Worth)** = tài sản − dư nợ (quy đổi về đơn vị tiền mặc định).
  - Tổng số dư các ví `asset`, tổng dư nợ các ví `liability`.
  - Thu / Chi trong tháng hiện tại.
  - Chênh lệch (thu - chi).
  - Giao dịch gần đây.
  - **Biểu đồ tròn phân bổ chi tiêu theo danh mục (Pie chart)** — hiển thị ngay trong Dashboard, tháng hiện tại.
  - Biểu đồ xu hướng thu/chi 6 tháng.

### UC-11: Báo cáo & phân tích (Reports)
Xem chi tiết [Mục 10 - Phân tích nâng cao](#10-phân-tích-nâng-cao).

### UC-12: Tìm kiếm & lọc giao dịch
- Lọc theo: ngày, tháng, danh mục, ví, loại thu/chi, khoảng tiền, từ khóa ghi chú.

### UC-13: Sao lưu / Xuất dữ liệu
- Xuất danh sách giao dịch ra file CSV/Excel để sao lưu hoặc phân tích thủ công.

---

## 6. LUỒNG NGHIỆP VỤ CHÍNH

### 6.1. Luồng ghi nhận giao dịch chi
```
Người dùng -> Chọn "Thêm giao dịch" -> Chọn loại "Chi"
    -> Nhập số tiền -> Chọn danh mục -> Chọn ví
    -> Nhập ghi chú (tùy chọn) -> Chọn ngày
    -> Nhấn "Lưu"
    -> Hệ thống: Ghi giao dịch + Cập nhật số dư ví
    -> Hiển thị thông báo thành công
```

### 6.2. Luồng chuyển tiền giữa ví
```
Người dùng -> Chọn "Chuyển tiền"
    -> Chọn ví NGUỒN -> Chọn ví ĐÍCH -> Nhập số tiền
    -> Lưu
    -> Hệ thống: Trừ ví nguồn, cộng ví đích (không tính thu/chi)
```

### 6.3. Luồng đặt ngân sách & cảnh báo
```
Người dùng -> Chọn danh mục -> Đặt hạn mức tháng
    -> Mỗi lần chi tiêu thuộc danh mục, hệ thống cập nhật % đã dùng
    -> Nếu >= 80%: gửi cảnh báo nhẹ
    -> Nếu >= 100%: gửi cảnh báo mạnh / đánh dấu vượt ngân sách
```

---

## 7. MÔ HÌNH DỮ LIỆU

### 7.1. Các bảng dữ liệu chính

> **Kiểu số tiền:** Toàn bộ cột tiền tệ dùng `DECIMAL(15,2)` (hoặc `BIGINT` lưu số nguyên theo đơn vị nhỏ nhất — cents/đồng) để tránh lỗi làm tròn số thực (float). Khuyến nghị **lưu số nguyên BIGINT** khi cần khớp chính xác với tài chính.

> **Soft Delete:** Các bảng `transactions`, `wallets`, `categories`, `goals` có trường `deleted_at` (datetime, NULL = còn hoạt động). Xóa = gán `deleted_at`, giúp người dùng **khôi phục** nếu xóa nhầm và giữ toàn vẹn lịch sử báo cáo.

**users** (Người dùng)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | PK | |
| name | string | Tên hiển thị |
| email | string | Đăng nhập (unique) |
| password_hash | string | Mã hóa |
| currency | string | Đơn vị tiền mặc định (VND, USD) |
| created_at | datetime | |
| deleted_at | datetime | Soft delete (null) |

**categories** (Danh mục)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | PK | |
| user_id | FK | Chủ sở hữu |
| name | string | Tên danh mục |
| type | enum | 'income' / 'expense' |
| icon | string | |
| color | string | |
| is_default | bool | Danh mục hệ thống (không xóa) |
| deleted_at | datetime | Soft delete (null) |

**wallets** (Ví / tài khoản)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | PK | |
| user_id | FK | |
| name | string | |
| wallet_type | enum | cash / bank / e-wallet / credit-card |
| asset_type | enum | 'asset' / 'liability' |
| currency | string | Đơn vị tiền của ví (VD: VND) |
| balance | DECIMAL(15,2) | Số dư hiện tại (thẻ tín dụng = dư nợ) |
| credit_limit | DECIMAL(15,2) | Hạn mức (chỉ thẻ tín dụng) |
| icon | string | |
| is_archived | bool | Ẩn thay vì xóa khi còn giao dịch |
| deleted_at | datetime | Soft delete (null) |

**transactions** (Giao dịch)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | PK | |
| user_id | FK | |
| wallet_id | FK | Ví nguồn |
| category_id | FK | Danh mục (null nếu chuyển khoản) |
| type | enum | 'income' / 'expense' / 'transfer' |
| amount | DECIMAL(15,2) | Số tiền (đơn vị của ví nguồn) |
| currency | string | Đơn vị tiền giao dịch |
| date | datetime | |
| note | string | Ghi chú |
| to_wallet_id | FK | Chỉ khi chuyển khoản |
| amount_in | DECIMAL(15,2) | Số tiền nhận (chuyển khoản khác tiền) |
| exchange_rate | DECIMAL(15,6) | Tỷ giá áp dụng (khác tiền) |
| fee | DECIMAL(15,2) | Phí chuyển khoản (định kỳ 0; trừ vào ví nguồn) |
| created_at | datetime | |
| deleted_at | datetime | Soft delete (null) |

**Indexes (chỉ mục)** — tối ưu truy vấn lọc/tìm kiếm UC-12 & báo cáo:
- `transactions (user_id, date)` — truy vấn theo ngày/tháng.
- `transactions (user_id, wallet_id)` — lọc theo ví.
- `transactions (user_id, category_id)` — lọc theo danh mục.
- `transactions (user_id, type)` — lọc thu/chi.
- `wallets (user_id)`, `categories (user_id)`.

**budgets** (Ngân sách)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | PK | |
| user_id | FK | |
| category_id | FK | (null = toàn bộ) |
| period | enum | monthly / yearly |
| amount | DECIMAL(15,2) | Hạn mức |
| month | date | |
| deleted_at | datetime | Soft delete (null) |

**goals** (Mục tiêu tiết kiệm)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | PK | |
| user_id | FK | |
| name | string | |
| target_amount | DECIMAL(15,2) | Số tiền mục tiêu |
| current_amount | DECIMAL(15,2) | Đã tích lũy |
| deadline | date | |
| status | enum | active / achieved |
| deleted_at | datetime | Soft delete (null) |

**templates** (Mẫu giao dịch nhanh — Quick Add)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | PK | |
| user_id | FK | |
| name | string | Tên mẫu (VD: "Cà phê 35k") |
| amount | DECIMAL(15,2) | Tiền mặc định |
| category_id | FK | Danh mục mặc định |
| note | string | Ghi chú mặc định |
| sort_order | int | Thứ tự hiển thị |

**recurring_transactions** (Giao dịch định kỳ)
| Cột | Kiểu | Ghi chú |
|---|---|---|
| id | PK | |
| user_id | FK | |
| wallet_id | FK | Ví thực hiện (bắt buộc) |
| category_id | FK | Danh mục (tùy chọn; null nếu là chuyển khoản định kỳ) |
| type | enum | 'income' / 'expense' / 'transfer' — khớp logic bảng `transactions` |
| amount | DECIMAL(15,2) | |
| frequency | enum | daily/weekly/monthly/yearly |
| next_run_date | date | |
| is_active | bool | |
| deleted_at | datetime | Soft delete (null) |

### 7.2. Quan hệ (Relationships)
```
users 1---N categories
users 1---N wallets
users 1---N transactions
users 1---N budgets
users 1---N goals
users 1---N templates
users 1---N recurring_transactions

wallets 1---N transactions  (wallet_id)
wallets 1---N transactions  (to_wallet_id)
categories 1---N transactions
categories 1---N budgets
categories 1---N templates
```

### 7.3. Ghi chú thiết kế nâng cao
- **Đa tiền tệ trong giao dịch chuyển khoản:** Khi chuyển từ ví VND → ví USD, `amount` = tiền gốc (VND), `amount_in` = tiền nhận (USD), `exchange_rate` = tỷ giá. Hai ví được cập nhật theo đơn vị riêng của chúng.
- **Phí chuyển khoản (fee):** Lưu thêm cột `fee` (DECIMAL) trên giao dịch chuyển khoản; tự sinh giao dịch `expense` "Phí dịch vụ" và trừ vào ví nguồn (theo BR-04).
- **Tổng tài sản ròng (Net Worth):** quy đổi tất cả ví `asset` về `users.currency` theo **tỷ giá tham chiếu** (BR-15), trừ tổng dư nợ các ví `liability` (thẻ tín dụng).

---

## 8. QUY TẮC NGHIỆP VỤ (BUSINESS RULES)

| ID | Quy tắc |
|---|---|---|
| BR-01 | Số tiền giao dịch phải > 0. |
| BR-02 | Giao dịch chỉ thuộc 1 trong 3 loại: Thu, Chi, Chuyển khoản. |
| BR-03 | Tạo/sửa/xóa giao dịch phải cập nhật chính xác số dư ví liên quan. |
| BR-04 | Chuyển khoản không làm thay đổi tổng tài sản (cùng tiền); chuyển khác tiền dùng tỷ giá đã lưu. Nếu có **phí chuyển khoản**, phí được tách thành giao dịch `expense` riêng (danh mục "Phí dịch vụ") và trừ vào ví nguồn. |
| BR-05 | Người dùng chỉ xem/sửa/xóa dữ liệu của chính mình. |
| BR-06 | Cảnh báo ngân sách khi sử dụng ≥ 80% và ≥ 100%. |
| BR-07 | **Xóa Danh mục** đang được dùng: gán các giao dịch cũ về danh mục mặc định "Khác" (Khác chi / Khác thu), không chặn xóa, không làm mất lịch sử. |
| BR-08 | Danh mục hệ thống mặc định không thể xóa (chỉ trong trường hợp gán "Khác", bản thân "Khác" không xóa). |
| BR-09 | Chống ghi trùng giao dịch giống hệt trong cùng một thời điểm (tùy chọn bật/tắt). |
| BR-10 | **Xóa Ví (Wallet)** đang có giao dịch: không xóa vật lý, chuyển sang trạng thái `is_archived = true` để bảo toàn lịch sử & báo cáo. Chỉ xóa vĩnh viễn khi không còn giao dịch. |
| BR-11 | **Soft Delete:** mọi xóa là đánh dấu `deleted_at`, người dùng có thể khôi phục trong vòng 30 ngày. |
| BR-12 | **Thẻ tín dụng:** chi tiêu làm tăng dư nợ, trả nợ làm giảm dư nợ; dư nợ không được vượt quá `credit_limit`. |
| BR-13 | **Tổng tài sản ròng (Net Worth)** = Tổng ví `asset` − Tổng dư nợ ví `liability`, mọi trường hợp phải quy đổi về `users.currency`. |
| BR-14 | Tỷ giá chuyển khoản khác tiền phải được người dùng xác nhận trước khi lưu. |
| BR-15 | **Tỷ giá tham chiếu (Reference Rate):** Người dùng nhập/sửa "Tỷ giá tham chiếu" trong Settings cho từng ngoại tệ. Hệ thống **chỉ dùng tỷ giá này** để quy đổi Net Worth/báo cáo trên Dashboard, tránh tự động biến động gây khó hiểu khi tỷ giá thị trường đổi mà không có giao dịch phát sinh. |

---

## 9. YÊU CẦU PHI CHỨC NĂNG

| Loại | Yêu cầu |
|---|---|
| **Bảo mật** | Mã hóa mật khẩu (bcrypt), xác thực JWT, HTTPS, phân quyền dựa trên user_id. |
| **Hiệu năng** | Dashboard tải < 2s, thao tác ghi giao dịch phản hồi < 1s. |
| **Khả dụng** | Giao diện Responsive (mobile + desktop), thao tác tối đa 3 click để hoàn tất giao dịch. |
| **Tin cậy** | Dữ liệu được backup định kỳ, tránh mất dữ liệu giao dịch. |
| **Khả năng mở rộng** | Kiến trúc module, sẵn sàng thêm tính năng (đồng bộ ngân hàng, nhiều người dùng). |
| **Tương thích** | Hoạt động tốt trên Chrome, Edge, Firefox, Safari; mobile responsive. |

---

## 10. PHÂN TÍCH NÂNG CAO

### 10.1. Tổng quan & Dashboard
- Số dư tổng, thu/chi tháng hiện tại, chênh lệch.
- Biểu đồ tròn: phân bổ chi tiêu theo danh mục.

### 10.2. Báo cáo thống kê (Reports)
- **Theo tháng/năm:** tổng thu, tổng chi, tỷ lệ tiết kiệm.
- **Theo danh mục:** danh mục chi nhiều nhất, ít nhất.
- **Theo ví:** phân bổ dòng tiền giữa các ví.

### 10.3. Biểu đồ xu hướng (Trends)
- Biểu đồ cột / đường: thu & chi theo tuần/tháng/quý/năm.
- So sánh cùng kỳ năm trước.

### 10.4. Dự báo chi tiêu (Forecast)
- Dựa trên dữ liệu các tháng trước, dự báo chi tiêu tháng hiện tại / sắp tới.
- Cảnh báo nếu dự báo vượt ngân sách.

### 10.5. Chỉ số tài chính (KPI)
- **Tỷ lệ tiết kiệm** = (Thu - Chi) / Thu.
- **Chi tiêu bình quân/ngày.**
- **Danh mục chiếm tỷ trọng lớn nhất.**
- **Tốc độ tăng/giảm chi tiêu theo thời gian.**

### 10.6. So sánh & lọc
- So sánh 2 khoảng thời gian bất kỳ.
- Lọc báo cáo theo danh mục, ví, loại giao dịch.

---

## 11. KẾ HOẠCH TRIỂN KHAI MVP

### Giai đoạn 1 - Cốt lõi (Tuần 1-2)
Ưu tiên các tính năng giảm ma sát & cho thấy giá trị nhanh nhất:
- Đăng ký/đăng nhập
- Quản lý danh mục
- Ghi nhận giao dịch thu/chi
- Quản lý ví + chuyển khoản
- **Ngân sách (Budget) + cảnh báo** — song hành trực tiếp với việc ghi chi tiêu
- **Template giao dịch + Quick Parser** — giảm ma sát nhập liệu (trước đây để Phase 2)
- **Dashboard với Pie chart chi tiêu theo tháng** — người dùng thấy ngay giá trị việc nhập liệu

### Giai đoạn 2 - Nâng cao (Tuần 3-4)
- Mục tiêu tiết kiệm
- Giao dịch định kỳ
- Quản lý đa tiền tệ & tỷ giá
- Thẻ tín dụng (dư nợ + hạn mức)
- Tổng tài sản ròng (Net Worth)

### Giai đoạn 3 - Phân tích (Tuần 5-6)
- Báo cáo thống kê & biểu đồ nâng cao
- Xu hướng & dự báo
- So sánh thời kỳ
- Xuất dữ liệu CSV/Excel
- Soft Delete & khôi phục dữ liệu

### Công nghệ đề xuất (tham khảo)
- **Frontend:** React/Next.js (hoặc Vue)
- **Backend:** Node.js (Express/NestJS) hoặc Python (FastAPI/Django)
- **Database:** PostgreSQL (hoặc SQLite cho MVP)
- **Auth:** JWT + bcrypt

---

## PHỤ LỤC: SƠ ĐỒ MÀN HÌNH CHÍNH

| Màn hình | Mô tả |
|---|---|
| Login/Register | Đăng nhập, đăng ký |
| Dashboard | Tổng quan thu/chi, Net Worth, số dư, Pie chart |
| Transactions | Danh sách + tìm kiếm/lọc giao dịch |
| Add Transaction | Form nhập thu/chi/chuyển khoản (Quick Parser) |
| Templates | Quản lý mẫu giao dịch nhập nhanh |
| Wallets | Quản lý các ví & số dư (gồm thẻ tín dụng, đa tiền tệ) |
| Categories | Quản lý danh mục thu/chi |
| Budgets | Đặt & theo dõi ngân sách |
| Goals | Mục tiêu tiết kiệm |
| Reports | Báo cáo, biểu đồ, dự báo |
| Settings | Hồ sơ, cài đặt tiền tệ & tỷ giá tham chiếu, xuất dữ liệu |
| Trash/Recover | Khôi phục dữ liệu đã xóa (Soft Delete) |

---

*Tài liệu này là phiên bản 1.1, sẵn sàng được bổ sung, điều chỉnh theo yêu cầu thêm của nhóm phát triển và người dùng.*
