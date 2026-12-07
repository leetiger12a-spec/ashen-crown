using UnityEngine;

namespace ClassicWorld.CameraRig
{
    /// <summary>주인공을 부드럽게 따라가는 직교 카메라. 화면 위치는 1/PPU 단위로 맞춰 도트가 번지지 않게 함. 흔들림은 치명타에만 아주 작게(기획서: 과도한 흔들림 금지).</summary>
    public sealed class CameraFollow : MonoBehaviour
    {
        public Transform Target;
        public float Smooth = 8f;
        private const float Ppu = 32f;
        private Vector3 raw, shake; private float shakeT; private bool started;

        public void Kick(float amount) { shakeT = .08f; shake = (Vector3)(Random.insideUnitCircle.normalized * amount); }

        private void LateUpdate()
        {
            if (!Target) return;
            var want = new Vector3(Target.position.x, Target.position.y + .6f, -10f);
            if (!started) { raw = want; started = true; }
            raw = Vector3.Lerp(raw, want, 1f - Mathf.Exp(-Time.unscaledDeltaTime * Smooth));   // 반올림 전 값으로 따라가야 느린 이동에서 멈칫하지 않음
            shakeT -= Time.unscaledDeltaTime; var s = shakeT > 0 ? shake * (shakeT / .08f) : Vector3.zero;
            transform.position = new Vector3(Mathf.Round((raw.x + s.x) * Ppu) / Ppu, Mathf.Round((raw.y + s.y) * Ppu) / Ppu, -10f);
        }
    }
}
