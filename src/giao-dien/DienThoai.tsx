import { useEffect, useRef, useState } from 'react';
import { dungMay, guiChu, moTrang, noiBt } from '../mo-phong';
import { ROUTER } from '../tinh-toan/song';

/** Trang web nằm trong khung cách ly. Đoạn này đưa mọi lần bấm, gửi biểu mẫu, fetch về cho M-Lab thay vì ra mạng thật. */
const CAU = `<meta http-equiv="Content-Security-Policy" content="default-src 'unsafe-inline' data: blob:"><script>(function(){
var so=0,cho={},gui=function(m){parent.postMessage(m,'*')},di=function(u,c,t){gui({ml:'di',url:String(u),cach:c||'GET',than:t||''})};
Object.defineProperty(window,'__mlDi',{set:function(u){di(u)}});window.__mlGoi=function(u){di(u||'')};
addEventListener('message',function(e){var d=e.data,c=d&&cho[d.so];if(!c)return;delete cho[d.so];d.loi?c[1](new TypeError(d.loi)):c[0](d)});
var lay=function(u,c,t){return new Promise(function(x,h){cho[++so]=[x,h];gui({ml:'lay',so:so,url:String(u),cach:c||'GET',than:t==null?'':String(t)})})};
window.fetch=function(u,o){o=o||{};return lay(u&&u.url||u,(o.method||'GET').toUpperCase(),o.body).then(function(d){return new Response(d.than,{status:d.ma,headers:{'content-type':d.loai}})})};
window.XMLHttpRequest=function(){var t=this,n={};t.readyState=0;t.status=0;t.responseText='';t.open=function(c,u){t.c=c.toUpperCase();t.u=u;t.readyState=1};t.setRequestHeader=t.abort=function(){};t.addEventListener=function(k,f){(n[k]=n[k]||[]).push(f)};
var keu=function(k){if(t['on'+k])t['on'+k].call(t,{target:t});(n[k]||[]).forEach(function(f){f.call(t,{target:t})})};
t.send=function(b){lay(t.u,t.c,b).then(function(d){t.readyState=4;t.status=d.ma;t.responseText=t.response=d.than;keu('readystatechange');keu('load')},function(){t.readyState=4;keu('readystatechange');keu('error')})}};
addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented)return;var h=a.getAttribute('href');if(/^(#|javascript:)/.test(h))return;e.preventDefault();di(h)});
addEventListener('submit',function(e){if(e.defaultPrevented)return;e.preventDefault();var f=e.target,b=new FormData(f);if(e.submitter&&e.submitter.name)b.append(e.submitter.name,e.submitter.value);var q=new URLSearchParams(b).toString(),u=f.getAttribute('action')||'',p=(f.getAttribute('method')||'get').toLowerCase()==='post';p?di(u,'POST',q):di(u.split('?')[0]+'?'+q)});
})()</script>`;
/** Trang chỉ được chuyển hướng qua cầu nối ở trên, nên đổi các lệnh chuyển trang trực tiếp */
const suaTrang = (h: string) => CAU + h
  .replace(/<meta[^>]*http-equiv=["']?refresh["']?[^>]*>/gi, (m) => { const c = /content=["']?\s*(\d+)\s*(?:;\s*url=([^"'>]*))?/i.exec(m); return c ? `<script>setTimeout(function(){__mlGoi(${JSON.stringify(c[2] ?? '').replace(/</g, '\\u003c')})},${Math.max(0.5, +c[1]) * 1000})</script>` : ''; })
  .replace(/\b(?:window\.|document\.|self\.)?location(?:\.href)?\s*=(?!=)/g, 'window.__mlDi=')
  .replace(/\b(?:window\.|document\.|self\.)?location\.(?:assign|replace|reload)\s*\(/g, 'window.__mlGoi(');

interface Trang { url: string; noiDung?: string; chu?: string; loi?: string }

/** Điện thoại ảo để thử WiFi của ESP32 ngay trong ứng dụng. */
export function DienThoai() {
  const song = dungMay((s) => s.song);
  const [mang, datMang] = useState('router');
  const [hoiMk, datHoiMk] = useState('');
  const [url, datUrl] = useState('');
  const [trang, datTrang] = useState<Trang | null>(null);
  const [dangTai, datDangTai] = useState(false);
  const khung = useRef<HTMLIFrameElement>(null);
  const luot = useRef(0);
  const nay = useRef({ mang, url: '' });
  nay.current = { mang, url: trang?.url ?? '' };

  const mo = async (u: string, cach: 'GET' | 'POST' = 'GET', than = '') => {
    const l = ++luot.current; let day: string;
    try { day = new URL(u, nay.current.url || undefined).href; } catch { try { day = new URL(`http://${u}`).href; } catch { datTrang({ url: '', loi: 'Địa chỉ này chưa đúng. Ví dụ: http://192.168.1.50' }); return; } }
    datDangTai(true);
    try {
      const r = await moTrang(nay.current.mang, day, cach, than);
      if (l !== luot.current) return;
      datUrl(r.url); datTrang({ url: r.url, ...(r.loai.includes('html') ? { noiDung: suaTrang(r.than) } : { chu: r.than }) });
    } catch (e) { if (l === luot.current) { datUrl(day); datTrang({ url: day, loi: (e as Error).message }); } }
    if (l === luot.current) datDangTai(false);
  };
  useEffect(() => {
    const nghe = async (e: MessageEvent) => {
      if (!khung.current || e.source !== khung.current.contentWindow || !e.data?.ml) return;
      const { ml, so, url: u, cach, than } = e.data;
      if (ml === 'di') { void mo(u, cach === 'POST' ? 'POST' : 'GET', than); return; }
      const cua = e.source as Window;
      try { const r = await moTrang(nay.current.mang, new URL(u, nay.current.url).href, cach === 'POST' ? 'POST' : 'GET', than); cua.postMessage({ so, ma: r.ma, loai: r.loai, than: r.than }, '*'); }
      catch (x) { cua.postMessage({ so, loi: (x as Error).message }, '*'); }
    };
    addEventListener('message', nghe); return () => removeEventListener('message', nghe);
  }, []);

  const ap = song.filter((s) => s.ap);
  const mangNay = mang === 'router' || ap.some((s) => s.id === mang) ? mang : 'router';
  useEffect(() => { if (mangNay !== mang) datMang(mangNay); }, [mangNay, mang]);
  const thay = song.flatMap((s) => { const ip = mangNay === s.id ? '192.168.4.1' : mangNay === 'router' ? s.ip : null; return ip ? [{ ...s, ip }] : []; });
  const chonMang = (m: string) => { const s = song.find((x) => x.id === m); if (s?.ap?.matKhau && m !== mangNay) datHoiMk(m); else { datHoiMk(''); datMang(m); datTrang(null); } };
  const cho = song.find((s) => s.id === hoiMk);

  return (
    <div className="dien-thoai" role="group" aria-label="Điện thoại ảo">
      <h3>Điện thoại ảo</h3>
      {song.some((s) => s.wifi) && <>
      <label className="hang-dt"><span>WiFi</span><select value={mangNay} onChange={(e) => chonMang(e.target.value)}><option value="router">{ROUTER.ten} (mạng nhà, ảo)</option>{ap.map((s) => <option key={s.id} value={s.id}>{s.ap!.ten} ({s.ten} phát)</option>)}</select></label>
      {cho?.ap && <form className="hang-dt" onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('mk'); if (v === cho.ap!.matKhau) { datMang(cho.id); datHoiMk(''); datTrang(null); } else { datHoiMk(''); datTrang({ url: '', loi: `Sai mật khẩu của mạng ${cho.ap!.ten}. Mật khẩu nằm trong chương trình của ${cho.ten}.` }); } }}><input name="mk" aria-label={`Mật khẩu của ${cho.ap.ten}`} placeholder={`Mật khẩu của ${cho.ap.ten}`} autoFocus autoComplete="off" autoCapitalize="off" /><button>Nối</button></form>}
      <form className="hang-dt" onSubmit={(e) => { e.preventDefault(); if (url.trim()) void mo(url.trim()); }}><input value={url} onChange={(e) => datUrl(e.target.value)} aria-label="Địa chỉ trang web" placeholder="http://…" inputMode="url" autoComplete="off" autoCapitalize="off" /><button>Mở</button></form>
      {thay.length > 0 ? <div className="hang-dt">{thay.map((s) => <button key={s.id} className="the" disabled={!s.web} onClick={() => void mo(`http://${s.ip}/`)}>{s.ten}: {s.ip}</button>)}</div>
        : <p className="mo">Chưa thấy ESP32 nào trong mạng này. Mạng nhà ảo có tên {ROUTER.ten}, mật khẩu {ROUTER.matKhau}.</p>}
      {thay.length > 0 && !thay.some((s) => s.web) && <p className="mo">Đã thấy ESP32, nhưng chương trình chưa mở trang web (lệnh server.begin).</p>}
      {trang && <div className={`trang-web${dangTai ? ' tai' : ''}`}>
        {trang.loi ? <p className="tin canh-bao">{trang.loi}</p> : trang.noiDung !== undefined ? <iframe ref={khung} title="Trang web của ESP32" sandbox="allow-scripts allow-forms" srcDoc={trang.noiDung} /> : <pre>{trang.chu}</pre>}
      </div>}
      </>}
      {song.map((s) => s.bt && <div key={s.id} className="bt">
        <div className="hang-dt"><span>Bluetooth: <b>{s.bt.ten}</b> ({s.ten})</span><button className={s.bt.noi ? undefined : 'chinh'} onClick={() => noiBt(s.id, !s.bt!.noi)}>{s.bt.noi ? 'Ngắt' : 'Kết nối'}</button></div>
        {s.bt.noi && <>
          <ol aria-label={`Tin nhắn với ${s.bt.ten}`} ref={(o) => { if (o) o.scrollTop = o.scrollHeight; }}>{s.bt.tin.length ? s.bt.tin.map((t, i) => <li key={i} className={t.tu}>{t.chu}</li>) : <li className="mo">Đã kết nối. Gõ chữ rồi bấm Gửi đi.</li>}</ol>
          <form className="hang-dt" onSubmit={(e) => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get('chu')); if (v) guiChu(s.id, 'bt', `${v}\n`); e.currentTarget.reset(); }}><input name="chu" aria-label={`Chữ gửi tới ${s.bt.ten}`} placeholder="Gõ chữ, ví dụ bat" autoComplete="off" autoCapitalize="off" /><button>Gửi đi</button></form>
        </>}
      </div>)}
      <p className="mo">Đây là sóng ảo bên trong M-Lab, không phải mạng hay Bluetooth thật. Điện thoại thật của bạn không nối vào được.</p>
    </div>
  );
}
