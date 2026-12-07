using System.Collections.Generic;
using ClassicWorld.InputControl;
using ClassicWorld.Shared;
using UnityEngine;

namespace ClassicWorld.UI
{
    /// <summary>
    /// [임시 UI — 프로토타입용] HP/경험치 막대, 공격 버튼(오른쪽 아래), 조이스틱 표시, 떠오르는 피해 숫자.
    /// 글씨·버튼 크기는 화면 높이 비례(작은 폰에서도 읽히게).
    /// </summary>
    public sealed class Hud : MonoBehaviour
    {
        public PlayerInput Input;
        public bool AttackHeld { get; private set; }
        public string Status = "";
        public Entity Player; public string TargetName = "";
        private readonly List<(Vector3 world, string text, Color color, float t, bool big)> nums = new List<(Vector3, string, Color, float, bool)>();
        private GUIStyle st, big, btn;
        private string toast = ""; private float toastT;

        public void Number(Vector3 world, string text, Color c, bool isBig) => nums.Add((world + new Vector3(Random.Range(-.15f, .15f), 1f, 0), text, c, 0f, isBig));
        public void Toast(string s) { toast = s; toastT = 2f; }

        public Rect AttackRect { get { float s = Screen.height * .22f; return new Rect(Screen.width - s * 1.25f, Screen.height - s * 1.25f, s, s); } }

        private void Update()
        {
            for (int i = nums.Count - 1; i >= 0; i--) { var n = nums[i]; n.t += Time.deltaTime; nums[i] = n; if (n.t > .9f) nums.RemoveAt(i); }
            toastT -= Time.deltaTime;
            AttackHeld = false;
            var r = AttackRect;
            for (int i = 0; i < UnityEngine.Input.touchCount; i++) { var p = UnityEngine.Input.GetTouch(i).position; if (r.Contains(new Vector2(p.x, Screen.height - p.y))) AttackHeld = true; }
            if (UnityEngine.Input.GetKey(KeyCode.Space) || UnityEngine.Input.GetKey(KeyCode.J)) AttackHeld = true;
            if (UnityEngine.Input.GetMouseButton(0) && r.Contains(new Vector2(UnityEngine.Input.mousePosition.x, Screen.height - UnityEngine.Input.mousePosition.y))) AttackHeld = true;
        }

        private void OnGUI()
        {
            float u = Screen.height / 360f;   // 360px 높이 기준 배율
            st ??= new GUIStyle(GUI.skin.label); st.fontSize = Mathf.RoundToInt(11 * u); st.normal.textColor = Color.white;
            big ??= new GUIStyle(st); big.fontSize = Mathf.RoundToInt(16 * u); big.fontStyle = FontStyle.Bold; big.alignment = TextAnchor.MiddleCenter;
            btn ??= new GUIStyle(GUI.skin.box); btn.fontSize = Mathf.RoundToInt(14 * u); btn.alignment = TextAnchor.MiddleCenter;
            if (Player != null)
            {
                Bar(new Rect(10 * u, 8 * u, 140 * u, 10 * u), (float)Player.Hp / Player.MaxHp, new Color(.75f, .15f, .15f), $"HP {Player.Hp}/{Player.MaxHp}");
                Bar(new Rect(10 * u, 21 * u, 140 * u, 6 * u), (float)Player.Exp / GameData.ExpToNext(Player.Level), new Color(.85f, .7f, .25f), "");
                GUI.Label(new Rect(155 * u, 5 * u, 200 * u, 16 * u), $"Lv {Player.Level}  {TargetName}", st);
            }
            GUI.Label(new Rect(10 * u, 30 * u, 400 * u, 16 * u), "[임시 그래픽·UI — 프로토타입]  " + Status, st);
            GUI.Box(AttackRect, AttackHeld ? "공격 ●" : "공격", btn);
            if (Input && Input.Active)
            {
                var o = new Vector2(Input.Origin.x, Screen.height - Input.Origin.y); float R = Input.Radius;
                GUI.Box(new Rect(o.x - R, o.y - R, R * 2, R * 2), "");
                var c = new Vector2(Input.Current.x, Screen.height - Input.Current.y); var d = Vector2.ClampMagnitude(c - o, R);
                GUI.Box(new Rect(o.x + d.x - R * .35f, o.y + d.y - R * .35f, R * .7f, R * .7f), "");
            }
            var cam = Camera.main;
            foreach (var n in nums)
            {
                var sp = cam.WorldToScreenPoint(n.world + new Vector3(0, n.t * .8f, 0));
                var s = new GUIStyle(big) { fontSize = Mathf.RoundToInt((n.big ? 22 : 15) * u * (n.t < .08f ? 1.3f : 1f)) };   // 처음에 크게 튀었다 줄어듦
                var col = n.color; col.a = Mathf.Clamp01(1.4f - n.t * 1.6f); s.normal.textColor = col;
                GUI.Label(new Rect(sp.x - 60, Screen.height - sp.y - 20, 120, 40), n.text, s);
            }
            if (toastT > 0) GUI.Label(new Rect(0, Screen.height * .3f, Screen.width, 40 * u), toast, big);
        }

        private void Bar(Rect r, float v, Color c, string label)
        {
            GUI.color = new Color(0, 0, 0, .6f); GUI.DrawTexture(r, Texture2D.whiteTexture);
            GUI.color = c; GUI.DrawTexture(new Rect(r.x, r.y, r.width * Mathf.Clamp01(v), r.height), Texture2D.whiteTexture);
            GUI.color = Color.white; if (label != "") GUI.Label(new Rect(r.x + 4, r.y - 2, r.width, r.height + 6), label, st);
        }
    }
}
