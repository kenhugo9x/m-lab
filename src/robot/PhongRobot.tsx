import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BieuTuong } from '../giao-dien/BieuTuong';
import { BaiLamRobot, BangKhop, HuongDan, tenDiem, ThongSoRobot } from './BangRobot';
import { Canh, type NhanDiem } from './canh';
import { bao, dungRobot } from './kho';
import { cum, daDung, diemCua, diemVaoTruc, timDiem, xetHop } from './lap-rap';
import { BangChay, ThanhChay } from './BangChay';
import { BaoSuc } from './BangSuc';
import { ThanhDiem } from './BangDiem';
import { dongDiem, dungDiem } from './diem';
import { roiPhong } from './dieu-hanh';
import { dungThu } from './thu';
import { ThuVienRobot } from './ThuVienRobot';
import './robot.css';

type Bang = 'linh-kien' | 'thong-so' | 'khop' | 'chay' | 'tro-ly' | 'bai';
const TAB: [Bang, string][] = [['linh-kien', 'Linh kiện'], ['thong-so', 'Thông số'], ['khop', 'Khớp'], ['chay', 'Chạy'], ['tro-ly', 'Hướng dẫn'], ['bai', 'Bài làm']];

/** Phòng Robot. Three.js nằm trong gói này nên chỉ được tải khi mở phòng. */
export default function PhongRobot({ dauTrang }: { dauTrang: HTMLElement | null }) {
  const [mo, datMo] = useState<Bang | null>(null), [phai, datPhai] = useState<'thong-so' | 'khop' | 'chay' | 'tro-ly'>('tro-ly');
  const canh = useRef<Canh | null>(null);
  const { ten, luu, sanSang } = dungRobot();
  const dong = () => datMo(null);
  useEffect(() => { void dungRobot.getState().khoiDong(); return () => { dongDiem(); roiPhong(); void dungRobot.getState().luuNgay(); dungRobot.setState({ lap: null }); }; }, []);
  const khung = (id: Bang, tenBang: string, con: ReactNode, an = false) => (
    <section className={`bang bang-${id}${mo === id ? ' mo' : ''}${an ? ' an-may-tinh' : ''}`} aria-label={tenBang}>
      <div className="dau-bang"><h2>{tenBang}</h2><button onClick={dong} aria-label="Đóng bảng"><BieuTuong ten="dong" /></button></div>
      <div className="cuon">{con}</div>
    </section>
  );
  return (
    <>
      {dauTrang && createPortal(<button className="ten-bai" onClick={() => datMo(mo === 'bai' ? null : 'bai')} title="Mở danh sách robot"><b>{ten || 'Robot chưa đặt tên'}</b><small className={luu} role="status">{luu === 'da-luu' ? 'Đã lưu' : luu === 'loi' ? 'Chưa lưu được' : 'Đang lưu…'}</small></button>, dauTrang)}
      <main className="phong phong-robot">
        {khung('linh-kien', 'Linh kiện', <ThuVienRobot dong={dong} canh={() => canh.current} />)}
        {sanSang ? <Ban canh={canh} bangMo={mo} moThongSo={() => { datPhai('thong-so'); datMo('thong-so'); }} moChay={() => { datPhai('chay'); datMo('chay'); }} moKhop={() => { datPhai('khop'); datMo('khop'); }} /> : <div className="ban"><div className="trong">Đang mở bàn robot…</div></div>}
        <div className="cot-phai">
          <div className="tab-phai" role="tablist">{(['thong-so', 'khop', 'chay', 'tro-ly'] as const).map((t) => <button key={t} role="tab" aria-selected={phai === t} onClick={() => datPhai(t)}>{TAB.find((x) => x[0] === t)![1]}</button>)}</div>
          {khung('thong-so', 'Thông số', <ThongSoRobot dong={dong} />, phai !== 'thong-so')}
          {khung('khop', 'Khớp', <BangKhop dong={dong} />, phai !== 'khop')}
          {khung('chay', 'Chạy', <BangChay dong={dong} />, phai !== 'chay')}
          {khung('tro-ly', 'Hướng dẫn', <HuongDan dong={dong} />, phai !== 'tro-ly')}
        </div>
        {khung('bai', 'Bài làm', <BaiLamRobot dong={dong} />)}
      </main>
      <nav className="thanh-duoi" aria-label="Các bảng">{TAB.map(([id, t]) => <button key={id} aria-pressed={mo === id} onClick={() => datMo(mo === id ? null : id)}><BieuTuong ten={id} /><span>{t}</span></button>)}</nav>
      {luu === 'loi' && <div className="ban-moi loi-luu">Robot chưa lưu được trên máy. Vào Bài làm và bấm “Sao lưu thành tệp” để không mất bài.</div>}
    </>
  );
}

function Ban({ canh, bangMo, moThongSo, moChay, moKhop }: { canh: { current: Canh | null }; bangMo: Bang | null; moThongSo(): void; moChay(): void; moKhop(): void }) {
  const s = dungRobot(), chay = dungThu((t) => t.viec !== 'nghi'), chiDiem = dungDiem((t) => t.mo), khung = useRef<HTMLDivElement>(null), [noi, datNoi] = useState(''), [loi, datLoi] = useState(''), [gan, datGan] = useState<NhanDiem[]>([]), [xemCham, datXemCham] = useState(false);
  const chamDiem = (d: NhanDiem) => {
    const kho = dungRobot.getState(); datGan([]); if (!kho.lap) return;
    if (!kho.lap.tu) kho.batDauLap(d.mon, d.diem.id); else if (d.hop) bao(d.hop); else { const m = kho.mon.find((x) => x.id === kho.lap!.mon)!; kho.gan({ mon: m.id, diem: diemVaoTruc(kho.mon, m, timDiem(m, kho.lap.tu)!, d.diem).id }, { mon: d.mon, diem: d.diem.id }); }
  };
  useEffect(() => {
    try { const c = new Canh(khung.current!, (ds) => (ds.length === 1 ? chamDiem(ds[0]) : datGan(ds)), datNoi); canh.current = c; (khung.current as HTMLDivElement & { canh?: Canh }).canh = c; return () => { canh.current = null; c.huy(); }; } catch { datLoi('Máy hoặc trình duyệt này chưa bật được đồ họa 3D (WebGL), nên chưa hiện được bàn robot. Hãy cập nhật Chrome rồi mở lại. Bài của bạn vẫn còn nguyên.'); }
  }, []);
  useEffect(() => datGan([]), [s.lap, s.mon]);
  useEffect(() => {
    const phim = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea,dialog')) return;
      const k = e.key.toLowerCase(), kho = dungRobot.getState(), lenh = e.ctrlKey || e.metaKey, b = e.shiftKey ? 10 : 1, doi = ({ arrowleft: [-b, 0, 0], arrowright: [b, 0, 0], arrowup: [0, b, 0], arrowdown: [0, -b, 0], pageup: [0, 0, b], pagedown: [0, 0, -b] } as Record<string, [number, number, number]>)[k];
      if (lenh && k === 'z') { e.preventDefault(); e.shiftKey ? kho.lamLai() : kho.hoanTac(); }
      else if (lenh && k === 'y') { e.preventDefault(); kho.lamLai(); }
      else if (lenh && k === 'd') { e.preventDefault(); kho.nhanDoi(); }
      else if (lenh && k === 'a') { e.preventDefault(); dungRobot.setState({ chon: kho.mon.map((m) => m.id), lap: null }); }
      else if (lenh) return;
      else if (k === 'delete' || k === 'backspace') kho.xoaChon();
      else if (k === 'escape') dungDiem.getState().mo ? dongDiem() : kho.lap ? kho.huyLap() : kho.chonMot(null, false);
      else if (k === 'r') kho.xoay(2, 90);
      else if (doi && kho.chon.length && !(e.target as HTMLElement).closest('[role=tab],.cuon')) { e.preventDefault(); kho.doi(doi); }
    };
    addEventListener('keydown', phim); return () => removeEventListener('keydown', phim);
  }, []);
  const co = s.chon.length > 0, mot = s.chon.length === 1 ? s.mon.find((m) => m.id === s.chon[0]) : undefined, coGan = s.chon.some((id) => s.mon.find((m) => m.id === id)?.gan);
  const nut = (bieu: string, nhan: string, goiY: string, lam: () => void, tat = false, nhanNut?: boolean) => <button onClick={lam} disabled={tat} aria-label={nhan} title={goiY} aria-pressed={nhanNut}><BieuTuong ten={bieu} /></button>;
  return (
    <div className="ban ban-3d" ref={khung} data-vung="ban">
      {loi && <div className="trong"><b>Chưa mở được bàn 3D</b><span>{loi}</span></div>}
      {!loi && !s.mon.length && <div className="trong"><b>Bàn robot đang trống</b><span>Mở “Linh kiện” rồi bấm vào một món để đặt lên bàn, hoặc mở “Hướng dẫn” để xem robot mẫu.</span></div>}
      <div className="thanh-cong-cu" role="toolbar" aria-label="Công cụ bàn robot">
        {nut('hoan-tac', 'Hoàn tác', 'Hoàn tác (Ctrl+Z)', s.hoanTac, !s.truoc.length)}{nut('lam-lai', 'Làm lại', 'Làm lại (Ctrl+Y)', s.lamLai, !s.sau.length)}<i />
        {nut('chon-nhieu', 'Chọn nhiều', 'Chọn nhiều món', () => { if (!s.chonNhieu) bao('Đang chọn nhiều: bấm từng món để chọn thêm hoặc bỏ chọn.'); s.datChonNhieu(!s.chonNhieu); }, !s.mon.length, s.chonNhieu)}
        {nut('xoay', 'Xoay', 'Xoay 90° quanh trục đứng (R)', () => s.xoay(2, 90), !co)}{nut('nhan-doi', 'Nhân đôi', 'Nhân đôi (Ctrl+D)', s.nhanDoi, !co)}{nut('xoa', 'Xóa', 'Xóa (Delete)', s.xoaChon, !co)}
      </div>
      <div className="huong-nhin" role="group" aria-label="Hướng nhìn">{([['truoc', 'Trước'], ['phai', 'Phải'], ['tren', 'Trên']] as const).map(([h, t]) => <button key={h} aria-label={`Nhìn từ ${t.toLowerCase()}`} onClick={() => canh.current?.nhinTu(h)}>{t}</button>)}</div>
      <div className="thu-phong" role="toolbar" aria-label="Góc nhìn">
        {nut('cong', 'Phóng to', 'Phóng to', () => canh.current?.phong(0.8))}{nut('tru', 'Thu nhỏ', 'Thu nhỏ', () => canh.current?.phong(1.25))}{nut('vua', 'Xem toàn bộ', 'Đưa cả robot vào giữa màn hình', () => canh.current?.vua())}{nut('nha', 'Đặt lại góc nhìn', 'Đặt lại góc nhìn ban đầu', () => canh.current?.datLaiGoc())}
      </div>
      {s.cham.length > 0 && !noi && !s.lap && !chay && (
        <div className="bao-cham"><button className="tom-tat-cham" aria-expanded={xemCham} onClick={() => datXemCham(!xemCham)}>{s.cham.length} chỗ xuyên vào nhau{xemCham ? '' : ', bấm để xem'}</button>
          {xemCham && <ul>{s.cham.slice(0, 30).map((c) => { const t = (id: string) => s.mon.find((m) => m.id === id)?.ten; return t(c.a) && t(c.b) && <li key={c.a + c.b}><button onClick={() => dungRobot.setState({ chon: [c.a, c.b], lap: null })}>{t(c.a)} và {t(c.b)}, sâu khoảng {String(c.sau).replace('.', ',')} mm</button></li>; })}</ul>}
        </div>
      )}
      {noi && <div className={`goi-y-noi${noi.startsWith('Thả') ? '' : ' chua'}`} role="status">{noi}</div>}
      {s.lap ? <DangLapBang ds={gan} chon={chamDiem} boDs={() => datGan([])} /> : <div className={`chan-ban${chiDiem ? ' co-diem' : ''}`}>{chiDiem ? <ThanhDiem moKhop={moKhop} /> : <BaoSuc mo={moKhop} />}<ThanhChay moChay={moChay} />{co && !bangMo && !chay && !chiDiem && (
        <div className="thanh-mon"><b>{mot ? mot.ten : `${s.chon.length} món`}</b>
          {mot && diemCua(mot).length > 0 && <button className="chinh" onClick={() => s.batDauLap(mot.id)}><BieuTuong ten="lap" />Lắp</button>}
          <button disabled={!coGan} title={coGan ? 'Tháo khỏi món đang gắn' : 'Món này không gắn vào món nào'} onClick={s.thaoChon}><BieuTuong ten="thao" />Tháo</button>
          <button onClick={moThongSo}>Thông số</button>
        </div>
      )}</div>}
    </div>
  );
}

/** Hai bước lắp: chọn điểm trên món thứ nhất, rồi chọn điểm trên món khác. Chạm trên bàn hoặc chọn trong danh sách. */
function DangLapBang({ ds, chon, boDs }: { ds: NhanDiem[]; chon(d: NhanDiem): void; boDs(): void }) {
  const { mon, lap, huyLap, batDauLap } = dungRobot(), m = mon.find((x) => x.id === lap!.mon);
  const tu = m && lap!.tu ? timDiem(m, lap!.tu) : undefined;
  const lua = useMemo<NhanDiem[]>(() => {
    if (!m) return [];
    if (!tu) return diemCua(m).filter((d) => !daDung(mon, m.id, d.id)).map((d) => ({ mon: m.id, diem: d, hop: null }));
    const c = cum(mon, m.id); return mon.filter((x) => !c.has(x.id)).flatMap((x) => diemCua(x).filter((d) => !daDung(mon, x.id, d.id)).map((d) => ({ mon: x.id, diem: d, hop: xetHop(diemVaoTruc(mon, m, tu, d), d) }))).filter((d) => !d.hop);
  }, [mon, lap]);
  const truc = tu && m?.loai.startsWith('canh-servo') ? lua.find((d) => d.diem.loai === 'truc') : undefined;
  if (!m) return null;
  return (
    <div className="chon-chan dang-lap" role="group" aria-label="Lắp ráp">
      <span role="status">{tu ? <><b>Bước 2.</b> Đang giữ {tenDiem(mon, m.id, tu.id)}. {truc ? `Chạm chấm xanh lá ở đầu trục của ${mon.find((x) => x.id === truc.mon)!.ten} để cánh quay được.` : lua.length ? 'Chạm một chấm xanh lá trên món khác.' : 'Trên bàn chưa có chỗ nào vừa với điểm này. Chạm một chấm đỏ để xem lý do, hoặc đặt thêm món phù hợp.'}</> : <><b>Bước 1.</b> Chạm một chấm xanh dương trên {m.ten}.</>}</span>
      {ds.length > 1
        ? <>{ds.map((d) => <button key={`${d.mon}/${d.diem.id}`} onClick={() => chon(d)}>{tenDiem(mon, d.mon, d.diem.id)}</button>)}<button onClick={boDs}>Chạm chỗ khác</button></>
        : lua.length > 0 && <select aria-label={tu ? 'Chọn chỗ lắp' : 'Chọn điểm nối'} value="" onChange={(e) => chon(lua[Number(e.target.value)])}><option value="" disabled>Hoặc chọn trong danh sách ({lua.length})</option>{lua.map((d, i) => <option key={i} value={i}>{tu ? tenDiem(mon, d.mon, d.diem.id) : d.diem.ten}</option>)}</select>}
      <div className="hang-nut">{tu && <button onClick={() => batDauLap(m.id)}>Chọn lại bước 1</button>}<button onClick={huyLap}>Hủy lắp</button></div>
    </div>
  );
}
