import type { BanThietKe } from '../kieu';
import { chayChuongTrinh, cheDoChan, type Chay, type CheDo, type Hoi, type Lenh } from '../khoi-lenh/thong-dich';
import { kiemTra, type ThongDiep } from './kiem-tra';
import { VI_DIEU_KHIEN, chuanBi, giaiMach, type BoNho, type BoTinh, type CheChan, type KetQua } from './mach';

/** Số lệnh tối đa mỗi nhịp, để chương trình lặp không nghỉ không làm đứng máy. */
const TOI_DA_LENH = 400;
/** Hai lần tính mạch cách nhau ít nhất chừng này, trừ khi chương trình cần đọc chân. */
const NGHI_TINH = 45;

interface Bo { id: string; loai: string; cd: CheDo; ct: BanThietKe['linhKien'][number]['chuongTrinh']; may: Chay | null; tra: number; luc: number; hong: string }

/** Máy chạy mô phỏng: cho thời gian trôi, chạy chương trình từng bo mạch và tính lại mạch khi có thay đổi. */
export class MayChay {
  kq!: KetQua;
  bao: ThongDiep[] = [];
  manHinh: { bo: string; chu: string }[] = [];
  thoiGian = 0;
  /** Tăng sau mỗi lần tính xong */
  lan = 0;
  private nho: BoNho = {};
  private nhan: Record<string, boolean> = {};
  private gpio: Record<string, Record<string, CheChan>> = {};
  private ban: BanThietKe;
  private mach: ReturnType<typeof chuanBi>;
  private bo: Bo[];
  private ban_doi = true;
  private lanTinh = -1e9;
  private baoCamBien = new Map<string, ThongDiep>();

  constructor(ban: BanThietKe, private tinh: BoTinh) {
    this.ban = ban;
    this.mach = chuanBi(ban);
    this.bo = ban.linhKien.filter((l) => VI_DIEU_KHIEN[l.loai]).map((l) => ({ id: l.id, loai: l.loai, ct: l.chuongTrinh, cd: cheDoChan(l.chuongTrinh), may: null, tra: 0, luc: 0, hong: '' }));
  }
  /** Cầu chì vừa được thay: quên việc nó đã đứt, kể cả khi đang tính dở */
  private thay = new Set<string>();
  /** Đổi thông số (gạt công tắc, kéo thanh cảm biến) mà không khởi động lại. */
  doiBan(ban: BanThietKe) {
    ban.linhKien.forEach((l, i) => { if (l.loai === 'cau-chi' && l.thongSo.trangThai === 'tot' && this.ban.linhKien[i]?.thongSo.trangThai === 'dut') this.thay.add(l.id); });
    this.ban = ban; this.mach = chuanBi(ban); this.ban_doi = true;
  }
  giuNut(id: string, giu: boolean) { this.nhan = { ...this.nhan, [id]: giu }; this.ban_doi = true; }

  private vao = (echo?: Record<string, boolean>) => ({ nhan: this.nhan, gpio: this.gpio, echo });
  private async giai() {
    for (let i = 0; i < 4; i++) {
      this.ban_doi = false;
      for (const id of this.thay) delete this.nho[id];
      this.thay.clear();
      const { kq, nho } = await giaiMach(this.mach, this.vao(), this.tinh, this.nho);
      this.kq = kq; for (const id of this.thay) kq.bat[id] = false;
      this.nho = nho; this.lanTinh = this.thoiGian; this.lan++;
      // Bo mạch vừa có điện thì chạy lại từ đầu, mất điện thì dừng
      let doi = false;
      for (const b of this.bo) {
        const chay = kq.bat[b.id] && !b.hong && !!b.ct;
        if (chay && !b.may) {
          b.may = chayChuongTrinh(b.ct!); b.tra = 0; b.luc = this.thoiGian; doi = true;
          this.gpio = { ...this.gpio, [b.id]: Object.fromEntries([...b.cd.ra.map((c) => [c, { ra: true, muc: 0 }] as const), ...b.cd.vao.map((c) => [c, { ra: false, keoLen: false }] as const), ...b.cd.keoLen.map((c) => [c, { ra: false, keoLen: true }] as const)]) };
        } else if (!chay && b.may) { b.may = null; this.gpio = { ...this.gpio, [b.id]: {} }; doi = true; }
      }
      if (!doi) break;
    }
    this.soat();
  }
  /** Mạch có chương trình thì lỗi có thể chỉ hiện trong chớp mắt (LED nháy). Giữ lại 1,5 giây để kịp đọc. */
  private giuLoi = new Map<string, { luc: number; t: ThongDiep }>();
  private soat() {
    const them: ThongDiep[] = [...this.baoCamBien.values()];
    for (const b of this.bo) {
      const ten = this.ten(b.id);
      if (b.hong) them.push({ muc: 'loi', lk: b.id, tieuDe: `${ten}: chương trình bị dừng`, chiTiet: b.hong });
      else if (!b.ct) them.push({ muc: 'goi-y', lk: b.id, tieuDe: `${ten} chưa có chương trình`, chiTiet: 'Dừng mô phỏng, chọn bo mạch này rồi bấm “Lập trình bằng khối lệnh”.' });
    }
    this.bao = [...them.filter((x) => x.muc === 'loi'), ...kiemTra(this.ban, this.kq), ...them.filter((x) => x.muc !== 'loi')];
    if (!this.bo.some((b) => b.ct)) return;
    const khoa = (t: ThongDiep) => `${t.lk}|${t.tieuDe}`;
    for (const t of this.bao) this.giuLoi.set(khoa(t), { luc: this.thoiGian, t });
    const thu = { loi: 0, 'canh-bao': 1, 'goi-y': 2 };
    this.bao = [...this.giuLoi.values()].filter((x) => x.t.muc !== 'goi-y' || x.luc === this.thoiGian).map((x) => x.t).sort((a, b) => thu[a.muc] - thu[b.muc]);
  }
  private ten = (id: string) => this.ban.linhKien.find((l) => l.id === id)!.ten;

  private async dap(b: Bo, h: Hoi): Promise<number> {
    if (this.ban_doi) await this.giai();
    const v = (c: string) => this.kq.ap[`${b.id}/${c}`] - this.kq.ap[`${b.id}/GND1`];
    const vdd = VI_DIEU_KHIEN[b.loai].ap;
    if (h.hoi === 'so') return Number(v(h.chan) > vdd / 2);
    if (h.hoi === 'nut') return Number(v(h.chan) < vdd / 2);
    if (h.hoi === 'analog') { const max = b.loai === 'esp32' ? 4095 : 1023; return Math.round(Math.min(1, Math.max(0, v(h.chan) / vdd)) * max); }
    const m = this.mach.mang, u = (id: string) => this.kq.ap[`${id}/vcc`] - this.kq.ap[`${id}/gnd`];
    const cungDat = (id: string) => m.cungDiem([id, 'gnd'], [b.id, 'GND1']) || Math.abs(this.kq.ap[`${id}/gnd`] - this.kq.ap[`${b.id}/GND1`]) < 0.2;
    const khoa = JSON.stringify([b.id, h]);
    const thay = (gt: number | null, tieuDe: string, chiTiet: string) => {
      if (gt === null) this.baoCamBien.set(khoa, { muc: 'canh-bao', lk: b.id, tieuDe, chiTiet }); else this.baoCamBien.delete(khoa);
      return gt ?? NaN;
    };
    if (h.hoi === 'cach') {
      for (const l of this.ban.linhKien) {
        if (l.loai !== 'cam-bien-khoang-cach' || !m.cungDiem([l.id, 'trig'], [b.id, h.trig]) || !cungDat(l.id) || !(u(l.id) >= 4.5 && u(l.id) < 6)) continue;
        const { kq } = await giaiMach(this.mach, this.vao({ [l.id]: true }), this.tinh, this.nho);
        if (kq.ap[`${b.id}/${h.echo}`] - kq.ap[`${b.id}/GND1`] > vdd * 0.6) return thay(Number(l.thongSo.khoangCach), '', '');
      }
      return thay(null, `${this.ten(b.id)} không đọc được khoảng cách`, `Chương trình dùng TRIG ở ${h.trig} và ECHO ở ${h.echo}, nhưng không có cảm biến HC-SR04 nào nối đúng hai chân này và có đủ 5 V.`);
    }
    const l = this.ban.linhKien.find((x) => x.loai === 'cam-bien-nhiet' && m.cungDiem([x.id, 'sda'], [b.id, h.chan]) && cungDat(x.id) && u(x.id) >= 3 && u(x.id) < 6);
    return thay(l ? Number(l.thongSo[h.hoi === 'am' ? 'doAm' : 'nhietDo']) : null, `${this.ten(b.id)} không đọc được DHT22`, `Chương trình đọc DHT22 ở chân ${h.chan}, nhưng không có cảm biến nào nối chân SDA vào đó và có đủ điện.`);
  }

  private async chayBo(b: Bo) {
    for (let dem = 0; b.may && b.luc <= this.thoiGian; ) {
      let l: Lenh;
      try { l = b.may.next(b.tra).value as Lenh; } catch (e) { b.hong = (e as Error).message; b.may = null; this.gpio = { ...this.gpio, [b.id]: {} }; this.ban_doi = true; return; }
      if ('nhip' in l) { if (++dem > TOI_DA_LENH) { b.luc = this.thoiGian + 0.001; return; } }
      else if ('cho' in l) b.luc += l.cho;
      else if ('in' in l) this.manHinh = [...this.manHinh.slice(-99), { bo: this.ten(b.id), chu: l.in }];
      else if ('ghi' in l) {
        const cu = this.gpio[b.id][l.ghi];
        if (!cu?.ra || cu.muc !== l.muc) { this.gpio = { ...this.gpio, [b.id]: { ...this.gpio[b.id], [l.ghi]: { ra: true, muc: l.muc } } }; this.ban_doi = true; }
      } else b.tra = await this.dap(b, l);
    }
  }
  /** Cho thời gian mô phỏng trôi thêm `ms` mili giây. */
  async buoc(ms: number) {
    if (!this.kq) await this.giai();
    this.thoiGian += ms;
    const cu = this.baoCamBien.size, giu = this.giuLoi.size;
    for (const [k, x] of this.giuLoi) if (this.thoiGian - x.luc > 1500 && this.lanTinh > x.luc) this.giuLoi.delete(k);
    for (const b of this.bo) await this.chayBo(b);
    if (this.ban_doi && this.thoiGian - this.lanTinh >= NGHI_TINH) await this.giai();
    else if (cu !== this.baoCamBien.size || giu !== this.giuLoi.size) { this.soat(); this.lan++; }
  }
}
