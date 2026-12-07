using ClassicWorld.Core;
using ClassicWorld.Shared;
using UnityEngine;

namespace ClassicWorld.Character
{
    /// <summary>
    /// 캐릭터·몬스터 한 개의 화면 표시. 위치·HP 는 서버 상태(Entity)를 따라가기만 한다(직접 바꾸지 않음).
    /// 타격감 연출(클라이언트 전용): 흰 번쩍임, 크기 튐, 밀림, 공격 돌진, 사망 쓰러짐.
    /// </summary>
    public sealed class EntityView : MonoBehaviour
    {
        public int Id { get; private set; }
        private string defId;
        private SpriteRenderer body, flash, shadow, hpBack, hpFill;
        private Vector3 shown;                 // 화면 위치(서버 위치를 부드럽게 따라감)
        private Vector3 kick;                  // 밀림·돌진 오프셋 (감쇠)
        private float flashT, punchT, deadT = -1;
        private int lastDir = -1;

        public static EntityView Create(Entity e, Transform parent)
        {
            var go = new GameObject((e.IsPlayer ? "Player_" : "Mon_") + e.DefId + "_" + e.Id); go.transform.SetParent(parent, false);
            var v = go.AddComponent<EntityView>(); v.Id = e.Id; v.defId = e.DefId;
            v.shadow = v.Child("Shadow", PlaceholderArt.TileSprite(Tile.Grass)); v.shadow.color = new Color(0, 0, 0, .35f); v.shadow.transform.localScale = new Vector3(.45f, .45f, 1);
            v.body = v.Child("Body", PlaceholderArt.Figure(e.DefId, e.Dir));
            v.flash = v.Child("Flash", null); v.flash.transform.SetParent(v.body.transform, false); v.flash.enabled = false;
            v.hpBack = v.Child("HpBack", PlaceholderArt.Pixel()); v.hpBack.color = new Color(0, 0, 0, .7f);
            v.hpFill = v.Child("HpFill", PlaceholderArt.Pixel()); v.hpFill.color = e.IsPlayer ? new Color(.3f, .8f, .35f) : new Color(.85f, .2f, .2f);
            float top = e.IsPlayer ? 1.6f : 1f;
            v.hpBack.transform.localPosition = new Vector3(-.5f, top, 0); v.hpBack.transform.localScale = new Vector3(32, 3, 1);
            v.hpFill.transform.localPosition = new Vector3(-.5f, top, 0);
            v.shown = ToScreen(e.Pos); go.transform.position = v.shown;
            return v;
        }

        private SpriteRenderer Child(string n, Sprite s)
        {
            var g = new GameObject(n); g.transform.SetParent(transform, false);
            var r = g.AddComponent<SpriteRenderer>(); r.sprite = s; return r;
        }

        public static Vector3 ToScreen(Vec2 w) { Iso.ToScreen(w, out var x, out var y); return new Vector3(x, y, 0); }

        /// <summary>매 프레임: 서버 상태 반영. frozen = 히트스톱 중(연출만 멈춤)</summary>
        public void Sync(Entity e, float dt, bool frozen)
        {
            if (frozen) return;
            var target = ToScreen(e.Pos);
            shown = Vector3.Lerp(shown, target, 1f - Mathf.Exp(-dt * 18f));
            kick = Vector3.Lerp(kick, Vector3.zero, 1f - Mathf.Exp(-dt * 14f));
            transform.position = shown + kick;
            // 깊이 정렬: 화면 아래(앞)일수록 위에 그림
            int order = Mathf.RoundToInt(-transform.position.y * 100f);
            shadow.sortingOrder = order - 2; body.sortingOrder = order; flash.sortingOrder = order + 1; hpBack.sortingOrder = 30000; hpFill.sortingOrder = 30001;

            if (e.Dir != lastDir) { body.sprite = PlaceholderArt.Figure(defId, e.Dir); lastDir = e.Dir; }
            float hp = e.MaxHp > 0 ? (float)e.Hp / e.MaxHp : 0;
            hpFill.transform.localScale = new Vector3(32 * hp, 3, 1);
            bool showHp = e.IsPlayer || (e.Hp < e.MaxHp && e.Hp > 0);
            hpBack.enabled = hpFill.enabled = showHp;

            flashT -= dt; flash.enabled = flashT > 0;
            if (flash.enabled) flash.sprite = PlaceholderArt.White(body.sprite);
            punchT = Mathf.Max(0, punchT - dt);
            float p = 1f + Mathf.Sin(punchT / .12f * Mathf.PI) * .12f * (punchT > 0 ? 1 : 0);
            body.transform.localScale = new Vector3(p, 2f - p, 1);   // 맞으면 옆으로 퍼졌다 돌아옴

            if (!e.Alive) { if (deadT < 0) deadT = 0; deadT += dt; body.transform.localRotation = Quaternion.Euler(0, 0, Mathf.Min(90, deadT * 600f)); body.color = new Color(1, 1, 1, Mathf.Clamp01(1.5f - deadT)); shadow.enabled = deadT < 1.5f; }
            else if (deadT >= 0) { deadT = -1; body.transform.localRotation = Quaternion.identity; body.color = Color.white; shadow.enabled = true; }
        }

        /// <summary>맞았을 때: 흰 번쩍임 + 크기 튐 + 공격자 반대쪽으로 밀림</summary>
        public void OnHit(Vector3 from, bool crit)
        {
            flashT = crit ? .1f : .06f; punchT = .12f;
            var away = (transform.position - from); away.z = 0;
            kick += away.normalized * (crit ? .35f : .18f);
        }

        /// <summary>공격할 때: 대상 쪽으로 짧게 돌진했다 돌아옴</summary>
        public void OnAttack(Vector3 to) { var d = to - transform.position; d.z = 0; kick += d.normalized * .22f; }
    }
}
