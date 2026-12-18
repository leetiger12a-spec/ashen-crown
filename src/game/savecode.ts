// 저장 옮기기(사용자 12-12 "저장 옮기기 넣어줘"): 저장이 브라우저마다 따로라(앱 안 브라우저 ↔ 크롬) 저장본을 글자 코드로 옮긴다.
// 코드 = "AC1-" + 점검값(8자리) + "-" + base64(저장 JSON). 점검값이 안 맞거나 저장본 모양이 아니면 거부(기존 저장은 그대로)
const PRE = 'AC1-';
const sum = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); };
const b64e = (s: string) => { const u = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < u.length; i += 8192) r += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(r); };
const b64d = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
export function encodeSave(json: string): string { return PRE + sum(json) + '-' + b64e(json); }
/** 저장 옮기기와 같은 모양의 다른 코드(플레이 기록 PL1- 등): 접두어 + 점검값 + base64(JSON). 틀리면 null */
export function encodeCode(pre: string, json: string): string { return pre + sum(json) + '-' + b64e(json); }
export function decodeCode(pre: string, code: string): string | null {
  const c = code.replace(/\s+/g, ''); if (!c.startsWith(pre) || c[pre.length + 8] !== '-') return null;
  try { const json = b64d(c.slice(pre.length + 9)); return sum(json) === c.slice(pre.length, pre.length + 8) ? json : null; } catch { return null; }
}
/** 코드 → 저장 JSON 글자. 붙여넣다 생긴 띄어쓰기·줄바꿈은 무시. 틀리면 null */
export function decodeSave(code: string, okCls: (c: string) => boolean = () => true): { json: string; cls: string; lv: number } | null {
  const c = code.replace(/\s+/g, '');
  if (!c.startsWith(PRE)) return null;
  const k = c.slice(PRE.length, PRE.length + 8), body = c.slice(PRE.length + 9);
  if (c[PRE.length + 8] !== '-') return null;
  try {
    const json = b64d(body); if (sum(json) !== k) return null;
    const o = JSON.parse(json);
    if (!o || typeof o !== 'object' || !Number.isInteger(o.lv) || o.lv < 1 || o.lv > 999 || typeof o.cls !== 'string' || !okCls(o.cls)) return null;
    return { json, cls: o.cls, lv: o.lv };
  } catch { return null; }
}
