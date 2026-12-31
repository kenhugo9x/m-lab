import { BoxGeometry, BufferAttribute, type BufferGeometry, Color, CylinderGeometry, Euler, ExtrudeGeometry, Matrix4, Path, Quaternion, Shape, SphereGeometry, Vector3, type Box3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { timLoai } from './danh-muc';
import type { Khoi, KT } from './kieu';

const DO = Math.PI / 180;
function motKhoi(k: Khoi): BufferGeometry {
  let g: BufferGeometry;
  if (k.k === 'hop') g = new BoxGeometry(...k.s).translate(0, 0, k.s[2] / 2);
  else if (k.k === 'tru') g = new CylinderGeometry((k.d2 ?? k.d) / 2, k.d / 2, k.h, k.canh ?? 28).rotateX(Math.PI / 2).translate(0, 0, k.h / 2);
  else if (k.k === 'bi') g = new SphereGeometry(k.d / 2, 20, 14);
  else {
    const [d, r, day] = k.s, s = new Shape(), b = Math.max(0, Math.min(k.bo ?? 0, d / 2 - 0.05, r / 2 - 0.05)), [x, y] = [d / 2, r / 2];
    if (k.tron) s.absarc(0, 0, x, 0, Math.PI * 2);
    else if (b) { s.moveTo(-x + b, -y); s.lineTo(x - b, -y); s.absarc(x - b, -y + b, b, -Math.PI / 2, 0); s.lineTo(x, y - b); s.absarc(x - b, y - b, b, 0, Math.PI / 2); s.lineTo(-x + b, y); s.absarc(-x + b, y - b, b, Math.PI / 2, Math.PI); s.lineTo(-x, -y + b); s.absarc(-x + b, -y + b, b, Math.PI, Math.PI * 1.5); }
    else { s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); }
    for (const [lx, ly, ld] of k.lo ?? []) s.holes.push(new Path().absarc(lx, ly, ld / 2, 0, Math.PI * 2, true) as Path);
    for (const [lx, ly, a, c] of k.khe ?? []) { const p = new Path(); p.moveTo(lx - a / 2, ly - c / 2); p.lineTo(lx - a / 2, ly + c / 2); p.lineTo(lx + a / 2, ly + c / 2); p.lineTo(lx + a / 2, ly - c / 2); p.closePath(); s.holes.push(p); }
    // Tấm nhiều lỗ thì mỗi lỗ ít cạnh hơn cho nhẹ
    g = new ExtrudeGeometry(s, { depth: day, bevelEnabled: false, curveSegments: k.tron ? 24 : (k.lo?.length ?? 0) > 30 ? 5 : 8 });
  }
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv'); g.clearGroups();
  const q = new Quaternion().setFromEuler(new Euler(...(k.r ?? [0, 0, 0]).map((v) => v * DO) as [number, number, number], 'ZYX'));
  g.applyMatrix4(new Matrix4().compose(new Vector3(...(k.p ?? [0, 0, 0])), q, new Vector3(1, 1, 1)));
  const c = new Color(k.m), so = g.attributes.position.count, mau = new Float32Array(so * 3);
  for (let i = 0; i < so; i++) c.toArray(mau, i * 3);
  return g.setAttribute('color', new BufferAttribute(mau, 3));
}
export const gop = (ds: Khoi[]): BufferGeometry => { const g = mergeGeometries(ds.map(motKhoi)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };

/** Mỗi loại và mỗi bộ kích thước chỉ dựng hình một lần rồi dùng lại. Giá trị khớp bên trong không làm dựng lại hình. */
const kho = new Map<string, BufferGeometry>();
export function khoaHinh(loai: string, kt: KT): string {
  const l = timLoai(loai)!;
  return `${loai}|${l.kichThuoc.filter((k) => !(k.kieu === 'so' && k.khop)).map((k) => kt[k.id]).join('|')}`;
}
export function layHinh(loai: string, kt: KT, phan = -1): { khoa: string; hinh: BufferGeometry } {
  const khoa = khoaHinh(loai, kt) + (phan < 0 ? '' : `#${phan}`);
  let hinh = kho.get(khoa);
  if (!hinh) {
    const l = timLoai(loai)!;
    hinh = gop(phan < 0 ? l.hinh(kt) : l.dong!(kt)[phan].hinh);
    if (kho.size > 250) { const cu = kho.keys().next().value!; kho.get(cu)!.dispose(); kho.delete(cu); }
    kho.set(khoa, hinh);
  }
  return { khoa, hinh };
}
export const hopBao = (loai: string, kt: KT): Box3 => layHinh(loai, kt).hinh.boundingBox!;

/** Chỗ của một phần cử động bên trong món. */
export const maTranDong = (p: { dich: [number, number, number]; goc?: number }) => new Matrix4().makeRotationZ((p.goc ?? 0) * DO).setPosition(...p.dich);
