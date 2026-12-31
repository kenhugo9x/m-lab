/**
 * Rút gọn eecircuit-engine: tách phần WebAssembly ra tệp riêng (bản gốc nhúng nó 2 lần)
 * và bỏ các mẫu chip bán dẫn mà M-Lab không dùng. Phần tính toán giữ nguyên.
 * Chạy tự động sau "npm install".
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const goi = path.join(goc, 'node_modules/eecircuit-engine');
const ra = path.join(goc, 'src/tinh-toan/ngspice');
let ma = fs.readFileSync(path.join(goi, 'dist/eecircuit-engine.mjs'), 'utf8');

const thay = (ten, mau, moi, soLan) => {
  let dem = 0;
  ma = ma.replace(mau, (...a) => { dem++; return typeof moi === 'function' ? moi(...a) : moi; });
  if (dem !== soLan) throw new Error(`eecircuit-engine đã đổi cấu trúc: "${ten}" khớp ${dem} lần, cần ${soLan}. Hãy kiểm tra lại tệp này.`);
};

let wasm = '';
thay('wasm', /new URL\("data:application\/wasm;base64,([A-Za-z0-9+/=]+)", "" \+ \(import\.meta\.url \|\| "file:\/\/\/"\)\)/g, (_, b64) => { wasm ||= b64; return 'new URL(globalThis.M_LAB_WASM)'; }, 2);
const CHUOI = '"(?:[^"\\\\]|\\\\.)*"';
thay('mẫu ghi thẳng', new RegExp(`a\\.FS\\?\\.writeFile\\("/modelcard[^"]+", ${CHUOI}\\)`, 'g'), 'void 0', 7);
thay('mẫu kèm theo', 'modelFiles: ie,', 'modelFiles: {},', 1);
thay('mẫu GF180', new RegExp(`(\\bi = )"\\\\n\\* Copyright 2022 GlobalFoundries(?:[^"\\\\]|\\\\.)*"`), (_, dau) => `${dau}""`, 1);
ma = ma.replace(new RegExp(`("modelcard\\.[\\w.]+": )"(?:[^"\\\\]|\\\\.){2000,}"`, 'g'), '$1""');

fs.mkdirSync(ra, { recursive: true });
fs.writeFileSync(path.join(ra, 'ngspice.wasm'), Buffer.from(wasm, 'base64'));
fs.writeFileSync(path.join(ra, 'ngspice.js'), `/* Tạo tự động từ eecircuit-engine (MIT), xem cong-cu/chuan-bi-ngspice.mjs */\n${ma}`);

const doc = (p) => fs.readFileSync(path.join(goc, 'node_modules', p), 'utf8');
const phan = [
  ['M-Lab dùng các phần mềm mã nguồn mở sau. Cảm ơn các tác giả.', 'Bộ tính mạch: ngspice (https://ngspice.sourceforge.io, giấy phép BSD và các giấy phép kèm theo), qua eecircuit-engine.'],
  ['eecircuit-engine', doc('eecircuit-engine/LICENSE')],
  ['eecircuit-engine: CMG-NOTICES', doc('eecircuit-engine/CMG-NOTICES.txt')],
  ['eecircuit-engine: PKP3-NOTICE', doc('eecircuit-engine/PKP3-NOTICE.txt')],
  ...['bsimimg-103.1.0', 'pkp3-1.1'].map((t) => [`eecircuit-engine: ${t}`, doc(`eecircuit-engine/dist/licenses/${t}/LICENSE.txt`)]),
  ...['@wokwi/elements', '@xyflow/react', 'blockly', 'react', 'dexie', 'zustand', 'three'].map((t) => {
    const tep = fs.readdirSync(path.join(goc, 'node_modules', t)).find((f) => /^licen[sc]e/i.test(f));
    return [t, tep ? doc(`${t}/${tep}`) : `Giấy phép ${JSON.parse(doc(`${t}/package.json`)).license}`];
  }),
];
fs.writeFileSync(path.join(goc, 'public/giay-phep.txt'), phan.map(([a, b]) => `===== ${a} =====\n\n${b.trim()}\n`).join('\n\n'));
console.log(`Đã chuẩn bị ngspice: ${(ma.length / 1e6).toFixed(1)} MB mã, ${(fs.statSync(path.join(ra, 'ngspice.wasm')).size / 1e6).toFixed(1)} MB wasm`);

// Biểu tượng của Blockly, đặt sẵn trong ứng dụng để dùng khi không có mạng
const anh = path.join(goc, 'public/blockly');
fs.mkdirSync(anh, { recursive: true });
for (const t of fs.readdirSync(path.join(goc, 'node_modules/blockly/media'))) if (!/\.(mp3|wav|ogg)$/.test(t)) fs.copyFileSync(path.join(goc, 'node_modules/blockly/media', t), path.join(anh, t));
