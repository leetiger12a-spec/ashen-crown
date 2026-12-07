using System.Collections.Generic;
using ClassicWorld.Shared;
using UnityEngine;

namespace ClassicWorld.Core
{
    /// <summary>
    /// [임시 그래픽 — 프로토타입용, 최종 아트 아님] 코드로 그린 타일·캐릭터. 최종 도트 그림이 오면 교체한다.
    /// 규칙(ASSET_RULES): PPU 32, 점 필터, 타일 64×32, 캐릭터 발 위치 = 피벗.
    /// </summary>
    public static class PlaceholderArt
    {
        public const int Ppu = 32;
        private static readonly Dictionary<string, Sprite> cache = new Dictionary<string, Sprite>();

        private static Texture2D Tex(int w, int h)
        {
            var t = new Texture2D(w, h, TextureFormat.RGBA32, false) { filterMode = FilterMode.Point, wrapMode = TextureWrapMode.Clamp };
            var clear = new Color32[w * h]; t.SetPixels32(clear); return t;
        }

        public static Sprite TileSprite(Tile kind)
        {
            string key = "tile" + kind; if (cache.TryGetValue(key, out var s)) return s;
            bool wall = kind == Tile.Wall; int h = wall ? 48 : 32; var t = Tex(64, h);
            Color top = kind switch { Tile.Grass => new Color(.33f, .42f, .22f), Tile.Dirt => new Color(.45f, .36f, .24f), Tile.Stone => new Color(.48f, .46f, .42f), Tile.Water => new Color(.2f, .3f, .4f), _ => new Color(.36f, .33f, .3f) };
            var r = new System.Random((int)kind * 31 + 5);
            for (int y = 0; y < 32; y++) for (int x = 0; x < 64; x++)
            {
                if (Mathf.Abs(x - 31.5f) / 32f + Mathf.Abs(y - 15.5f) / 16f > 1f) continue;   // 마름모
                float n = (float)r.NextDouble() * .08f - .04f;
                var c = new Color(top.r + n, top.g + n, top.b + n);
                t.SetPixel(x, y + (wall ? 16 : 0), c);
            }
            if (wall)   // 벽: 마름모 아래 옆면
                for (int x = 0; x < 64; x++) { int bottom = 16 + (int)(Mathf.Abs(x - 31.5f) / 2f); for (int y = bottom - 16; y < bottom; y++) { var c = top * (x < 32 ? .7f : .55f); c.a = 1; t.SetPixel(x, y, c); } }
            t.Apply();
            s = Sprite.Create(t, new Rect(0, 0, 64, h), new Vector2(.5f, wall ? 16f / h + .5f * 32f / h : .5f), Ppu);
            cache[key] = s; return s;
        }

        /// <summary>사람/짐승 모양 임시 그림 + 바라보는 방향 표시(밝은 점). dir 0~7</summary>
        public static Sprite Figure(string id, int dir)
        {
            string key = id + dir; if (cache.TryGetValue(key, out var s)) return s;
            bool beast = id == "wolf"; int w = 32, h = beast ? 28 : 48; var t = Tex(w, h);
            Color body = beast ? new Color(.4f, .38f, .36f) : new Color(.55f, .5f, .45f), dark = body * .55f; dark.a = 1;
            if (beast) { FillEllipse(t, 16, 12, 12, 7, body); FillEllipse(t, 16, 12, 12, 2, dark); }
            else { FillEllipse(t, 16, 22, 8, 13, body); FillEllipse(t, 16, 40, 5, 5, new Color(.8f, .66f, .52f)); FillEllipse(t, 16, 6, 7, 5, dark); }
            // 방향 점: 0=남(아래) 시계 방향
            float a = -dir * Mathf.PI / 4f; float fx = Mathf.Sin(a), fy = -Mathf.Cos(a);
            int px = 16 + Mathf.RoundToInt(fx * (beast ? 10 : 6)), py = (beast ? 12 : 22) + Mathf.RoundToInt(fy * (beast ? 5 : 6));
            FillEllipse(t, px, py, 2, 2, new Color(1f, .9f, .4f));
            t.Apply();
            s = Sprite.Create(t, new Rect(0, 0, w, h), new Vector2(.5f, 2f / h), Ppu);
            cache[key] = s; return s;
        }

        /// <summary>같은 모양의 흰 실루엣 (피격 번쩍임용). 최종 아트에서는 흰색 셰이더로 대체</summary>
        public static Sprite White(Sprite src)
        {
            string key = "w" + src.GetInstanceID(); if (cache.TryGetValue(key, out var s)) return s;
            var o = src.texture; var t = Tex(o.width, o.height); var px = o.GetPixels32();
            for (int i = 0; i < px.Length; i++) px[i] = px[i].a > 0 ? new Color32(255, 255, 255, 255) : new Color32(0, 0, 0, 0);
            t.SetPixels32(px); t.Apply();
            s = Sprite.Create(t, src.rect, new Vector2(src.pivot.x / src.rect.width, src.pivot.y / src.rect.height), Ppu); cache[key] = s; return s;
        }

        public static Sprite Pixel()
        {
            if (cache.TryGetValue("px", out var s)) return s;
            var t = Tex(1, 1); t.SetPixel(0, 0, Color.white); t.Apply();
            s = Sprite.Create(t, new Rect(0, 0, 1, 1), new Vector2(0, .5f), Ppu); cache["px"] = s; return s;
        }

        private static void FillEllipse(Texture2D t, int cx, int cy, int rx, int ry, Color c)
        {
            for (int y = -ry; y <= ry; y++) for (int x = -rx; x <= rx; x++)
                if ((float)x * x / (rx * rx) + (float)y * y / (ry * ry) <= 1f && cx + x >= 0 && cy + y >= 0 && cx + x < t.width && cy + y < t.height) t.SetPixel(cx + x, cy + y, c);
        }
    }
}
