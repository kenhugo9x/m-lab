/// <reference lib="webworker" />
/** Chạy bộ tính ở luồng riêng để màn hình không bị đứng. */
import wasm from './ngspice/ngspice.wasm?url';
import { moNgspice } from './dong-co-tinh';

const may = moNgspice(new URL(wasm, self.location.href).href);
may.then(() => postMessage({ sanSang: true }), (e) => postMessage({ hong: String(e) }));
onmessage = async ({ data: { so, moTa } }: MessageEvent<{ so: number; moTa: string }>) => {
  try { postMessage({ so, kq: await (await may)(moTa) }); } catch (e) { postMessage({ so, loi: String(e).slice(0, 300) }); }
};
