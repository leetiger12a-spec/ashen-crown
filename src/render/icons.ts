// 아이템 아이콘(tools/art/icons.py → packicons.sh): 파일이 없으면 null → 색 상자·코드 그림(lootIcon) 사용
const U = import.meta.glob('../assets/icons/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** 무기·갑옷은 직업에 맞는 그림(엘프 활·경갑, 마법사 지팡이·로브: icons_wep.py·icons_robe.py). 그 앞이름으로 된 파일이 없는 아이템은 원래 그림 */
const PRE: Record<string, string[]> = { archer: ['bow_', 'lite_'], mage: ['staff_', 'robe_'] };
const pick = (M: Record<string, string>, dir: string, id: string, c?: string): string | undefined => { for (const p of [...(PRE[c ?? ''] ?? []), '']) { const u = M[`../assets/${dir}/${p}${id}.webp`]; if (u) return u; } return undefined; };
/** id 뒤에 ~모양이 붙으면(239 활·지팡이) 그 모양의 그림, 없으면 원래 그림 */
export const iconUrl = (id: string, c?: string): string | null => pick(U, 'icons', id.replace('~', '-'), c) ?? (id.includes('~') ? pick(U, 'icons', id.split('~')[0], c) : undefined) ?? null;
// 바닥 드롭용 투명 아이콘: UI 아이콘이 배경 있는 AI 그림으로 바뀐 것만 따로(tools/art/icons_hq.py 렌더), 없으면 UI 아이콘
const L = import.meta.glob('../assets/loot/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const lootUrl = (id: string, c?: string): string | null => pick(L, 'loot', id.replace('~', '-'), c) ?? iconUrl(id, c);   // 바닥 그림: 아이콘마다 배경 지운 짝이 하나씩(12-23)
// 스킬·메뉴·공격 단추 그림(tools/art/icons_skill.ts, v86)
const K = import.meta.glob('../assets/{skill,ui}/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const skillUrl = (id: string): string => K[`../assets/skill/${id}.webp`] ?? '';
const HA = import.meta.glob('../assets/title/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** 직업 선택·캐릭터 선택의 큰 영웅 그림(tools/art/title_heroes) */
export const heroArt = (look: string): string => HA[`../assets/title/${look}.webp`] ?? HA[`../assets/title/${look.split('_')[0]}.webp`] ?? '';
export const uiUrl = (id: string): string => K[`../assets/ui/${id}.webp`] ?? '';
/** 아이콘 미리 받기(설치 앱 오프라인용: 서비스 워커가 받은 파일만 캐시). 시작 뒤 한가할 때 한 번 */
export function preloadIcons() { for (const u of [...Object.values(U), ...Object.values(K), ...Object.values(LK)]) fetch(u).catch(() => { /* 무시 */ }); }

/** 179 용병 얼굴·온몸(온몸은 2D 화면용) */
const BA = import.meta.glob('../assets/band/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const mercUrl = (id: string, full = false) => BA[`../assets/band/${id}${full ? '_f' : ''}.webp`] || '';

/** 226 변신(form_)·마법인형(doll_)·펫(pet_1·2) 그림(tools/art/portraits_form.ts) */
const LK = import.meta.glob('../assets/look/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const PORT = import.meta.glob('../assets/portrait/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** 직업 초상 주소(251: 2D 엔진 없이) */
export const portrait = (cls: string, look = cls): string => PORT[`../assets/portrait/${look}.webp`] ?? PORT[`../assets/portrait/${cls}.webp`];
export const lookUrl = (id: string): string => LK[`../assets/look/${id}.webp`] ?? '';
