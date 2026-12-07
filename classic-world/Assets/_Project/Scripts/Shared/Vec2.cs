using System;

namespace ClassicWorld.Shared
{
    /// <summary>월드 좌표(타일 단위). Unity 에 의존하지 않아 서버와 같이 쓴다.</summary>
    [Serializable]
    public struct Vec2
    {
        public float X, Y;
        public Vec2(float x, float y) { X = x; Y = y; }
        public static Vec2 operator +(Vec2 a, Vec2 b) => new Vec2(a.X + b.X, a.Y + b.Y);
        public static Vec2 operator -(Vec2 a, Vec2 b) => new Vec2(a.X - b.X, a.Y - b.Y);
        public static Vec2 operator *(Vec2 a, float k) => new Vec2(a.X * k, a.Y * k);
        public float Length => (float)Math.Sqrt(X * X + Y * Y);
        public Vec2 Normalized { get { float l = Length; return l > 1e-5f ? new Vec2(X / l, Y / l) : default; } }
        public static float Dist(Vec2 a, Vec2 b) => (a - b).Length;
        public override string ToString() => $"({X:0.00},{Y:0.00})";
    }

    /// <summary>8방향. 0=남(화면 아래) 부터 시계 방향: 남, 남서, 서, 북서, 북, 북동, 동, 남동 (docs/ASSET_RULES.md d0~d7)</summary>
    public static class Dir8
    {
        /// <summary>화면 기준 방향 벡터(오른쪽 +x, 위 +y)를 8방향 번호로.</summary>
        public static int FromScreen(float sx, float sy)
        {
            if (Math.Abs(sx) < 1e-5f && Math.Abs(sy) < 1e-5f) return 0;
            double a = Math.Atan2(sx, -sy);                 // 남=0, 서쪽으로 갈수록 음수
            int d = (int)Math.Round(-a / (Math.PI / 4));      // 남서=1, 서=2 ...
            return ((d % 8) + 8) % 8;
        }
    }

    /// <summary>쿼터뷰(아이소메트릭) 변환. 타일 한 칸 = 화면 2×1 단위 (64×32 px, PPU 32).</summary>
    public static class Iso
    {
        public const float HalfW = 1f, HalfH = .5f;
        public static void ToScreen(Vec2 w, out float sx, out float sy) { sx = (w.X - w.Y) * HalfW; sy = (w.X + w.Y) * HalfH; }
        /// <summary>화면 방향(조이스틱)을 월드 이동 방향으로 (화면에서 똑바로 위로 밀면 화면에서 똑바로 위로 간다).</summary>
        public static Vec2 ScreenDirToWorld(float sx, float sy)
        {
            // sx = (x - y), sy = (x + y)/2  →  x = (sx + 2sy)/2, y = (2sy - sx)/2
            var v = new Vec2((sx + 2 * sy) * .5f, (2 * sy - sx) * .5f);
            return v.Normalized;
        }
    }
}
