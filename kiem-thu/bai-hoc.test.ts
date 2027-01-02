import { existsSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BAI_DIEN_TU } from '../src/bai-hoc/dien-tu';
import { BAI_ROBOT } from '../src/bai-hoc/robot';

const DS = [...BAI_ROBOT, ...BAI_DIEN_TU], BUOC = DS.flatMap((b) => b.buoc.map((x) => ({ bai: b.ten, ...x }))), THU_MUC = 'src/bai-hoc/hinh';
const chu = (b: (typeof BUOC)[number]) => [b.ten, ...(b.doc ?? []), ...(b.lam ?? []), b.dung ?? '', b.may ?? '', ...(b.sai ?? []).flat()];
describe('Bài học từng bước', () => {
  it('mã bài không trùng, bài nào cũng có bước', () => { expect(new Set(DS.map((b) => b.id)).size).toBe(DS.length); for (const b of DS) expect(b.buoc.length, b.ten).toBeGreaterThan(2); });
  it('hình nào được nhắc tới cũng có tệp, có lời tả, và không thừa tệp', () => {
    for (const b of BUOC) if (b.hinh) { expect(existsSync(`${THU_MUC}/${b.hinh}.webp`), `${b.bai}: ${b.hinh}`).toBe(true); expect(b.ta, `${b.bai}: ${b.ten}`).toBeTruthy(); }
    const dung = new Set(BUOC.map((b) => `${b.hinh}.webp`)); expect(readdirSync(THU_MUC).filter((f) => !dung.has(f))).toEqual([]);
  });
  it('bước nào cũng có nội dung, dấu in đậm đủ cặp', () => { for (const b of BUOC) { expect(b.doc || b.lam || b.sai, b.ten).toBeTruthy(); for (const t of chu(b)) expect(t.split('**').length % 2, t).toBe(1); } });
});
