# TrustBridge v3 — Windows & Cloud Pilot

**Bắt đầu tại đây:** [Hướng dẫn deploy Vercel/Render/Neon](docs/DEPLOY_V3.md) · [Kịch bản demo](docs/DEMO_V3.md) · [Kết quả kiểm tra v3](docs/VERIFICATION_V3.md).

Bản v3 giữ 50 API của v2, thêm landing page, NDA trước khi mở hồ sơ, KPI tùy chỉnh, xem ledger, chế độ rules, cloud invite và cấu hình triển khai. Local dùng Docker; cloud dùng mật khẩu riêng, không có reset. Phần dưới là hướng dẫn v2 được giữ để tra cứu kiến trúc và API; ưu tiên tài liệu v3 nếu khác nhau.

---

# TrustBridge Pilot v2 — Full-stack local Windows

**Đồ án BUS1125 · Cổng kết nối Startup và Investor**. Bộ source phát triển từ `TrustBridge-main.zip` người dùng cung cấp, không thay stack ban đầu.

**50 endpoints /api/v1**, React + TypeScript + Vite, NestJS + TypeScript, PostgreSQL 16 + Prisma, Swagger. Có dữ liệu mẫu giúp trình chiếu nhưng người dùng cũng có thể tự đăng ký và lưu dữ liệu thật trong PostgreSQL. **Đây là PILOT thông tin**, không phải sàn giao dịch tài chính được cấp phép.

## 1. Chạy trên Windows

Yêu cầu: Windows 10/11, Node.js **20+**, Docker Desktop (bật Engine), mạng Internet cho lần đầu cài npm.

1. Giải nén ZIP vào thư mục không dấu/không quá sâu, ví dụ `D:\TrustBridge`.
2. Mở Docker Desktop, chờ trạng thái Engine Running.
3. Trong thư mục gốc nhấp đúp `start_windows.bat` (hoặc Terminal PowerShell chạy `./start_windows.bat`). **Giữ terminal mở**.
4. Đợi script hoàn tất cài npm → generate Prisma → db push → seed → build → test → chạy cả web/API.
5. Mở **http://localhost:5173** (React) và **http://localhost:8000/docs** (Swagger).

Backend API: `http://localhost:8000/api/v1/health`. PostgreSQL container map cổng `55432` trên máy Windows, hạn chế đụng Postgres cục bộ.

Nếu muốn chạy lệnh thủ công (PowerShell tại thư mục gốc):

```powershell
Copy-Item server/.env.example server/.env
# Thay JWT_SECRET trong server/.env bằng chuỗi ngẫu nhiên dài hơn 32 ký tự nếu lưu dữ liệu pilot thật
docker compose up -d --wait
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run build
npm run test
npm run dev
```

### Tài khoản trình chiếu được seed

Mật khẩu chung **`Demo123!`**, các email mẫu: `admin@demo.test`, `hai@demo.test`, `quan@demo.test`, `tea@demo.test`, `speak@demo.test`, `new@demo.test`. Chỉ dùng cho localhost. Để dùng với người dùng tự tạo, đăng ký tại `/register` và đổi mật khẩu; tuyệt đối không triển khai tài khoản demo có mật khẩu mặc định lên Internet.

## 2. Luồng nghiệp vụ end-to-end

1. **Đăng ký:** Startup tự tạo tài khoản; Investor tự đăng ký nhưng sẽ không thấy feed trước khi admin đánh dấu xác minh pilot. Xác thực này **không phải eKYC thật**.
2. **Startup:** tạo hồ sơ, sửa hồ sơ, ghi nhận phí 200.000 VNĐ mô phỏng, gửi AI review, theo dõi lịch sử review và đăng tối đa 10 cập nhật/tháng.
3. **Investor:** tìm hồ sơ ẩn danh, lọc ngành, lưu dự án, kê khai danh mục sở hữu, gửi Request Access.
4. **Conflict Shield:** hệ thống so khớp nhóm ngành trong danh mục khai báo, cảnh báo đỏ nếu trùng ngành; Startup phê duyệt hoặc từ chối. Xác nhận rủi ro bắt buộc khi có RED_ALERT.
5. **Thông tin chi tiết:** chỉ Startup chủ hồ sơ, admin và Investor được cấp quyền mới thấy thông tin riêng; có ghi nhật ký xem và có thể xác nhận nguyên tắc e-NDA pilot (không phải chữ ký có giá trị pháp lý).
6. **Deal:** Investor được cấp quyền tạo hợp đồng KPI với tỷ lệ cộng đủ 100%; startup nộp bằng chứng; Investor phê duyệt mỗi milestone. **Tiền hoàn toàn mô phỏng**; ledger hạch toán 5% phí và kiểm tra tổng bút toán bằng 0.
7. **Vận hành:** thông báo, trung tâm hỗ trợ, sửa hồ sơ cá nhân/mật khẩu, admin quản lý tài khoản, xem số liệu và audit log.

## 3. Các module

| Nhóm | Màn hình React | API liên quan |
|---|---|---|
| Auth / hồ sơ | `/login`, `/register`, `/app/account` | auth, me, profile, change-password |
| Startup | `/app/pitch` | pitches CRUD, progress, AI reviews |
| Investor | `/app/discover`, `/app/saved`, `/app/access` | blind feed, save, request, withdraw, holdings |
| NDA pilot | Modal hồ sơ được cấp quyền | NDA acknowledgement, NDA status |
| Deals | `/app/deals` | deals, milestones, payout ledger |
| Thông báo | `/app/notifications` | notifications, unread, read |
| Hỗ trợ | `/app/support` | tickets, admin resolution |
| Admin | `/app/users`, `/app/audit` | users, verification, audit, dashboard |

**Danh sách 49 tuyến API:** xem [`docs/API_V2_PILOT.md`](docs/API_V2_PILOT.md).

## 4. Kiểm thử trên Windows

- `npm run build` — build React và NestJS. 
- `npm run test` — unit/offline contract và phân quyền, không thay đổi DB.
- `npm run test:api` — kịch bản nghiệp vụ cũ qua API thực.
- `npm run test:pilot` — kịch bản mới: đăng ký, xác minh, saved pitches, yêu cầu, hỗ trợ, thông báo, admin, sổ cái.
- `verify_windows.bat` — sau khi website đã chạy, gõ `TEST` để chạy API tests. **CẢNH BÁO:** các bài e2e reset dữ liệu demo trước/sau; không dùng với dữ liệu cần giữ.

Lưu ý: `npm run test:pilot` tự reset ở cuối, `test:api` reset đầu/cuối; cả hai chỉ được chạy trên cơ sở dữ liệu demo cục bộ.

## 5. Chính sách tiền, AI và quy định thực tế

- TrustBridge pilot **không nhận, giữ, môi giới hoặc chuyển tiền thật**. `SIMULATED_FUNDED`/`SIMULATED_PAID` chỉ là trạng thái trong PostgreSQL. Tài khoản ký quỹ và chuyển tiền thật cần hợp tác với tổ chức có thẩm quyền và hoàn tất rà soát pháp lý.
- AI mock trả điểm minh họa; `AI_MODE=http` cho phép thay bằng dịch vụ AI tùy biến có hợp đồng/kiểm soát riêng tư. Không phải thẩm định đầu tư chuyên nghiệp.
- Admin verification là xác minh nội bộ thủ công, **không phải eKYC/AML**. Trước khi dùng thực tế phải tích hợp đối tác phù hợp, chính sách bảo vệ dữ liệu, đồng ý và minh chứng kiểm tra.
- Xác nhận NDA pilot chỉ ghi nhận thời điểm đồng ý, **không phải hợp đồng ký điện tử có giá trị pháp lý**.
- Bản này chưa có upload Pitch Deck bảo mật, email verification/MFA, giữ tiền/thu phí thật, hạ tầng production và chứng nhận tuân thủ. Không triển khai công khai nếu chưa bổ sung.

## 6. Cấu trúc và tài liệu

- `client/` — SPA React; `server/src/` — NestJS controllers/services; `server/prisma/` — schema và seed.
- `docs/API_V2_PILOT.md` — inventory đầy đủ API, quyền và giới hạn.
- `docs/VERIFICATION_V2.md` — kiểm tra đã thực thi và chưa thể thực thi.
- `docs/PRODUCT_SCOPE_V2.md` — phân tích liên kết báo cáo BUS1125 và tính năng.

**Báo cáo nguồn:** `BUS1125T2 (2).docx`; các chỉ tiêu tài chính của báo cáo là dự báo trong môn học, không được hiển thị như kết quả đạt được của ứng dụng.
