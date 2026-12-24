// 179 용병단 「잿불 깃발」: 단원 여섯, 셋을 데려감. 깃발 임무(하루 한 번 보상)와 앞으로의 용 레이드·공성전에서만 함께 싸움(평소 사냥 균형은 그대로)
export type MercId = 'dorgan' | 'ien' | 'aris' | 'kazel' | 'brant' | 'nir';
export interface MercDef { id: MercId; n: string; job: string; c: string; /** 임무 성공 몇 번에 합류 */ win: number; /** 체력(주인 최대 체력 대비) */ hp: number; /** 한 번 피해(주인 공격력 대비) */ dmg: number; cd: number; rng: number; sk: string; skd: string; skCd: number; story: string[] }
export const MERCS: MercDef[] = [
  { id: 'dorgan', n: '도르간', job: '방패', c: '#d8b878', win: 0, hp: 1.5, dmg: .16, cd: 1.7, rng: 1.1, sk: '성문의 외침', skd: '둘레의 적을 5초 동안 자기에게 묶고 피해를 40% 덜 받음', skCd: 12,
    story: ['잿빛 성의 동문을 지키던 문지기. 왕이 쓰러진 밤, 문은 안에서 열렸다.', '그는 문을 연 자를 보았다고 말한다. 다만 이름은 말하지 않는다.', '방패 안쪽에는 그날 함께 섰던 열한 사람의 이름이 새겨져 있다.', '열두 번째 칸은 비어 있다. "내 자리다. 아직 채울 생각은 없어."', '문을 연 자는 그의 아우였다. 도르간은 이제 닫힌 문이 아니라 사람을 지킨다.'] },
  { id: 'ien', n: '이엔', job: '활', c: '#9fd890', win: 0, hp: .8, dmg: .24, cd: 1.5, rng: 6, sk: '세 갈래 화살', skd: '가까운 적 셋을 한 번에 꿰뚫음', skCd: 10,
    story: ['재가 내린 숲의 마지막 길잡이. 말보다 화살이 빠르다.', '숲이 타던 날, 그는 새들이 어느 쪽으로 날아갔는지를 외웠다.', '화살 깃은 모두 그 새들이 떨어뜨린 것이다. 사냥해서 얻은 깃은 없다.', '"돌아갈 숲이 없으면, 돌아올 길이라도 표시해 둬야지."', '봄에 그는 탄 숲에서 새싹을 보았다. 그날 처음으로 활을 내려놓고 웃었다.'] },
  { id: 'aris', n: '아리스', job: '치유', c: '#ffe6a8', win: 0, hp: .9, dmg: .11, cd: 1.8, rng: 5, sk: '꺼지지 않는 등불', skd: '가장 다친 사람을 회복(주인은 최대 체력의 8%, 단원은 15%)', skCd: 8,
    story: ['무너진 수도원에서 홀로 등불을 지키던 수녀.', '그가 돌본 병사 가운데 절반은 적이었다. 그는 세어 보지 않았다.', '등불은 백 년 동안 꺼진 적이 없다고 한다. 사실은 한 번 꺼졌다.', '"그 밤에 다시 켠 것이 나야. 그러니 이건 새 불이지."', '아리스는 이제 깃발 곁에 등불을 건다. 누구든 그 빛을 보고 돌아오라고.'] },
  { id: 'kazel', n: '카젤', job: '마법', c: '#ff9a60', win: 3, hp: .75, dmg: .21, cd: 2, rng: 5.5, sk: '잿불 기둥', skd: '적이 모인 곳에 불기둥(넓은 피해)', skCd: 11,
    story: ['왕실 서고의 사서였다. 책이 타는 것을 막지 못해 불을 배웠다.', '그의 주문서는 반쯤 타 있다. 빠진 글자는 외워서 채운다.', '왕의 저주를 적은 책장도 그 서고에 있었다. 그는 그 자리를 기억한다.', '"불은 지우지 않아. 재에도 글씨는 남거든."', '마지막 책장을 되살린 날, 그는 자신이 틀린 글자를 외우고 있었음을 알고 크게 웃었다.'] },
  { id: 'brant', n: '브란트', job: '창', c: '#c8d4e8', win: 6, hp: 1.15, dmg: .26, cd: 1.9, rng: 1.9, sk: '보리베기', skd: '둘레를 크게 휩쓸고 적을 느리게 함', skCd: 10,
    story: ['농부였다. 전쟁이 밭으로 왔고, 그는 낫을 긴 자루에 묶었다.', '지금의 미늘창도 날은 그 낫이다. 대장장이가 세 번 고쳤다.', '고향에는 돌아가지 않았다. 밭을 버리고 나온 것이 부끄러워서.', '"보리는 밟혀야 뿌리를 내려. 겨울에 일부러 밟아 주는 거야."', '편지가 왔다. 밭은 이웃들이 갈고 있었다. 그의 몫은 해마다 남겨 두었다고 한다.'] },
  { id: 'nir', n: '니르', job: '도적', c: '#b8a0e0', win: 10, hp: .85, dmg: .17, cd: 1, rng: 1, sk: '그림자 밟기', skd: '가장 센 적의 등 뒤로 옮겨 가 크게 벰', skCd: 9,
    story: ['이름을 세 번 바꾸었다. 니르는 네 번째 이름이다.', '훔친 것은 모두 돌려주었다. 단 하나, 왕관의 조각만 빼고.', '그 조각이 밤마다 속삭인다고 한다. 그래서 잠을 얕게 잔다.', '"왕이 되고 싶냐고 묻더라. 난 아침까지 자고 싶다고 했어."', '조각은 깃발 속에 꿰매 두었다. 이제 속삭임은 여럿이 나누어 듣는다. 견딜 만하다.'] },
];
export const mercOf = (id: string) => MERCS.find(m => m.id === id)!;
export const BAND = {
  lv: 40, n: 3, max: 5, grow: .18,               // 등급마다 피해·체력 +18%
  seal: [3, 6, 10, 15], gold: [8, 16, 24, 36],   // 등급 올리기: 깃발 인장, 골드(그 레벨 사냥 n분)
  taunt: 5, tauntCut: .6, down: 12, splash: .5,  // 쓰러지면 12초 뒤 절반 체력으로 일어남. 바닥 공격은 절반만 맞음(피하려 함)
  heal: .08, healM: .15, healAt: .8,
  time: 300, waves: 3, mobs: 6, cap: 4, mobAtk: .6, mobHp: 1, reward: 3, min: 15,   // 임무: 세 물결 뒤 약탈대장 + 졸개. 하루 첫 성공 인장 3, 사냥 15분어치
};
/** 깃발 무늬와 빛깔(모양만) */
export const EMBLEMS = ['불꽃', '왕관', '검', '달', '용'] as const;
export const DYES: [name: string, cloth: number, gold: number][] = [['핏빛', 0x7c1c1a, 0xd8a850], ['밤하늘', 0x243a6c, 0xd0d4dc], ['깊은 숲', 0x2a4a2c, 0xd8b860], ['잿빛', 0x34323a, 0xc8763a]];
export interface BandSave { g: Partial<Record<MercId, number>>; p: MercId[]; seal: number; win: number; day: string; em: number; dye: number }
export const newBand = (): BandSave => ({ g: {}, p: ['dorgan', 'ien', 'aris'], seal: 0, win: 0, day: '', em: 0, dye: 0 });
const int = (v: unknown, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.floor(Number(v)) || 0));
/** 저장본 바로잡기 */
export function fixBand(b?: Partial<BandSave> | null): BandSave {
  const o = newBand(); if (!b) return o; o.win = int(b.win, 0, 1e6); o.seal = int(b.seal, 0, 1e6); o.day = typeof b.day === 'string' ? b.day : ''; o.em = int(b.em, 0, EMBLEMS.length - 1); o.dye = int(b.dye, 0, DYES.length - 1);
  for (const m of MERCS) { const g = int(b.g?.[m.id], 0, BAND.max); if (g > 1) o.g[m.id] = g; }
  if (Array.isArray(b.p)) o.p = [...new Set(b.p)].filter(id => MERCS.some(m => m.id === id && m.win <= o.win)).slice(0, BAND.n);
  return o;
}
export const mercGrow = (g: number) => 1 + BAND.grow * (g - 1);
