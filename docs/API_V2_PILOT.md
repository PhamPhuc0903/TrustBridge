# TrustBridge Pilot v2 — API inventory

Tổng **50** endpoints, tất cả chạy dưới `/api/v1`. Swagger: `http://localhost:8000/docs`. Trừ health, ready, đăng ký/đăng nhập và tài khoản mẫu local, các route cần `Authorization: Bearer <JWT>`.

| Verb | Path | Source |
|---|---|---|
| `POST` | `/api/v1/auth/login` | `auth.ts` |
| `GET` | `/api/v1/me` | `auth.ts` |
| `GET` | `/api/v1/ready` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/health` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/demo/accounts` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/pitches/feed` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/startups/me/pitches` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/pitches` | `trustbridge.controller.ts` |
| `PATCH` | `/api/v1/pitches/:id` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/pitches/:id/demo-pay` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/pitches/:id/submit` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/pitches/:id/progress-updates` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/pitches/:id/progress-updates` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/pitches/:id/details` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/pitches/:id/access-requests` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/startups/me/access-requests` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/access-requests/:id/decision` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/deals` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/deals` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/deals/:id` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/milestones/:id/evidence` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/milestones/:id/approve-and-release` | `trustbridge.controller.ts` |
| `GET` | `/api/v1/admin/audit` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/demo/reset` | `trustbridge.controller.ts` |
| `POST` | `/api/v1/auth/register` | `pilot.controller.ts` |
| `PATCH` | `/api/v1/me/profile` | `pilot.controller.ts` |
| `POST` | `/api/v1/me/change-password` | `pilot.controller.ts` |
| `POST` | `/api/v1/investors/me/holdings` | `pilot.controller.ts` |
| `GET` | `/api/v1/investors/me/saved` | `pilot.controller.ts` |
| `POST` | `/api/v1/pitches/:id/save` | `pilot.controller.ts` |
| `DELETE` | `/api/v1/pitches/:id/save` | `pilot.controller.ts` |
| `GET` | `/api/v1/notifications` | `pilot.controller.ts` |
| `GET` | `/api/v1/notifications/unread` | `pilot.controller.ts` |
| `PATCH` | `/api/v1/notifications/read-all` | `pilot.controller.ts` |
| `PATCH` | `/api/v1/notifications/:id/read` | `pilot.controller.ts` |
| `POST` | `/api/v1/support/tickets` | `pilot.controller.ts` |
| `GET` | `/api/v1/support/tickets` | `pilot.controller.ts` |
| `GET` | `/api/v1/support/tickets/:id` | `pilot.controller.ts` |
| `PATCH` | `/api/v1/support/tickets/:id` | `pilot.controller.ts` |
| `GET` | `/api/v1/investors/me/access-requests` | `pilot.controller.ts` |
| `POST` | `/api/v1/access-requests/:id/withdraw` | `pilot.controller.ts` |
| `POST` | `/api/v1/access-requests/:id/revoke-grant` | `pilot.controller.ts` |
| `GET` | `/api/v1/pitches/:id/ai-reviews` | `pilot.controller.ts` |
| `POST` | `/api/v1/pitches/:id/nda/accept` | `pilot.controller.ts` |
| `GET` | `/api/v1/pitches/:id/nda` | `pilot.controller.ts` |
| `GET` | `/api/v1/deals/:id/ledger` | `pilot.controller.ts` |
| `GET` | `/api/v1/dashboard/summary` | `pilot.controller.ts` |
| `GET` | `/api/v1/admin/stats` | `pilot.controller.ts` |
| `GET` | `/api/v1/admin/users` | `pilot.controller.ts` |
| `PATCH` | `/api/v1/admin/investors/:id/verification` | `pilot.controller.ts` |

## Giới hạn và nguyên tắc an toàn

- **Blind Profile**: chỉ whitelist trường công khai; không gửi brand, founder, tài liệu chiến lược trong API feed.
- **Authentication**: mật khẩu hash bcrypt; thay mật khẩu thu hồi token bằng `authVersion`; admin có thể đánh dấu *pilot verified*, không phải eKYC thật.
- **Data ownership**: chỉ startup chủ pitch sửa và duyệt; investor chưa được duyệt không đọc được tài liệu bí mật.
- **AI**: mock mặc định hoặc adapter HTTP có validation phản hồi. Điểm AI không phải bảo đảm lợi nhuận hoặc thẩm định được cấp phép.
- **Escrow**: 100% giả lập, không nhận/giữ/chuyển tiền. Payout lưu ledger cân bằng, ngăn ghi trùng bằng transaction + unique constraint.
- **NDA**: xác nhận bảo mật thử nghiệm, **không phải chữ ký điện tử có giá trị pháp lý**.
- **Sift fee**: 200.000 VND *mô phỏng*, đồng bộ giả định tài chính Bảng 6.1.
- **Phí KPI**: 5% *mô phỏng* theo vốn giải ngân (đơn vị USD đang dùng trong các deal mẫu).
- **Demo reset**: chỉ localhost + admin, xoá cả dữ liệu tài khoản tạo thêm. Sao lưu nếu cần giữ dữ liệu pilot.
- **Pilot only**: chưa có eKYC đối tác, xử lý ngân hàng, thanh toán thực, lưu trữ Pitch Deck an toàn, e-signature pháp lý, MFA, email verification, thủ tục cấp phép.
