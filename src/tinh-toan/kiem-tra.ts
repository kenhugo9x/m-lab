import type { BanThietKe } from '../kieu';
import type { KetQua } from './mach';
import { giayDut, LED, NGUON, ON_AP, VI_DIEU_KHIEN } from './mach';
import { COI } from './coi';
import { LCD_DU } from './lcd';
import { LOAI_SERVO, SERVO_DU } from './servo';
import { moiNoi, taoMangNoi } from './mang-noi';
import { vietDo, vietOm } from './so-do';
import { thieuDienTro, troChuan, xetNoi } from './xet-noi';

export interface ThongDiep { muc: 'loi' | 'canh-bao' | 'goi-y'; lk?: string; tieuDe: string; chiTiet: string }
const TT = { loi: 0, 'canh-bao': 1, 'goi-y': 2 };
const A = (n: number) => vietDo(n, 'A');
const V = (n: number) => vietDo(n, 'V');

/** Cầu chì còn chịu được bao lâu, nói bằng lời. */
const cho = (giay: number) => giay === Infinity ? 'Mức vượt này chưa làm đứt ngay, cầu chì có thể chịu hơn một giờ, nhưng không nên dùng lâu.'
  : `Nếu cứ như vậy, cầu chì sẽ đứt sau khoảng ${giay >= 90 ? `${Math.round(giay / 60)} phút` : giay >= 1 ? `${Math.round(giay)} giây` : 'chưa tới 1 giây'}.`;

/** Đối chiếu số đo với giới hạn của từng linh kiện. Mỗi câu đều kèm con số gây ra lỗi. */
export function kiemTra(ban: BanThietKe, kq: KetQua): ThongDiep[] {
  const ds: ThongDiep[] = [];
  const them = (muc: ThongDiep['muc'], tieuDe: string, chiTiet: string, lk?: string) => ds.push({ muc, tieuDe, chiTiet, lk });
  const m = taoMangNoi(ban);
  const noiVao = moiNoi(ban), daNoi = new Set(noiVao.flatMap(([a, b]) => [a[0], b[0]]));
  const nguon = ban.linhKien.filter((l) => NGUON[l.loai] || (VI_DIEU_KHIEN[l.loai] && l.thongSo.cap !== 'vin'));
  /** Điện áp các nguồn, để phân biệt LED thiếu điện áp với mạch bị hở */
  const nguonAp = nguon.map((l) => VI_DIEU_KHIEN[l.loai]?.ap ?? Number(l.thongSo.dienAp));
  if (!ban.linhKien.length) return ds;
  if (!nguon.length) them('loi', 'Mạch chưa có nguồn điện', 'Hãy đặt thêm pin hoặc nguồn điện trong nhóm Nguồn điện, rồi nối vào mạch.');
  if (kq.daoDong) them('loi', 'Mạch bật tắt liên tục', 'Có relay hoặc mạch điều khiển cứ đóng rồi lại ngắt chính nguồn của nó. Số đo bên dưới chỉ là một thời điểm. Hãy kiểm tra lại cách nối.');

  for (const l of ban.linhKien) {
    const s = kq.lk[l.id], ten = l.ten, t = l.thongSo;
    const u = (a: string, b: string) => kq.ap[`${l.id}/${a}`] - kq.ap[`${l.id}/${b}`];
    const uMax = (a: string, b: string) => kq.apMax[`${l.id}/${a}`] - kq.apMin[`${l.id}/${b}`];
    if (!daNoi.has(l.id)) continue;
    switch (l.loai) {
      case 'pin-1v5': case 'pin-3v7': case 'pin-9v': case 'nguon-5v': case 'nguon-12v': case 'bo-doi-nguon': case 'nguon-dc': {
        const max = Number(t.dongMax ?? NGUON[l.loai].max);
        if (m.cungDiem([l.id, 'duong'], [l.id, 'am'])) them('loi', `${ten} bị ngắn mạch`, `Cực dương và cực âm của ${ten} đang nối thẳng với nhau. Ngoài đời, nguồn sẽ rất nóng và có thể cháy. Hãy bỏ dây nối tắt này.`, l.id);
        else if (s.i < -1e-3) them('loi', `${ten} đang bị nguồn khác đẩy điện ngược vào`, `Có ${A(-s.i)} chạy ngược vào ${ten}. Hai nguồn khác điện áp đang nối song song. Hãy bỏ bớt một nguồn.`, l.id);
        else if (s.iMax > max && Math.max(0, ...ban.linhKien.map((x) => (x.loai === 'tu-dien' ? Math.abs(kq.lk[x.id].i) : 0))) > s.iMax / 2) them('canh-bao', `${ten} cấp dòng lớn trong lúc tụ nạp`, `Dòng vọt lên ${A(s.iMax)}, vượt mức ${A(max)} nên có. Tụ rỗng hút dòng rất mạnh lúc đầu. Hãy mắc điện trở nối tiếp để tụ nạp chậm hơn.`, l.id);
        else if (s.iMax > max * 4) them('loi', `${ten} gần như bị ngắn mạch`, `Dòng điện lên tới ${A(s.iMax)}, vượt xa mức ${A(max)} mà nguồn chịu được. Tìm chỗ điện đi từ cực dương về cực âm mà không qua điện trở hay thiết bị nào.`, l.id);
        else if (s.iMax > max) them('canh-bao', `${ten} phải cấp quá nhiều điện`, `Mạch cần ${A(s.iMax)}, trong khi nguồn này chỉ nên cấp tối đa ${A(max)}. Điện áp thật sẽ tụt xuống.`, l.id);
        break;
      }
      case 'on-ap': {
        const o = ON_AP[String(t.dienAp)], vao = u('vao', 'gnd'), ra = Number(t.dienAp), nong = Math.max(0, vao - s.u) * Math.max(0, s.i);
        if (vao < -0.3) them('loi', `${ten} bị nối ngược nguồn`, 'Chân IN đang thấp hơn GND. Hãy đổi lại hai dây nguồn vào.', l.id);
        else if (vao > o.vaoMax) them('loi', `${ten} nhận điện áp vào quá cao`, `Chân IN đang có ${V(vao)}, loại ${o.ten} chỉ chịu được ${V(o.vaoMax)}.`, l.id);
        else if (s.i < -1e-3) them('loi', `${ten} đang bị nguồn khác đẩy điện ngược vào`, `Có ${A(-s.i)} chạy ngược vào chân OUT. Không nối thêm nguồn khác vào đầu ra.`, l.id);
        else if (vao < ra + o.sut) them('canh-bao', `${ten} chưa đủ điện áp vào`, `Chân IN chỉ có ${V(vao)}. Muốn ra đủ ${V(ra)} cần ít nhất ${V(ra + o.sut)}. Hiện đầu ra có ${V(s.u)}.`, l.id);
        if (s.iMax > 1) them('loi', `${ten} bị quá dòng`, `Đang cấp ${A(s.iMax)}, loại này chỉ chịu khoảng 1 A.`, l.id);
        else if (nong > 1) them('canh-bao', `${ten} sẽ rất nóng`, `Đang biến ${vietDo(nong, 'W')} thành nhiệt. Hãy gắn miếng tản nhiệt, hoặc dùng nguồn vào có điện áp thấp hơn.`, l.id);
        break;
      }
      case 'cau-chi':
        if (kq.bat[l.id]) them('loi', `${ten} đã đứt`, `Cầu chì ${A(Number(t.dongMax))} đã ngắt mạch vì dòng điện quá lớn. Tìm chỗ ngắn mạch hoặc thiết bị ăn quá nhiều điện, sửa xong thì bấm vào cầu chì để thay mới.`, l.id);
        else if (s.iHd > Number(t.dongMax)) them('canh-bao', `${ten} đang quá tải`, `Dòng điện ${A(s.iHd)} vượt mức ghi ${A(Number(t.dongMax))}. ${cho(giayDut(s.iHd / Number(t.dongMax)))}`, l.id);
        break;
      case 'ampe-ke':
        if (Math.abs(s.i) > 10) them('loi', `${ten} đang làm ngắn mạch`, `Dòng qua ampe kế là ${A(Math.abs(s.i))}, quá mức 10 A. Ampe kế cho dòng đi qua gần như tự do, nên phải mắc nối tiếp với thiết bị cần đo, không nối thẳng vào hai cực của nguồn.`, l.id);
        break;
      case 'dien-tro': {
        const max = Number(t.congSuat);
        if (s.p > max) them('loi', `${ten} bị quá tải`, `Điện trở đang tỏa nhiệt ${vietDo(s.p, 'W')}, nhưng chỉ chịu được ${vietDo(max, 'W')}. Hãy dùng giá trị lớn hơn, hoặc loại chịu công suất cao hơn.`, l.id);
        break;
      }
      case 'led': {
        const vf = LED[String(t.mau)].vf;
        const doiDien = ban.linhKien.some((x) => x.id !== l.id && (x.loai === 'led' || x.loai === 'diode') && m.cungDiem([x.id, 'duong'], [l.id, 'am']) && m.cungDiem([x.id, 'am'], [l.id, 'duong']));
        const du = s.iMax > 5e-3 ? thieuDienTro(ban, m, kq, l) : null, r = du !== null && du > 0.15 ? troChuan(du / 0.015) : 0;
        if (du !== null) them(s.iMax > 0.021 ? 'loi' : 'canh-bao', `${ten} thiếu điện trở bảo vệ`, `Dòng qua LED là ${A(s.iMax)}${s.iMax > 0.021 ? ', trong khi mức an toàn khoảng 20 mA. LED thật có nguy cơ cháy' : ', nhưng không có gì giữ dòng: điện áp tăng một chút là LED cháy'}. Hãy mắc nối tiếp với LED một điện trở${r ? ` khoảng ${vietOm(r)}` : ''}.`, l.id);
        else if (s.iMax > 0.03) them('loi', `${ten} có nguy cơ cháy`, `Dòng qua LED là ${A(s.iMax)}, trong khi mức an toàn khoảng 20 mA. Điện trở đang quá nhỏ, hãy tăng giá trị điện trở.`, l.id);
        else if (s.iMax > 0.021) them('canh-bao', `${ten} hơi quá dòng`, `Dòng qua LED là ${A(s.iMax)}, nên giữ dưới 20 mA để LED bền.`, l.id);
        else if (u('am', 'duong') > 0.3) them(doiDien && u('am', 'duong') <= 5 ? 'canh-bao' : 'loi', `${ten} đang được đấu ngược cực`, `Hãy đổi vị trí chân dương và chân âm. Chân dương (dài) phải ở phía cực dương của nguồn. ${u('am', 'duong') > 5 ? `LED đang chịu ${V(u('am', 'duong'))} ngược chiều, quá mức 5 V cho phép nên có thể hỏng.` : 'Đấu ngược thì LED không sáng.'}`, l.id);
        else if (s.i < 5e-4 && s.u > 0.3 && (s.i > 5e-8 || nguonAp.some((v) => s.u > v * 0.9))) them('goi-y', `${ten} chưa đủ điện để sáng`, `LED ${LED[String(t.mau)].ten} cần khoảng ${V(vf)}. Hiện hai chân LED có ${V(s.u)} và dòng chỉ ${A(Math.max(s.i, 0))}.`, l.id);
        break;
      }
      case 'diode': {
        const [iMax, uNguoc] = { '1N4007': [1, 1000], '1N4148': [0.2, 100], '1N5819': [1, 40] }[String(t.ma)]!;
        if (s.iMax > iMax) them('loi', `${ten} bị quá dòng`, `Dòng qua diode là ${A(s.iMax)}, loại ${t.ma} chỉ chịu ${A(iMax)}.`, l.id);
        if (-s.u > uNguoc * 0.95) them('loi', `${ten} chịu điện áp ngược quá lớn`, `Điện áp ngược ${V(-s.u)}, giới hạn của ${t.ma} là ${V(uNguoc)}.`, l.id);
        break;
      }
      case 'tu-dien':
        if (s.u < -0.5) them('loi', `${ten} bị nối ngược cực`, `Chân âm đang cao hơn chân dương ${V(-s.u)}. Tụ hóa nối ngược có thể phồng hoặc nổ. Hãy đổi hai chân.`, l.id);
        else if (s.u > Number(t.dienApMax)) them('loi', `${ten} chịu điện áp quá cao`, `Tụ đang có ${V(s.u)}, chỉ chịu được ${V(Number(t.dienApMax))}.`, l.id);
        break;
      case 'dong-co-dc': {
        const r = Math.abs(s.u) / Number(t.dienAp);
        if (r > 1.2) them('loi', `${ten} bị quá điện áp`, `Động cơ đang nhận ${V(Math.abs(s.u))}, mức định mức là ${V(Number(t.dienAp))}.`, l.id);
        else if (r > 0.02 && r < 0.4) them('canh-bao', `${ten} có thể không quay nổi`, `Động cơ chỉ nhận ${V(Math.abs(s.u))}, thấp hơn nhiều so với ${V(Number(t.dienAp))} định mức.`, l.id);
        break;
      }
      case 'servo': {
        const v = u('vcc', 'gnd');
        if (v < -0.3) them('loi', `${ten} bị nối ngược nguồn`, 'Dây nâu (GND) đang cao hơn dây đỏ (5 V). Servo thật sẽ hỏng. Hãy đổi lại hai dây này.', l.id);
        else if (v > 6.3) them('loi', `${ten} nhận điện áp quá cao`, `Dây đỏ đang có ${V(v)}, servo này chỉ dùng từ 4,8 đến 6 V.`, l.id);
        else if (v < SERVO_DU) them('canh-bao', `${ten} chưa đủ điện để quay`, `Giữa dây đỏ và dây nâu có ${V(v)}, servo này cần 4,8 đến 6 V.`, l.id);
        else if (t.loaiServo === 'mg996r' && ban.linhKien.some((b) => (b.loai === 'arduino-uno' && m.cungDiem([b.id, '5V'], [l.id, 'vcc'])) || (b.loai === 'esp32' && b.thongSo.cap !== 'vin' && m.cungDiem([b.id, 'VIN'], [l.id, 'vcc'])))) them('canh-bao', `${ten} (MG996R) không nên lấy điện từ bo mạch`, `MG996R cần ${LOAI_SERVO.mg996r.dong}. Chân 5V của bo mạch không đủ, bo có thể tự khởi động lại. Hãy dùng nguồn 5 đến 6 V riêng và nối chung GND.`, l.id);
        break;
      }
      case 'man-hinh-lcd': {
        const v = u('vcc', 'gnd');
        if (v < -0.3) them('loi', `${ten} bị nối ngược nguồn`, 'Chân GND đang cao hơn chân VCC. Màn hình thật sẽ hỏng. Hãy đổi lại hai dây này.', l.id);
        else if (v > 5.55) them('loi', `${ten} nhận điện áp quá cao`, `Chân VCC đang có ${V(v)}, màn hình này chỉ dùng 5 V.`, l.id);
        else if (v < LCD_DU) them('canh-bao', `${ten} chưa đủ điện để hiện chữ`, `Giữa VCC và GND có ${V(v)}, màn hình này cần 5 V.${v > 3 ? ' Với ESP32, hãy lấy 5 V ở chân VIN.' : ''}`, l.id);
        else for (const e of ban.linhKien) if (e.loai === 'esp32' && noiVao.some((d) => d.some(([lk, c]) => lk === e.id && /^(D|TX|RX)/.test(c) && m.cungDiem([lk, c], [l.id, 'sda'])))) them('goi-y', `${ten} dùng 5 V, ${e.ten} dùng 3,3 V`, 'Nhiều người nối thẳng SDA, SCL như vậy và vẫn chạy. Muốn bền lâu, hãy thêm mạch chuyển mức 5 V sang 3,3 V cho hai dây này.', l.id);
        break;
      }
      case 'coi':
        if (t.kieu !== 'chu-dong') { if (Math.max(Math.abs(s.u), Math.abs(uMax('duong', 'am'))) > 30) them('loi', `${ten} nhận điện áp quá cao`, `Còi thụ động đang có ${V(s.u)}, chỉ chịu được khoảng 30 V.`, l.id); }
        else if (s.u < -1) them('loi', `${ten} đang được đấu ngược cực`, 'Còi chủ động có chân dương và chân âm. Đấu ngược thì không kêu và có thể hỏng. Hãy đổi hai dây.', l.id);
        else if (s.u > COI.uMax + 0.1) them('loi', `${ten} nhận điện áp quá cao`, `Còi đang có ${V(s.u)}, loại này chỉ dùng 4 đến ${COI.uMax} V.`, l.id);
        else if (s.u > 0.5 && uMax('duong', 'am') < COI.uTot) them('canh-bao', `${ten} ${s.u >= COI.uKeu ? 'kêu nhỏ' : 'không kêu'} vì thiếu điện`, `Còi đang có ${V(s.u)}, loại này cần 4 đến ${COI.uMax} V.`, l.id);
        break;
      case 'relay': {
        const v = Math.abs(s.u);
        if (v > 6.5) them('loi', `${ten}: cuộn dây bị quá điện áp`, `Cuộn dây loại 5 V đang nhận ${V(v)}.`, l.id);
        else if (v > 0.5 && !kq.bat[l.id]) them('canh-bao', `${ten} chưa đủ điện để hút`, `Cuộn dây cần ít nhất khoảng 3,75 V, hiện có ${V(v)}.`, l.id);
        break;
      }
      case 'cam-bien-nhiet': case 'cam-bien-sang': case 'cam-bien-khoang-cach': case 'cam-bien-chuyen-dong': {
        const [min, max] = l.loai === 'cam-bien-khoang-cach' ? [4.5, 5.5] : l.loai === 'cam-bien-chuyen-dong' ? [4.5, 20] : [3, 5.5];
        const v = u('vcc', 'gnd');
        if (v < -0.3) them('loi', `${ten} bị nối ngược nguồn`, 'Chân GND đang cao hơn chân VCC. Cảm biến thật sẽ hỏng. Hãy đổi lại hai dây này.', l.id);
        else if (v > max + 0.05) them('loi', `${ten} nhận điện áp quá cao`, `Chân VCC đang có ${V(v)}, chỉ nên từ ${V(min)} đến ${V(max === 20 ? 20 : 5)}.`, l.id);
        else if (v < min) them('canh-bao', `${ten} chưa đủ điện để hoạt động`, `Giữa VCC và GND có ${V(v)}, cần ít nhất ${V(min)}.`, l.id);
        if (l.loai === 'cam-bien-khoang-cach')
          for (const e of ban.linhKien) if (e.loai === 'esp32') for (const d of noiVao) for (const [lk, c] of d)
            if (lk === e.id && /^(D|TX|RX|V[PN])/.test(c) && m.cungDiem([lk, c], [l.id, 'echo'])) { them('loi', `${ten}: chân ECHO nối thẳng vào ${e.ten}`, 'ECHO phát ra 5 V, nhưng chân ESP32 chỉ chịu 3,3 V. Cần hai điện trở chia áp: 1 kΩ từ ECHO tới chân ESP32, và 2 kΩ từ chân đó xuống GND.', l.id); break; }
        break;
      }
      case 'l298n': {
        const v = u('12v', 'gnd');
        if (v < -0.3) them('loi', `${ten} bị nối ngược nguồn`, 'Chân 12V đang thấp hơn GND. Hãy đổi lại hai dây nguồn.', l.id);
        else if (v > 12.6) them('canh-bao', `${ten}: điện áp nguồn trên 12 V`, `Đang có ${V(v)}. Khi trên 12 V phải tháo cầu nối 5 V trên mạch thật và cấp 5 V riêng.`, l.id);
        else if (!kq.bat[l.id]) them('canh-bao', `${ten} chưa có điện`, `Cần nguồn động cơ từ 6 V vào chân 12V và GND, hiện có ${V(v)}.`, l.id);
        for (const [k, c] of [['A', ['q1', 'q2']], ['B', ['q3', 'q4']]] as const) { const i = Math.max(...c.map((x) => Math.abs(kq.dong[`${l.id}/${x}`] ?? 0))); if (i > 2) them('loi', `${ten}: ngõ ${k} bị quá dòng`, `Đang cấp ${A(i)}, mỗi ngõ chỉ chịu được 2 A.`, l.id); }
        break;
      }
      case 'arduino-uno': case 'esp32': {
        const v = VI_DIEU_KHIEN[l.loai], esp = l.loai === 'esp32';
        if (!kq.bat[l.id]) { them('loi', `${ten} chưa có điện`, `Bạn chọn cấp điện qua chân VIN, nhưng VIN chỉ có ${V(u('VIN', 'GND1'))}. Cần ít nhất ${V(v.vinBat)}.`, l.id); break; }
        if (t.cap === 'vin' && u('VIN', 'GND1') > (esp ? 6 : 12.6)) them(esp ? 'loi' : 'canh-bao', `${ten}: điện áp chân VIN quá cao`, `VIN đang có ${V(u('VIN', 'GND1'))}, nên dùng ${esp ? '5 V' : '7 đến 12 V'}.`, l.id);
        for (const k of kq.tha) if (k.startsWith(`${l.id}/`)) { const c = k.split('/')[1]; them('canh-bao', `${ten}: chân ${c} đang bị thả nổi`, `Chương trình đọc chân ${c} nhưng lúc này không có gì giữ mức điện, nên số đọc ngoài đời sẽ nhảy lung tung. Với nút nhấn, hãy nối nút giữa chân ${c} và GND rồi dùng khối “nút ở chân … đang nhấn”.`, l.id); }
        for (const [k, i] of Object.entries(kq.dong)) {
          const [id, c] = k.split('/');
          if (id !== l.id) continue;
          if (c.startsWith('g')) {
            const chan = c.slice(1).toUpperCase(), a = Math.abs(i);
            const cao = uMax(chan, 'GND1'), thap = kq.apMin[`${id}/${chan}`] - kq.ap[`${id}/GND1`];
            if (cao > v.ap + 0.35) them('loi', `${ten}: chân ${chan} nhận điện áp quá cao`, `Chân này đang có ${V(cao)}, chỉ chịu được ${V(v.ap)}. Mạch thật sẽ hỏng.`, l.id);
            else if (thap < -0.4) them('loi', `${ten}: chân ${chan} nhận điện áp âm`, `Chân này đang có ${V(thap)}. Kiểm tra lại chiều nối nguồn.`, l.id);
            if (a > 0.04) them('loi', `${ten}: chân ${chan} bị quá dòng`, `Chân này đang tải ${A(a)}, giới hạn hỏng là 40 mA. Dùng relay hoặc mạch điều khiển động cơ cho thiết bị lớn, và luôn có điện trở cho LED.`, l.id);
            else if (a > 0.021) them('canh-bao', `${ten}: chân ${chan} tải hơi nặng`, `Đang tải ${A(a)}, nên giữ dưới 20 mA.`, l.id);
          } else if (c.startsWith('r')) {
            const chan = c.slice(1).toUpperCase(), max = !esp && chan === '3V3' ? 0.05 : 0.5;
            if (-i > max) them('loi', `${ten}: chân ${chan} cấp quá nhiều điện`, `Đang cấp ${A(-i)}, chỉ nên tối đa ${A(max)}. Động cơ cần nguồn riêng.`, l.id);
            else if (i > 5e-3) them('loi', `${ten}: có nguồn khác đẩy điện vào chân ${chan}`, `Đang có ${A(i)} chạy ngược vào. Khi đã cấp điện bằng USB, không nối thêm nguồn vào chân này.`, l.id);
          }
        }
        break;
      }
    }
  }
  const coDien = ban.linhKien.some((l) => Math.abs(kq.lk[l.id]?.i ?? 0) > 1e-5);
  const chua = ban.linhKien.filter((l) => !daNoi.has(l.id));
  // Chỉ có vôn kế đo nguồn thì không có dòng là đúng
  const coTai = ban.linhKien.some((l) => !daNoi.has(l.id) || !(NGUON[l.loai] || l.loai === 'von-ke' || l.loai === 'breadboard' || l.loai === 'dau-noi'));
  const hoMach = nguon.length > 0 && ban.linhKien.length > 1 && coTai && !ban.linhKien.some((l) => l.loai === 'tu-dien' && Math.abs(kq.lk[l.id].u) > 0.05) && !ban.linhKien.some((l) => l.chuongTrinh && kq.bat[l.id]) && !coDien && !ds.some((d) => d.muc === 'loi' || d.tieuDe.endsWith('chưa đủ điện để sáng'));
  const noi = xetNoi(ban, m);
  for (const l of noi.tat) if (daNoi.has(l.id)) them('canh-bao', `${l.ten} nối sai vị trí`, `Hai chân của ${l.ten} đang thông nhau qua dây hoặc cùng một hàng lỗ, nên dòng điện đi tắt, không qua ${l.ten}. Hãy cắm hai chân vào hai điểm khác nhau của mạch.`, l.id);
  for (const l of ban.linhKien) if (l.loai === 'nut-nhan' && !l.cam) {
    const c = [1, 2].map((n) => ['t', 'p'].every((b) => noiVao.some((d) => d.some(([lk, x]) => lk === l.id && x === n + b))));
    const kia = (n: number) => noiVao.some((d) => d.some(([lk, x]) => lk === l.id && x[0] === String(n)));
    if ((c[0] && !kia(2)) || (c[1] && !kia(1))) them('canh-bao', `${l.ten} nối sai vị trí`, `Hai dây đang nối vào hai chân ${c[0] ? 1 : 2}, là hai chân luôn thông nhau, nên nhấn nút không có tác dụng. Hãy chuyển một dây sang chân ${c[0] ? 2 : 1}.`, l.id);
  }
  const ho = noi.ho.filter((h) => daNoi.has(h.lk.id));
  if (hoMach && ho.length) them('canh-bao', 'Mạch đang hở, chưa có dòng điện chạy', `Chân chưa nối: ${ho.map((h) => `${h.lk.ten} (${h.chan})`).join(', ')}. Dòng điện cần một vòng kín từ cực dương, qua thiết bị, rồi về cực âm.`, ho[0].lk.id);
  else if (hoMach) {
    const ngat = ban.linhKien.filter((l) => daNoi.has(l.id) && ((l.loai === 'cong-tac' && l.thongSo.trangThai !== 'dong') || l.loai === 'nut-nhan')).map((l) => l.ten);
    them('goi-y', 'Chưa có dòng điện chạy', ngat.length ? `Mạch đang được ngắt ở ${ngat.join(', ')}. Hãy bật công tắc hoặc giữ nút nhấn.` : 'Mạch đang hở. Dòng điện cần một vòng kín từ cực dương, qua thiết bị, rồi về cực âm. Kiểm tra các dây còn thiếu.');
  } else for (const h of ho) them('canh-bao', `${h.lk.ten} đang hở một đầu`, `Chân chưa nối tới đâu: ${h.chan}. Không có dòng điện nào đi qua ${h.lk.ten}.`, h.lk.id);
  for (const l of ban.linhKien) if (l.loai === 'von-ke') for (const k of noi.noiTiep(l).slice(0, 1)) them('canh-bao', `${l.ten} đang mắc nối tiếp`, `Vôn kế gần như không cho dòng đi qua, nên nó đang chặn dòng tới ${k.ten}. Hãy nối vôn kế song song: hai đầu vôn kế vào hai chân của món cần đo.`, l.id);
  if (chua.length) them('goi-y', `Chưa nối dây: ${chua.map((l) => l.ten).join(', ')}`, 'Những linh kiện này không tham gia vào mạch.');
  return ds.sort((a, b) => TT[a.muc] - TT[b.muc]);
}
