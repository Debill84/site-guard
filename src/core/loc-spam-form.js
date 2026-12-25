// BỘ LỌC SPAM THEO NỘI DUNG cho form công khai (liên hệ / đặt hẹn) — lớp thứ ba, sau ô bẫy
// (`honeypot()`) và giới hạn tần suất.
//
// 🏠 ĐÂY LÀ BẢN CHUẨN CỦA NHÀ (26/12/2026). Bóc nguyên vẹn từ bản đang chạy thật ở một site đặt hẹn
//    (29/11/2026) — hành vi GIỮ Y HỆT từng mã lý do, từng biểu thức. ĐỪNG CHÉP TAY sang repo khác:
//    nạp `@suga/site-guard/loc-spam-form`.
//
// ── Vì sao ô bẫy chưa đủ ──
// Ô bẫy chỉ bắt bot điền HẾT mọi ô. Bot rải quảng cáo chỉ điền ô nhìn thấy ⇒ lọt. Mở thêm một đường
// gửi không cần JS cho người (form `action=` thẳng) là mở luôn cho bot không chạy JS. Lọt rồi thì đơn
// rác vào CSDL + bắn tin nhắn cả team, kèm link lừa đảo. Đo chân dung đơn rác thật (tên toàn số, dịch
// vụ vỡ dấu `Ph?c Hinh Rang`, ghi chú quảng cáo kèm link) → chọn đúng những tín hiệu mà **khách thật
// gần như không bao giờ có**.
//
// ── Cố ý KHÔNG chặn theo ──
//   ✗ "số điện thoại không phải VN"  — khách quốc tế gửi `+81…`, `0043…`, `+44 …`.
//   ✗ "ghi chú tiếng nước ngoài"     — khách Nhật/Anh ghi chú bằng tiếng mình.
//   ✗ danh sách nhãn dịch vụ        — nhãn đổi theo ngôn ngữ + CMS, không có danh sách đủ tin cậy
//     ⇒ chỉ bắt dấu vết VỠ DẤU (`chữ?chữ`), không đối chiếu nhãn.
//
// ── Site tự quyết làm gì khi bắt được ──
// Gói chỉ TRẢ MÃ LÝ DO, không tự chặn request. Hai cách dùng đã có thật:
//   • giả vờ thành công (y như đơn ok) để bot không đổi chiêu, KHÔNG lưu/gửi đi đâu;
//   • vẫn LƯU nhưng đánh dấu đã đọc + KHÔNG báo — chấm nhầm khách thật vẫn tìm lại được.
// Site B2B mà khách hay dán link web công ty thì bỏ qua tín hiệu link-trong-ghi-chú qua `boQua`.
// Nhật ký chỉ ghi LÝ DO — tuyệt đối không in tên/SĐT/email (dữ liệu cá nhân).
//
// Tệp THUẦN, 0 phụ thuộc, không bao giờ ném lỗi với đầu vào lạ (null/số/object).

'use strict';

/**
 * Một "đường link" trong chữ khách gõ: có giao thức, `www.`, hoặc tên miền rút gọn/quảng cáo quen
 * thuộc. Không bắt tên miền trần (`congty.vn`) để khỏi chặn nhầm khách gõ tên website.
 * `g` + `lastIndex`: LUÔN tạo regex mới qua hàm, đừng dùng chung một đối tượng có cờ `g`.
 */
const MAU_LINK = String.raw`(?:\b[a-z][a-z0-9+.-]{1,9}:\/\/|(?:^|[^\p{L}\p{N}])www\.|\b(?:t\.me|telegra\.ph|bit\.ly|tinyurl\.com|cutt\.ly|is\.gd|goo\.gl|wa\.me|rb\.gy|shorturl\.at)\b)\S*`;
const taoRegexLink = (co = 'iu') => new RegExp(MAU_LINK, co);

const coLink = (s) => taoRegexLink('iu').test(String(s ?? ''));

/** Tên không có MỘT chữ cái nào (chỉ số/ký hiệu) — `\p{L}` để không chặn tên Việt/Nhật/Hàn/Á Rập… */
const khongCoChuCai = (s) => !/\p{L}/u.test(String(s ?? ''));

/** Dịch vụ vỡ mã hoá: dấu `?` dính liền sau một chữ cái (`Ph?c Hinh Rang`, `Rang Gi?`). */
const voDau = (s) => /\p{L}\?/u.test(String(s ?? ''));

/** Mọi mã lý do, đúng THỨ TỰ xét. */
const MA_LY_DO = Object.freeze([
  'link-trong-ten',
  'link-trong-ghi-chu',
  'link-trong-dich-vu',
  'link-trong-chi-nhanh',
  'ten-khong-co-chu-cai',
  'dich-vu-vo-dau',
]);

/**
 * @param {{hoTen?:string, dichVu?:string, ghiChu?:string, chiNhanh?:string}} t
 * @param {{boQua?: string[]}} [tuyChon] mã lý do site muốn tắt (vd site B2B: `['link-trong-ghi-chu']`).
 * @returns {string|null} MÃ lý do (để ghi nhật ký) hoặc `null` nếu đơn qua được.
 */
function phatHienSpam(t = {}, tuyChon = {}) {
  const tt = t && typeof t === 'object' ? t : {};
  const boQua = new Set((tuyChon && Array.isArray(tuyChon.boQua)) ? tuyChon.boQua : []);
  const xet = (ma, dk) => !boQua.has(ma) && dk();
  if (xet('link-trong-ten', () => coLink(tt.hoTen))) return 'link-trong-ten';
  if (xet('link-trong-ghi-chu', () => coLink(tt.ghiChu))) return 'link-trong-ghi-chu';
  if (xet('link-trong-dich-vu', () => coLink(tt.dichVu))) return 'link-trong-dich-vu';
  if (xet('link-trong-chi-nhanh', () => coLink(tt.chiNhanh))) return 'link-trong-chi-nhanh';
  if (xet('ten-khong-co-chu-cai', () => tt.hoTen && khongCoChuCai(tt.hoTen))) return 'ten-khong-co-chu-cai';
  if (xet('dich-vu-vo-dau', () => voDau(tt.dichVu))) return 'dich-vu-vo-dau';
  return null;
}

/**
 * Dòng nhật ký cho người vận hành: chỉ LÝ DO + tên cửa, không một chữ nào của khách.
 * `xuLy` = câu tả site đã làm gì với đơn (mặc định giữ nguyên câu của bản gốc).
 */
const dongNhatKyChanSpam = (cua, lyDo, xuLy = 'đã giả vờ nhận, không chuyển ops/Telegram') =>
  `   🛡️ chặn đơn spam ở ${cua} (${lyDo}) — ${xuLy}`;

/**
 * Vô hiệu link trong chữ khách gõ trước khi đưa vào tin nhắn/email báo team (lớp phòng thủ thứ hai):
 * lỡ có đơn lọt qua thì team cũng không bấm nhầm. Thay cả link bằng nhãn cố định.
 */
const NHAN_LINK_AN = '[đã ẩn link]';
const anLink = (s) => String(s ?? '').replace(taoRegexLink('giu'), (m) => {
  // regex có thể nuốt 1 ký tự đứng trước `www.` — trả lại ký tự đó, đừng ăn mất chữ của khách.
  const dau = /^[^\p{L}\p{N}]/u.test(m) && /^[^\p{L}\p{N}]www\./iu.test(m) ? m[0] : '';
  return `${dau}${NHAN_LINK_AN}`;
});

module.exports = {
  phatHienSpam,
  anLink,
  taoRegexLink,
  dongNhatKyChanSpam,
  NHAN_LINK_AN,
  MA_LY_DO,
};
