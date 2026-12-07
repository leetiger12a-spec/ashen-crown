using System.Linq;
using ClassicWorld.Shared;
using NUnit.Framework;

namespace ClassicWorld.Tests
{
    /// <summary>Phase 1 완료 조건을 서버 시뮬레이션 수준에서 확인 (Unity 화면 없이 돌아감 → 나중에 서버 테스트로 그대로 옮김)</summary>
    public class WorldSimTests
    {
        private static TileMapData Open(int w = 20, int h = 20)
        {
            var m = new TileMapData(w, h);
            for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) m.Set(x, y, x == 0 || y == 0 || x == w - 1 || y == h - 1 ? Tile.Wall : Tile.Grass);
            return m;
        }

        [Test] public void 이동_속도는_서버값_대각선도_같음()
        {
            var sim = new WorldSim(Open()); var p = sim.SpawnPlayer("knight", new Vec2(10, 10));
            sim.CmdMove(p.Id, new Vec2(100, 100));   // 큰 값을 보내도 방향만 쓰임
            for (int i = 0; i < 20; i++) sim.Step(WorldSim.Tick);
            Assert.AreEqual(GameData.Classes["knight"].MoveSpeed, Vec2.Dist(p.Pos, new Vec2(10, 10)), .05f);
        }

        [Test] public void 벽을_통과하지_않음()
        {
            var sim = new WorldSim(Open()); var p = sim.SpawnPlayer("knight", new Vec2(3, 3));
            sim.CmdMove(p.Id, new Vec2(-1, 0));
            for (int i = 0; i < 200; i++) sim.Step(WorldSim.Tick);
            Assert.GreaterOrEqual(p.Pos.X, 1 + GameData.Classes["knight"].Radius - .01f);
            Assert.IsFalse(sim.Map.Solid(p.Pos, GameData.Classes["knight"].Radius));
        }

        [Test] public void 몬스터가_추적하고_공격함()
        {
            var sim = new WorldSim(Open()); var p = sim.SpawnPlayer("knight", new Vec2(10, 10)); var m = sim.SpawnMonster("wolf", new Vec2(13, 10));
            int hp = p.Hp;
            for (int i = 0; i < 100; i++) sim.Step(WorldSim.Tick);
            Assert.Less(Vec2.Dist(p.Pos, m.Pos), 1.5f, "다가와야 함");
            Assert.Less(p.Hp, hp, "공격해야 함");
        }

        [Test] public void 공격은_거리와_재사용대기를_서버가_검증()
        {
            var sim = new WorldSim(Open()); var p = sim.SpawnPlayer("knight", new Vec2(5, 5)); var m = sim.SpawnMonster("wolf", new Vec2(15, 15));
            Assert.IsFalse(sim.CmdAttack(p.Id, m.Id), "멀면 거절");
            m.Pos = new Vec2(6, 5);
            Assert.IsTrue(sim.CmdAttack(p.Id, m.Id));
            Assert.IsFalse(sim.CmdAttack(p.Id, m.Id), "재사용 대기 중 거절");
        }

        [Test] public void 처치_경험치는_한번만_그리고_재생성()
        {
            var sim = new WorldSim(Open()); var p = sim.SpawnPlayer("knight", new Vec2(5, 5)); var m = sim.SpawnMonster("wolf", new Vec2(6, 5));
            var d = GameData.Monsters["wolf"]; int kills = 0, exp = 0;
            for (int i = 0; i < 400 && kills == 0; i++)
            {
                sim.CmdAttack(p.Id, m.Id); sim.Step(WorldSim.Tick);
                foreach (var e in sim.DrainEvents()) { if (e.Kind == EvKind.Death && e.Src == m.Id) kills++; if (e.Kind == EvKind.Exp) exp += e.Value; }
            }
            Assert.AreEqual(1, kills); Assert.AreEqual(d.Exp, exp);
            Assert.IsFalse(sim.CmdAttack(p.Id, m.Id), "죽은 몬스터는 다시 칠 수 없음");
            for (int i = 0; i < (int)(d.RespawnSeconds / WorldSim.Tick) + 2; i++) sim.Step(WorldSim.Tick);
            Assert.IsTrue(m.Alive); Assert.AreEqual(m.MaxHp, m.Hp); Assert.AreEqual(m.Home.X, m.Pos.X, .01f);
        }

        [Test] public void 시험_사냥터_시작점은_막히지_않음()
        {
            var m = TileMapData.CreateTestField();
            Assert.IsFalse(m.Solid(new Vec2(m.Width / 2f, m.Height / 2f), .3f));
            Assert.AreEqual(TileMapData.CreateTestField().Tiles, m.Tiles, "같은 시드 → 같은 맵 (서버·클라이언트 일치)");
        }

        [Test] public void 화면_방향_8방향()
        {
            Assert.AreEqual(0, Dir8.FromScreen(0, -1)); Assert.AreEqual(2, Dir8.FromScreen(-1, 0));
            Assert.AreEqual(4, Dir8.FromScreen(0, 1)); Assert.AreEqual(6, Dir8.FromScreen(1, 0));
            var w = Iso.ScreenDirToWorld(0, 1); Iso.ToScreen(w, out var sx, out var sy);
            Assert.AreEqual(0, sx, 1e-4); Assert.Greater(sy, 0);
        }
    }
}
