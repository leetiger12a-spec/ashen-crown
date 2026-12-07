using UnityEngine;

namespace ClassicWorld.Core
{
    /// <summary>
    /// 첫 씬(Boot)에 놓는 시작 컴포넌트. 모바일 가로 화면·프레임·화면 꺼짐을 실행 시점에 한 번 더 고정한다.
    /// (Player Settings 의 방향 설정과 같은 값. 설정이 바뀌어도 런타임에서 가로를 보장)
    /// Phase 1: 전투 프로토타입(PrototypeGame)을 띄운다. 서버 연결은 Phase 3.
    /// </summary>
    public sealed class GameBootstrap : MonoBehaviour
    {
        public const int TargetFps = 60;
        [Tooltip("켜면 Boot 씬에서 Phase 1 전투 프로토타입을 바로 시작")] public bool StartPrototype = true;

        private void Awake()
        {
            Screen.orientation = ScreenOrientation.AutoRotation;
            Screen.autorotateToPortrait = false;
            Screen.autorotateToPortraitUpsideDown = false;
            Screen.autorotateToLandscapeLeft = true;
            Screen.autorotateToLandscapeRight = true;
            Application.targetFrameRate = TargetFps;
            Screen.sleepTimeout = SleepTimeout.NeverSleep;
            DontDestroyOnLoad(gameObject);
            if (StartPrototype && FindAnyObjectByType<PrototypeGame>() == null) new GameObject("PrototypeGame").AddComponent<PrototypeGame>();   // Phase 1 전투 프로토타입
            Debug.Log($"[CLASSIC WORLD] Boot {Application.version} ({Application.platform}) {Screen.width}x{Screen.height}");
        }
    }
}
