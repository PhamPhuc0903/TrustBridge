# Báo cáo xác minh TrustBridge Pilot v2

## Kiểm tra đã thực thi trong môi trường tạo bản giao

- Cú pháp TS/TSX: 28 file mới/hiện có trong `server/src`, `client/src`, **0 lỗi syntax** bằng TypeScript `transpileModule`.
- `node scripts/source-check.cjs`: PASS — kiểm tra source và 83 import tương đối, không thay thế typecheck đầy đủ.
- `node scripts/offline-business-tests.cjs`: PASS 6/6 — allowlist blind profile, phân quyền, RED_ALERT acknowledgment, chống payout trùng, thu hồi grant khi sửa, không rò rỉ AI summary.
- `node server/tests/contract-check.cjs`: PASS static contract cũ.
- Kiểm kê controller: **50 routes**; không trùng cặp method + path.
- ZIP: test CRC sau khi đóng gói.

## Chưa thể xác minh ở môi trường tạo bản giao

- `npm install`/`npm ci`: không thể hoàn tất vì thiếu cached tarballs và kết nối npm registry bị treo; chỉ kiểm tra cú pháp chứ **chưa thực hiện typecheck/build đầy đủ**.
- Docker: không có Docker Engine nên chưa chạy PostgreSQL và Prisma migrations. **Chưa có kết quả e2e database thật**.
- `npm run test:pilot` và `npm run test:api`: đã viết để Windows chạy sau khi dependencies + PostgreSQL hoạt động, **chưa chạy tại đây**.
- Chưa có bằng chứng chạy trình duyệt end-to-end, kiểm thử đa trình duyệt hay pentest.

## Điều kiện chấp nhận trước buổi trình bày

1. Start Windows thành công, `http://localhost:5173` và Swagger hiển thị đúng.
2. `npm run build` hoàn tất, `npm run test` PASS.
3. Dữ liệu mới tạo tồn tại sau refresh.
4. Đăng nhập Startup không thấy dữ liệu riêng của Startup khác; Investor chưa xác minh bị chặn feed.
5. `verify_windows.bat` PASS; kiểm tra cột mốc KPI 5% phí, payout ledger cân bằng.
6. Kiểm tra các trang `/app/account`, `/app/notifications`, `/app/support`, `/app/saved`, `/app/users` theo đúng vai trò.
7. Trình bày rõ AI, eKYC, NDA, Escrow là pilot adapters, không có giao dịch thật.

## Ưu tiên nếu gặp lỗi build

- Chạy `npm run db:generate` trước khi build backend; Prisma Client phải được sinh từ schema mới.
- Chạy `npm run db:push` và `npm run db:seed` trên database pilot. Nếu thay schema từ v1.1 có dữ liệu cần giữ, backup trước khi push.
- Chạy `npm run build -w server` và `npm run build -w client` để tách lỗi.
- Gửi log lỗi nguyên văn, sửa đúng vị trí thay vì xóa database hay đổi framework.
