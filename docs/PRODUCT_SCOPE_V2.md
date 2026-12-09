# TrustBridge Pilot v2 — Product scope theo BUS1125T2 (2).docx

## Tài liệu làm cơ sở

- **Mục I và II:** nền tảng two-sided, AI Multi-Agent, bảo mật 3 lớp, Smart Escrow theo KPI.
- **Mục III:** phân khúc Startup Pre-seed/Seed, Angel / Micro VC / CVC; phí thẩm định 5–10 USD và tỷ lệ 5%; cập nhật tối đa 10 lần/tháng.
- **Mục IV:** bảo trì, vận hành sàn, xử lý hỗ trợ, audit KPI.
- **Mục VI (Bảng 6.1):** phí hồ sơ cơ sở **200.000 VNĐ/năm**; phí hoa hồng **5% khi giải ngân thực tế**. Pilot chỉ ghi nghiệp vụ mô phỏng; chưa cung cấp hệ thống thu phí/thuế hóa đơn.
- **Mục VII:** rủi ro pháp lý, dữ liệu, công nghệ, niềm tin. Hướng pilot: kết nối thông tin, giao dịch góp vốn diễn ra ngoài sàn; tiền và eKYC thật chỉ khi đáp ứng điều kiện pháp lý.
- **Mục IX:** MVP → thử nghiệm có kiểm soát → pilot → mở rộng, không triển khai tài chính thật ở giai đoạn chưa được cấp phép.

## Đã có nghiệp vụ có giá trị sử dụng thực tế trong pilot local

- Người dùng đăng ký, đăng nhập, đổi mật khẩu và lưu dữ liệu trong PostgreSQL.
- Startup tạo/sửa hồ sơ, AI review phiên bản, nhận request, duyệt hoặc từ chối, quota 10 cập nhật/tháng.
- Investor được đánh dấu xác minh pilot có thể khám phá Blind Profile, lọc, lưu hồ sơ, khai báo holding, xem yêu cầu đã gửi.
- Conflict Shield kiểm tra tag ngành từ thông tin khai báo, tạo cảnh báo cần Startup chấp thuận rủi ro.
- Ghi nhận hợp đồng giả lập theo milestone, bằng chứng, phê duyệt, phí 5%, ledger và audit.
- Thông báo, ticket hỗ trợ, admin statistics, quản lý xác minh nội bộ.

## Những tính năng chưa được gọi là “đã triển khai thực tế”

- Dịch vụ ngân hàng/escrow và eKYC được cấp phép; chữ ký điện tử hợp pháp và e-NDA; Open Banking; SPV/Cap Table pháp lý.
- LLM thực và thẩm định tài chính chứng từ, xác thực số liệu AI; hiệu chuẩn trust score; kiểm tra gian lận thực.
- Upload hồ sơ/tài liệu bảo mật có quét malware + private object storage.
- Kiểm soát production đầy đủ: MFA, email verification, rate limit phân tán, backup/DR, observability, pentest, quy trình xử lý dữ liệu cá nhân, chứng nhận tuân thủ.

**Không sử dụng số liệu dự phóng 80/330/400 startup hay doanh thu 238/2.932/10.048 triệu VND trong báo cáo làm dữ liệu vận hành đạt được của platform.** Những con số đó thuộc kịch bản kế hoạch 3 năm.
