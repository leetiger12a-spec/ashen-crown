using System.IO;
using ClassicWorld.Core;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace ClassicWorld.EditorTools
{
    /// <summary>
    /// Phase 0 설정을 코드로 적용한다 (손으로 쓴 ProjectSettings.asset 대신 → 버전 차이에 안전).
    /// 메뉴: CLASSIC WORLD > Phase 0 설정 적용. 처음 열 때 한 번 자동 실행(표시 파일 ProjectSettings/ClassicWorldSetup.done).
    /// 하는 일: Android 가로 고정·패키지 이름·IL2CPP/ARM64, Boot·Test_Empty 씬 생성(카메라 포함), 빌드 씬 목록 등록.
    /// </summary>
    [InitializeOnLoad]
    public static class ProjectSetup
    {
        public const string ScenesDir = "Assets/_Project/Scenes";
        public const string BootScene = ScenesDir + "/Boot.unity";
        public const string TestScene = ScenesDir + "/Test_Empty.unity";
        public const string AndroidId = "com.classicworld.game";
        private const string Marker = "ProjectSettings/ClassicWorldSetup.done";

        static ProjectSetup()
        {
            if (File.Exists(Marker) || Application.isBatchMode) return;
            EditorApplication.delayCall += () => { Apply(); File.WriteAllText(Marker, "Phase 0 설정 적용됨\n"); };
        }

        [MenuItem("CLASSIC WORLD/Phase 0 설정 적용")]
        public static void Apply()
        {
            ApplyPlayerSettings();
            EnsureScene(BootScene, true);
            EnsureScene(TestScene, false);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(BootScene, true), new EditorBuildSettingsScene(TestScene, true) };
            AssetDatabase.SaveAssets();
            Debug.Log("[CLASSIC WORLD] Phase 0 설정 적용 완료");
        }

        public static void ApplyPlayerSettings()
        {
            PlayerSettings.companyName = "ClassicWorld";
            PlayerSettings.productName = "CLASSIC WORLD";
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToPortrait = false;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true;
            PlayerSettings.allowedAutorotateToLandscapeRight = true;
            PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Android, AndroidId);
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.Android, ScriptingImplementation.IL2CPP);   // Google Play 64비트 요건
            PlayerSettings.Android.targetArchitectures = AndroidArchitecture.ARM64;
            SetInputBoth();
        }

        /// <summary>
        /// 입력 처리 = Both(기존 Input Manager + Input System). Phase 1 임시 입력이 기존 Input API 를 써서 필요.
        /// 공개 API 가 없어 PlayerSettings 직렬화 값(activeInputHandler: 0 기존, 1 새것, 2 둘 다)을 바꾼다. 바뀌면 에디터 재시작 필요.
        /// </summary>
        private static void SetInputBoth()
        {
            var ps = Unsupported.GetSerializedAssetInterfaceSingleton("PlayerSettings");
            var prop = ps ? new SerializedObject(ps).FindProperty("activeInputHandler") : null;
            if (prop == null || prop.intValue == 0 || prop.intValue == 2) return;
            prop.intValue = 2; prop.serializedObject.ApplyModifiedProperties();
            Debug.LogWarning("[CLASSIC WORLD] 입력 처리를 Both 로 바꿈 → 에디터를 다시 시작하세요");
        }

        private static void EnsureScene(string path, bool boot)
        {
            if (File.Exists(path)) return;
            Directory.CreateDirectory(ScenesDir);
            Scene s = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            var cam = new GameObject("Main Camera") { tag = "MainCamera" };
            var c = cam.AddComponent<Camera>();
            c.orthographic = true;                   // 2D 쿼터뷰: 직교 카메라
            c.orthographicSize = 5.4f;
            c.clearFlags = CameraClearFlags.SolidColor;
            c.backgroundColor = new Color(.08f, .07f, .06f);
            cam.transform.position = new Vector3(0, 0, -10);
            if (boot) new GameObject("GameBootstrap").AddComponent<GameBootstrap>();
            EditorSceneManager.SaveScene(s, path);
        }
    }
}
