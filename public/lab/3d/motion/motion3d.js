// 장비 무게감 → 게임 속도 규칙 (설계 docs/design/15-motion.md 3장). 그림과 게임이 같은 표를 쓴다.
// 새 장비는 WEP·ARM 표에 무게·길이·손잡이·갑옷 등급만 넣으면 공격 빠르기·이동 빠르기·동작이 저절로 정해진다.

/** 무기 특성: kg 무게, len 길이(m, 손잡이 포함), grip 1 한손 · 2 양손 */
                                                                  
/** 갑옷 등급: 0 천·없음, 1 가죽, 2 사슬, 3 판금 */
                                                

/** defs.ts 무기 id → 특성(잿불검·조류검은 한손, 불꽃검은 양손: 15 설계서 3장) */
export const WEP                           = {
  none: { kg: .2, len: .1, grip: 1 },
  dagger: { kg: .45, len: .35, grip: 1 },
  sword: { kg: 1.4, len: .95, grip: 1 },
  great: { kg: 3.2, len: 1.45, grip: 2 },
  ember: { kg: 1.6, len: 1.0, grip: 1 },
  tide: { kg: 1.5, len: 1.0, grip: 1 },
  ignw: { kg: 3.4, len: 1.5, grip: 2 },
  rimeb: { kg: 1.6, len: 1.05, grip: 1 },
  stormb: { kg: 1.7, len: 1.08, grip: 1 },
  voidb: { kg: 1.8, len: 1.1, grip: 1 },
  starb: { kg: 1.8, len: 1.12, grip: 1 },
  originb: { kg: 1.9, len: 1.14, grip: 2 },
  silentb: { kg: 1.95, len: 1.16, grip: 1 },
  flameb: { kg: 2, len: 1.18, grip: 1 },
  dawnb: { kg: 2, len: 1.2, grip: 1 },
  sunb: { kg: 2, len: 1.22, grip: 1 },
  halob: { kg: 1.9, len: 1.2, grip: 1 },
  noerab: { kg: 1.9, len: 1.22, grip: 1 },
  iserb: { kg: 2, len: 1.24, grip: 1 },
  kairb: { kg: 2.1, len: 1.26, grip: 1 },
  veyb: { kg: 2.2, len: 1.28, grip: 1 },
  orwb: { kg: 2.3, len: 1.3, grip: 1 },
  eilb: { kg: 2.3, len: 1.35, grip: 1 },
  tesb: { kg: 2.4, len: 1.38, grip: 1 },
  urvb: { kg: 2.45, len: 1.4, grip: 1 },
  arvb: { kg: 2.5, len: 1.42, grip: 1 },
  hesb: { kg: 2.55, len: 1.44, grip: 2 },
  crmb: { kg: 2.6, len: 1.45, grip: 2 }, glab: { kg: 2.6, len: 1.46, grip: 1 }, phtb: { kg: 2.6, len: 1.47, grip: 1 }, drdb: { kg: 2.65, len: 1.48, grip: 2 }, drcb: { kg: 2.65, len: 1.49, grip: 2 }, phxb: { kg: 2.7, len: 1.5, grip: 1 }, csmb: { kg: 2.7, len: 1.5, grip: 2 }, aeob: { kg: 2.7, len: 1.5, grip: 1 }, immb: { kg: 2.75, len: 1.5, grip: 2 },   // 205
};
/** defs.ts 갑옷 id → 등급 */
export const ARM                           = {
  none: { cls: 0 }, leather: { cls: 1 }, chain: { cls: 2 }, plate: { cls: 3 }, ashen: { cls: 3 }, tidep: { cls: 3 }, obsp: { cls: 3 }, rimep: { cls: 3 }, stormp: { cls: 3 }, voidp: { cls: 3 }, starp: { cls: 3 }, originp: { cls: 3 }, silentp: { cls: 3 }, flamep: { cls: 3 }, dawnp: { cls: 3 }, sunp: { cls: 3 }, haloa: { cls: 3 }, noeraa: { cls: 3 }, isera: { cls: 3 }, kaira: { cls: 3 }, veya: { cls: 3 }, orwa: { cls: 3 }, eila: { cls: 3 }, tesa: { cls: 3 }, urvp: { cls: 3 }, arvp: { cls: 3 }, hesa: { cls: 3 }, crma: { cls: 3 }, glaa: { cls: 3 }, phta: { cls: 3 }, drda: { cls: 3 }, drca: { cls: 3 }, phxa: { cls: 3 }, csma: { cls: 3 }, aeoa: { cls: 3 }, imma: { cls: 3 },
};

/** 무게감(휘두르기 어려움): 무게 × (손에서 무게중심까지 길이 근사), 양손이면 두 팔이 나눠 듦 */
export const heftOf = (w          ) => w.kg * (.4 + w.len) / (w.grip === 2 ? 1.7 : 1);
/** 무게감 h 인 무기의 칼질 한 번 자연 길이(초) = 들기+내려치기+멈춤+돌아오기 (motion3d.swingOf 합과 같음) */
export const natSwingT = (h        ) => .332 + .259 * h;

/** 239 활·지팡이의 모양: l 짧은 활·가벼운 지팡이, m 보통, h 긴 활·큰 지팡이. 장비(Gear.s)에 적고, 없으면 그 무기의 타고난 모양. 칼을 쓰는 직업에게는 뜻이 없음 */
                                     export const SHAPES                   = ['l', 'm', 'h'];
/** 무기 이름표: 모양을 바꾼 것은 id~모양. 빠르기·특기·3D 모양·그림이 모두 이것을 받음 */
export const wepLook = (x                                    )                     => x ? x.s ? `${x.id}~${x.s}` : x.id : undefined;
export const baseId = (look         ) => look?.split('~')[0];
/** 모양을 바꿀 수 있는 무기: 기본 네 단계를 뺀 보스·이야기 무기 */
export const canShape = (id         ) => !!id && id in WEP && !['none', 'dagger', 'sword', 'great', 'ember'].includes(id);

/** 칼 종류(2026-12-30 사용자 "각 무기에 따라 칼속도도 달라지게"): 단검, 가는 날·휜 날(세검), 장검, 두 손 대검. 날 모양(sword3d SWORDS)과 같은 구분 */
                                                           
const THIN = ['voidb', 'starb', 'silentb', 'phtb'];
export const wepKind = (look         )          => { const id = baseId(look); return !id || id === 'none' || id === 'dagger' ? 'dagger' : WEP[id]?.grip === 2 ? 'great' : THIN.includes(id) ? 'thin' : 'long'; };
/** 종류 → 공격 주기 배율 k(재사용·동작 길이·판정 순간에 곱함). 한 번 피해에도 k 를 곱해 초당 피해는 무기마다 같음.
 *  예전(235 전)에는 무게로 정해 레벨이 높은 칼일수록 느려졌음(코스믹 소드 1.64배, 두 손 대검 1.33배보다 느림) */
export const TEMPO                          = { dagger: .5, thin: .68, long: 1, great: 1.7 };
/** 활·지팡이도 종류마다(2026-12-31 사용자 "활속도 같은건?" → "알아서 좀 해봐"): 활은 활대 굽이(stick3d BEND: 깊은 반달은 짧은 활, 길고 완만하면 긴 활), 지팡이는 머리 크기 */
                                                                                    
export const SHOTS                                                                         = {
  arrow: { light: ['dagger', 'tide', 'voidb', 'halob', 'hesb', 'drcb', 'phxb', 'immb'], heavy: ['sword', 'silentb', 'starb', 'noerab', 'orwb', 'veyb', 'glab', 'csmb'] },
  bolt: { light: ['dagger', 'silentb', 'kairb', 'iserb', 'noerab', 'ignw', 'starb', 'originb', 'flameb'], heavy: ['great', 'dawnb', 'veyb', 'arvb', 'phxb', 'drdb', 'drcb', 'csmb', 'immb'] },
};
const SHAPE_KIND                       = { l: 'light', m: 'mid', h: 'heavy' };
export const shotKind = (look                    , of        )       => { const [id, s] = (look ?? '').split('~'); return SHAPE_KIND[s] ?? born(id, of); };
const born = (id        , of        )       => id && SHOTS[of].light.includes(id) ? 'light' : id && SHOTS[of].heavy.includes(id) ? 'heavy' : 'mid';
/** 주기 배율. 활은 0.7초(짧은 활 0.5 · 긴 활 1.1), 지팡이는 1초(가벼운 0.7 · 큰 1.5)에 곱함. 한 발 피해에도 곱해 초당 피해는 같음 */
export const SHOT_TEMPO                                       = { arrow: { light: .5 / .7, mid: 1, heavy: 1.1 / .7 }, bolt: { light: .7, mid: 1, heavy: 1.5 } };
/** 화살·마력탄이 나가기까지(초, 배율 1). 무거울수록 오래 당김: 배율의 제곱 */
export const SHOT_LEAD = { at: .12, T: .35 }; export const drawK = (k        ) => k > 1 ? k * k : k;
/** of: 활(arrow)·지팡이(bolt)를 쓰는 직업, 없으면 칼 */
export const wepTempo = (id         , of         )         => of === 'arrow' || of === 'bolt' ? SHOT_TEMPO[of][shotKind(id, of)] : TEMPO[wepKind(id)];
const KIND_N = { dagger: '단검', thin: '세검', long: '장검', great: '대검', arrow: { light: '짧은 활', mid: '활', heavy: '긴 활' }, bolt: { light: '가벼운 지팡이', mid: '지팡이', heavy: '큰 지팡이' } }         ;
/** 모양까지 넣은 이름: 보우 → 쇼트보우·롱보우, 스태프 → 라이트 스태프·그랜드 스태프 */
const SHAPE_N                                       = { arrow: { light: '쇼트보우', mid: '보우', heavy: '롱보우' }, bolt: { light: '라이트 스태프', mid: '스태프', heavy: '그랜드 스태프' } };
export const shapeName = (n        , look        , of         )         => (of === 'arrow' || of === 'bolt') && canShape(baseId(look)) ? n.replace(of === 'arrow' ? /보우$/ : /스태프$/, SHAPE_N[of][shotKind(look, of)]) : n;
/** 화면에 적는 종류 이름 */
export const kindName = (id         , of         )         => of === 'arrow' || of === 'bolt' ? KIND_N[of][shotKind(id, of)] : KIND_N[wepKind(id)];
/** 갑옷 등급 → 이동 속도 배율(사슬 = 1). 무거울수록 느리고 가벼울수록 빠름 */
export const ARM_MOVE = [1.04, 1.02, 1, .97]         ;
/** 직업별 갑옷 등급 상한: 같은 칸이라도 궁수는 경갑, 마법사는 로브(content.ts CLS.arm 이름) */
export const ARM_CAP                         = { archer: 1, mage: 0 };
export const armClass = (id         , cls         ) => Math.min((ARM[id || 'none'] ?? ARM.none).cls, ARM_CAP[cls || ''] ?? 3)                   ;
export const armMove = (id         , cls         ) => ARM_MOVE[armClass(id, cls)];

// 장비 특성 → 몸 동작 수치 (설계 docs/design/15-motion.md). 그림·three 와 분리된 순수 함수.
// 새 장비는 WEP·ARM 표에 무게·길이·손잡이·갑옷 등급만 넣으면 칼질 빠르기·멈춤·흔들림·걸음이 저절로 정해진다.
// lab/3d/motion/motion3d.js 는 src/data/heft.ts + 이 파일에서 타입만 지운 사본(tools/art/k3d/labjs.mjs, 단위 시험이 같은지 확인).


const clamp = (v        , a        , b        ) => Math.max(a, Math.min(b, v));

/** 칼질 한 번의 구간(초)과 느낌 */
                        
                                         
                                            
                                     
                                     
                                                  
                                 
                           
 

/** 무기 특성 → 칼질 구간(자연 빠르기, 게임 시간에 맞추기 전) */
export function swingOf(w          )        {
  const h = heftOf(w);
  return {
    wind: .14 + .13 * h, strike: .06 + .028 * h, hold: .012 + .016 * h, rec: .12 + .085 * h,
    strikePow: 1.6 + .25 * h, shake: clamp((h - .8) / 2.7, 0, 1), dust: h >= 2.5,
  };
}
export const swingTotal = (s       ) => s.wind + s.strike + s.hold + s.rec;

/** 게임 판정에 맞추기: 들기+내려치기 = hitIn(판정 순간, v11 승인 규칙 유지), 멈춤+회수는 남은 시간(total-hitIn) 안 */
export function fitSwing(s       , hitIn        , total        )        {
  const k = hitIn / (s.wind + s.strike), left = Math.max(.05, total - hitIn);
  const hold = Math.min(s.hold, left * .3), rec = Math.min(s.rec, left - hold);
  return { ...s, wind: s.wind * k, strike: s.strike * k, hold, rec };
}

export const easeInOut = (u        ) => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
export const easeOut = (u        ) => 1 - Math.pow(1 - u, 3);

/** 원본 공격 동작의 기준점(동작 길이에 대한 비율): raise 다 들어 올린 때, contact 닿는 때(ATK_CONTACT) */
                                                            
export const OLD_MARKS           = { raise: .45, contact: .65 };   // 지금 코드 동작(rig3d.py atk 열쇠 자세 .35~.50 들고 .62~.75 내려침)

/** 칼질 시작 뒤 t초 → 원본 동작의 재생 비율(0~1). 멈춤 동안은 contact 에 머문다. 끝나면 1 */
export function swingPhase(s       , m          , t        )         {
  if (t <= 0) return 0;
  if (t < s.wind) return m.raise * easeInOut(t / s.wind);
  t -= s.wind;
  if (t < s.strike) return m.raise + (m.contact - m.raise) * Math.pow(t / s.strike, s.strikePow);
  t -= s.strike;
  if (t < s.hold) return m.contact;
  t -= s.hold;
  if (t < s.rec) return m.contact + (1 - m.contact) * easeOut(t / s.rec);
  return 1;
}
/** 닿는 순간(초) */
export const contactAt = (s       ) => s.wind + s.strike;

/** 갑옷 등급 → 걸음 느낌. moveMul 은 게임 이동 속도 배율(heft.ts ARM_MOVE, 게임과 같은 값) */
                                                                                                    
export function gaitOf(a          )       {
  const c = a.cls;
  return { bob: 1 + .22 * c, armSwing: 1 - .15 * c, lean: 1.8 * c, turn: 1 - .12 * c, moveMul: ARM_MOVE[c] };
}

/** 발 미끄러짐 없는 재생 배율: 게임 이동 속도 ÷ 동작이 배율 1 일 때 발이 땅을 미는 속도 */
export const strideRate = (moveSpeed        , clipSpeed        ) => clipSpeed > 0 ? moveSpeed / clipSpeed : 1;
/** 걷기↔달리기 섞기: 달리기 비중 0~1 (walkMax 이하 걷기만, runMin 이상 달리기만) */
export function runWeight(speed        , walkMax = 2.0, runMin = 3.0)         {
  const u = clamp((speed - walkMax) / (runMin - walkMax), 0, 1); return u * u * (3 - 2 * u);
}

/** 동작 사이 섞는 시간(초). 키 'from>to', 없으면 '*>to', 그것도 없으면 .15 */
export const FADE                         = {
  'idle>walk': .2, 'walk>idle': .25, '*>atk': .06, 'atk>idle': .3, 'atk>walk': .2, '*>hit': .05, 'hit>idle': .2, '*>die': .1,
};
export const fadeOf = (from        , to        ) => FADE[`${from}>${to}`] ?? FADE[`*>${to}`] ?? .15;
