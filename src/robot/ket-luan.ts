import { dsKhop } from './dieu-khien';
import { khoiLuong, laThat } from './khoi-luong';
import type { DieuKhien, Mon } from './kieu';
import { bangTai, goiY, SucNang, taDo, timNangNhat, vatToiDa, xetCaChuoi, xetTuThe, type Dinh, type Tai } from './suc-nang';
import { soLieu } from './so-lieu';
import { VAT_TRONG, XetDong } from './xet-dong';
import { huongXe, MEP, XeChay } from './xe';

export type MucKL = 'tot' | 'canh-bao' | 'loi';
export interface DongKL { muc: MucKL; chu: string }
export interface KetLuan {
  muc: MucKL; chinh: string;
  /** Từng câu hỏi trước khi mua và câu trả lời */
  cau: { hoi: string; dong: DongKL[] }[];
  khuyen: string[]; bang: ReturnType<typeof bangTai> | null;
}
const viet = (x: number, le = 0) => String(Math.round(x * 10 ** le) / 10 ** le).replace('.', ',');
const thuong = (x: string) => x[0].toLowerCase() + x.slice(1);
/** Cho xe đi thẳng hết tốc lực từ chỗ đậu xem dừng ở đâu. Chỉ tính thử, không đụng tới robot trên bàn. */
export function thuDiThang(mon: Mon[], chieu: 1 | -1 = 1) {
  const xet = new XetDong(mon), xe = new XeChay(xet, {}, VAT_TRONG), quay = xet.khop.filter((k) => k.kieu === 'quay'); if (!xe.goc) return null;
  const rpm = Object.fromEntries(quay.map((k) => [k.id, (huongXe(mon, { [k.id]: 100 }, true) === 'Tiến' ? 1 : -1) * chieu * Number(k.dongCo!.kt.rpm)])); let vat = VAT_TRONG, t = 0;
  for (; t < 600 && !xe.dung; t += 0.05) vat = xe.buoc({}, vat, rpm, 0.05); return { mm: xe.di.quang, giay: t, dung: xe.dung };
}
/** Trả lời các câu hỏi trước khi mua. Thiếu số liệu thì nói thiếu, không kết luận là đủ. */
export function ketLuan(mon: Mon[], dk: DieuKhien): KetLuan {
  const s = new SucNang(mon, dk), khop = dsKhop(mon, dk.tenKhop), robot = mon.filter((m) => m.loai !== 'hop-gap'), hien = s.tai({}, VAT_TRONG), cau: KetLuan['cau'] = [], khuyen: string[] = [], hoi = (h: string, dong: DongKL[]) => { if (dong.length) cau.push({ hoi: h, dong }); }, ten = (id: string) => mon.find((m) => m.id === id)?.ten ?? 'một món'; let caoTai = false, thieu = false, bang: KetLuan['bang'] = null;
  let doXau: { ten: string; v: NonNullable<ReturnType<SucNang['do']>> } | null = null; { const v = s.do({}, VAT_TRONG); if (v) doXau = { ten: 'tư thế đang lưu', v }; }
  if (hien.length) {
    // Gộp mọi tư thế đã lưu, đường đi của chuỗi và tư thế nặng nhất dò được
    const chuoi = xetCaChuoi(s, dk, {}, VAT_TRONG), xa = timNangNhat(s, VAT_TRONG), ds: Dinh[] = [...xetTuThe(s, dk.tuThe), ...chuoi.buoc, ...(xa ? [xa] : [])], cao = new Map<string, { t: Tai; o: string }>(hien.map((t) => [t.id, { t, o: 'Tư thế đang lưu' }]));
    for (const d of ds) for (const t of s.tai(d.goc, d.vat)) if (t.pct !== null && t.pct > cao.get(t.id)!.t.pct! + 1e-9) cao.set(t.id, { t, o: d.ten });
    if (chuoi.doXau && (!doXau || chuoi.doXau.v.cach < doXau.v.cach)) doXau = chuoi.doXau; if (xa) { const v = s.do(xa.goc, xa.vat); if (v && (!doXau || v.cach < doXau.v.cach)) doXau = { ten: xa.ten, v }; }
    const c = [...cao.values()], coSo = c.filter((x) => x.t.pct !== null), du = coSo.filter((x) => x.t.pct! <= 100), qua = coSo.filter((x) => x.t.pct! > 100), thieuSo = c.filter((x) => x.t.pct === null), goi = (x: { t: Tai; o: string }) => `${x.t.ten} (${x.t.servo.ten})`; thieu = thieuSo.length > 0; caoTai = du.some((x) => x.t.pct! > 50);
    hoi('Servo nào đủ sức?', [...du.map((x): DongKL => ({ muc: x.t.pct! <= 20 ? 'tot' : 'canh-bao', chu: `${goi(x)}: cao nhất ${viet(x.t.pct!)}% ở ${thuong(x.o)}${x.t.pct! > 50 ? ', tải cao, dễ nóng và rung' : x.t.pct! > 20 ? ', chỉ nên giữ chốc lát' : ''}.` })), ...thieuSo.map((x): DongKL => ({ muc: 'canh-bao', chu: `${goi(x)}: chưa kết luận được, ${x.t.noi}. Hãy nhập mô-men của servo trong bảng Thông số.` }))]);
    hoi('Servo nào quá tải?', qua.length ? qua.map((x) => ({ muc: 'loi', chu: `${goi(x)}: THIẾU SỨC, tải lên tới ${viet(x.t.pct!)}% ở ${thuong(x.o)}. Cần ${viet(x.t.can, 2)} kg·cm, servo chỉ có ${viet(x.t.co!, 2)} kg·cm.` })) : [thieu ? { muc: 'canh-bao', chu: 'Chưa kết luận được cho servo thiếu số liệu.' } : { muc: 'tot', chu: 'Không servo nào vượt 100% trong các tư thế đã xét.' }]);
    const thay = coSo.filter((x) => x.t.pct! > 50); hoi('Nên thay servo nào?', thay.length ? thay.map((x) => ({ muc: x.t.pct! > 100 ? 'loi' : 'canh-bao', chu: `${goi(x)}: ${goiY(x.t, false)[0]}` })) : [thieu ? { muc: 'canh-bao', chu: 'Chưa biết, cần nhập đủ mô-men trước.' } : { muc: 'tot', chu: 'Chưa cần thay servo nào.' }]); thay.forEach((x) => khuyen.push(...goiY(x.t, false).slice(1, 3).map((g) => `${x.t.ten}: ${g}`)));
    if (xa) bang = bangTai(s, xa.goc);
    const v = thieu ? null : vatToiDa(s, dk); if (mon.some((m) => m.loai === 'tay-gap')) hoi('Vật gắp tối đa theo cấu hình hiện tại là bao nhiêu?', !v ? [{ muc: 'canh-bao', chu: 'Chưa tính được vì còn servo thiếu mô-men.' }] : v.toi100 <= 0 ? [{ muc: 'loi', chu: `Không cầm được gì: ${v.khop} đã quá tải khi tay không.` }] : [{ muc: v.toi50 > 0 ? 'canh-bao' : 'loi', chu: `Khoảng ${viet(v.toi50)} g thì mọi servo còn dưới 50%. Quá ${viet(v.toi100)} g thì ${v.khop} không giữ nổi.` }, { muc: 'canh-bao', chu: `Đây là số tính trên ${v.soTuThe} tư thế: các tư thế đã lưu, đường đi của chuỗi động tác và tư thế nặng nhất dò được. Chưa phải mọi tư thế có thể có, và chưa tính lực kẹp, độ trơn của ngón. Không dùng làm sức nâng cam kết.` }]);
  }
  if (doXau) {
    const { v } = doXau, o = `Ở ${thuong(doXau.ten)}: `; hoi('Robot có nguy cơ bị đổ không?', [...(dk.batChat ? [{ muc: 'canh-bao' as const, chu: `Đang chọn đế bắt chặt vào bàn nên không xét đổ. Nếu không bắt đế: ${o[0].toLowerCase()}${o.slice(1)}${thuong(taDo(v))}` }] : [{ muc: (v.viec === 'vung' ? 'tot' : v.viec === 'sat-mep' ? 'canh-bao' : 'loi') as MucKL, chu: v.viec === 'vung' ? `Không, xét lúc đứng yên và cử động chậm. ${taDo(v)}` : v.viec === 'lung' ? taDo(v) : `${o}${thuong(taDo(v))}` }])]);
    hoi('Đế có đủ ổn định không?', dk.batChat ? [{ muc: 'canh-bao', chu: 'Chỉ ổn định khi đế được bắt chặt thật. Phép tính này không cho biết vít và khung có chịu nổi lực không.' }] : [{ muc: v.viec === 'vung' ? 'tot' : v.viec === 'sat-mep' ? 'canh-bao' : 'loi', chu: v.viec === 'vung' ? `Đủ, trọng tâm luôn cách mép chân đế ít nhất ${viet(v.cach)} mm. Quay nhanh hoặc phanh gấp vẫn có thể làm đổ, phần đó chưa tính.` : v.viec === 'lung' ? 'Chưa xét được vì robot chưa chạm bàn.' : v.viec === 'sat-mep' ? 'Hơi thiếu, nên làm đế rộng hơn.' : 'Không đủ.' }]);
    if (!dk.batChat && (v.viec === 'do' || v.viec === 'sat-mep')) khuyen.push(`Nới đế về phía ${v.phia} thêm ít nhất ${viet(10 - v.cach)} mm, hoặc đặt vật nặng lên đế, hoặc bắt đế vào bàn.`);
  }
  const quay = khop.filter((k) => k.kieu === 'quay');
  if (quay.length) {
    const x = thuDiThang(mon), banh = quay.flatMap((k) => { const b = mon.find((m) => m.id === k.con); return b?.loai.startsWith('banh-xe') ? [{ v: (Number(k.dongCo!.kt.rpm) / 60) * Math.PI * Number(b.kt.dk), c: Math.PI * Number(b.kt.dk) }] : []; }), cham = Math.min(...banh.map((b) => b.v));
    if (!x || !banh.length) hoi('Xe có thể đi được bao xa?', [{ muc: 'canh-bao', chu: 'Xe chưa chạy được: cần ít nhất hai bánh có động cơ cùng chạm mặt bàn.' }]);
    else {
      hoi('Xe có thể đi được bao xa?', [{ muc: 'canh-bao', chu: `Mỗi vòng bánh đi được ${viet(banh[0].c / 10, 1)} cm. Tốc độ lý thuyết khi không tải khoảng ${viet(cham / 1000, 2)} m/s, tức khoảng ${viet((cham * 60) / 1000)} m trong một phút. Xe thật chậm hơn vì tải, ma sát, trượt bánh và điện áp.` }, { muc: 'canh-bao', chu: 'Chưa biết xe chạy được bao lâu thì hết pin, vì bài chưa có dung lượng pin và dòng điện đo thật.' }]);
      const dau = x.dung?.cham[0], khac = dau && ten(dau.b); hoi('Xe có nguy cơ vượt mép bàn không?', [{ muc: 'canh-bao', chu: khac ? `Từ chỗ đậu chạy thẳng ${viet(x.mm / 1000, 2)} m thì đụng ${khac}.` : `Có, nếu chạy thẳng quá lâu: từ chỗ đậu đi ${viet(x.mm / 1000, 2)} m, tức khoảng ${viet(x.giay, 1)} giây hết tốc lực, là tới mép bàn ${viet((MEP * 2) / 1000, 1)} m của M-Lab. Trong M-Lab xe tự dừng, xe thật thì không.` }]); khuyen.push('Xe thật cần cảm biến khoảng cách hoặc cảm biến mép bàn, hoặc giới hạn thời gian chạy trong chương trình.');
    }
    if (!robot.some((m) => m.loai === 'hop-pin')) khuyen.push('Trên xe chưa có hộp pin. Pin thường là món nặng nhất, hãy đặt “Hộp pin 4 viên AA” lên xe hoặc nhập số gam pin của bạn.');
  }
  // Số liệu ở đâu ra
  const nhom = (loc: (m: Mon) => boolean) => { const d = new Map<string, { n: number; g: number }>(); for (const m of robot.filter(loc)) { const t = d.get(m.loai) ?? { n: 0, g: 0 }; t.n++; t.g += khoiLuong(m).g; d.set(m.loai, t); } return [...d.values()].reduce((a, b) => ({ n: a.n + b.n, g: a.g + b.g }), { n: 0, g: 0 }); }, tong = nhom(() => true).g, hang = nhom((m) => khoiLuong(m).nguon === 'hang'), can = nhom((m) => khoiLuong(m).nguon === 'nhap'), tk = nhom((m) => khoiLuong(m).nguon === 'tham-khao'), uoc = nhom((m) => khoiLuong(m).nguon === 'uoc'), pc = (g: number) => `${viet(tong ? (g / tong) * 100 : 0)}%`;
  const momen = [...new Set(hien.map((t) => t.servo.loai))].filter((l) => soLieu(l, 'Mô-men tối đa')[0]?.xm === 'hang' && hien.some((t) => t.servo.loai === l && t.servo.luc === undefined)), momenYeu = hien.filter((t) => t.servo.loai === 'servo-sg90' && t.servo.luc === undefined);
  hoi('Thông số nào là số liệu của hãng?', [{ muc: hang.n ? 'tot' : 'canh-bao', chu: hang.n ? `Khối lượng của ${hang.n} món, chiếm ${pc(hang.g)} robot.${momen.length ? ` Mô-men của ${momen.map((l) => l.replace('servo-', '').toUpperCase()).join(', ')}.` : ''}` : 'Chưa món nào có số của hãng.' }, ...(can.n ? [{ muc: 'tot' as const, chu: `Bạn đã cân ${can.n} món, chiếm ${pc(can.g)}.` }] : [])]);
  const uocDs = robot.filter((m) => khoiLuong(m).nguon === 'uoc').sort((a, b) => khoiLuong(b).g - khoiLuong(a).g); hoi('Thông số nào chỉ là ước lượng?', [uoc.n ? { muc: 'canh-bao', chu: `Khối lượng của ${uoc.n} món, chiếm ${pc(uoc.g)} robot, tính từ thể tích và vật liệu.` } : { muc: 'tot', chu: 'Không còn khối lượng ước lượng.' }, ...(tk.n ? [{ muc: 'canh-bao' as const, chu: `${tk.n} món dùng số tham khảo, chiếm ${pc(tk.g)}.` }] : []), ...(momenYeu.length ? [{ muc: 'canh-bao' as const, chu: 'Mô-men SG90: các bảng ghi khác nhau, M-Lab lấy mức thấp 1,2 kg·cm.' }] : [])]);
  if (uocDs.length) khuyen.push(`Cân ${uocDs.slice(0, 3).map((m) => m.ten).join(', ')} trước, vì đây là các món ước lượng nặng nhất.`); khuyen.push('Dây điện chưa được tính vào khối lượng.', 'Mua thử một servo trước, treo vật đúng số gam và đo dòng điện rồi mới mua đủ bộ.');
  const loi = cau.some((c) => c.dong.some((d) => d.muc === 'loi')), chuaThat = robot.some((m) => !laThat(khoiLuong(m)));
  return { cau, khuyen: [...new Set(khuyen)], bang, ...(loi ? { muc: 'loi', chinh: 'Chưa nên mua. Còn chỗ thiếu sức hoặc dễ đổ, hãy sửa các dòng đỏ.' } : !hien.length && !quay.length ? { muc: 'canh-bao', chinh: 'Robot chưa có động cơ nào để tính.' } : thieu ? { muc: 'canh-bao', chinh: 'Chưa đủ số liệu để kết luận.' } : { muc: 'canh-bao', chinh: caoTai ? 'Theo phép tính thì chạy được nhưng có servo tải cao. Nên sửa trước khi mua.' : !hien.length ? (chuaThat ? 'Theo phép tính thì xe đứng vững, nhưng còn số ước lượng. Hãy cân món thật trước khi chốt.' : 'Theo phép tính lúc đứng yên thì xe đứng vững. Xe thật vẫn cần chạy thử.') : chuaThat ? 'Theo phép tính thì đủ sức, nhưng còn số ước lượng. Hãy cân món thật trước khi chốt.' : 'Theo phép tính lúc đứng yên thì đủ sức và vững. Robot thật vẫn cần thử tải nhẹ trước.' }) };
}
