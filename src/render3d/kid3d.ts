// 마을 아이 둘의 몸(290, 297 에 village3d 에서 나눔): 지도를 끌어오지 않아 별도 스레드에서도 지을 수 있음
import { Forge } from './knight3d.ts';
import { Body, cl, lock, short, W1, folkAsk, type Folk } from './folkbody3d.ts';

const PI = Math.PI;
/** 아이 옷차림: 어른 몸을 줄이고 머리를 키움 */
export const KID = { sc: .6, head: 1.36 };
export const KIDS: Record<'boy' | 'girl', Folk> = {
  boy: { skin: 0xe0a884, hair: 0x7a4420, eye: 0x3c5a78, top: 0xe0d4b8, leg: 0x54627c, boot: 0x5a3c26, wide: .96, sleeve: 'roll', head: B => { B.cap(short(.86, 1.42, 2.0), .022); for (let i = 0; i < 6; i++) { const a = -.7 + i * .28; lock(B, [[Math.sin(a) * .05, 1.785, .05 + Math.cos(a) * .02], [Math.sin(a) * .075, 1.765, .085], [Math.sin(a) * .082, 1.72, .1]], .014, W1('head'), i); } },
    extra: B => { const M = cl(0xa8382c); B.F.grid((u, v) => B.tor(.2 + (PI * 2 - .4) * u, .98 + .49 * v, .02), 48, 16, false, M, B.tw); B.belt(1.0, cl(0x4a3020), .034, .018); } },
  girl: { skin: 0xecbc9c, hair: 0xc8883c, eye: 0x4c7050, top: 0xf0e6d0, leg: 0x7a5848, boot: 0x6a4028, fem: true, skirt: [0xd8a030, 1.8], head: B => { B.cap(short(.86, 1.55, 2.2), .018); for (const k of [1, -1]) { lock(B, [[k * .085, 1.68, -.01], [k * .125, 1.63, -.02], [k * .13, 1.55, -.01], [k * .118, 1.47, .0]], .026, W1('head'), k); B.F.ball([k * .1, 1.675, -.015], [.022, .02, .022], cl(0xc83c50), W1('head'), { seg: 12 }); } },
    extra: B => { B.belt(1.05, cl(0xa86a20), .036, .016); B.F.grid((u, v) => B.tor(.05 + (PI * 2 - .1) * u, 1.05 + .24 * v, .012), 44, 10, false, cl(0xd8a030), B.tw); } },
};
const KG = new Map<string, ReturnType<Body['build']>>();
export function kidGeo(k: 'boy' | 'girl') { let g = KG.get(k); if (!g) { const B = new Body(KIDS[k]); B.F = new Forge(.36); g = B.build(); KG.set(k, g); } return g; }
/** 두 아이 몸을 별도 스레드에서 미리 지어 둠. 못 쓰면 kidGeo 가 바로 지음 */
export const kidLoad = async () => { for (const k of ['boy', 'girl'] as const) if (!KG.has(k)) { const g = await folkAsk(k); if (g) KG.set(k, g); } };
