// Bài kiểm cho `src/core/loc-spam-form.js` — BẢN CHUẨN lọc spam theo nội dung form của nhà.
//
// Hai chiều, y luật nhà: (1) đơn rác mang chân dung thật đã lọt phải bị chặn, ĐÚNG mã lý do;
// (2) khách thật (Việt/Anh/Nhật/Hàn, SĐT quốc tế, ghi chú tiếng nước ngoài) phải đi qua — chặn nhầm
// khách là mất tiền, nặng hơn để lọt một đơn rác.
//
// ⚠️ Kho này CÔNG KHAI: mọi tên/ghi chú dưới đây là mẫu TỰ ĐẶT theo chân dung, không phải dữ liệu
// khách thật. Đừng dán đơn thật vào đây.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const {
  phatHienSpam, anLink, taoRegexLink, dongNhatKyChanSpam, NHAN_LINK_AN, MA_LY_DO,
} = require('../src/core/loc-spam-form.js');

let so = 0;
const ok = (ten) => { so++; console.log('  ✓', ten); };
const kiem = (thuc, mong, ten) => {
  assert.strictEqual(thuc, mong, `❌ ${ten}: mong ${JSON.stringify(mong)}, ra ${JSON.stringify(thuc)}`);
  ok(ten);
};

// ── ① Đơn rác mang CHÂN DUNG THẬT (tên toàn số, dịch vụ vỡ dấu, ghi chú dò giá / quảng cáo kèm link) ──
const RAC = [
  ['quảng cáo kèm link telegra.ph', { hoTen: '289845', dichVu: 'Ph?c Hinh Rang',
    ghiChu: 'SEIZE THE OPPORTUNITY AND CAPTURE THE $150,000,000 JACKPOT https://telegra.ph/Win-a-jackpot-abc' }, 'link-trong-ghi-chu'],
  ['tên toàn số + ghi chú tiếng Latvia', { hoTen: '511476', dichVu: 'X-quang K? Thu?t S?', ghiChu: 'Sveiki, es gribēju zināt savu cenu.' }, 'ten-khong-co-chu-cai'],
  ['tên toàn số + ghi chú tiếng Catalan', { hoTen: '213117', dichVu: 'Rang Gi?', ghiChu: 'Hola, volia saber el seu preu.' }, 'ten-khong-co-chu-cai'],
];
for (const [ten, don, ma] of RAC) kiem(phatHienSpam(don), ma, `rác bị chặn — ${ten} → ${ma}`);

// ── ② Khách THẬT (mẫu tự đặt theo các kiểu khách đã gặp) — phải qua hết ─────────────────────────────
const THAT = [
  { hoTen: 'AKIKO TANAKA', dichVu: '一般歯科', ghiChu: 'ご予約をお願いします。来週の火曜日は空いていますか？' },
  { hoTen: 'John Carter', ghiChu: 'Hi, I would like a quote for a crown. Is it possible next week?' },
  { hoTen: 'Nguyễn Thị Lan', dichVu: 'Phục Hình Răng', ghiChu: 'Em muốn hỏi giá niềng răng ạ' },
  { hoTen: '田中 明子' },
  { hoTen: 'Park Ji-hoon', ghiChu: 'Tooth pain since yesterday... can you see me tomorrow?' },
  { hoTen: 'Trần Văn B2', ghiChu: 'Gọi lại giúp em, congty.vn có giảm giá không?' },
];
for (const don of THAT) kiem(phatHienSpam(don), null, `khách thật qua — ${don.hoTen}`);

// ── ③ Từng tín hiệu RIÊNG (mỗi dòng đục được đúng một nhánh) + ca KHÔNG được chặn ───────────────────
const CA = [
  [{ hoTen: 'An', ghiChu: 'xem http://x.vn' }, 'link-trong-ghi-chu'],
  [{ hoTen: 'An', ghiChu: 'xem HTTPS://X.VN' }, 'link-trong-ghi-chu'],
  [{ hoTen: 'An', ghiChu: 'vào www.spam.com đi' }, 'link-trong-ghi-chu'],
  [{ hoTen: 'An', ghiChu: 'chat t.me/abc' }, 'link-trong-ghi-chu'],
  [{ hoTen: 'An', ghiChu: 'bit.ly/3xyz' }, 'link-trong-ghi-chu'],
  [{ hoTen: 'http://a.com', ghiChu: '' }, 'link-trong-ten'],
  [{ hoTen: 'An', dichVu: 'https://a.com' }, 'link-trong-dich-vu'],
  [{ hoTen: 'An', chiNhanh: 'wa.me/123' }, 'link-trong-chi-nhanh'],
  [{ hoTen: '12345 !!' }, 'ten-khong-co-chu-cai'],
  [{ hoTen: 'An', dichVu: 'Rang Gi?' }, 'dich-vu-vo-dau'],
  [{ hoTen: 'An', dichVu: 'Nh?m Ch?n' }, 'dich-vu-vo-dau'],
  // KHÔNG được chặn:
  [{ hoTen: 'An', ghiChu: 'Em ở congty.vn xem rồi' }, null],
  [{ hoTen: 'An', ghiChu: 'Có đau không? Em sợ lắm' }, null],
  [{ hoTen: 'An', dichVu: 'Răng sứ ?' }, null],
  [{ hoTen: 'An', ghiChu: 'Răng sứ?', dichVu: 'Implant' }, null],
  [{ hoTen: 'An', ghiChu: 'giá 1.500.000 hay 2.000.000?' }, null],
  [{ hoTen: 'An 2', ghiChu: '' }, null],
  [{ hoTen: 'Ａｎ', ghiChu: '' }, null],
  [{ hoTen: '', ghiChu: '' }, null],
];
for (const [don, ma] of CA) kiem(phatHienSpam(don), ma, `${JSON.stringify(don)} → ${ma}`);

// Thứ tự xét: link trong tên đứng TRƯỚC tên-không-có-chữ (cả hai cùng đúng thì phải ra mã đầu).
kiem(phatHienSpam({ hoTen: 'http://1.2', ghiChu: 'https://x' }), 'link-trong-ten', 'thứ tự xét: link-trong-ten thắng');
assert.deepStrictEqual([...MA_LY_DO], ['link-trong-ten', 'link-trong-ghi-chu', 'link-trong-dich-vu',
  'link-trong-chi-nhanh', 'ten-khong-co-chu-cai', 'dich-vu-vo-dau'], '❌ MA_LY_DO lệch thứ tự xét');
ok('MA_LY_DO khớp đúng thứ tự xét');

// ── ④ `boQua`: site B2B tắt riêng tín hiệu link-trong-ghi-chú, các tín hiệu khác VẪN chạy ────────────
kiem(phatHienSpam({ hoTen: 'Lan', ghiChu: 'Website công ty: https://congty.vn' }, { boQua: ['link-trong-ghi-chu'] }), null,
  'boQua link-trong-ghi-chu: khách dán link web công ty đi qua');
kiem(phatHienSpam({ hoTen: 'Lan', ghiChu: 'Website công ty: https://congty.vn' }), 'link-trong-ghi-chu',
  'đối chứng: KHÔNG boQua thì cùng đơn đó bị chặn');
kiem(phatHienSpam({ hoTen: '99999', ghiChu: 'https://x.vn' }, { boQua: ['link-trong-ghi-chu'] }), 'ten-khong-co-chu-cai',
  'boQua một mã không tắt các mã khác');
kiem(phatHienSpam({ hoTen: 'http://a.com' }, { boQua: ['link-trong-ghi-chu'] }), 'link-trong-ten',
  'boQua link-trong-ghi-chu vẫn chặn link trong TÊN');
kiem(phatHienSpam({ hoTen: 'An', ghiChu: 'xem http://x.vn' }, { boQua: 'link-trong-ghi-chu' }), 'link-trong-ghi-chu',
  'boQua sai kiểu (chuỗi, không phải mảng) ⇒ bị lờ, KHÔNG nới lọc');

// ── ⑤ Không bao giờ ném lỗi với đầu vào lạ ──────────────────────────────────────────────────────────
for (const x of [undefined, null, 0, 'chuoi', [], { hoTen: 12345 }, { hoTen: null, ghiChu: undefined }]) {
  assert.doesNotThrow(() => phatHienSpam(x), `❌ ném lỗi với ${JSON.stringify(x)}`);
}
kiem(phatHienSpam({ hoTen: 12345 }), 'ten-khong-co-chu-cai', 'tên kiểu SỐ (body JSON) vẫn bị bắt');
ok('đầu vào lạ (undefined/null/số/chuỗi/mảng) không ném lỗi');

// ── ⑥ anLink: vô hiệu link trong chữ khách trước khi báo team; chữ thường giữ nguyên ─────────────────
{
  const t = anLink('WIN http://telegra.ph/abc và www.spam.com/z, chat t.me/xx');
  assert.ok(!/https?:\/\/|telegra\.ph|www\.spam|t\.me\//i.test(t), `❌ còn link: ${t}`);
  assert.ok(t.includes(NHAN_LINK_AN) && t.includes('WIN') && t.includes('và') && t.includes('chat'), `❌ mất chữ thường: ${t}`);
  ok('anLink: hết link, còn nhãn + chữ thường quanh link');
  assert.ok(anLink('liên hệ qua www.a.com ạ').startsWith('liên hệ qua ') && anLink('x www.a.com').includes(NHAN_LINK_AN),
    '❌ www. giữa câu nuốt mất chữ liền trước');
  ok('anLink: www. đứng giữa câu không nuốt chữ liền trước');
  kiem(anLink('Em muốn niềng răng, 3 mm <3'), 'Em muốn niềng răng, 3 mm <3', 'anLink: chữ khách không có link giữ nguyên từng byte');
  kiem(anLink(null), '', 'anLink(null) → chuỗi rỗng');
  kiem(NHAN_LINK_AN, '[đã ẩn link]', 'nhãn ẩn link giữ nguyên chữ');
  // regex `g` tạo MỚI mỗi lần — gọi liên tiếp không bị lastIndex cũ làm hụt.
  kiem(anLink('http://a.vn') + anLink('http://a.vn'), NHAN_LINK_AN + NHAN_LINK_AN, 'anLink gọi liên tiếp không lệch lastIndex');
  assert.notStrictEqual(taoRegexLink('g'), taoRegexLink('g'), '❌ taoRegexLink phải tạo regex MỚI');
  ok('taoRegexLink tạo đối tượng mới mỗi lần');
}

// ── ⑦ Nhật ký: chỉ có lý do + cửa, không dữ liệu khách; câu mặc định giữ nguyên bản gốc ──────────────
kiem(dongNhatKyChanSpam('/api/booking', 'link-trong-ten'),
  '   🛡️ chặn đơn spam ở /api/booking (link-trong-ten) — đã giả vờ nhận, không chuyển ops/Telegram',
  'dòng nhật ký mặc định giữ nguyên câu bản gốc');
kiem(dongNhatKyChanSpam('/api/contact', 'ten-khong-co-chu-cai', 'vẫn lưu, đánh dấu đã đọc'),
  '   🛡️ chặn đơn spam ở /api/contact (ten-khong-co-chu-cai) — vẫn lưu, đánh dấu đã đọc',
  'dòng nhật ký nhận câu xử lý của site');

// ── ⑧ CỬA XUẤT: site ngoài nạp `@suga/site-guard/loc-spam-form` — bài trên nạp đường tương đối nên
//    VẪN XANH dù ai xoá khai báo cửa xuất. Canh riêng khai báo + khai kiểu + `files:`. ───────────────
const pkg = require('../package.json');
const cua = pkg.exports['./loc-spam-form'];
assert.strictEqual(cua && cua.default, './src/core/loc-spam-form.js',
  '❌ MẤT khai báo cửa xuất `./loc-spam-form` — site ngoài sẽ gãy lúc nạp, bài kiểm nội bộ KHÔNG thấy');
assert.strictEqual(cua.types, './src/core/loc-spam-form.d.ts', '❌ MẤT khai kiểu — site TypeScript sẽ đỏ');
assert.ok(fs.existsSync(path.join(__dirname, '..', cua.types)), '❌ khai kiểu trỏ vào tệp không có');
assert.ok((pkg.files || []).includes('src'), '❌ `files:` thiếu `src`');
const quaTen = require('@suga/site-guard/loc-spam-form'); // tự tham chiếu theo TÊN gói, đúng như site ngoài
assert.strictEqual(typeof quaTen.phatHienSpam, 'function', '❌ nạp theo tên gói không ra `phatHienSpam`');
assert.strictEqual(typeof quaTen.anLink, 'function', '❌ nạp theo tên gói không ra `anLink`');
ok('cửa xuất `@suga/site-guard/loc-spam-form` nạp được theo TÊN gói (kèm khai kiểu)');

console.log(`\nloc-spam-form: ${so} phép đo đạt`);
