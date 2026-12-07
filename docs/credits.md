# 외부 자료 출처·라이선스

## 효과음 (src/assets/sfx/, 46개, 약 192 KB)
| 묶음 | 원본 | 라이선스 |
|---|---|---|
| step_g, step_s, hit_f/b/s/m/j/c, hurt, die_* | Kenney "Impact Sounds" (kenney.nl), GitHub 사본 Boyquotes/kenney-impact-sounds-for-godot @999dd16 | CC0 1.0 |
| coin, pick, gear, slash, open, close, talk, portal, equip | Kenney "RPG Audio" (kenney.nl), GitHub 사본 Boyquotes/kenney-rpg-audio-for-godot @22eb79b | CC0 1.0 |

- 가공: 모노 22.05 kHz MP3 40 kbps, 앞뒤 무음 제거 (ffmpeg). 원본 파일 이름과 대응은 `src/audio/sound.ts` 주석·`docs/design/decisions.md` 참고.
- CC0이라 표기 의무는 없으나 기록으로 남김.
- 배경음·몬스터 목소리·마법 소리는 Web Audio 합성(자체 제작).
