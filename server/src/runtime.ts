import { timingSafeEqual } from 'crypto';
export function cloudMode() { return process.env.APP_MODE === 'cloud' || process.env.NODE_ENV === 'production' || process.env.RENDER === 'true' || process.env.VERCEL === '1'; }
export function registrationOpen() { return !cloudMode() || Boolean(process.env.REGISTRATION_CODE && process.env.REGISTRATION_CODE.length >= 12); }
export function validInvite(code?: string) {
  if (!cloudMode()) return true;
  const expected = process.env.REGISTRATION_CODE || '';
  if (expected.length < 12 || !code) return false;
  const a=Buffer.from(code), b=Buffer.from(expected);
  return a.length===b.length && timingSafeEqual(a,b);
}
export const NDA_VERSION='PILOT-1';
export const NDA_TEXT='Tôi đồng ý chỉ sử dụng hồ sơ để đánh giá cơ hội đầu tư, không sao chép, phát tán hoặc sử dụng bí mật kinh doanh ngoài mục đích được cấp quyền. Tôi hiểu đây là xác nhận điều khoản thử nghiệm, không phải chữ ký điện tử được chứng thực.';
