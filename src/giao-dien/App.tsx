import { ReactFlowProvider } from '@xyflow/react';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { BanThietKe } from '../phong-dien-tu/BanThietKe';
import { dungKho } from '../trang-thai';
import { BieuTuong } from './BieuTuong';
import { KetQua } from './KetQua';
import { QuanLyBai } from './QuanLyBai';
import { ThongSo } from './ThongSo';
import { ThuVien } from './ThuVien';
import { TroLy } from './TroLy';

const SoanKhoi = lazy(() => import('../khoi-lenh/SoanKhoi'));
const PhongRobot = lazy(() => import('../robot/PhongRobot'));
const SoanMa = lazy(() => import('../khoi-lenh/SoanMa'));

const PHONG = [
  { id: 'dien-tu', ten: 'Điện tử' },
  { id: 'robot', ten: 'Robot' },
  { id: 'co-khi', ten: 'Cơ khí', gd: 4, se: 'lắp bánh răng, trục, ổ bi và xuất tệp để in 3D' },
  { id: 'tu-dong', ten: 'Tự động hóa', gd: 5, se: 'mô phỏng băng tải, xi lanh và bộ điều khiển PLC' },
];
type Bang = 'linh-kien' | 'thong-so' | 'ket-qua' | 'tro-ly' | 'bai';
const TAB: [Bang, string][] = [['linh-kien', 'Linh kiện'], ['thong-so', 'Thông số'], ['ket-qua', 'Kết quả'], ['tro-ly', 'Trợ lý'], ['bai', 'Bài làm']];

/** Ứng dụng cài trên điện thoại thường được mở lại từ bộ nhớ, trình duyệt không tự hỏi bản mới. Hỏi khi quay lại, và mỗi giờ. */
function tuTimBanMoi(r: ServiceWorkerRegistration) {
  let lan = Date.now();
  const hoi = () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine || r.installing || Date.now() - lan < 60_000) return;
    lan = Date.now();
    void r.update().catch(() => {}); // mất mạng thì lần sau hỏi lại
  };
  document.addEventListener('visibilitychange', hoi);
  addEventListener('online', hoi);
  setInterval(hoi, 3_600_000);
}

export function App() {
  const [phong, datPhong] = useState('dien-tu');
  const [mo, datMo] = useState<Bang | null>(null);
  const [phai, datPhai] = useState<'thong-so' | 'tro-ly'>('tro-ly');
  const [dauRobot, datDauRobot] = useState<HTMLElement | null>(null);
  const [soan, datSoan] = useState('');
  const [ma, datMa] = useState('');
  const { ten, luu, thongBao, bao, sanSang } = dungKho();
  const { needRefresh: [coMoi], updateServiceWorker } = useRegisterSW({ onRegisteredSW: (_, r) => r && tuTimBanMoi(r) });
  const p = PHONG.find((x) => x.id === phong)!;
  const dong = () => datMo(null);

  return (
    <ReactFlowProvider>
      <div className="ung-dung">
        <header>
          <h1>M‑Lab</h1>
          <nav aria-label="Các phòng thí nghiệm">{PHONG.map((x) => <button key={x.id} aria-current={x.id === phong ? 'page' : undefined} onClick={() => { datPhong(x.id); dong(); }}>{x.ten}</button>)}</nav>
          {phong === 'robot' ? <div className="dau-robot" ref={datDauRobot} /> : <button className="ten-bai" onClick={() => { datPhong('dien-tu'); datMo(mo === 'bai' ? null : 'bai'); }} title="Mở danh sách bài"><b>{ten || 'Bài chưa đặt tên'}</b><small className={luu} role="status">{luu === 'da-luu' ? 'Đã lưu' : luu === 'loi' ? 'Chưa lưu được' : 'Đang lưu…'}</small></button>}
        </header>

        {phong === 'robot' ? (
          <Suspense fallback={<main className="phong-khoa"><p>Đang mở phòng Robot…</p></main>}><PhongRobot dauTrang={dauRobot} /></Suspense>
        ) : p.gd ? (
          <main className="phong-khoa"><h2>Phòng {p.ten} chưa mở</h2><p>Phòng này sẽ có ở Giai đoạn {p.gd}, dùng để {p.se}.</p><button className="chinh" onClick={() => datPhong('dien-tu')}>Về phòng Điện tử</button></main>
        ) : (
          <main className="phong">
            <Khung id="linh-kien" ten="Linh kiện" mo={mo} dong={dong}><ThuVien dong={dong} /></Khung>
            {sanSang && <BanThietKe bangMo={!!mo} moKetQua={() => datMo('ket-qua')} />}
            <div className="cot-phai">
              <div className="tab-phai" role="tablist">{(['thong-so', 'tro-ly'] as const).map((t) => <button key={t} role="tab" aria-selected={phai === t} onClick={() => datPhai(t)}>{t === 'thong-so' ? 'Thông số' : 'Trợ lý'}</button>)}</div>
              <Khung id="thong-so" ten="Thông số" mo={mo} dong={dong} an={phai !== 'thong-so'}><ThongSo lapTrinh={datSoan} vietMa={datMa} /></Khung>
              <Khung id="tro-ly" ten="Trợ lý" mo={mo} dong={dong} an={phai !== 'tro-ly'}><TroLy dong={dong} /></Khung>
            </div>
            <Khung id="ket-qua" ten="Kết quả" mo={mo} dong={dong}><KetQua /></Khung>
            <Khung id="bai" ten="Bài làm" mo={mo} dong={dong}><QuanLyBai dong={dong} /></Khung>
          </main>
        )}

        {phong === 'dien-tu' && <nav className="thanh-duoi" aria-label="Các bảng">{TAB.map(([id, t]) => <button key={id} aria-pressed={mo === id} onClick={() => datMo(mo === id ? null : id)}><BieuTuong ten={id} /><span>{t}</span></button>)}</nav>}
        {soan && <Suspense fallback={<div className="soan-khoi cho">Đang mở phần lập trình…</div>}><SoanKhoi id={soan} dong={() => datSoan('')} /></Suspense>}
        {ma && <Suspense fallback={<div className="soan-khoi cho">Đang mở phần viết mã…</div>}><SoanMa id={ma} dong={() => datMa('')} /></Suspense>}
        <div className="thong-bao" role="status" aria-live="polite">{thongBao && <button onClick={() => bao('')}>{thongBao}</button>}</div>
        {coMoi && <div className="ban-moi">Có bản M‑Lab mới. <button onClick={async () => { await dungKho.getState().luuNgay(); await updateServiceWorker(true); }}>Cập nhật</button></div>}
        {luu === 'loi' && <div className="ban-moi loi-luu">Bài chưa lưu được trên máy. Vào Bài làm và bấm “Sao lưu thành tệp” để không mất bài.</div>}
      </div>
    </ReactFlowProvider>
  );
}

function Khung({ id, ten, mo, dong, an, children }: { id: Bang; ten: string; mo: Bang | null; dong(): void; an?: boolean; children: ReactNode }) {
  return (
    <section className={`bang bang-${id}${mo === id ? ' mo' : ''}${an ? ' an-may-tinh' : ''}`} aria-label={ten}>
      <div className="dau-bang"><h2>{ten}</h2><button onClick={dong} aria-label="Đóng bảng"><BieuTuong ten="dong" /></button></div>
      <div className="cuon">{children}</div>
    </section>
  );
}
