using UnityEngine;

namespace ClassicWorld.InputControl
{
    /// <summary>
    /// 왼쪽 아래 가상 조이스틱(터치) + 키보드(WASD/화살표, 에디터 시험용). 결과는 화면 기준 방향(-1~1).
    /// 오른쪽 절반 터치는 조이스틱이 아니라 버튼·대상 선택(Hud 가 처리).
    /// [임시 UI] 동그라미는 OnGUI 로 그림 — 최종 UI 는 Phase 2 이후 교체.
    /// </summary>
    public sealed class PlayerInput : MonoBehaviour
    {
        public Vector2 Stick { get; private set; }
        public float Radius => Screen.height * .12f;
        private int finger = -1; private Vector2 origin, cur;

        private void Update()
        {
            Vector2 k = new Vector2(Input.GetAxisRaw("Horizontal"), Input.GetAxisRaw("Vertical"));
            Vector2 t = Vector2.zero;
            for (int i = 0; i < Input.touchCount; i++)
            {
                var tc = Input.GetTouch(i);
                if (finger < 0 && tc.phase == TouchPhase.Began && tc.position.x < Screen.width * .45f) { finger = tc.fingerId; origin = cur = tc.position; }
                if (tc.fingerId != finger) continue;
                cur = tc.position;
                if (tc.phase == TouchPhase.Ended || tc.phase == TouchPhase.Canceled) finger = -1;
            }
            if (finger >= 0) { t = (cur - origin) / Radius; if (t.magnitude > 1) t.Normalize(); if (t.magnitude < .15f) t = Vector2.zero; }
            Stick = t != Vector2.zero ? t : (k.sqrMagnitude > 0 ? k.normalized : Vector2.zero);
        }

        public bool Active => finger >= 0;
        public Vector2 Origin => origin; public Vector2 Current => cur;
    }
}
