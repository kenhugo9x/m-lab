import { Vector3 } from 'three';
import { dsKhop } from './dieu-khien';
import type { Mon } from './kieu';
import { theGioi, timDiem } from './lap-rap';

/** Bánh đang quay thì đẩy xe về đâu. Chỉ suy từ chiều quay và chỗ lắp bánh, xe trên bàn vẫn đứng yên. */
export function huongXe(mon: Mon[], rpm: Record<string, number>, motBanh = false): string {
  const w = theGioi(mon), banh = dsKhop(mon).filter((k) => k.kieu === 'quay').flatMap((k) => {
    const m = mon.find((x) => x.id === k.con)!, b = m.loai.startsWith('banh-xe') ? m : mon.find((x) => x.id === m.gan!.cha && x.loai.startsWith('banh-xe')); if (!b) return [];
    const cha = mon.find((x) => x.id === m.gan!.cha)!, truc = new Vector3(...timDiem(cha, m.gan!.diemCha)!.n).transformDirection(w.get(cha.id)!); if (Math.abs(truc.z) > 0.3) return [];
    // Trục quay chiều dương nhìn từ đầu trục là ngược kim đồng hồ. Bánh lăn trên bàn thì tâm bánh đi theo trục nhân có hướng với phương đứng
    return [{ k, tam: new Vector3().setFromMatrixPosition(w.get(b.id)!), v: truc.cross(new Vector3(0, 0, 1)).multiplyScalar(((rpm[k.id] ?? 0) / 60) * Math.PI * Number(b.kt.dk)) }];
  });
  if (banh.length < 2) return '';
  const giua = banh.reduce((s, b) => s.add(b.tam), new Vector3()).divideScalar(banh.length), bi = mon.find((m) => m.loai === 'bi-cau'), ngang = banh[1].tam.clone().sub(banh[0].tam).setZ(0).normalize(), truoc = new Vector3(0, 0, 1).cross(ngang).normalize();
  // Phía có bánh bi là đầu xe, không có thì lấy chiều X dương
  const dau = bi ? new Vector3().setFromMatrixPosition(w.get(bi.id)!).sub(giua) : new Vector3(1, 0.001, 0); if (truoc.dot(dau) < 0) truoc.negate();
  const v = banh.map((b) => b.v.dot(truoc)), chay = v.filter((x) => Math.abs(x) > 0.5);
  if (!chay.length) return ''; if (motBanh) return chay[0] > 0 ? 'Tiến' : 'Lùi';
  const trai = new Vector3(0, 0, 1).cross(truoc), ben = (s: number) => { const d = v.filter((_, i) => Math.sign(banh[i].tam.clone().sub(giua).dot(trai)) === s); return d.length ? d.reduce((a, x) => a + x, 0) / d.length : 0; }, [l, r] = [ben(1), ben(-1)], lon = Math.max(Math.abs(l), Math.abs(r));
  if (Math.abs(l - r) < 0.1 * lon) return l > 0 ? 'Xe tiến' : 'Xe lùi';
  if (Math.abs(l + r) < 0.1 * lon) return l < r ? 'Xe quay tại chỗ sang trái' : 'Xe quay tại chỗ sang phải';
  return `Xe ${l + r > 0 ? 'tiến' : 'lùi'}, ${(l < r) === (l + r > 0) ? 'rẽ trái' : 'rẽ phải'}`;
}
