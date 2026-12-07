using System.IO;
using System.Linq;
using ClassicWorld.EditorTools;
using NUnit.Framework;
using UnityEditor;
using UnityEditor.Build;

namespace ClassicWorld.Tests
{
    /// <summary>Phase 0 완료 조건 확인. Window > General > Test Runner > EditMode 에서 실행.</summary>
    public class Phase0Tests
    {
        [OneTimeSetUp] public void Setup() => ProjectSetup.Apply();

        [Test] public void 가로_화면만_허용()
        {
            Assert.IsFalse(PlayerSettings.allowedAutorotateToPortrait);
            Assert.IsFalse(PlayerSettings.allowedAutorotateToPortraitUpsideDown);
            Assert.IsTrue(PlayerSettings.allowedAutorotateToLandscapeLeft);
            Assert.IsTrue(PlayerSettings.allowedAutorotateToLandscapeRight);
        }

        [Test] public void 안드로이드_패키지_IL2CPP_ARM64()
        {
            Assert.AreEqual(ProjectSetup.AndroidId, PlayerSettings.GetApplicationIdentifier(NamedBuildTarget.Android));
            Assert.AreEqual(ScriptingImplementation.IL2CPP, PlayerSettings.GetScriptingBackend(NamedBuildTarget.Android));
        }

        [Test] public void 기본_씬_두개가_빌드에_등록()
        {
            var paths = EditorBuildSettings.scenes.Select(s => s.path).ToArray();
            CollectionAssert.AreEqual(new[] { ProjectSetup.BootScene, ProjectSetup.TestScene }, paths);
            Assert.IsTrue(File.Exists(ProjectSetup.BootScene));
            Assert.IsTrue(File.Exists(ProjectSetup.TestScene));
        }

        [Test] public void 기획서_폴더_구조()
        {
            foreach (var d in new[] { "Art/Characters", "Art/Monsters", "Art/Tilesets", "Art/UI", "Art/Effects", "Audio/BGM", "Audio/SFX", "Animations", "Prefabs", "Scenes", "Scripts/Networking", "ScriptableObjects/Items", "Settings", "Tests" })
                Assert.IsTrue(Directory.Exists("Assets/_Project/" + d), d);
        }
    }
}
