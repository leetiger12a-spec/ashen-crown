using System.Linq;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace ClassicWorld.EditorTools
{
    /// <summary>
    /// 명령줄 빌드: Unity -batchmode -quit -projectPath classic-world -executeMethod ClassicWorld.EditorTools.BuildScript.BuildAndroid
    /// 결과: Builds/Android/ClassicWorld.apk (Builds/ 는 git 제외)
    /// </summary>
    public static class BuildScript
    {
        [MenuItem("CLASSIC WORLD/Android 빌드 (APK)")]
        public static void BuildAndroid()
        {
            ProjectSetup.ApplyPlayerSettings();
            var scenes = EditorBuildSettings.scenes.Where(s => s.enabled).Select(s => s.path).ToArray();
            if (scenes.Length == 0) { ProjectSetup.Apply(); scenes = EditorBuildSettings.scenes.Select(s => s.path).ToArray(); }
            var r = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = scenes, locationPathName = "Builds/Android/ClassicWorld.apk", target = BuildTarget.Android, options = BuildOptions.None,
            });
            Debug.Log($"[CLASSIC WORLD] Android 빌드: {r.summary.result}, {r.summary.totalSize} bytes, 오류 {r.summary.totalErrors}");
            if (Application.isBatchMode) EditorApplication.Exit(r.summary.result == BuildResult.Succeeded ? 0 : 1);
        }
    }
}
