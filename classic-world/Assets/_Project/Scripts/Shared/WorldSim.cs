using System;
using System.Collections.Generic;

namespace ClassicWorld.Shared
{
    public enum MonState { Idle, Chase, Attack, Return, Dead }

    public sealed class Entity
    {
        public int Id; public bool IsPlayer; public string DefId;
        public Vec2 Pos, Home; public int Dir;
        public int Hp, MaxHp, Level = 1, Exp;
        public float AtkCd, RespawnT; public MonState State; public int TargetId;
        public Vec2 MoveInput;   // 플레이어: 마지막 이동 입력(정규화)
        public bool Alive => Hp > 0;
    }

    /// <summary>서버가 클라이언트에 알리는 결과. 클라이언트는 이것만 보고 연출(애니메이션·숫자·소리)한다.</summary>
    public enum EvKind { Damage, Death, Respawn, Exp, LevelUp, AttackStart, Rejected }
    public struct SimEvent
    {
        public EvKind Kind; public int Src, Dst, Value; public bool Crit; public string Note;
    }

    /// <summary>
    /// 월드 시뮬레이션 = 서버 권한의 핵심. 이동 검증·공격 거리/속도·피해·경험치·사망·재생성을 여기서만 결정한다.
    /// Phase 1 은 클라이언트 안에서 돌리고(LocalWorldConnection), Phase 3 에서 같은 코드를 전용 서버로 옮긴다.
    /// </summary>
    public sealed class WorldSim
    {
        public const float Tick = 1f / 20f;     // 서버 틱 20Hz
        public readonly TileMapData Map;
        public readonly Dictionary<int, Entity> Entities = new Dictionary<int, Entity>();
        public readonly List<SimEvent> Events = new List<SimEvent>();
        public float Time { get; private set; }
        private readonly Random rnd;
        private int nextId = 1;
        private float acc;

        public WorldSim(TileMapData map, int seed = 1) { Map = map; rnd = new Random(seed); }

        public Entity SpawnPlayer(string classId, Vec2 at)
        {
            var c = GameData.Classes[classId];
            var e = new Entity { Id = nextId++, IsPlayer = true, DefId = classId, Pos = at, Home = at, Hp = c.MaxHp, MaxHp = c.MaxHp };
            Entities[e.Id] = e; return e;
        }

        public Entity SpawnMonster(string defId, Vec2 at)
        {
            var d = GameData.Monsters[defId];
            var e = new Entity { Id = nextId++, DefId = defId, Pos = at, Home = at, Hp = d.MaxHp, MaxHp = d.MaxHp, Dir = rnd.Next(8) };
            Entities[e.Id] = e; return e;
        }

        /* ---------- 클라이언트 요청 (검증 후 반영) ---------- */

        /// <summary>이동 요청: 방향만 받는다(좌표를 받지 않음 → 순간이동 위조 불가). 속도는 서버 값.</summary>
        public void CmdMove(int playerId, Vec2 dir)
        {
            if (!Entities.TryGetValue(playerId, out var p) || !p.IsPlayer || !p.Alive) return;
            p.MoveInput = dir.Length > 1e-3f ? dir.Normalized : default;
        }

        /// <summary>공격 요청: 거리·재사용 대기·대상 생존을 서버가 확인. 안 되면 Rejected 이벤트.</summary>
        public bool CmdAttack(int playerId, int targetId)
        {
            if (!Entities.TryGetValue(playerId, out var p) || !p.IsPlayer || !p.Alive) return false;
            if (!Entities.TryGetValue(targetId, out var t) || t.IsPlayer || !t.Alive) return Reject(playerId, "대상 없음");
            var c = GameData.Classes[p.DefId];
            if (p.AtkCd > 0) return Reject(playerId, "재사용 대기");
            if (Vec2.Dist(p.Pos, t.Pos) > c.AttackRange + GameData.Monsters[t.DefId].Radius) return Reject(playerId, "거리 밖");
            p.AtkCd = c.AttackInterval; p.Dir = DirTo(p.Pos, t.Pos);
            Events.Add(new SimEvent { Kind = EvKind.AttackStart, Src = p.Id, Dst = t.Id });
            Hit(p, t, c.Attack, GameData.Monsters[t.DefId].Defense);
            return true;
        }

        private bool Reject(int id, string why) { Events.Add(new SimEvent { Kind = EvKind.Rejected, Src = id, Note = why }); return false; }

        /* ---------- 시간 진행 ---------- */

        /// <summary>프레임 시간을 받아 고정 틱으로 진행 (서버·클라이언트 결과가 같도록)</summary>
        public void Advance(float dt) { acc += Math.Min(dt, .25f); while (acc >= Tick) { acc -= Tick; Step(Tick); } }

        public void Step(float dt)
        {
            Time += dt;
            foreach (var e in Entities.Values)
            {
                e.AtkCd = Math.Max(0, e.AtkCd - dt);
                if (e.IsPlayer) StepPlayer(e, dt); else StepMonster(e, dt);
            }
        }

        private void StepPlayer(Entity p, float dt)
        {
            if (!p.Alive || p.MoveInput.Length < 1e-3f) return;
            var c = GameData.Classes[p.DefId];
            p.Pos = Map.Slide(p.Pos, p.MoveInput * (c.MoveSpeed * dt), c.Radius);
            float sx = p.MoveInput.X - p.MoveInput.Y, sy = (p.MoveInput.X + p.MoveInput.Y) * .5f;
            p.Dir = Dir8.FromScreen(sx, sy);
        }

        private void StepMonster(Entity m, float dt)
        {
            var d = GameData.Monsters[m.DefId];
            if (m.State == MonState.Dead)
            {
                m.RespawnT -= dt;
                if (m.RespawnT <= 0) { m.Pos = m.Home; m.Hp = m.MaxHp; m.State = MonState.Idle; m.TargetId = 0; Events.Add(new SimEvent { Kind = EvKind.Respawn, Src = m.Id }); }
                return;
            }
            Entity tgt = m.TargetId != 0 && Entities.TryGetValue(m.TargetId, out var t0) && t0.Alive ? t0 : null;
            if (tgt == null)
            {
                m.TargetId = 0;
                foreach (var e in Entities.Values) if (e.IsPlayer && e.Alive && Vec2.Dist(e.Pos, m.Pos) < d.AggroRange) { tgt = e; m.TargetId = e.Id; break; }
            }
            if (tgt != null && Vec2.Dist(m.Home, m.Pos) > d.AggroRange * 2.5f) { tgt = null; m.TargetId = 0; m.State = MonState.Return; }   // 너무 멀리 끌려가면 복귀
            if (tgt == null)
            {
                if (Vec2.Dist(m.Pos, m.Home) > .2f) { m.State = MonState.Return; MoveToward(m, m.Home, d.MoveSpeed, d.Radius, dt); }
                else m.State = MonState.Idle;
                return;
            }
            float dist = Vec2.Dist(m.Pos, tgt.Pos), reach = d.AttackRange + GameData.Classes[tgt.DefId].Radius;
            if (dist > reach * .9f) { m.State = MonState.Chase; MoveToward(m, tgt.Pos, d.MoveSpeed, d.Radius, dt); return; }
            m.State = MonState.Attack; m.Dir = DirTo(m.Pos, tgt.Pos);
            if (m.AtkCd <= 0)
            {
                m.AtkCd = d.AttackInterval;
                Events.Add(new SimEvent { Kind = EvKind.AttackStart, Src = m.Id, Dst = tgt.Id });
                Hit(m, tgt, d.Attack, GameData.Classes[tgt.DefId].Defense);
            }
        }

        private void MoveToward(Entity e, Vec2 to, float speed, float r, float dt)
        {
            var dv = to - e.Pos; float l = dv.Length; if (l < 1e-3f) return;
            e.Pos = Map.Slide(e.Pos, dv.Normalized * Math.Min(l, speed * dt), r);
            e.Dir = DirTo(e.Pos, to);
        }

        private static int DirTo(Vec2 a, Vec2 b) { var v = b - a; return Dir8.FromScreen(v.X - v.Y, (v.X + v.Y) * .5f); }

        /* ---------- 전투 판정 (서버 전용) ---------- */

        /// <summary>명중 90%, 피해 = 공격 × (0.85~1.15) − 방어, 최소 1. 치명 10% ×1.6</summary>
        private void Hit(Entity a, Entity t, int atk, int def)
        {
            if (rnd.NextDouble() > .9) { Events.Add(new SimEvent { Kind = EvKind.Damage, Src = a.Id, Dst = t.Id, Value = 0, Note = "miss" }); return; }
            bool crit = rnd.NextDouble() < .1;
            int dmg = Math.Max(1, (int)Math.Round(atk * (.85 + rnd.NextDouble() * .3) * (crit ? 1.6 : 1)) - def);
            t.Hp = Math.Max(0, t.Hp - dmg);
            Events.Add(new SimEvent { Kind = EvKind.Damage, Src = a.Id, Dst = t.Id, Value = dmg, Crit = crit });
            if (t.Hp == 0) Kill(a, t);
        }

        private void Kill(Entity killer, Entity t)
        {
            Events.Add(new SimEvent { Kind = EvKind.Death, Src = t.Id, Dst = killer.Id });
            if (t.IsPlayer) { t.MoveInput = default; return; }   // 플레이어 부활은 Phase 2
            var d = GameData.Monsters[t.DefId];
            t.State = MonState.Dead; t.RespawnT = d.RespawnSeconds; t.TargetId = 0;   // 죽은 상태에서는 다시 죽지 않음 → 경험치 중복 지급 없음
            if (killer.IsPlayer) GiveExp(killer, d.Exp);
        }

        private void GiveExp(Entity p, int v)
        {
            p.Exp += v; Events.Add(new SimEvent { Kind = EvKind.Exp, Src = p.Id, Value = v });
            while (p.Exp >= GameData.ExpToNext(p.Level))
            {
                p.Exp -= GameData.ExpToNext(p.Level); p.Level++; p.Hp = p.MaxHp;
                Events.Add(new SimEvent { Kind = EvKind.LevelUp, Src = p.Id, Value = p.Level });
            }
        }

        /// <summary>쌓인 이벤트를 꺼내 간다 (네트워크로 보낼 묶음)</summary>
        public List<SimEvent> DrainEvents() { var l = new List<SimEvent>(Events); Events.Clear(); return l; }
    }
}
