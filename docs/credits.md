# 외부 자료 출처·라이선스

## 효과음·지역 소리 (src/assets/sfx 231개, src/assets/amb 9개, 약 4 MB)
표기 의무가 있는 것(게임 안 설정 → 소리에도 표시):
> "Oculus Audio Pack 01" by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/), licensed under CC BY 4.0. 자르고, 높낮이를 바꾸고, 다른 녹음과 겹쳐 mp3 로 바꿈.

| 원본 | 받은 곳 | 라이선스 |
|---|---|---|
| Oculus Audio Pack 01 (괴물·사람 목소리, 검, 타격, 발소리, 관현악 짧은 곡, 자연 소리) | GitHub Meta-open-sound, corpora/oculus-audio-pack | CC BY 4.0 |
| 80 CC0 RPG SFX · 80 CC0 creature SFX 1·2 · 40 CC0 water/splash/slime SFX · 100 CC0 wood/metal SFX · 75 CC0 breaking/falling/hit SFX · 25 CC0 mud SFX · 25 CC0 bang SFX · 100 CC0 SFX 2 · beast_or_animal · MissLavs Sounds | GitHub Robj1925/free-sfx-library, sounds/lavender-cc0-sounds | CC0 1.0 |
| Kenney "Impact Sounds", "RPG Audio" | 같은 곳 | CC0 1.0 |
| Karoryfer 타악(뼈·뿔) | 같은 곳, sounds/stargate-sample-pack | CC0 1.0 |
| soundkit(코르크 마개) · redeclipse-ambience(바람·물방울, garsipal) | 같은 곳 | CC0 1.0 |
| VSCO 2 Community Edition(하프·호른) | GitHub sgossner/VSCO-2-CE | CC0 1.0 |

- 어떤 녹음이 어느 파일에 들어갔는지는 `tools/audio/sfx.py`·`amb.py` 에 그대로 적혀 있음.

## 배경음 (src/assets/music, 12곡 + 전투 겹 10개, 약 19 MB)
| 원본 | 받은 곳 | 라이선스 |
|---|---|---|
| VSCO 2 Community Edition (Versilian Studios, 현·관·하프·타악 낱음 녹음) | GitHub sgossner/VSCO-2-CE | CC0 1.0 |
| Versilian Community Sample Library (피리·종·팀파니·북·심벌) | GitHub sgossner/VCSL | CC0 1.0 |

- 악보와 편곡은 자체 제작(tools/audio/songs.py).
