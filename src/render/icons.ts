// 아이템 아이콘(tools/art/icons.py → packicons.sh): 파일이 없으면 null → 색 상자·코드 그림(lootIcon) 사용
const U = import.meta.glob('../assets/icons/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const iconUrl = (id: string): string | null => U[`../assets/icons/${id}.webp`] ?? null;
// 바닥 드롭용 투명 아이콘: UI 아이콘이 배경 있는 AI 그림으로 바뀐 것만 따로(tools/art/icons_hq.py 렌더), 없으면 UI 아이콘
const L = import.meta.glob('../assets/loot/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const lootUrl = (id: string): string | null => L[`../assets/loot/${id}.webp`] ?? iconUrl(id);
/** 아이콘 미리 받기(설치 앱 오프라인용: 서비스 워커가 받은 파일만 캐시). 시작 뒤 한가할 때 한 번 */
export function preloadIcons() { for (const u of Object.values(U)) fetch(u).catch(() => { /* 무시 */ }); }
