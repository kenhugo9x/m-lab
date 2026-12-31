import type { Diem, Khoi, KichThuoc, KieuTruc, KT, LoaiDiem, LoaiMon, MauLo, Nguon, V3 } from './kieu';

const L = {
  towerpro: 'https://towerpro.com.tw/product/mg90s-3/',
  sg90: 'https://bit.nkust.edu.tw/~csshieh/teach/111A/mc/datasheet/SG90.pdf',
  mg996r: 'https://courses.ece.cornell.edu/ece5990/ECE5725_Spring2020_Projects/May_15_Demo/Smart%20Lock/W_pp445_yl656/datasheet/MG996R_Tower-Pro.pdf',
  mint: 'https://docs.mint.gg/guides/3d-printing-robotics-parts-servo-horns-nema-17-mounts-and-timing-pulleys-guide',
  rang: 'https://zbotic.in/servo-motor-horn-types-propeller-disc-arm-for-robotics/',
  n20: 'https://www.pololu.com/product/2380',
  n20ve: 'https://pololu.com/file/0J949/micro-metal-gearmotor-dimensions.pdf',
  n20than: 'https://kcmicromotor.com/n20-motor-dimensions-specifications/',
  nema: 'https://www.pololu.com/catalog/product/1200',
  byj: 'https://www.utmel.com/components/28byj-48-5v-stepper-motor-28byj-48-datasheet-pinout-wiring?id=1294',
  byj2: 'https://www.tinytronics.nl/en/mechanics-and-actuators/motors/stepper-motors/28byj-48-stepper-motor-5v',
  banh42: 'https://www.pololu.com/catalog/product/1090',
  banh32: 'https://www.pololu.com/product/1087/specs',
  bulong: 'https://engineersedge.com/iso_socket_head_screw.htm',
  daioc: 'https://wermac.org/bolts/dimensions_hex-nuts_across-flats-and-heights_din-iso.html',
  noi: 'https://www.adafruit.com/products/1175',
  uno: 'https://docs.waveshare.com/Arduino-UNO-Rev3',
  unoLo: 'https://softsolder.com/2009/05/19/arduino-connector-hole-coordinates/',
  esp: 'https://mischianti.org/doit-esp32-devkit-v1-high-resolution-pinout-and-specs/',
};

const so = (id: string, ten: string, macDinh: number, min: number, max: number, nguon: Nguon = 'tu-chon', link?: string, giaiThich?: string): KichThuoc => ({ id, ten, kieu: 'so', macDinh, min, max, nguon, ...(link && { link }), ...(giaiThich && { giaiThich }) });
const chon = (id: string, ten: string, macDinh: string, luaChon: [string, string][], nguon: Nguon = 'tu-chon', link?: string, giaiThich?: string): KichThuoc => ({ id, ten, kieu: 'chon', macDinh, luaChon, nguon, ...(link && { link }), ...(giaiThich && { giaiThich }) });
const n = (k: KT, id: string) => Number(k[id]);

const REN: [string, string][] = [['2', 'M2 (2 mm)'], ['2.5', 'M2,5 (2,5 mm)'], ['3', 'M3 (3 mm)']];
const MAU: [string, string][] = [['#d8dcd6', 'Trắng'], ['#3a4145', 'Đen'], ['#c9a26b', 'Gỗ'], ['#2f7d5f', 'Xanh lá'], ['#c4573a', 'Đỏ cam'], ['#3f74b5', 'Xanh dương']];
const mauTam = (m = '#d8dcd6') => chon('mau', 'Màu', m, MAU);
const TRUC: [KieuTruc, string][] = [['tron', 'Tròn'], ['D', 'Chữ D (một mặt phẳng)'], ['2D', 'Hai mặt phẳng']];
/** Lỗ khoan rộng hơn ren một chút để vít lọt qua. */
export const loKhoan = (ren: number) => ren + (ren < 2 ? 0.2 : ren < 3 ? 0.3 : 0.4);

const diem = (id: string, ten: string, loai: LoaiDiem, p: V3, huong: V3, t: V3, co: number, them: Partial<Diem> = {}): Diem => ({ id, ten, loai, p, n: huong, t, co, ...them });
const LEN: V3 = [0, 0, 1], XUONG: V3 = [0, 0, -1], NGANG: V3 = [1, 0, 0];
/** Lỗ thông suốt một tấm nằm ngang: hai mặt là hai điểm nối. */
const loThong = (id: string, ten: string, x: number, y: number, z0: number, z1: number, ren: number): Diem[] => [
  diem(`${id}t`, `${ten}, mặt trên`, 'lo', [x, y, z1], LEN, NGANG, ren),
  diem(`${id}d`, `${ten}, mặt dưới`, 'lo', [x, y, z0], XUONG, NGANG, ren),
];
/** Các lỗ cách đều, nằm giữa đoạn dài. */
export const hangLo = (dai: number, buoc: number, le: number, toiDa: number) => { const c = Math.max(1, Math.min(toiDa, Math.floor((dai - 2 * le) / buoc + 1e-6) + 1)); return Array.from({ length: c }, (_, i) => (i - (c - 1) / 2) * buoc); };

/* ---------- Servo ---------- */
interface SoServo { loai: string; ten: string; than: string; dai: [number, Nguon, string?]; rong: [number, Nguon, string?]; cao: [number, Nguon, string?]; tai: [number, Nguon, string?]; taiCao: [number, Nguon, string?]; nho: [number, Nguon, string?]; a: [number, Nguon, string?]; b: number; ren: number; rang: KieuTruc; dkRang: number; chucNang: string; thongSo: LoaiMon['thongSo'] }
const servo = (s: SoServo): LoaiMon => ({
  loai: s.loai, ten: s.ten, kyHieu: 'SV', nhom: 'Servo', chucNang: s.chucNang,
  luuY: 'Cùng tên nhưng mỗi xưởng làm lệch một chút. Hãy đo món thật trước khi cắt khung hoặc in giá đỡ.',
  kichThuoc: [
    so('dai', 'Thân dài', s.dai[0], 15, 70, s.dai[1], s.dai[2]), so('rong', 'Thân rộng', s.rong[0], 8, 40, s.rong[1], s.rong[2]), so('cao', 'Thân cao', s.cao[0], 15, 70, s.cao[1], s.cao[2]),
    so('tai', 'Dài tính cả hai tai', s.tai[0], 20, 90, s.tai[1], s.tai[2]), so('taiCao', 'Từ đáy tới tai', s.taiCao[0], 8, 50, s.taiCao[1], s.taiCao[2]),
    so('a', 'Khoảng cách lỗ vít theo chiều dài', s.a[0], 15, 80, s.a[1], s.a[2]), ...(s.b ? [so('b', 'Khoảng cách lỗ vít theo chiều ngang', s.b, 4, 30, 'tham-khao', L.mint)] : []),
    so('nho', 'Trục nhô lên khỏi thân', s.nho[0], 2, 10, s.nho[1], s.nho[2]),
  ],
  thongSo: [...s.thongSo, { ten: 'Đầu trục', giaTri: `${s.rang === 'rang-21' ? 21 : 25} răng, khoảng ${String(s.dkRang).replace('.', ',')} mm`, nguon: 'tham-khao', link: L.rang }, { ten: 'Góc quay', giaTri: '0 đến 180 độ (loại thường)', nguon: 'tham-khao' }],
  hinh(k) {
    const [d, r, c, tc] = [n(k, 'dai'), n(k, 'rong'), n(k, 'cao'), n(k, 'taiCao')], x = d / 2 - r / 2, dayTai = s.b ? 3.5 : 2.5, than = c - Math.min(4, c * 0.12), a = n(k, 'a') / 2, b = s.b ? n(k, 'b') / 2 : 0;
    const lo: [number, number, number][] = (b ? [-b, b] : [0]).flatMap((y) => [[-a, y, loKhoan(s.ren)], [a, y, loKhoan(s.ren)]] as [number, number, number][]);
    return [
      { k: 'hop', s: [d, r, than], m: s.than },
      { k: 'tam', s: [n(k, 'tai'), r, dayTai], bo: 1, lo, p: [0, 0, tc], m: s.than },
      { k: 'tru', d: r * 0.96, h: c - than, p: [x, 0, than], m: s.than }, { k: 'tru', d: r * 0.45, h: c - than, p: [x - r * 0.52, 0, than], m: s.than },
      { k: 'tru', d: s.dkRang, h: n(k, 'nho'), p: [x, 0, c], canh: s.rang === 'rang-21' ? 21 : 25, m: s.rang === 'rang-21' && s.loai === 'servo-sg90' ? '#f3f3ee' : '#d9b24a' },
      { k: 'hop', s: [d * 0.6, 0.3, than * 0.45], p: [0, -r / 2 - 0.1, tc * 0.25], m: '#e9e7dd' },
      { k: 'hop', s: [4, 3.6, 1.2], p: [-d / 2 - 2, 0, 3], m: '#a65a2a' },
    ];
  },
  diem(k) {
    const d = n(k, 'dai'), r = n(k, 'rong'), mau: MauLo = { a: n(k, 'a'), b: s.b ? n(k, 'b') : 0, dai: d, rong: r }, tc = n(k, 'taiCao');
    return [
      diem('truc', 'Trục servo', 'truc', [d / 2 - r / 2, 0, n(k, 'cao') + n(k, 'nho')], LEN, NGANG, s.dkRang, { kieu: s.rang, dai: n(k, 'nho'), quay: { min: 0, max: 180, giua: 90 } }),
      diem('tai-d', 'Hai tai bắt vít, mặt dưới', 'bich', [0, 0, tc], XUONG, NGANG, s.ren, { mau }),
      diem('tai-t', 'Hai tai bắt vít, mặt trên', 'bich', [0, 0, tc + (s.b ? 3.5 : 2.5)], LEN, NGANG, s.ren, { mau }),
    ];
  },
});

/* ---------- Giá đỡ ---------- */
interface SoGia { loai: string; ten: string; chucNang: string; mau: MauLo; ren: number; rong: number; nguon: Nguon; link?: string; sau: number; tamCao?: number; loDe?: number }
const ktHoc = (g: SoGia): KichThuoc[] => [
  so('a', 'Khoảng cách lỗ bắt động cơ', g.mau.a, 5, 80, g.nguon, g.link), ...(g.mau.b ? [so('b', 'Khoảng cách lỗ theo chiều kia', g.mau.b, 4, 80, g.nguon, g.link)] : []),
  ...(g.mau.dai ? [so('dai', 'Khe lọt thân, chiều dài', g.mau.dai, 8, 80), so('rong', 'Khe lọt thân, chiều rộng', g.mau.rong!, 6, 50)] : [so('vong', 'Lỗ giữa cho cổ trục', g.mau.vong!, 3, 40)]),
];
const mauHoc = (g: SoGia, k: KT): MauLo => ({ a: n(k, 'a'), b: g.mau.b ? n(k, 'b') : 0, ...(g.mau.dai ? { dai: n(k, 'dai'), rong: n(k, 'rong') } : { vong: n(k, 'vong'), lech: g.mau.lech ?? 0 }) });
const loHoc = (g: SoGia, m: MauLo) => ({
  lo: [...(m.b ? [-m.b / 2, m.b / 2] : [0]).flatMap((y) => [[-m.a / 2, y, loKhoan(g.ren)], [m.a / 2, y, loKhoan(g.ren)]] as [number, number, number][]), ...(m.vong ? [[0, m.lech ?? 0, m.vong] as [number, number, number]] : [])],
  khe: m.dai ? [[0, 0, m.dai, m.rong!] as [number, number, number, number]] : [],
});
/** Giá chữ L: đế nằm ngang bắt vào khung, vách đứng giữ động cơ, trục nằm ngang. */
const giaL = (g: SoGia): LoaiMon => {
  const cao = (k: KT) => (g.mau.dai ? n(k, 'rong') / 2 : Math.max(g.mau.b / 2 + 4, (g.tamCao ?? 0))) + n(k, 'day') + 5;
  const chan = (k: KT) => ({ x: n(k, 'sau') - 6, y: n(k, 'loDe') / 2 });
  return {
    loai: g.loai, ten: g.ten, kyHieu: 'GD', nhom: g.mau.dai ? 'Giá đỡ' : 'Giá đỡ', chucNang: g.chucNang,
    kichThuoc: [...ktHoc(g), so('be', 'Bề ngang giá', g.rong, 14, 120), so('sau', 'Đế dài ra sau', g.sau, 12, 80), so('loDe', 'Khoảng cách hai lỗ đế', g.loDe ?? 20, 6, 100), so('day', 'Độ dày tấm', 2.5, 1, 8), chon('ren', 'Lỗ bắt vào khung', '3', REN), mauTam('#3f74b5')],
    thongSo: [{ ten: 'Cách làm', giaTri: 'Tự in 3D hoặc uốn nhôm. Đây là mẫu do M-Lab vẽ.', nguon: 'tu-chon' }],
    hinh(k) {
      const d = n(k, 'day'), h = cao(k), m = String(k.mau), be = n(k, 'be'), dinh = h + (g.mau.dai ? n(k, 'rong') / 2 + 4 : Math.max(g.mau.b / 2, g.mau.vong! / 2 + (g.mau.lech ?? 0)) + 4.5), { lo, khe } = loHoc(g, mauHoc(g, k)), c = chan(k), lk = loKhoan(n(k, 'ren'));
      return [
        { k: 'tam', s: [n(k, 'sau') - d, be, d], p: [(n(k, 'sau') + d) / 2, 0, 0], lo: [[c.x - (n(k, 'sau') + d) / 2, c.y, lk], [c.x - (n(k, 'sau') + d) / 2, -c.y, lk]], m },
        // Vách đứng: tấm vẽ trong mặt X, Y rồi dựng lên, X của tấm thành Y của giá
        { k: 'tam', s: [be, dinh, d], p: [0, 0, dinh / 2], r: [90, 0, 90], lo: lo.map(([x, y, q]) => [x, y + h - dinh / 2, q]), khe: khe.map(([x, y, a, b]) => [x, y + h - dinh / 2, a, b]), m },
      ];
    },
    diem(k) {
      const d = n(k, 'day'), h = cao(k), c = chan(k), mau = mauHoc(g, k), r = n(k, 'ren');
      return [
        diem('hoc-t', 'Chỗ lắp động cơ, mặt trước', 'hoc', [0, 0, h], [-1, 0, 0], [0, 1, 0], g.ren, { mau }),
        diem('hoc-s', 'Chỗ lắp động cơ, mặt sau', 'hoc', [d, 0, h], [1, 0, 0], [0, -1, 0], g.ren, { mau }),
        ...loThong('de1', 'Lỗ đế 1', c.x, c.y, 0, d, r), ...loThong('de2', 'Lỗ đế 2', c.x, -c.y, 0, d, r),
      ];
    },
  };
};
/** Giá đứng: servo cắm từ trên xuống, trục hướng lên trời, dùng làm khớp xoay ở đế. */
const giaDung = (g: SoGia & { caoMat: number }): LoaiMon => {
  const f = (k: KT) => { const L0 = n(k, 'a') + 14; return { L0, chan: Math.ceil((L0 / 2 + 7) / 5) * 5 }; };
  return {
    loai: g.loai, ten: g.ten, kyHieu: 'GD', nhom: 'Giá đỡ', chucNang: g.chucNang,
    kichThuoc: [...ktHoc(g), so('cao', 'Mặt giá cao', g.caoMat, 12, 70), so('be', 'Bề ngang giá', g.rong, 12, 60), so('day', 'Độ dày tấm', 3, 1, 8), chon('ren', 'Lỗ bắt vào khung', '3', REN), mauTam('#3f74b5')],
    thongSo: [{ ten: 'Cách làm', giaTri: 'Tự in 3D. Đây là mẫu do M-Lab vẽ.', nguon: 'tu-chon' }],
    hinh(k) {
      const { L0, chan } = f(k), d = n(k, 'day'), h = n(k, 'cao'), be = n(k, 'be'), m = String(k.mau), { lo, khe } = loHoc(g, mauHoc(g, k)), lk = loKhoan(n(k, 'ren'));
      return [
        { k: 'tam', s: [L0, be, d], p: [0, 0, h - d], lo, khe, m },
        ...[-1, 1].flatMap((s): Khoi[] => [{ k: 'hop', s: [d, be, h - d], p: [s * (L0 / 2 - d / 2), 0, 0], m }, { k: 'tam', s: [chan + 7 - L0 / 2 + d, be, d], p: [(s * (chan + 7 + L0 / 2 - d)) / 2, 0, 0], lo: [[(s * (chan - 7 - L0 / 2 + d)) / 2, 0, lk]], m }]),
      ];
    },
    diem(k) {
      const { chan } = f(k), d = n(k, 'day'), h = n(k, 'cao'), mau = mauHoc(g, k), r = n(k, 'ren');
      return [diem('hoc-t', 'Chỗ lắp servo, mặt trên', 'hoc', [0, 0, h], LEN, NGANG, g.ren, { mau }), diem('hoc-s', 'Chỗ lắp servo, mặt dưới', 'hoc', [0, 0, h - d], XUONG, NGANG, g.ren, { mau }), ...loThong('de1', 'Lỗ chân 1', -chan, 0, 0, d, r), ...loThong('de2', 'Lỗ chân 2', chan, 0, 0, d, r)];
    },
  };
};
const NHO: Omit<SoGia, 'loai' | 'ten' | 'chucNang' | 'rong' | 'sau'> = { mau: { a: 27.5, b: 0, dai: 23.6, rong: 12.8 }, ren: 2, nguon: 'tham-khao', link: L.mint };
const TO: typeof NHO = { mau: { a: 49.5, b: 10, dai: 41.2, rong: 20.6 }, ren: 3, nguon: 'tham-khao', link: L.mint };

/* ---------- Vít ---------- */
const DAU_BU: Record<string, [number, number]> = { 2: [3.8, 2], 2.5: [4.5, 2.5], 3: [5.5, 3] };
const DAI_OC: Record<string, [number, number]> = { 2: [4, 1.6], 2.5: [5, 2], 3: [5.5, 2.4] };
const vit = (loai: string, ten: string, chucNang: string, bu: boolean): LoaiMon => ({
  loai, ten, kyHieu: bu ? 'BL' : 'VT', nhom: 'Vít, bu lông, đai ốc', chucNang,
  kichThuoc: [chon('ren', 'Cỡ', bu ? '3' : '2', REN, bu ? 'tham-khao' : 'tu-chon', bu ? L.bulong : undefined), so('dai', 'Chiều dài thân', bu ? 10 : 8, 4, 60)],
  thongSo: bu ? [{ ten: 'Đầu M3', giaTri: 'rộng 5,5 mm, cao 3 mm (ISO 4762)', nguon: 'tham-khao', link: L.bulong }, { ten: 'Đầu M2,5 và M2', giaTri: '4,5 × 2,5 mm và 3,8 × 2 mm', nguon: 'tham-khao', link: L.bulong }] : [{ ten: 'Cỡ đầu vít', giaTri: 'Vẽ gần đúng', nguon: 'chua' }],
  hinh(k) {
    const r = n(k, 'ren'), d = n(k, 'dai'), [dk, h] = bu ? DAU_BU[String(k.ren)] : [r * 1.9, r * 0.7];
    return [{ k: 'tru', d: dk, h, m: bu ? '#2b2f33' : '#b8bdbf' }, { k: 'tru', d: r, h: d, p: [0, 0, -d], canh: 14, m: '#9aa1a4' }, { k: 'tru', d: dk * 0.5, h: 0.1, p: [0, 0, h], canh: bu ? 6 : 4, m: '#4d5558' }];
  },
  diem(k) {
    const r = n(k, 'ren'), d = n(k, 'dai');
    return [diem('than', 'Thân vít, ngay dưới đầu', 'than-vit', [0, 0, 0], XUONG, NGANG, r, { dai: d }), ...(bu ? [diem('ren', 'Đầu ren để vặn đai ốc', 'ren-ngoai', [0, 0, -d], XUONG, NGANG, r, { dai: d })] : [])];
  },
});

/* ---------- Bánh xe, trục ---------- */
const banhXe = (loai: string, ten: string, dk: number, rong: number, nang: string, link: string): LoaiMon => ({
  loai, ten, kyHieu: 'BX', nhom: 'Bánh xe', chucNang: 'Lắp vào trục động cơ để xe chạy. Bánh càng to thì xe chạy càng nhanh nhưng động cơ phải khỏe hơn.',
  kichThuoc: [so('dk', 'Đường kính bánh', dk, 15, 200, 'hang', link), so('rong', 'Bề rộng bánh', rong, 4, 60, 'hang', link), chon('kieu', 'Dạng lỗ trục', 'D', TRUC, 'hang', link), so('lo', 'Cỡ lỗ trục', 3, 1, 12, 'hang', link)],
  thongSo: [{ ten: 'Khối lượng', giaTri: nang, nguon: 'hang', link }, { ten: 'Mỗi vòng quay đi được', giaTri: 'đường kính × 3,14', nguon: 'tu-chon' }],
  hinh(k) {
    const d = n(k, 'dk'), w = n(k, 'rong'), l = n(k, 'lo'), trong = d * 0.78;
    return [
      { k: 'tam', s: [d, d, w], tron: true, lo: [[0, 0, trong]], m: '#2b2f33' }, { k: 'tam', s: [trong, trong, w * 0.8], tron: true, p: [0, 0, w * 0.1], lo: [[0, 0, l], ...[0, 1, 2, 3, 4].map((i) => [Math.cos(i * 1.2566) * d * 0.23, Math.sin(i * 1.2566) * d * 0.23, d * 0.17] as [number, number, number])], m: '#e8e6da' },
      { k: 'tam', s: [l + 5, l + 5, w], tron: true, lo: [[0, 0, l]], m: '#c9c7bb' },
      ...(k.kieu === 'tron' ? [] : [{ k: 'hop', s: [l * 0.8, l * 0.16, w], p: [0, l * 0.45, 0], m: '#c9c7bb' } as Khoi]),
    ];
  },
  diem: (k) => { const kieu = k.kieu as KieuTruc, them = { kieu, dai: n(k, 'rong'), xuyen: true }; return [diem('trong', 'Lỗ trục, mặt trong', 'lo-truc', [0, 0, 0], XUONG, NGANG, n(k, 'lo'), them), diem('ngoai', 'Lỗ trục, mặt ngoài', 'lo-truc', [0, 0, n(k, 'rong')], LEN, NGANG, n(k, 'lo'), them)]; },
});

export const DANH_MUC: LoaiMon[] = [
  servo({ loai: 'servo-sg90', ten: 'Servo SG90', than: '#2f6fb5', dai: [23.1, 'tham-khao', L.sg90], rong: [12.2, 'tham-khao', L.sg90], cao: [29, 'tham-khao', L.sg90], tai: [32.1, 'chua'], taiCao: [18.5, 'chua'], nho: [4.1, 'chua'], a: [27.5, 'tham-khao', L.mint], b: 0, ren: 2, rang: 'rang-21', dkRang: 4.8,
    chucNang: 'Động cơ quay tới đúng góc được ra lệnh rồi giữ yên. Loại nhỏ, bánh răng nhựa, hợp với tay gắp và cánh tay nhẹ.',
    thongSo: [{ ten: 'Khối lượng', giaTri: '9 g', nguon: 'tham-khao', link: L.sg90 }, { ten: 'Lực xoay', giaTri: '1,8 kg·cm ở 4,8 V (có bảng ghi 1,2)', nguon: 'tham-khao', link: L.sg90 }, { ten: 'Tốc độ', giaTri: '0,1 giây cho 60 độ', nguon: 'tham-khao', link: L.sg90 }] }),
  servo({ loai: 'servo-mg90s', ten: 'Servo MG90S', than: '#3c4348', dai: [22.8, 'hang', L.towerpro], rong: [12.4, 'hang', L.towerpro], cao: [28.4, 'hang', L.towerpro], tai: [32.1, 'hang', L.towerpro], taiCao: [18.5, 'hang', L.towerpro], nho: [4.1, 'hang', L.towerpro], a: [27.5, 'chua'], b: 0, ren: 2, rang: 'rang-21', dkRang: 4.8,
    chucNang: 'Cùng cỡ với SG90 nhưng bánh răng kim loại, bền hơn. Hợp với khớp khuỷu và cổ tay của robot nhỏ.',
    thongSo: [{ ten: 'Khối lượng', giaTri: '13,4 g', nguon: 'hang', link: L.towerpro }, { ten: 'Lực xoay', giaTri: '1,8 kg·cm ở 4,8 V', nguon: 'hang', link: L.towerpro }, { ten: 'Tốc độ', giaTri: '0,1 giây cho 60 độ ở 4,8 V', nguon: 'hang', link: L.towerpro }] }),
  servo({ loai: 'servo-mg996r', ten: 'Servo MG996R', than: '#2b2f33', dai: [40.7, 'hang', L.mg996r], rong: [19.7, 'hang', L.mg996r], cao: [39.1, 'chua'], tai: [54, 'chua'], taiCao: [27, 'chua'], nho: [3.8, 'tham-khao', 'https://www.tinytronics.nl/en/mechanics-and-actuators/motors/servomotors/mg996r-servo'], a: [49.5, 'tham-khao', L.mint], b: 10, ren: 3, rang: 'rang-25', dkRang: 5.9,
    chucNang: 'Servo cỡ tiêu chuẩn, khỏe, bánh răng kim loại. Hợp với khớp đế và khớp vai, nơi phải nâng cả cánh tay.',
    thongSo: [{ ten: 'Cao tổng cộng', giaTri: '42,9 mm', nguon: 'hang', link: L.mg996r }, { ten: 'Khối lượng', giaTri: '55 g', nguon: 'hang', link: L.mg996r }, { ten: 'Lực xoay', giaTri: '9,4 kg·cm ở 4,8 V, 11 kg·cm ở 6 V', nguon: 'hang', link: L.mg996r }, { ten: 'Tốc độ', giaTri: '0,17 giây cho 60 độ ở 4,8 V', nguon: 'hang', link: L.mg996r }] }),
  ...([['canh-servo-nho', 'Cánh servo nhỏ (21 răng)', 'rang-21', 4.8, 15, '2', 6, '#f3f3ee'], ['canh-servo-to', 'Cánh servo to (25 răng)', 'rang-25', 5.9, 23, '3', 10, '#c0c5c8']] as const).map(([loai, ten, rang, dk, tay, ren, buoc, m]): LoaiMon => ({
    loai, ten, kyHieu: 'CS', nhom: 'Servo', chucNang: 'Gắn lên trục servo, rồi bắt vít vào thanh nối hoặc giá đỡ. Răng trong lòng phải đúng số răng của trục.',
    luuY: 'Khoảng cách các lỗ trên cánh không có chuẩn chung, hãy đo cánh đi kèm servo của bạn.',
    kichThuoc: [chon('dang', 'Dạng cánh', 'hai', [['mot', 'Một cánh'], ['hai', 'Hai cánh'], ['tron', 'Đĩa tròn']]), so('tay', 'Từ tâm tới mép cánh', tay, 8, 60, 'chua', L.rang), so('buoc', 'Khoảng cách giữa hai lỗ', buoc, 3, 20, 'chua', L.rang), chon('ren', 'Cỡ lỗ trên cánh', ren, REN, 'chua', L.rang)],
    thongSo: [{ ten: 'Răng trong', giaTri: `${rang === 'rang-21' ? 21 : 25} răng, khoảng ${String(dk).replace('.', ',')} mm`, nguon: 'tham-khao', link: L.rang }],
    hinh(k) {
      const t = n(k, 'tay'), w = dk + 3, hai = k.dang !== 'mot', lk = loKhoan(n(k, 'ren')), xs = loCanh(k), h = dk * 0.55, day = 2;
      return [
        k.dang === 'tron' ? { k: 'tam', s: [2 * t, 2 * t, day], tron: true, p: [0, 0, h], lo: xs.flatMap(([, x]) => [[x, 0, lk], [0, x, lk], [0, -x, lk]] as [number, number, number][]), m }
          : { k: 'tam', s: [hai ? 2 * t : t + w / 2, w, day], bo: w / 2 - 0.1, p: [hai ? 0 : (t - w / 2) / 2, 0, h], lo: xs.map(([, x]) => [x - (hai ? 0 : (t - w / 2) / 2), 0, lk]), m },
        { k: 'tam', s: [w, w, h + day + 0.6], tron: true, lo: [[0, 0, dk * 0.9]], m },
      ];
    },
    diem(k) {
      const h = dk * 0.55, r = n(k, 'ren');
      return [diem('rang', 'Lỗ răng gắn vào trục servo', 'lo-truc', [0, 0, 0], XUONG, NGANG, dk, { kieu: rang, dai: h + 1.5 }), ...loCanh(k).flatMap(([i, x]) => loThong(`l${i}`, `Lỗ cánh ${i}`, x, 0, h, h + 2, r))];
    },
  })),
  giaL({ ...NHO, loai: 'gia-l-nho', ten: 'Giá chữ L cho servo nhỏ', rong: 38, sau: 24, chucNang: 'Giữ servo SG90 hoặc MG90S nằm ngang, trục chĩa ra trước. Dùng cho khớp vai, khuỷu.' }),
  giaL({ ...TO, loai: 'gia-l-to', ten: 'Giá chữ L cho servo to', rong: 62, sau: 34, loDe: 40, chucNang: 'Giữ servo MG996R nằm ngang, trục chĩa ra trước. Dùng cho khớp vai.' }),
  giaDung({ ...NHO, loai: 'gia-dung-nho', ten: 'Giá đứng cho servo nhỏ', rong: 18, sau: 0, caoMat: 24, chucNang: 'Giữ servo SG90 hoặc MG90S đứng, trục hướng lên. Dùng cho khớp xoay ở đế.' }),
  giaDung({ ...TO, loai: 'gia-dung-to', ten: 'Giá đứng cho servo to', rong: 26, sau: 0, caoMat: 32, chucNang: 'Giữ servo MG996R đứng, trục hướng lên. Dùng cho khớp xoay ở đế.' }),
  {
    loai: 'tam-khung', ten: 'Tấm khung đục lỗ', kyHieu: 'TK', nhom: 'Khung', chucNang: 'Làm đế, sàn xe hoặc thân robot. Có lưới lỗ để bắt vít các món khác.',
    luuY: 'Mỗi chiều có tối đa 12 lỗ. Tấm lớn hơn thì các lỗ nằm ở giữa.',
    kichThuoc: [so('dai', 'Chiều dài', 100, 20, 400), so('rong', 'Chiều rộng', 80, 15, 400), so('day', 'Độ dày', 3, 1, 12), so('buoc', 'Khoảng cách giữa các lỗ', 10, 8, 50), chon('ren', 'Cỡ lỗ', '3', REN), mauTam()],
    thongSo: [{ ten: 'Vật liệu hay dùng', giaTri: 'mica, gỗ ép, nhựa in 3D, nhôm', nguon: 'tu-chon' }],
    hinh: (k) => [{ k: 'tam', s: [n(k, 'dai'), n(k, 'rong'), n(k, 'day')], bo: 3, lo: hangLo(n(k, 'dai'), n(k, 'buoc'), 5, 12).flatMap((x) => hangLo(n(k, 'rong'), n(k, 'buoc'), 5, 12).map((y) => [x, y, loKhoan(n(k, 'ren'))] as [number, number, number])), m: String(k.mau) }],
    diem: (k) => hangLo(n(k, 'dai'), n(k, 'buoc'), 5, 12).flatMap((x, i) => hangLo(n(k, 'rong'), n(k, 'buoc'), 5, 12).flatMap((y, j) => loThong(`l${i + 1}-${j + 1}`, `Lỗ cột ${i + 1}, hàng ${j + 1}`, x, y, 0, n(k, 'day'), n(k, 'ren')))),
  },
  {
    loai: 'thanh-noi', ten: 'Thanh nối đục lỗ', kyHieu: 'TN', nhom: 'Khung', chucNang: 'Làm đoạn cánh tay hoặc thanh giằng. Bắt vít vào cánh servo ở một đầu và giá đỡ ở đầu kia.',
    kichThuoc: [so('dai', 'Chiều dài', 80, 20, 300), so('rong', 'Bề ngang', 12, 6, 40), so('day', 'Độ dày', 3, 1, 10), so('buoc', 'Khoảng cách giữa các lỗ', 10, 5, 50), chon('ren', 'Cỡ lỗ', '3', REN), mauTam('#c4573a')],
    thongSo: [{ ten: 'Vật liệu hay dùng', giaTri: 'nhôm, mica, nhựa in 3D', nguon: 'tu-chon' }],
    hinh: (k) => [{ k: 'tam', s: [n(k, 'dai'), n(k, 'rong'), n(k, 'day')], bo: n(k, 'rong') / 2 - 0.1, lo: hangLo(n(k, 'dai'), n(k, 'buoc'), 5, 24).map((x) => [x, 0, loKhoan(n(k, 'ren'))]), m: String(k.mau) }],
    diem: (k) => hangLo(n(k, 'dai'), n(k, 'buoc'), 5, 24).flatMap((x, i) => loThong(`l${i + 1}`, `Lỗ ${i + 1}`, x, 0, 0, n(k, 'day'), n(k, 'ren'))),
  },
  {
    loai: 'canh-tay', ten: 'Thanh cánh tay có hốc servo', kyHieu: 'TN', nhom: 'Khung', chucNang: 'Một đầu bắt vào cánh servo của khớp trước, đầu kia có khe để lắp servo nhỏ của khớp sau. Hai trục khớp song song với nhau.',
    kichThuoc: [so('dai', 'Từ tâm khớp trước tới giữa hốc servo', 90, 60, 250), so('be', 'Bề ngang', 22, 18, 40), so('day', 'Độ dày', 3, 1, 8), so('buoc', 'Khoảng cách giữa các lỗ', 10, 5, 20), chon('ren', 'Cỡ lỗ', '3', REN), so('a', 'Khoảng cách lỗ bắt servo', 27.5, 20, 40, 'tham-khao', L.mint), so('daiKhe', 'Khe lọt thân, chiều dài', 23.6, 18, 40), so('rongKhe', 'Khe lọt thân, chiều rộng', 12.8, 8, 20), mauTam('#c4573a')],
    thongSo: [{ ten: 'Servo phù hợp', giaTri: 'SG90 hoặc MG90S', nguon: 'tu-chon' }, { ten: 'Cách làm', giaTri: 'Tự in 3D hoặc cắt mica. Đây là mẫu do M-Lab vẽ.', nguon: 'tu-chon' }],
    // Gốc tọa độ là tâm khớp trước, thanh chạy theo +X
    hinh(k) { const d = n(k, 'dai'), b = n(k, 'buoc'), lk = loKhoan(n(k, 'ren')), x0 = -2 * b - 6, x1 = d + n(k, 'a') / 2 + 6, g = (x0 + x1) / 2; return [{ k: 'tam', s: [x1 - x0, n(k, 'be'), n(k, 'day')], bo: 6, p: [g, 0, 0], lo: [...[-2, -1, 1, 2].map((i) => [i * b - g, 0, lk] as [number, number, number]), [-g, 0, 5], [d - n(k, 'a') / 2 - g, 0, 2.3], [d + n(k, 'a') / 2 - g, 0, 2.3]], khe: [[d - g, 0, n(k, 'daiKhe'), n(k, 'rongKhe')]], m: String(k.mau) }]; },
    diem(k) { const mau: MauLo = { a: n(k, 'a'), b: 0, dai: n(k, 'daiKhe'), rong: n(k, 'rongKhe') }, t = n(k, 'day'), x = n(k, 'dai'); return [diem('hoc-t', 'Hốc servo, mặt trên', 'hoc', [x, 0, t], LEN, NGANG, 2, { mau }), diem('hoc-s', 'Hốc servo, mặt dưới', 'hoc', [x, 0, 0], XUONG, NGANG, 2, { mau }), ...[-2, -1, 1, 2].flatMap((i, j) => loThong(`l${j + 1}`, `Lỗ ${j + 1}`, i * n(k, 'buoc'), 0, 0, t, n(k, 'ren')))]; },
  },
  vit('vit', 'Vít tự ren', 'Bắt thẳng vào nhựa hoặc gỗ, không cần đai ốc. Hay dùng để giữ servo nhỏ và cánh servo.', false),
  vit('bu-long', 'Bu lông đầu lục giác chìm', 'Xuyên qua hai lỗ cùng cỡ rồi siết bằng đai ốc ở đầu kia. Chắc và tháo ra được nhiều lần.', true),
  {
    loai: 'dai-oc', ten: 'Đai ốc sáu cạnh', kyHieu: 'DO', nhom: 'Vít, bu lông, đai ốc', chucNang: 'Vặn vào đầu bu lông cùng cỡ để kẹp chặt các tấm.',
    kichThuoc: [chon('ren', 'Cỡ', '3', REN, 'tham-khao', L.daioc)],
    thongSo: [{ ten: 'M3', giaTri: 'rộng 5,5 mm, dày 2,4 mm (ISO 4032)', nguon: 'tham-khao', link: L.daioc }, { ten: 'M2,5 và M2', giaTri: '5 × 2 mm và 4 × 1,6 mm', nguon: 'tham-khao', link: L.daioc }],
    hinh: (k) => { const [s, h] = DAI_OC[String(k.ren)]; return [{ k: 'tru', d: s * 1.1547, h, canh: 6, m: '#b8bdbf' }, { k: 'tru', d: n(k, 'ren'), h: h + 0.06, p: [0, 0, -0.03], canh: 14, m: '#5a6265' }]; },
    diem: (k) => { const h = DAI_OC[String(k.ren)][1], them = { dai: h, xuyen: true }; return [diem('ren', 'Ren trong, mặt trên', 'ren-trong', [0, 0, h], LEN, NGANG, n(k, 'ren'), them), diem('ren2', 'Ren trong, mặt dưới', 'ren-trong', [0, 0, 0], XUONG, NGANG, n(k, 'ren'), them)]; },
  },
  {
    loai: 'dong-co-n20', ten: 'Động cơ DC N20', kyHieu: 'DC', nhom: 'Động cơ', chucNang: 'Động cơ nhỏ có hộp số, quay liên tục. Hay dùng làm bánh xe robot.',
    luuY: 'Tốc độ và lực kéo tùy tỉ số hộp số. Khi mua phải xem đúng số vòng/phút ghi trên sản phẩm.',
    kichThuoc: [so('rong', 'Hộp số rộng', 12, 8, 30, 'hang', L.n20), so('cao', 'Hộp số cao', 10, 6, 30, 'hang', L.n20), so('hopSo', 'Hộp số dài', 9, 5, 40, 'hang', L.n20ve), so('than', 'Thân động cơ dài', 15.2, 8, 50, 'tham-khao', L.n20than), so('truc', 'Đường kính trục', 3, 2, 8, 'hang', L.n20), so('daiTruc', 'Trục dài', 9, 4, 60, 'hang', L.n20), so('a', 'Khoảng cách hai lỗ vít M1,6', 9, 5, 20, 'chua')],
    thongSo: [{ ten: 'Ví dụ bản 6 V', giaTri: '290 vòng/phút, lực xoay tối đa 0,78 kg·cm', nguon: 'hang', link: L.n20 }, { ten: 'Dạng trục', giaTri: 'chữ D', nguon: 'hang', link: L.n20 }],
    hinh(k) {
      const [r, c, h, t] = [n(k, 'rong'), n(k, 'cao'), n(k, 'hopSo'), n(k, 'than')];
      return [{ k: 'tam', s: [r, c, 1], lo: [[-n(k, 'a') / 2, 0, 1.6], [n(k, 'a') / 2, 0, 1.6]], p: [0, 0, -1], m: '#d9b24a' }, { k: 'hop', s: [r * 0.88, c * 0.8, h - 2], p: [0, 0, 1 - h], m: '#c39a34' }, { k: 'hop', s: [r, c, 1], p: [0, 0, -h], m: '#d9b24a' }, { k: 'hop', s: [r, c * 0.8, t], p: [0, 0, -h - t], m: '#b8bdbf' }, { k: 'tru', d: c, h: t, p: [0, 0, -h - t], m: '#b8bdbf' }, { k: 'tru', d: 4, h: 0.8, m: '#d9b24a' }, { k: 'tru', d: n(k, 'truc'), h: n(k, 'daiTruc'), m: '#8e9699' }];
    },
    diem: (k) => [diem('truc', 'Trục động cơ', 'truc', [0, 0, n(k, 'daiTruc')], LEN, NGANG, n(k, 'truc'), { kieu: 'D', dai: n(k, 'daiTruc'), quay: { min: -360, max: 360, giua: 0 } }), diem('mat', 'Mặt trước có hai lỗ vít', 'bich', [0, 0, 0], LEN, NGANG, 1.6, { mau: { a: n(k, 'a'), b: 0, vong: 4 } })],
  },
  {
    loai: 'dong-co-buoc', ten: 'Động cơ bước NEMA 17', kyHieu: 'DB', nhom: 'Động cơ', chucNang: 'Quay từng nấc nhỏ rất đều, biết chính xác đã quay bao nhiêu. Dùng cho máy in 3D, máy cắt và robot cần quay chính xác.',
    kichThuoc: [so('canh', 'Cạnh mặt vuông', 42.3, 20, 90, 'hang', L.nema), so('than', 'Thân dài', 48, 15, 120, 'hang', L.nema), so('truc', 'Đường kính trục', 5, 3, 14, 'hang', L.nema), so('daiTruc', 'Trục dài', 24, 8, 60, 'chua'), so('a', 'Khoảng cách lỗ vít M3', 31, 14, 80, 'tham-khao', L.mint), so('vong', 'Gờ tròn quanh trục', 22, 8, 60, 'tham-khao', L.mint)],
    thongSo: [{ ten: 'Mỗi bước', giaTri: '1,8 độ, 200 bước một vòng', nguon: 'hang', link: L.nema }, { ten: 'Khối lượng', giaTri: '350 g', nguon: 'hang', link: L.nema }],
    hinh(k) { const c = n(k, 'canh'), t = n(k, 'than'), a = n(k, 'a') / 2; return [{ k: 'tam', s: [c, c, 8], bo: 4, lo: [[-a, -a, 3], [a, -a, 3], [-a, a, 3], [a, a, 3]], p: [0, 0, -8], m: '#c0c5c8' }, { k: 'tam', s: [c, c, t - 16], bo: 6, p: [0, 0, 8 - t], m: '#2b2f33' }, { k: 'tam', s: [c, c, 8], bo: 4, p: [0, 0, -t], m: '#c0c5c8' }, { k: 'tru', d: n(k, 'vong'), h: 2, m: '#c0c5c8' }, { k: 'tru', d: n(k, 'truc'), h: n(k, 'daiTruc'), m: '#8e9699' }]; },
    diem: (k) => [diem('truc', 'Trục động cơ', 'truc', [0, 0, n(k, 'daiTruc')], LEN, NGANG, n(k, 'truc'), { kieu: 'D', dai: n(k, 'daiTruc'), quay: { min: -360, max: 360, giua: 0 } }), diem('mat', 'Mặt trước có bốn lỗ vít', 'bich', [0, 0, 0], LEN, NGANG, 3, { mau: { a: n(k, 'a'), b: n(k, 'a'), vong: n(k, 'vong') } })],
  },
  {
    loai: 'dong-co-28byj', ten: 'Động cơ bước 28BYJ-48', kyHieu: 'DB', nhom: 'Động cơ', chucNang: 'Động cơ bước nhỏ, rẻ, chạy 5 V. Quay chậm, hợp với bài tập và cơ cấu nhẹ.',
    kichThuoc: [so('dk', 'Đường kính thân', 28, 15, 60, 'tham-khao', L.byj), so('cao', 'Thân dày', 19, 8, 60, 'tham-khao', L.byj2), so('truc', 'Đường kính trục', 5, 3, 10, 'tham-khao', L.byj), so('daiTruc', 'Trục và cổ dài', 10, 5, 40, 'tham-khao', L.byj), so('a', 'Khoảng cách hai lỗ vít', 35, 20, 70, 'tham-khao', L.byj), so('lech', 'Trục lệch khỏi tâm', 8, 0, 20, 'chua')],
    thongSo: [{ ten: 'Điện áp', giaTri: '5 V', nguon: 'tham-khao', link: L.byj }, { ten: 'Tỉ số hộp số', giaTri: '1:64', nguon: 'tham-khao', link: 'https://cdn.shopify.com/s/files/1/0015/7571/4865/files/datasheet_28BYJ-48.pdf' }, { ten: 'Khối lượng', giaTri: '37 g', nguon: 'tham-khao', link: L.byj2 }],
    hinh(k) { const d = n(k, 'dk'), c = n(k, 'cao'), a = n(k, 'a'), l = n(k, 'lech'); return [{ k: 'tru', d, h: c, p: [0, 0, -c], m: '#c0c5c8' }, { k: 'tam', s: [a + 7, 7, 1], bo: 3.4, lo: [[-a / 2, 0, 3.5], [a / 2, 0, 3.5]], p: [0, 0, -1], m: '#c0c5c8' }, { k: 'hop', s: [14, 6, 16], p: [0, -d / 2 - 1, -c + 1], m: '#3f74b5' }, { k: 'tru', d: 9, h: 1.5, p: [0, l, 0], m: '#c0c5c8' }, { k: 'tru', d: n(k, 'truc'), h: n(k, 'daiTruc'), p: [0, l, 0], m: '#d9b24a' }]; },
    diem: (k) => [diem('truc', 'Trục động cơ', 'truc', [0, n(k, 'lech'), n(k, 'daiTruc')], LEN, NGANG, n(k, 'truc'), { kieu: '2D', dai: n(k, 'daiTruc') - 1.5, quay: { min: -360, max: 360, giua: 0 } }), diem('mat', 'Mặt trước có hai tai vít', 'bich', [0, 0, 0], LEN, NGANG, 3, { mau: { a: n(k, 'a'), b: 0, vong: 9, lech: n(k, 'lech') } })],
  },
  giaL({ loai: 'gia-n20', ten: 'Giá đỡ động cơ N20', mau: { a: 9, b: 0, vong: 4.6 }, ren: 1.6, nguon: 'chua', rong: 26, sau: 18, loDe: 10, chucNang: 'Giữ động cơ N20 vào sàn xe, trục chĩa ra ngoài để lắp bánh.' }),
  giaL({ loai: 'gia-nema17', ten: 'Giá đỡ NEMA 17', mau: { a: 31, b: 31, vong: 22.6 }, ren: 3, nguon: 'tham-khao', link: L.mint, rong: 46, sau: 40, loDe: 30, tamCao: 21.5, chucNang: 'Giữ động cơ bước NEMA 17 vào khung.' }),
  giaL({ loai: 'gia-28byj', ten: 'Giá đỡ 28BYJ-48', mau: { a: 35, b: 0, vong: 9.6, lech: 8 }, ren: 3, nguon: 'tham-khao', link: L.byj, rong: 46, sau: 24, loDe: 30, tamCao: 15, chucNang: 'Giữ động cơ bước 28BYJ-48 vào khung.' }),
  banhXe('banh-xe', 'Bánh xe 42 × 19 mm', 42, 19, '19 g một bánh', L.banh42),
  banhXe('banh-xe-nho', 'Bánh xe 32 × 7 mm', 32, 7, 'khoảng 3 g một bánh', L.banh32),
  {
    loai: 'bi-cau', ten: 'Bánh bi đa hướng', kyHieu: 'BB', nhom: 'Bánh xe', chucNang: 'Viên bi lăn được mọi hướng, đỡ phần đầu hoặc đuôi của xe hai bánh cho khỏi đổ.',
    kichThuoc: [so('cao', 'Chiều cao', 16, 8, 60, 'chua'), so('bi', 'Đường kính bi', 12, 5, 40, 'chua'), so('a', 'Khoảng cách hai lỗ vít', 20, 10, 60, 'chua'), chon('ren', 'Cỡ lỗ', '3', REN, 'chua')],
    thongSo: [{ ten: 'Cỡ', giaTri: 'Có nhiều cỡ, hãy chọn loại cao bằng khoảng hở dưới sàn xe', nguon: 'chua' }],
    hinh(k) { const a = n(k, 'a'), b = n(k, 'bi'), c = n(k, 'cao'); return [{ k: 'tam', s: [a + 8, b + 4, 2], bo: 3, p: [0, 0, -2], lo: [[-a / 2, 0, loKhoan(n(k, 'ren'))], [a / 2, 0, loKhoan(n(k, 'ren'))]], m: '#3a4145' }, { k: 'tru', d: b + 3, h: Math.max(1, c - 2 - b * 0.4), p: [0, 0, -2 - Math.max(1, c - 2 - b * 0.4)], m: '#3a4145' }, { k: 'bi', d: b, p: [0, 0, -c + b / 2], m: '#c0c5c8' }]; },
    diem: (k) => [...loThong('l1', 'Lỗ 1', -n(k, 'a') / 2, 0, -2, 0, n(k, 'ren')), ...loThong('l2', 'Lỗ 2', n(k, 'a') / 2, 0, -2, 0, n(k, 'ren'))],
  },
  {
    loai: 'truc', ten: 'Trục thép', kyHieu: 'TR', nhom: 'Trục và khớp nối', chucNang: 'Truyền chuyển động quay từ động cơ tới bánh, hoặc làm thanh dẫn cho con trượt.',
    kichThuoc: [so('dk', 'Đường kính', 5, 2, 20), so('dai', 'Chiều dài', 80, 10, 400), chon('kieu', 'Dạng trục', 'tron', TRUC)],
    thongSo: [{ ten: 'Cỡ hay gặp', giaTri: '3, 4, 5, 6 và 8 mm', nguon: 'tham-khao' }],
    hinh: (k) => [{ k: 'tru', d: n(k, 'dk'), h: n(k, 'dai'), p: [0, 0, -n(k, 'dai') / 2], m: '#b8bdbf' }, ...(k.kieu === 'tron' ? [] : [{ k: 'hop', s: [n(k, 'dk') * 0.7, 0.2, n(k, 'dai')], p: [0, n(k, 'dk') * 0.45, -n(k, 'dai') / 2], m: '#6d7578' } as Khoi])],
    diem: (k) => { const them = { kieu: k.kieu as KieuTruc, dai: n(k, 'dai') }, h = n(k, 'dai') / 2; return [diem('dau1', 'Đầu trục 1', 'truc', [0, 0, h], LEN, NGANG, n(k, 'dk'), them), diem('dau2', 'Đầu trục 2', 'truc', [0, 0, -h], XUONG, NGANG, n(k, 'dk'), them)]; },
  },
  {
    loai: 'khop-noi', ten: 'Khớp nối trục', kyHieu: 'KN', nhom: 'Trục và khớp nối', chucNang: 'Nối trục động cơ với một trục khác, hai đầu có thể khác cỡ.',
    kichThuoc: [so('dk', 'Đường kính ngoài', 18, 8, 50, 'tham-khao', L.noi), so('dai', 'Chiều dài', 25, 10, 80, 'tham-khao', L.noi), so('lo1', 'Lỗ đầu 1', 5, 2, 20, 'tham-khao', L.noi), so('lo2', 'Lỗ đầu 2', 5, 2, 20, 'tham-khao', L.noi)],
    thongSo: [{ ten: 'Cách giữ', giaTri: 'Vít hãm ép vào trục, dùng được cho trục tròn và trục chữ D', nguon: 'tham-khao' }],
    hinh(k) { const d = n(k, 'dk'), h = n(k, 'dai') / 2; return [{ k: 'tam', s: [d, d, h], tron: true, lo: [[0, 0, n(k, 'lo1')]], p: [0, 0, -h], m: '#c0c5c8' }, { k: 'tam', s: [d, d, h], tron: true, lo: [[0, 0, n(k, 'lo2')]], m: '#d3d7d9' }, { k: 'tru', d: 3, h: 0.4, p: [d / 2, 0, h * 0.6], r: [0, 90, 0], m: '#4d5558' }, { k: 'tru', d: 3, h: 0.4, p: [d / 2, 0, -h * 0.6], r: [0, 90, 0], m: '#4d5558' }]; },
    diem: (k) => { const h = n(k, 'dai') / 2, them = { kieu: 'tron' as const, dai: h }; return [diem('lo1', 'Lỗ đầu 1', 'lo-truc', [0, 0, -h], XUONG, NGANG, n(k, 'lo1'), them), diem('lo2', 'Lỗ đầu 2', 'lo-truc', [0, 0, h], LEN, NGANG, n(k, 'lo2'), them)]; },
  },
  {
    loai: 'mat-bich', ten: 'Mặt bích trục', kyHieu: 'MB', nhom: 'Trục và khớp nối', chucNang: 'Gắn chặt trục vào một tấm phẳng: trục cắm vào giữa, bốn lỗ bắt vít vào tấm.',
    kichThuoc: [so('dk', 'Đường kính mặt', 28, 16, 60, 'chua'), so('lo', 'Lỗ trục', 5, 2, 12, 'chua'), so('vong', 'Khoảng cách hai lỗ vít đối diện', 20, 10, 50, 'chua'), chon('ren', 'Cỡ lỗ', '3', REN, 'chua')],
    thongSo: [{ ten: 'Cỡ', giaTri: 'Mỗi nơi bán một khác, hãy đo món thật', nguon: 'chua' }],
    hinh(k) { const d = n(k, 'dk'), l = n(k, 'lo'), v = n(k, 'vong') / 2, lk = loKhoan(n(k, 'ren')); return [{ k: 'tam', s: [d, d, 3], tron: true, lo: [[0, 0, l], [v, 0, lk], [-v, 0, lk], [0, v, lk], [0, -v, lk]], m: '#c0c5c8' }, { k: 'tam', s: [l + 6, l + 6, 9], tron: true, lo: [[0, 0, l]], p: [0, 0, 3], m: '#c0c5c8' }]; },
    diem: (k) => { const v = n(k, 'vong') / 2, r = n(k, 'ren'); return [diem('lo', 'Lỗ trục', 'lo-truc', [0, 0, 12], LEN, NGANG, n(k, 'lo'), { kieu: 'tron', dai: 12 }), ...([[v, 0], [-v, 0], [0, v], [0, -v]] as const).flatMap(([x, y], i) => loThong(`l${i + 1}`, `Lỗ vít ${i + 1}`, x, y, 0, 3, r))]; },
  },
  {
    loai: 'con-truot', ten: 'Con trượt trên trục', kyHieu: 'CT', nhom: 'Trục và khớp nối', chucNang: 'Trượt dọc theo trục tròn, dùng cho khớp trượt như bàn nâng, tay kéo dài.',
    kichThuoc: [so('dai', 'Chiều dài', 20, 10, 60), so('rong', 'Bề ngang', 26, 16, 60), so('cao', 'Chiều cao', 14, 8, 40), so('lo', 'Lỗ trục', 5, 2, 12), chon('ren', 'Cỡ lỗ bắt vít', '3', REN), mauTam('#3a4145')],
    thongSo: [{ ten: 'Cách làm', giaTri: 'Tự in 3D, lồng thêm ổ trượt nếu cần nhẹ', nguon: 'tu-chon' }],
    // Lỗ trục chạy dọc theo Z, mặt bắt vít là mặt +Y
    hinh(k) { const c = n(k, 'cao'), y = n(k, 'rong') / 2 - 4; return [{ k: 'tam', s: [n(k, 'rong'), c, n(k, 'dai')], bo: 2, lo: [[0, 0, n(k, 'lo') + 0.2]], m: String(k.mau) }, ...[-y, y].map((x): Khoi => ({ k: 'tru', d: loKhoan(n(k, 'ren')), h: 0.1, p: [x, c / 2, n(k, 'dai') / 2], r: [-90, 0, 0], m: '#111516' }))]; },
    diem(k) { const c = n(k, 'cao') / 2, x = n(k, 'rong') / 2 - 4, them = { kieu: 'tron' as const, dai: n(k, 'dai'), xuyen: true }, r = n(k, 'ren'); return [diem('lo1', 'Lỗ trục, mặt dưới', 'lo-truc', [0, 0, 0], XUONG, NGANG, n(k, 'lo'), them), diem('lo2', 'Lỗ trục, mặt trên', 'lo-truc', [0, 0, n(k, 'dai')], LEN, NGANG, n(k, 'lo'), them), diem('v1', 'Lỗ vít 1', 'lo', [-x, c, n(k, 'dai') / 2], [0, 1, 0], NGANG, r), diem('v2', 'Lỗ vít 2', 'lo', [x, c, n(k, 'dai') / 2], [0, 1, 0], NGANG, r)]; },
  },
  {
    loai: 'tay-gap', ten: 'Tay gắp hai ngón', kyHieu: 'TG', nhom: 'Tay gắp', chucNang: 'Hai ngón trượt song song để kẹp đồ vật. Có chỗ lắp servo nhỏ để kéo hai ngón.',
    luuY: 'Đây là mẫu do M-Lab vẽ, chưa phải sản phẩm của hãng nào. Servo lắp vào chưa tự kéo ngón, bạn kéo thanh “Mở ngón” để xem chuyển động.',
    kichThuoc: [{ id: 'mo', ten: 'Mở ngón', kieu: 'so', macDinh: 20, min: 0, max: 40, nguon: 'tu-chon', khop: true, giaiThich: 'Khe hở giữa hai ngón' }, so('dai', 'Ngón dài', 40, 15, 100), so('moMax', 'Mở rộng nhất', 40, 10, 40), chon('ren', 'Cỡ lỗ gắn vào cánh tay', '2', REN), so('buoc', 'Khoảng cách hai lỗ gắn', 10, 5, 30), mauTam('#3a4145')],
    thongSo: [{ ten: 'Servo phù hợp', giaTri: 'SG90 hoặc MG90S', nguon: 'tu-chon' }],
    // Bàn tay nằm trong mặt X, Y. Gắn vào cánh tay ở phía -X, ngón chĩa về +X, trượt theo Y
    hinh(k) { const lk = loKhoan(n(k, 'ren')), b = n(k, 'buoc'), m = String(k.mau); return [{ k: 'tam', s: [34, 62, 3], bo: 3, lo: [[9, -13.75, 2.3], [9, 13.75, 2.3]], khe: [[9, 0, 12.8, 23.6]], m }, { k: 'tam', s: [b + 12, 14, 3], bo: 3, p: [-17 - b / 2, 0, 0], lo: [[-b / 2, 0, lk], [b / 2, 0, lk]], m }, { k: 'hop', s: [5, 62, 5], p: [14.5, 0, 3], m: '#b8bdbf' }]; },
    dong(k) { const y = n(k, 'mo') / 2, d = n(k, 'dai'); return [1, -1].map((s) => ({ hinh: [{ k: 'hop', s: [7, 9, 7], p: [14.5, s * 4.5, 3], m: '#c4573a' }, { k: 'hop', s: [d, 4, 9], p: [18 + d / 2, s * 2, 2], m: '#c4573a' }, { k: 'hop', s: [d * 0.6, 0.5, 8], p: [18 + d * 0.68, s * 0.2, 2.5], m: '#2b2f33' }], dich: [0, s * y, 0] as V3 })); },
    diem(k) { const b = n(k, 'buoc'), r = n(k, 'ren'), mau: MauLo = { a: 27.5, b: 0, dai: 23.6, rong: 12.8 }; return [diem('hoc-t', 'Chỗ lắp servo, mặt trên', 'hoc', [9, 0, 3], LEN, [0, 1, 0], 2, { mau }), diem('hoc-s', 'Chỗ lắp servo, mặt dưới', 'hoc', [9, 0, 0], XUONG, [0, 1, 0], 2, { mau }), ...loThong('l1', 'Lỗ gắn 1', -17 - b, 0, 0, 3, r), ...loThong('l2', 'Lỗ gắn 2', -17, 0, 0, 3, r)]; },
  },
  {
    loai: 'esp32', ten: 'Bo ESP32 DevKit V1', kyHieu: 'U', nhom: 'Bo mạch', chucNang: 'Bộ não của robot, có WiFi và Bluetooth. Ở đây dùng để xem chỗ đặt và chỗ bắt vít.',
    luuY: 'Có bản không có lỗ vít. Cỡ bo và vị trí lỗ mỗi xưởng một khác, hãy đo bo của bạn. Lập trình bo ở phòng Điện tử.',
    kichThuoc: [so('dai', 'Chiều dài', 51.8, 40, 70, 'tham-khao', L.esp), so('rong', 'Chiều rộng', 28.2, 20, 40, 'tham-khao', L.esp), so('a', 'Khoảng cách lỗ theo chiều dài', 47, 30, 66, 'chua'), so('b', 'Khoảng cách lỗ theo chiều rộng', 23.5, 15, 36, 'chua')],
    thongSo: [{ ten: 'Cỡ ở nguồn khác', giaTri: '51 × 28 mm và 52 × 28 mm', nguon: 'tham-khao', link: 'https://electricalflux.com/mcu-projects/esp32-dimensions-pcb-footprint-carrier-build' }],
    hinh(k) { const d = n(k, 'dai'), r = n(k, 'rong'), a = n(k, 'a') / 2, b = n(k, 'b') / 2; return [{ k: 'tam', s: [d, r, 1.6], bo: 2, lo: [[-a, -b, 3.2], [a, -b, 3.2], [-a, b, 3.2], [a, b, 3.2]], m: '#23272a' }, { k: 'hop', s: [18, 16, 3.2], p: [d / 2 - 15, 0, 1.6], m: '#c0c5c8' }, { k: 'hop', s: [6, 16, 0.4], p: [d / 2 - 3, 0, 1.6], m: '#111516' }, { k: 'hop', s: [6, 8, 2.8], p: [-d / 2 + 2.5, 0, 1.6], m: '#b8bdbf' }, ...[-1, 1].map((s): Khoi => ({ k: 'hop', s: [38, 2.5, 2.5], p: [0, s * (r / 2 - 1.5), -2.5], m: '#111516' }))]; },
    diem: (k) => boLo(1.6, [[-n(k, 'a') / 2, -n(k, 'b') / 2], [n(k, 'a') / 2, -n(k, 'b') / 2], [-n(k, 'a') / 2, n(k, 'b') / 2], [n(k, 'a') / 2, n(k, 'b') / 2]]),
  },
  {
    loai: 'arduino-uno', ten: 'Bo Arduino Uno R3', kyHieu: 'U', nhom: 'Bo mạch', chucNang: 'Bộ não của robot, dễ học. Ở đây dùng để xem chỗ đặt và chỗ bắt vít.',
    luuY: 'Bốn lỗ của bo không cùng một hàng, nên lưới lỗ đều của tấm khung chỉ khớp được một lỗ. Muốn bắt chắc phải khoan thêm. Lập trình bo ở phòng Điện tử.',
    kichThuoc: [so('dai', 'Chiều dài', 68.6, 60, 110, 'hang', L.uno), so('rong', 'Chiều rộng', 53.4, 45, 60, 'hang', L.uno)],
    thongSo: [{ ten: 'Lỗ vít', giaTri: '3,2 mm, dùng vít M3', nguon: 'tham-khao', link: L.unoLo }, { ten: 'Vị trí lỗ 1, 2, 3', giaTri: 'theo số đo của bo Arduino', nguon: 'tham-khao', link: L.unoLo }, { ten: 'Vị trí lỗ 4 (cạnh giắc nguồn)', giaTri: 'chưa tìm được nguồn chắc chắn', nguon: 'chua' }],
    hinh(k) { const d = n(k, 'dai'), r = n(k, 'rong'); return [{ k: 'tam', s: [d, r, 1.6], bo: 1.5, lo: loUno(k).map(([x, y]) => [x, y, 3.2]), m: '#1d6f8a' }, { k: 'hop', s: [16, 12, 10.9], p: [-d / 2 + 2, r / 2 - 15, 1.6], m: '#c0c5c8' }, { k: 'hop', s: [14, 9, 10.9], p: [-d / 2 + 5, -r / 2 + 8, 1.6], m: '#111516' }, { k: 'hop', s: [35, 8, 4], p: [d / 2 - 21, -r / 2 + 14, 1.6], m: '#23272a' }, { k: 'hop', s: [46, 2.5, 8.5], p: [d / 2 - 28, r / 2 - 2.8, 1.6], m: '#111516' }, { k: 'hop', s: [37, 2.5, 8.5], p: [d / 2 - 23, -r / 2 + 2.8, 1.6], m: '#111516' }]; },
    diem: (k) => boLo(1.6, loUno(k)),
  },
];

function loCanh(k: KT): [number, number][] {
  const t = n(k, 'tay') - 3, b = n(k, 'buoc');
  const xs = [t, t - b].filter((x, i) => i === 0 || x >= 5.5);
  return (k.dang === 'mot' ? xs : [...xs, ...xs.map((x) => -x)]).map((x, i) => [i + 1, x]);
}
const loUno = (k: KT): [number, number][] => ([[15.24, 50.8], [66.04, 35.56], [66.04, 7.62], [13.97, 2.54]] as const).map(([x, y]) => [x - n(k, 'dai') / 2, y - n(k, 'rong') / 2]);
const boLo = (day: number, ds: [number, number][]) => ds.flatMap(([x, y], i) => loThong(`l${i + 1}`, `Lỗ vít ${i + 1}`, x, y, 0, day, 3));

export const NHOM = [...new Set(DANH_MUC.map((l) => l.nhom))];
const BANG = new Map(DANH_MUC.map((l) => [l.loai, l]));
export const timLoai = (loai: string) => BANG.get(loai);
export const ktMacDinh = (l: LoaiMon): KT => Object.fromEntries(l.kichThuoc.map((k) => [k.id, k.macDinh]));
