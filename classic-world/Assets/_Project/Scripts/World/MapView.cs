using ClassicWorld.Core;
using ClassicWorld.Shared;
using UnityEngine;
using UnityEngine.Tilemaps;

namespace ClassicWorld.World
{
    /// <summary>
    /// 쿼터뷰 타일맵 표시. Grid = 아이소메트릭, 칸 2×1 (64×32 px @ PPU 32).
    /// 바닥(Ground)과 벽(Walls) 레이어를 나눠, 벽은 캐릭터와 같은 깊이 정렬(뒤로 가면 가려짐)을 받는다.
    /// 충돌은 서버(TileMapData)가 판정 — 이 타일맵은 그림만 담당.
    /// </summary>
    public sealed class MapView : MonoBehaviour
    {
        public static MapView Build(TileMapData map, Transform parent)
        {
            var go = new GameObject("Map"); go.transform.SetParent(parent, false);
            var grid = go.AddComponent<Grid>();
            grid.cellLayout = GridLayout.CellLayout.Isometric;
            grid.cellSize = new Vector3(2f, 1f, 1f);
            var ground = Layer(go.transform, "Ground", -32000, TilemapRenderer.Mode.Chunk);
            var view = go.AddComponent<MapView>();
            var tiles = new System.Collections.Generic.Dictionary<Tile, UnityEngine.Tilemaps.Tile>();
            UnityEngine.Tilemaps.Tile T(Tile k)
            {
                if (!tiles.TryGetValue(k, out var t)) { t = ScriptableObject.CreateInstance<UnityEngine.Tilemaps.Tile>(); t.sprite = PlaceholderArt.TileSprite(k == Tile.Wall ? Tile.Stone : k); tiles[k] = t; }
                return t;
            }
            for (int y = 0; y < map.Height; y++) for (int x = 0; x < map.Width; x++) ground.SetTile(new Vector3Int(x, y, 0), T(map.Get(x, y)));
            // 벽(바위): 개별 스프라이트로 세워 캐릭터와 깊이 정렬
            var walls = new GameObject("Walls").transform; walls.SetParent(go.transform, false);
            for (int y = 0; y < map.Height; y++) for (int x = 0; x < map.Width; x++)
            {
                if (map.Get(x, y) != Tile.Wall) continue;
                var w = new GameObject($"Wall_{x}_{y}"); w.transform.SetParent(walls, false);
                var r = w.AddComponent<SpriteRenderer>(); r.sprite = PlaceholderArt.TileSprite(Tile.Wall);
                Iso.ToScreen(new Vec2(x + .5f, y + .5f), out var sx, out var sy);
                w.transform.position = new Vector3(sx, sy, 0);
                r.sortingOrder = Mathf.RoundToInt(-(sy - .25f) * 100f);   // 칸 앞쪽 모서리 기준
            }
            return view;
        }

        private static Tilemap Layer(Transform parent, string name, int order, TilemapRenderer.Mode mode)
        {
            var g = new GameObject(name); g.transform.SetParent(parent, false);
            var tm = g.AddComponent<Tilemap>(); var r = g.AddComponent<TilemapRenderer>(); r.sortingOrder = order; r.mode = mode;
            return tm;
        }
    }
}
