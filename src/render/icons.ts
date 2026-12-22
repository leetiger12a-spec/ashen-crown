// 아이템 아이콘(tools/art/icons.py → packicons.sh): 파일이 없으면 null → 색 상자·코드 그림(lootIcon) 사용
const U = import.meta.glob('../assets/icons/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
/** 무기는 직업에 맞는 그림(엘프 활·마법사 지팡이, icons_wep.py). 무기가 아니면 파일이 없어 원래 그림 */
export const clsPre = (c?: string) => c === 'archer' ? 'bow_' : c === 'mage' ? 'staff_' : '';
export const iconUrl = (id: string, c?: string): string | null => U[`../assets/icons/${clsPre(c)}${id}.webp`] ?? U[`../assets/icons/${id}.webp`] ?? null;
// 바닥 드롭용 투명 아이콘: UI 아이콘이 배경 있는 AI 그림으로 바뀐 것만 따로(tools/art/icons_hq.py 렌더), 없으면 UI 아이콘
const L = import.meta.glob('../assets/loot/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const lootUrl = (id: string, c?: string): string | null => { const p = clsPre(c); return (p && U[`../assets/icons/${p}${id}.webp`] && (L[`../assets/loot/${p}${id}.webp`] ?? L[`../assets/loot/${p}great.webp`])) || (L[`../assets/loot/${id}.webp`] ?? iconUrl(id)); };   // 보스 활·지팡이는 은빛 그림을 같이 씀
/** 아이콘 미리 받기(설치 앱 오프라인용: 서비스 워커가 받은 파일만 캐시). 시작 뒤 한가할 때 한 번 */
export function preloadIcons() { for (const u of Object.values(U)) fetch(u).catch(() => { /* 무시 */ }); }
