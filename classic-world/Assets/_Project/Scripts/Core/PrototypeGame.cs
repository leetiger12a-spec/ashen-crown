using System.Collections.Generic;
using System.Linq;
using ClassicWorld.CameraRig;
using ClassicWorld.Character;
using ClassicWorld.InputControl;
using ClassicWorld.Networking;
using ClassicWorld.Shared;
using ClassicWorld.UI;
using ClassicWorld.World;
using UnityEngine;

namespace ClassicWorld.Core
{
    /// <summary>
    /// Phase 1 싱글플레이 전투 프로토타입 조립: 맵 · 기사 1명 · 들개 8마리 · 카메라 · 입력 · 임시 UI.
    /// 흐름: 입력 → 요청(Send*) → 시뮬레이션(서버 역할) → 상태·이벤트 → 화면 연출. 화면 코드는 상태를 바꾸지 않는다.
    /// </summary>
    public sealed class PrototypeGame : MonoBehaviour
    {
        public const int MonsterCount = 8;
        public IWorldConnection Net { get; private set; }
        private readonly Dictionary<int, EntityView> views = new Dictionary<int, EntityView>();
        private PlayerInput input; private Hud hud; private CameraFollow cam;
        private int target; private float hitStop;

        private void Start()
        {
            var map = TileMapData.CreateTestField();
            var sim = new WorldSim(map, seed: 1);
            var player = sim.SpawnPlayer("knight", new Vec2(map.Width / 2f, map.Height / 2f));
            var rnd = new System.Random(3);
            for (int i = 0; i < MonsterCount; i++)
            {
                Vec2 p; do { p = new Vec2(rnd.Next(3, map.Width - 3) + .5f, rnd.Next(3, map.Height - 3) + .5f); }
                while (map.Solid(p, .4f) || Vec2.Dist(p, player.Pos) < 7);
                sim.SpawnMonster("wolf", p);
            }
            Net = new LocalWorldConnection(sim, player.Id);

            MapView.Build(map, transform);
            var ents = new GameObject("Entities").transform; ents.SetParent(transform, false);
            foreach (var e in Net.Entities) views[e.Id] = EntityView.Create(e, ents);

            var c = Camera.main; if (!c) { c = new GameObject("Main Camera") { tag = "MainCamera" }.AddComponent<Camera>(); c.orthographic = true; }
            c.orthographicSize = 5.4f;
            cam = c.GetComponent<CameraFollow>(); if (!cam) cam = c.gameObject.AddComponent<CameraFollow>(); cam.Target = views[player.Id].transform;
            input = gameObject.AddComponent<PlayerInput>();
            hud = gameObject.AddComponent<Hud>(); hud.Input = input;
        }

        private Entity Me => Net.Entities.FirstOrDefault(e => e.Id == Net.PlayerId);

        private void Update()
        {
            float dt = Time.deltaTime; var me = Me; if (me == null) return;
            HandleTap();
            // 이동: 조이스틱 우선. 공격 버튼을 누르고 있고 대상이 멀면 자동으로 다가감(자동 이동)
            var stick = input.Stick; Vec2 dir = default;
            if (stick != Vector2.zero) dir = Iso.ScreenDirToWorld(stick.x, stick.y);
            else if (hud.AttackHeld)
            {
                var t = Target(me);
                if (t != null)
                {
                    target = t.Id; float reach = GameData.Classes[me.DefId].AttackRange + GameData.Monsters[t.DefId].Radius;
                    if (Vec2.Dist(me.Pos, t.Pos) > reach * .95f) dir = (t.Pos - me.Pos).Normalized;
                    else if (me.AtkCd <= 0) Net.SendAttack(t.Id);
                }
            }
            Net.SendMove(dir);
            Net.Update(dt);
            foreach (var ev in Net.PollEvents()) Present(ev);

            hitStop -= Time.unscaledDeltaTime; bool frozen = hitStop > 0;
            foreach (var e in Net.Entities) if (views.TryGetValue(e.Id, out var v)) v.Sync(e, dt, frozen);
            hud.Player = me;
            var tg = Net.Entities.FirstOrDefault(e => e.Id == target && e.Alive);
            hud.TargetName = tg != null ? $"▶ {GameData.Monsters[tg.DefId].Name} {tg.Hp}/{tg.MaxHp}" : "";
            if (!me.Alive) hud.Status = "쓰러졌습니다 (부활은 Phase 2)";
        }

        /// <summary>대상: 선택한 몬스터, 없으면 가장 가까운 살아 있는 몬스터(시야 8칸)</summary>
        private Entity Target(Entity me)
        {
            var t = Net.Entities.FirstOrDefault(e => e.Id == target && e.Alive && !e.IsPlayer);
            return t ?? Net.Entities.Where(e => !e.IsPlayer && e.Alive && Vec2.Dist(e.Pos, me.Pos) < 8).OrderBy(e => Vec2.Dist(e.Pos, me.Pos)).FirstOrDefault();
        }

        /// <summary>화면 오른쪽 탭 또는 마우스 클릭으로 몬스터 선택 (손가락 근처 화면 거리 기준)</summary>
        private void HandleTap()
        {
            Vector2? tap = null;
            for (int i = 0; i < Input.touchCount; i++) { var t = Input.GetTouch(i); if (t.phase == TouchPhase.Began && t.position.x > Screen.width * .45f) tap = t.position; }
            if (Input.GetMouseButtonDown(0) && Input.touchCount == 0) tap = Input.mousePosition;
            if (tap == null || hud.AttackRect.Contains(new Vector2(tap.Value.x, Screen.height - tap.Value.y))) return;
            var cam = Camera.main; float best = Screen.height * .08f; int pick = 0;
            foreach (var e in Net.Entities)
            {
                if (e.IsPlayer || !e.Alive) continue;
                var sp = (Vector2)cam.WorldToScreenPoint(EntityView.ToScreen(e.Pos) + new Vector3(0, .4f, 0));
                float d = Vector2.Distance(sp, tap.Value); if (d < best) { best = d; pick = e.Id; }
            }
            if (pick != 0) target = pick;
        }

        /// <summary>서버 이벤트 → 화면 연출. 타격감: 히트스톱(연출만 정지) + 번쩍임 + 밀림 + 숫자 + 치명타 미세 흔들림</summary>
        private void Present(SimEvent ev)
        {
            views.TryGetValue(ev.Src, out var src); views.TryGetValue(ev.Dst, out var dst);
            switch (ev.Kind)
            {
                case EvKind.AttackStart: if (src && dst) src.OnAttack(dst.transform.position); Sfx.Play("swing"); break;
                case EvKind.Damage:
                    if (!dst) break;
                    if (ev.Value == 0) { hud.Number(dst.transform.position, "빗나감", new Color(.7f, .7f, .7f), false); Sfx.Play("miss"); break; }
                    dst.OnHit(src ? src.transform.position : dst.transform.position, ev.Crit);
                    bool toMe = ev.Dst == Net.PlayerId;
                    hud.Number(dst.transform.position, (ev.Crit ? "치명 " : "") + ev.Value, toMe ? new Color(1f, .4f, .4f) : ev.Crit ? new Color(1f, .85f, .3f) : Color.white, ev.Crit);
                    if (!toMe) { hitStop = Mathf.Max(hitStop, ev.Crit ? .09f : .05f); if (ev.Crit) cam.Kick(.06f); }
                    Sfx.Play(ev.Crit ? "crit" : toMe ? "hurt" : "hit"); break;
                case EvKind.Death: if (ev.Src == target) target = 0; Sfx.Play("die"); break;
                case EvKind.Exp: if (src) hud.Number(src.transform.position + Vector3.up * .4f, "+" + ev.Value + " EXP", new Color(.6f, .85f, 1f), false); break;
                case EvKind.LevelUp: hud.Toast("레벨 업! Lv " + ev.Value); Sfx.Play("levelup"); break;
                case EvKind.Rejected: hud.Status = "요청 거절: " + ev.Note; break;
            }
        }
    }

    /// <summary>효과음 연결 지점. Phase 6 에서 AudioMixer·실제 소리로 교체. 지금은 기록만(같은 프레임 중복 방지 포함)</summary>
    public static class Sfx
    {
        private static string last; private static int lastFrame;
        public static event System.Action<string> OnPlay;
        public static void Play(string id) { if (id == last && Time.frameCount == lastFrame) return; last = id; lastFrame = Time.frameCount; OnPlay?.Invoke(id); }
    }
}
