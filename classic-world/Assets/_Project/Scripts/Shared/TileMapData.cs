using System;

namespace ClassicWorld.Shared
{
    public enum Tile : byte { Grass = 0, Dirt = 1, Stone = 2, Wall = 3, Water = 4 }

    /// <summary>맵 데이터: 바닥 종류 + 막힌 칸. 서버가 같은 데이터로 이동을 검증한다.</summary>
    public sealed class TileMapData
    {
        public readonly int Width, Height;
        public readonly Tile[] Tiles;
        public TileMapData(int w, int h) { Width = w; Height = h; Tiles = new Tile[w * h]; }
        public bool In(int x, int y) => x >= 0 && y >= 0 && x < Width && y < Height;
        public Tile Get(int x, int y) => In(x, y) ? Tiles[y * Width + x] : Tile.Wall;
        public void Set(int x, int y, Tile t) { if (In(x, y)) Tiles[y * Width + x] = t; }
        public bool Blocked(int x, int y) { var t = Get(x, y); return t == Tile.Wall || t == Tile.Water; }

        /// <summary>원 몸통(반지름 r)이 막힌 칸과 겹치는지</summary>
        public bool Solid(Vec2 p, float r)
        {
            for (int y = (int)Math.Floor(p.Y - r); y <= (int)Math.Floor(p.Y + r); y++)
                for (int x = (int)Math.Floor(p.X - r); x <= (int)Math.Floor(p.X + r); x++)
                {
                    if (!Blocked(x, y)) continue;
                    float cx = Math.Max(x, Math.Min(p.X, x + 1)), cy = Math.Max(y, Math.Min(p.Y, y + 1));
                    float dx = p.X - cx, dy = p.Y - cy;
                    if (dx * dx + dy * dy < r * r) return true;
                }
            return false;
        }

        /// <summary>벽에 막히면 축별로 미끄러지며 이동 (벽을 통과하지 않음)</summary>
        public Vec2 Slide(Vec2 from, Vec2 delta, float r)
        {
            var p = from;
            var nx = new Vec2(p.X + delta.X, p.Y); if (!Solid(nx, r)) p = nx;
            var ny = new Vec2(p.X, p.Y + delta.Y); if (!Solid(ny, r)) p = ny;
            return p;
        }

        /// <summary>Phase 1 시험 사냥터: 테두리 벽, 흙길 십자, 바위·연못 몇 개 (시드 고정 → 서버·클라이언트 동일)</summary>
        public static TileMapData CreateTestField(int w = 40, int h = 40, int seed = 7)
        {
            var m = new TileMapData(w, h); var rnd = new Random(seed);
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++)
            {
                Tile t = Tile.Grass;
                if (x == 0 || y == 0 || x == w - 1 || y == h - 1) t = Tile.Wall;
                else if (Math.Abs(x - w / 2) <= 1 || Math.Abs(y - h / 2) <= 1) t = Tile.Dirt;
                m.Set(x, y, t);
            }
            for (int y = h / 2 - 3; y <= h / 2 + 3; y++) for (int x = w / 2 - 3; x <= w / 2 + 3; x++) m.Set(x, y, Tile.Stone);   // 가운데 돌 광장(안전 시작점)
            for (int i = 0; i < 18; i++)   // 바위
            {
                int x = rnd.Next(3, w - 3), y = rnd.Next(3, h - 3);
                if (Math.Abs(x - w / 2) > 5 && Math.Abs(y - h / 2) > 5 && m.Get(x, y) == Tile.Grass) m.Set(x, y, Tile.Wall);
            }
            for (int y = 6; y < 10; y++) for (int x = 6; x < 11; x++) m.Set(x, y, Tile.Water);   // 연못
            return m;
        }
    }
}
