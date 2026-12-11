// 장비 특성 → 몸 동작 수치 (설계 docs/design/15-motion.md). 그림·three 와 분리된 순수 함수.
// 새 장비는 WEP·ARM 표에 무게·길이·손잡이·갑옷 등급만 넣으면 칼질 빠르기·멈춤·흔들림·걸음이 저절로 정해진다.
// lab/3d/motion/motion3d.js 는 이 파일에서 타입만 지운 사본(tools/art/k3d/labjs.mjs, 단위 시험이 같은지 확인).

/** 무기 특성: kg 무게, len 길이(m, 손잡이 포함), grip 1 한손 · 2 양손 */
                                                                  
/** 갑옷 등급: 0 천·없음, 1 가죽, 2 사슬, 3 판금 */
                                                

/** defs.ts 무기 id → 특성(잿불검·조류검은 한손, 불꽃검은 양손: 15 설계서 3장 제안) */
export const WEP                           = {
  none: { kg: .2, len: .1, grip: 1 },
  dagger: { kg: .45, len: .35, grip: 1 },
  sword: { kg: 1.4, len: .95, grip: 1 },
  great: { kg: 3.2, len: 1.45, grip: 2 },
  ember: { kg: 1.6, len: 1.0, grip: 1 },
  tide: { kg: 1.5, len: 1.0, grip: 1 },
  ignw: { kg: 3.4, len: 1.5, grip: 2 },
};
/** defs.ts 갑옷 id → 등급 */
export const ARM                           = {
  none: { cls: 0 }, leather: { cls: 1 }, chain: { cls: 2 }, plate: { cls: 3 }, ashen: { cls: 3 }, tidep: { cls: 3 }, obsp: { cls: 3 },
};

/** 무게감(휘두르기 어려움): 무게 × (손에서 무게중심까지 길이 근사), 양손이면 두 팔이 나눠 듦 */
export const heftOf = (w          ) => w.kg * (.4 + w.len) / (w.grip === 2 ? 1.7 : 1);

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

/** 갑옷 등급 → 걸음 느낌. moveMul 은 게임 이동 속도 제안값(게임 규칙이라 승인 전에는 화면에만 씀) */
                                                                                                    
export function gaitOf(a          )       {
  const c = a.cls;
  return { bob: 1 + .22 * c, armSwing: 1 - .15 * c, lean: 1.8 * c, turn: 1 - .12 * c, moveMul: 1 - .04 * c };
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
