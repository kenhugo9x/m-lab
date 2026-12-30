import type { BoTinh } from './mach';

/** Mở bộ tính ngspice. `wasm` là địa chỉ tệp ngspice.wasm. */
export async function moNgspice(wasm: string): Promise<BoTinh> {
  (globalThis as any).M_LAB_WASM = wasm;
  const { Simulation } = await import('./ngspice/ngspice.js');
  const may = new Simulation();
  await may.start();
  // Bộ tính chỉ làm một việc một lúc, nên các lần gọi phải xếp hàng
  let hang: Promise<unknown> = Promise.resolve();
  return (moTa) => {
    const viec = hang.then(async () => {
      may.setNetList(moTa);
      const r = await may.runSim();
      const kq: Record<string, number> = {};
      for (const d of r.data as { name: string; values: number[] }[]) kq[d.name.toLowerCase()] = d.values[0];
      if (!Object.values(kq).every(Number.isFinite)) throw new Error('Kết quả không hợp lệ');
      return kq;
    });
    hang = viec.catch(() => {});
    return viec;
  };
}
