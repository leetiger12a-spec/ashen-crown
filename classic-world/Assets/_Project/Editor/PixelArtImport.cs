using UnityEditor;

namespace ClassicWorld.EditorTools
{
    /// <summary>
    /// 리소스 관리 규칙(docs/ASSET_RULES.md)을 가져오기 단계에서 강제: Art 폴더 PNG 는 도트 그림 설정으로 통일.
    /// 픽셀 밀도 통일 = 모든 스프라이트 PPU 32, 점 필터(번짐 없음), 무압축, 밉맵 끔.
    /// </summary>
    public sealed class PixelArtImport : AssetPostprocessor
    {
        public const int PixelsPerUnit = 32;

        private void OnPreprocessTexture()
        {
            if (!assetPath.StartsWith("Assets/_Project/Art/")) return;
            var t = (TextureImporter)assetImporter;
            t.textureType = TextureImporterType.Sprite;
            t.spritePixelsPerUnit = PixelsPerUnit;
            t.filterMode = UnityEngine.FilterMode.Point;
            t.textureCompression = TextureImporterCompression.Uncompressed;
            t.mipmapEnabled = false;
            t.alphaIsTransparency = true;
        }

        private void OnPreprocessAudio()
        {
            if (!assetPath.StartsWith("Assets/_Project/Audio/")) return;
            var a = (AudioImporter)assetImporter;
            var s = a.defaultSampleSettings;
            bool bgm = assetPath.Contains("/BGM/") || assetPath.Contains("/Ambience/");
            s.loadType = bgm ? UnityEngine.AudioClipLoadType.Streaming : UnityEngine.AudioClipLoadType.DecompressOnLoad;   // 긴 음악은 스트리밍, 짧은 효과음은 메모리
            s.compressionFormat = UnityEngine.AudioCompressionFormat.Vorbis;
            s.quality = bgm ? .5f : .7f;
            a.defaultSampleSettings = s;
            a.forceToMono = !bgm;
        }
    }
}
