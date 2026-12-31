import { useMemo, useState } from 'react';
import { vietSo } from '../giao-dien/chu';
import { OSo } from './BangRobot';
import { khoiLuong, laThat, NANG_MAX, NHAN_UOC, RHO_MAX, RHO_MIN, tongNang, VAT_LIEU } from './khoi-luong';
import { LA_SERVO } from './dieu-khien';
import { dangChay } from './dieu-hanh';
import { TrangKetLuan } from './TrangKetLuan';
import { DOI_CHIEU, soLieu, TEN_XM } from './so-lieu';
import { bao, dungRobot } from './kho';
import type { Mon, VatLieu } from './kieu';
import { cum, gocCum } from './lap-rap';
import { DIEN_AP, goiY, momenServo, raNm, SucNang, taDo, TEN_MUC, timNangNhat, type Dinh, type Tai } from './suc-nang';
import { dungThu, dungXem } from './thu';

const mot = (x: number, le = 1) => vietSo(Math.round(x * 10 ** le) / 10 ** le);
const pct = (t: Tai) => (t.pct === null ? 'thiếu số liệu' : `${Math.round(t.pct)}%`);
/** Bộ tính của robot đang mở, chỉ dựng lại khi robot hoặc phần cài đặt đổi. */
let nho: { mon: Mon[]; dk: object; s: SucNang } | null = null;
export function layBo(): SucNang { const { mon, dk } = dungRobot.getState(); if (nho?.mon !== mon || nho.dk !== dk) nho = { mon, dk, s: new SucNang(mon, dk) }; return nho.s; }
export function useSuc() {
  const mon = dungRobot((s) => s.mon), dk = dungRobot((s) => s.dk), goc = dungThu((s) => s.goc), vat = dungThu((s) => s.vat), ap = dungThu((s) => s.ap);
  return useMemo(() => { const s = layBo(), w = s.xet.theGioi(goc, vat.cho); return { s, tai: s.tai(goc, vat, ap, w), do: s.do(goc, vat, w), hop: mon.find((m) => vat.kep[m.id]) }; }, [mon, dk, goc, vat, ap]);
}

/* ---------- Khối lượng của một món (bảng Thông số) ---------- */
const TEN_NGUON_NANG = { nhap: ['Bạn cân', 'nhap'], hang: ['Nhà sản xuất', 'hang'], 'tham-khao': ['Tham khảo', 'tham-khao'], uoc: ['Ước lượng', 'chua'] } as const;
export function NangMon({ m }: { m: Mon }) {
  const { suaNang, mon } = dungRobot(), k = khoiLuong(m), [ten, lop] = TEN_NGUON_NANG[k.nguon], ca = [...cum(mon, gocCum(mon, m.id))].map((id) => mon.find((x) => x.id === id)!), v = dungRobot((s) => s.dk.dienAp) ?? DIEN_AP, servo = LA_SERVO(m.loai), mm = servo ? momenServo(m, v) : null, phieu = soLieu(m.loai);
  return (
    <section aria-label="Khối lượng" className="nang-mon">
      <h3>Khối lượng</h3>
      <p className="so-nang"><b>{mot(k.g, k.g < 10 ? 2 : 1)} g</b> <span className={`nguon ${lop}`}>{k.link && k.nguon !== 'nhap' ? <a href={k.link} target="_blank" rel="noreferrer">{ten}</a> : ten}</span></p>
      {k.nguon === 'uoc' && <p className="luu-y"><b>{NHAN_UOC}</b></p>}
      <p className="mo">{k.noi}{k.nguon === 'tham-khao' && ' Nên cân lại món thật.'}</p>
      <OSo ten="Khối lượng cân được" v={k.g} min={0} max={NANG_MAX} donVi="g" doi={(g) => suaNang(m.id, { nang: g })} duoi={<small>Cân món thật rồi nhập vào đây. Số này không tự đổi khi bạn sửa kích thước.</small>} />
      {m.nang !== undefined && <button onClick={() => suaNang(m.id, { nang: undefined })}>Bỏ số cân, dùng lại số ban đầu</button>}
      {k.doiVl && <>
        <label className="o"><span>Vật liệu</span><select value={m.rho !== undefined ? 'rieng' : k.vl ?? 'rieng'} onChange={(e) => suaNang(m.id, e.target.value === 'rieng' ? { rho: k.rho } : { vl: e.target.value as VatLieu, rho: undefined })}>{(Object.keys(VAT_LIEU) as VatLieu[]).map((v) => <option key={v} value={v}>{VAT_LIEU[v].ten}, {vietSo(VAT_LIEU[v].rho)} g/cm³</option>)}<option value="rieng">Tự nhập khối lượng riêng</option></select>{m.nang !== undefined && <small>Đang dùng số bạn cân, nên đổi vật liệu chưa làm đổi số gam.</small>}</label>
        <OSo ten="Khối lượng riêng" v={k.rho} min={RHO_MIN} max={RHO_MAX} donVi="g/cm³" doi={(rho) => suaNang(m.id, { rho })} duoi={<small>Một phân khối (1 × 1 × 1 cm) chất liệu này nặng bao nhiêu gam.</small>} />
      </>}
      {phieu.length > 0 && <details className="phieu"><summary>Phiếu số liệu ({phieu.length})</summary><ul className="ds-so">{phieu.map((p, i) => <li key={i}><span>{p.ten}{p.ap ? ` ở ${vietSo(p.ap)} V` : ''}</span><b>{vietSo(p.gia)} {p.donVi}</b><span className={`nguon ${p.xm === 'hang' ? 'hang' : p.xm === 'noi-ban' ? 'tham-khao' : 'chua'}`} title={TEN_XM[p.xm][1]}>{TEN_XM[p.xm][0]}</span><small><a href={p.link} target="_blank" rel="noreferrer">{p.nguon}</a>, tra ngày {p.ngay.split('-').reverse().join('/')}.{p.ghiChu && ` ${p.ghiChu}`}</small></li>)}</ul><p className="mo">{DOI_CHIEU}</p></details>}
      <p>Cả cụm đang gắn với món này: <b>{mot(tongNang(ca))} g</b>, {ca.length} món.</p>
      {mm && <>
        <h3>Mô-men của servo</h3>
        <p className="mo">Mô-men là sức xoay của trục. 1 kg·cm là đủ giữ một vật 1 kg ở cách trục 1 cm. Số trong tài liệu là mức tối đa lúc trục bị ghì đứng, không phải mức chạy lâu được.</p>
        <OSo ten="Mô-men tối đa" v={mm.m ?? 0} min={0.01} max={1000} donVi="kg·cm" doi={(luc) => suaNang(m.id, { luc })} duoi={<small>{mm.m === null ? `Ở ${vietSo(v)} V ${mm.noi}. Hãy nhập số của servo bạn mua.` : m.luc !== undefined ? 'Số bạn nhập, dùng cho mọi điện áp.' : `Theo tài liệu, ${mm.noi}. ${mm.m} kg·cm bằng ${mot(raNm(mm.m), 3)} N·m.`}</small>} />
        {m.luc !== undefined && <button onClick={() => suaNang(m.id, { luc: undefined })}>Dùng lại mô-men trong tài liệu</button>}
      </>}
    </section>
  );
}

/* ---------- Thanh sức nặng cạnh mỗi khớp ---------- */
export function ThanhTai({ id }: { id: string }) {
  const { tai, hop } = useSuc(), t = tai.find((x) => x.id === id), [xem, datXem] = useState(false); if (!t) return null;
  const y = goiY(t, !!hop);
  return (
    <div className={`tai ${t.muc}`} data-tai={t.pct === null ? '' : Math.round(t.pct)}>
      <div className="tai-dong"><b>{pct(t)}</b><span>{TEN_MUC[t.muc]}</span></div>
      <div className="tai-vach" role="img" aria-label={`Tải của ${t.servo.ten}: ${pct(t)}`}><i style={{ width: `${Math.min(100, t.pct ?? 0)}%` }} /></div>
      <small>{t.co === null ? `Cần ${mot(t.can, 2)} kg·cm. Chưa kết luận được: ${t.noi}.` : `Cần ${mot(t.can, 2)} trên ${mot(t.co, 2)} kg·cm (${mot(raNm(t.can), 3)} trên ${mot(raNm(t.co), 3)} N·m), ${t.noi}.`}{hop && ` Đang cầm ${hop.ten} nặng ${mot(khoiLuong(hop).g)} g.`}</small>
      {y.length > 0 && <><button className="the" aria-expanded={xem} onClick={() => datXem(!xem)}>{xem ? 'Ẩn gợi ý' : 'Cách làm nhẹ đi'}</button>{xem && <ul className="goi-y-tai">{y.map((g) => <li key={g}>{g}</li>)}</ul>}</>}
    </div>
  );
}

/* ---------- Thử sức cả robot ---------- */
export function ThuSuc() {
  const { mon, dk, datDk } = dungRobot(), { s, tai, do: v } = useSuc(), chay = dungThu(dangChay), xem = dungXem(), [nang, datNang] = useState<{ d: Dinh | null; mon: Mon[] } | null>(null), [mo, datMo] = useState(false);
  const robot = mon.filter((m) => m.loai !== 'hop-gap'), uoc = robot.filter((m) => !laThat(khoiLuong(m))), dat = (d: Parameters<typeof datDk>[0]) => datDk(d);
  if (!robot.length) return null;
  const tim = () => { const t = dungThu.getState(), d = timNangNhat(s, t.vat, t.goc); datNang({ d, mon }); if (!d) return bao('Robot chưa có khớp servo nào để dò.'); dungThu.setState({ goc: d.goc, vat: d.vat, chamDong: [], tai: null, loi: '', tin: '' }); };
  return (
    <section aria-label="Thử sức" className="thu-suc">
      <h2>Thử sức trước khi mua</h2>
      <p>Robot nặng <b data-tong={Math.round(tongNang(robot) * 10) / 10}>{mot(tongNang(robot))} g</b>, {robot.length} món.{uoc.length > 0 && ` Trong đó ${uoc.length} món, tổng ${mot(tongNang(uoc))} g, chưa có số của hãng hay số cân.`}</p>
      {v && <p className={`tin ${v.viec === 'vung' || dk.batChat ? 'tot' : v.viec === 'sat-mep' ? 'canh-bao' : 'loi'}`} role="status">{dk.batChat ? `Đế bắt chặt vào bàn nên không xét đổ. Phép tính không cho biết vít và khung có chịu nổi không.` : taDo(v)}{!dk.batChat && v.kenh && ' Đế đang tựa lên đầu ốc nhô ra bên dưới nên có thể hơi kênh.'}</p>}
      <label className="lap-lai"><input type="checkbox" checked={!!dk.batChat} disabled={chay} onChange={(e) => dat({ batChat: e.target.checked || undefined })} /> Đế bắt chặt vào bàn</label>
      {tai.length > 0 && <>
        <OSo ten="Điện áp cấp cho servo" v={dk.dienAp ?? DIEN_AP} min={3} max={8.4} donVi="V" doi={(d) => dat({ dienAp: d === DIEN_AP ? undefined : d })} duoi={<small>M-Lab chỉ dùng mô-men ở mức điện áp có ghi trong tài liệu, không tự suy ra số ở giữa. Khi chạy chương trình thì lấy điện áp thật ở từng servo trong mạch.</small>} />
        <button className="chinh" disabled={chay} onClick={tim}>Tìm tư thế nặng nhất</button>
        {nang?.mon === mon && nang.d && <div className={`tai ket ${nang.d.tai.muc}`} role="status"><b>{nang.d.tai.ten}: {pct(nang.d.tai)}, {TEN_MUC[nang.d.tai.muc].toLowerCase()}.</b><small>Robot đang ở tư thế đó{nang.d.tai.pct! > 100 ? `, quá sức ${Math.ceil(nang.d.tai.pct! - 100)}%` : ''}. {Object.keys(nang.d.vat.kep).length ? 'Đã tính cả hộp đang cầm.' : 'Đang tính lúc tay không cầm gì.'} Bấm “Trả về góc đã lưu” để quay lại.</small></div>}
      </>}
      <button className="chinh" onClick={() => datMo(true)}>Kết luận trước khi mua</button>
      {mo && <TrangKetLuan dong={() => datMo(false)} />}
      <details><summary>Màu và cách tính</summary>
        <ul className="ds-tai mau"><li className="tai xanh"><b>Đến 20%</b><span>Giữ lâu được. Theo <a href="https://robotis.us/robotis-blog/torque-ratings" target="_blank" rel="noreferrer">khuyến nghị của ROBOTIS</a>.</span></li><li className="tai vang"><b>20 đến 50%</b><span>Chỉ giữ chốc lát. Mốc 50% do M-Lab tự chọn, không phải tiêu chuẩn chung của các hãng.</span></li><li className="tai cam"><b>50 đến 100%</b><span>Tải cao, dễ nóng và rung.</span></li><li className="tai do"><b>Trên 100%</b><span>Không giữ nổi. Đang chạy thì robot dừng lại và báo.</span></li></ul>
        <p className="mo">Mô-men tải = khối lượng × trọng lực × khoảng cách ngang từ trục tới trọng tâm, cộng mọi món phía sau khớp và cả hộp đang cầm. Đây là phép tính lúc đứng yên hoặc cử động chậm. Chưa tính rung, giật, ma sát, quay nhanh, phanh gấp và độ võng của khung.</p>
      </details>
      <h3>Bật tắt</h3>
      <label className="lap-lai"><input type="checkbox" checked={xem.dauHieu} onChange={(e) => dungXem.setState({ dauHieu: e.target.checked })} /> Vẽ trọng tâm và vùng chân đế trên bàn</label>
      <label className="lap-lai"><input type="checkbox" checked={!dk.tatCanh} disabled={chay} onChange={(e) => dat({ tatCanh: !e.target.checked || undefined })} /> Dừng robot khi servo quá tải</label>
      {mon.some((m) => m.loai === 'tay-gap' || m.loai === 'hop-gap') && <label className="lap-lai"><input type="checkbox" checked={!dk.tatRoi} disabled={chay} onChange={(e) => dat({ tatRoi: !e.target.checked || undefined })} /> Hộp rơi xuống khi thả tay</label>}
    </section>
  );
}
/** Dòng báo trên bàn: servo quá sức hoặc robot dễ đổ. Bấm vào để mở bảng Khớp. */
export function BaoSuc({ mo }: { mo(): void }) {
  const { tai, do: v } = useSuc(), dk = dungRobot((s) => s.dk), coXe = dungRobot((s) => s.mon.some((m) => m.loai.startsWith('banh-xe'))), coKhop = tai.length > 0 || coXe; if (dk.tatCanh || !coKhop) return null;
  const q = tai.filter((t) => t.pct !== null && t.pct > 100).sort((a, b) => b.pct! - a.pct!)[0], doXau = v && !dk.batChat && (v.viec === 'do' || v.viec === 'sat-mep') ? v : null; if (!q && !doXau) return null;
  return <div className="bao-suc" role="status">{q && <button className="do" onClick={mo}>{q.ten} quá tải {Math.round(q.pct!)}%</button>}{doXau && <button className={doXau.viec === 'do' ? 'do' : 'vang'} onClick={mo}>{doXau.viec === 'do' ? `Dễ đổ về phía ${doXau.phia}` : `Sát mép phía ${doXau.phia}`}</button>}</div>;
}
