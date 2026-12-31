// 270 우편함(nostr 중계)이 받아 주는 서명: BIP340 슈노어(secp256k1). 브라우저 기본 셈에 없는 곡선이라 필요한 만큼만 적음. 맞는지는 공식 시험 값으로 봄(tests/unit/pair.test.ts)
const P = 2n ** 256n - 2n ** 32n - 977n, N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n, GX = 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, GY = 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n;
const m = (a: bigint, k = P) => { const r = a % k; return r < 0n ? r + k : r; }; const inv = (a: bigint) => { let [x, y, u, v] = [m(a), P, 1n, 0n]; while (x > 1n) { const q = y / x;[x, y] = [y - q * x, x];[u, v] = [v - q * u, u]; } return m(u); };
type J = [bigint, bigint, bigint];
const dbl = ([x, y, z]: J): J => { const a = m(x * x), b = m(y * y), c = m(b * b), d = m(2n * ((x + b) ** 2n - a - c)), e = 3n * a, f = m(e * e), X = m(f - 2n * d); return [X, m(e * (d - X) - 8n * c), m(2n * y * z)]; };
const add = (p: J, q: J): J => { if (!p[2]) return q; if (!q[2]) return p; const a = m(p[2] ** 2n), b = m(q[2] ** 2n), u = m(p[0] * b), v = m(q[0] * a), s = m(p[1] * q[2] * b), t = m(q[1] * p[2] * a); if (u === v) return s === t ? dbl(p) : [0n, 1n, 0n]; const h = m(v - u), i = m((2n * h) ** 2n), j = m(h * i), r = m(2n * (t - s)), w = m(u * i), X = m(r * r - j - 2n * w); return [X, m(r * (w - X) - 2n * s * j), m(((p[2] + q[2]) ** 2n - a - b) * h)]; };
const mul = (k: bigint): [bigint, bigint] => { let r: J = [0n, 1n, 0n], g: J = [GX, GY, 1n]; for (; k; k >>= 1n) { if (k & 1n) r = add(r, g); g = dbl(g); } const z = inv(r[2]), z2 = m(z * z); return [m(r[0] * z2), m(r[1] * z2 * z)]; };
export const hex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, '0')).join(''), unhex = (s: string) => Uint8Array.from(s.match(/../g) ?? [], x => parseInt(x, 16));
const big = (b: Uint8Array) => BigInt('0x' + hex(b)), b32 = (v: bigint) => unhex(v.toString(16).padStart(64, '0')), cat = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
export const sha = async (b: Uint8Array) => new Uint8Array(await crypto.subtle.digest('SHA-256', b as Uint8Array<ArrayBuffer>)), tag = async (t: string, ...b: Uint8Array[]) => { const h = await sha(new TextEncoder().encode(t)); return sha(cat(h, h, ...b)); };
/** 아무 32바이트 → 쓸 수 있는 비밀 열쇠 */
export const keyOf = (b: Uint8Array) => b32(m(big(b), N - 1n) + 1n);
export const pubOf = (sk: Uint8Array) => hex(b32(mul(big(sk))[0]));
export async function sign(msg: Uint8Array, sk: Uint8Array, aux = crypto.getRandomValues(new Uint8Array(32))): Promise<string> {
  const d0 = big(sk), [x, y] = mul(d0), d = y & 1n ? N - d0 : d0, px = b32(x), a = await tag('BIP0340/aux', aux), t = b32(d).map((v, i) => v ^ a[i]), k0 = m(big(await tag('BIP0340/nonce', t, px, msg)), N); if (!k0) throw new Error('nonce');
  const [rx, ry] = mul(k0), k = ry & 1n ? N - k0 : k0, e = m(big(await tag('BIP0340/challenge', b32(rx), px, msg)), N); return hex(cat(b32(rx), b32(m(k + e * d, N))));
}
