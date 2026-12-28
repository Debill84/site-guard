// Khai kiểu cho `@suga/site-guard/loc-spam-form` — site TypeScript nạp thẳng được.

/** Mã lý do, đúng thứ tự bộ lọc xét. */
export type MaLyDoSpam =
  | 'link-trong-ten'
  | 'link-trong-ghi-chu'
  | 'link-trong-dich-vu'
  | 'link-trong-chi-nhanh'
  | 'ten-khong-co-chu-cai'
  | 'dich-vu-vo-dau';

export interface DonForm {
  hoTen?: string | null;
  dichVu?: string | null;
  ghiChu?: string | null;
  chiNhanh?: string | null;
}

export interface TuyChonLocSpam {
  /** Mã lý do site muốn tắt (vd site B2B khách hay dán link web công ty: `['link-trong-ghi-chu']`). */
  boQua?: MaLyDoSpam[];
}

/** Trả MÃ lý do nếu đơn là rác, `null` nếu qua. Không bao giờ ném lỗi. */
export function phatHienSpam(t?: DonForm | null, tuyChon?: TuyChonLocSpam): MaLyDoSpam | null;

/** Thay mọi link trong chữ khách bằng `NHAN_LINK_AN` — dùng trước khi đưa vào tin báo team. */
export function anLink(s: unknown): string;

/** Tạo regex link MỚI (đừng dùng chung đối tượng có cờ `g`). */
export function taoRegexLink(co?: string): RegExp;

/** Dòng nhật ký chỉ có tên cửa + lý do, không có dữ liệu khách. */
export function dongNhatKyChanSpam(cua: string, lyDo: string, xuLy?: string): string;

export const NHAN_LINK_AN: '[đã ẩn link]';
export const MA_LY_DO: readonly MaLyDoSpam[];
