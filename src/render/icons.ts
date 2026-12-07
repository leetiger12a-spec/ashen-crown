// 아이템 아이콘(tools/art/icons.py → packicons.sh): 파일이 없으면 null → 색 상자·코드 그림(lootIcon) 사용
const U = import.meta.glob('../assets/icons/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const iconUrl = (id: string): string | null => U[`../assets/icons/${id}.webp`] ?? null;
