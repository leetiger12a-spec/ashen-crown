# 배경음 악보 12곡(96-음악). 가락은 '음이름옥타브:박' , 화음은 마디마다 하나(한 마디 둘이면 C+G). 연주는 orch.py
H8 = [0, 1, 2, 3, 4, 3, 2, 1]; H3 = [0, 2, 3, 4, 3, 2]; HS = [0, None, 2, None, 3, None, 4, None]
S16 = [0, None, 0, 0, 1, None, 0, 0]; S8 = [0, 0, 2, 0, 1, 0, 2, 0]
def W(perc='9...5.7. 6.5.7.57', spic=.9, base=36, st=.5, pt=(0, 0, 0, 2, 0, 0, 1, 2)):
    """전투 겹: 큰북·가죽북과 짧게 끊는 낮은 현, 팀파니. 곡과 같은 화음으로 나란히 감"""
    return [('perc', 'bd', perc, 1), ('perc', 'fd', '..5...4. ..5.4.5.', .8), ('perc', 'fs', '.3.4.3.4 .3.4.345', .7), ('perc', 'cy', '6' + '.' * 31, .7, 2), ('timp', '7.....5. 4...7.5.', .8), ('spic', spic, 'vcS', list(pt), st, base), ('spic', spic * .6, 'vlaS', list(pt), st, base + 12)]
W3 = [('perc', 'bd', '8..5.. 7..5.5', 1, 2), ('perc', 'fd', '..4..4 ..4.44', .8, 2), ('perc', 'fs', '.3.3.3', .7), ('timp', '7..... 5...4.', .8, 2), ('spic', .9, 'vcS', [0, 0, 2, 0, 1, 2], .5, 36), ('spic', .55, 'vlaS', [0, 0, 2, 0, 1, 2], .5, 48)]
SONGS = {}

# 1 마을 「저녁 종 아래」: 사장조 왈츠. 피리와 하프, 바이올린이 이어받음
_a1 = 'D5:2 G5:1 | A5:2 F#5:1 | G5:1.5 F#5:.5 E5:1 | E5:2 C5:1 | D5:2 G5:1 | E5:1 F#5:1 G5:1 | A5:3 | D5:2 -:1'
_a2 = 'D5:2 G5:1 | A5:2 B5:1 | B5:1.5 A5:.5 G5:1 | E5:2 G5:1 | D5:2 B4:1 | C5:1 E5:1 F#5:1 | G5:3 | G5:2 -:1'
_c1, _c2 = 'G D/F# Em C G/B Am D D', 'G D/F# Em C G/B Am+D G G'
SONGS['town'] = dict(bpm=104, meter=3, hall=1.7, form=[
 dict(ch='G Em C D', v=.8, L=[('harp', 1, H3), ('bass', .7, 'waltz')]),
 dict(ch=_c1, v=.85, L=[('mel', 'rec', _a1, 1.1), ('harp', .8, H3), ('bass', .7, 'waltz')]),
 dict(ch=_c2, v=.9, L=[('mel', 'rec', _a2, 1.1), ('harm', 'cl', _a2, .5), ('harp', .8, H3), ('bass', .7, 'waltz'), ('pad', .35), ('perc', 'tb', '..2.2.', .7)]),
 dict(ch='C G/B Am Em C G/B A7 D', v=1, L=[('mel', 'ob', 'G5:2 E5:1 | D5:2 B4:1 | C5:1 D5:1 E5:1 | B4:3 | G5:2 A5:1 | B5:2 G5:1 | A5:2 C#5:1 | D5:3', .95), ('pad', .6), ('bass', .5), ('harp', .6, H3)]),
 dict(ch=_c2, v=1.05, L=[('mel', 'vln', _a2, .9), ('mel', 'rec', _a2, .6), ('harm', 'vla', _a2, .7), ('harp', .8, H3), ('bass', .75, 'waltz'), ('pad', .4), ('perc', 'tb', '..2.2.', .7), ('perc', 'fd', '4..2..', .5)])])

# 2 들판 「바람 언덕」: 라장조, 호른이 여는 넓은 들
_a1 = 'A3:1 D4:1.5 E4:.5 F#4:1 | A4:3 F#4:1 | G4:1.5 F#4:.5 E4:1 D4:1 | E4:4 | F#4:1 B4:1.5 A4:.5 F#4:1 | G4:2 D4:2 | E4:1 F#4:1 G4:1 B4:1 | A4:4'
_a2 = 'A4:1 D5:1.5 C#5:.5 D5:1 | E5:2 C5:2 | B4:1.5 A4:.5 G4:2 | A4:3 F#4:1 | B4:1.5 C#5:.5 D5:2 | B4:1 A4:1 G4:1 E4:1 | F#4:2 E4:2 | D4:4'
_c1, _c2 = 'D D/F# G A Bm G Em A', 'D C G D Bm G A D'
SONGS['field'] = dict(bpm=100, meter=4, war=W(), form=[
 dict(ch='D C G D', v=.8, L=[('spic', .5, 'vlaS', S8, .5, 50), ('harp', .8, H8), ('bass', .6)]),
 dict(ch=_c1, v=.9, L=[('mel', 'horn', _a1, 1.1), ('spic', .45, 'vlaS', S8, .5, 50), ('bass', .6), ('harp', .5, H8)]),
 dict(ch=_c2, v=1, L=[('mel', 'horn', _a2, 1), ('mel', 'fl', _a2, .5, 12), ('pad', .6), ('spic', .45, 'vlaS', S8, .5, 50), ('bass', .7), ('perc', 'fd', '5...3...', .6)]),
 dict(ch='Bm F#m G D Em Bm G A', v=1, L=[('mel', 'vln', 'F#5:3 E5:.5 D5:.5 | C#5:2 A4:2 | B4:1.5 C#5:.5 D5:1 G5:1 | F#5:4 | E5:1 F#5:1 G5:1.5 F#5:.5 | F#5:2 D5:2 | B4:1 D5:1 G5:1 B5:1 | A5:4', 1), ('pad', .7), ('bass', .7), ('harp', .6, H8), ('horns', .35)]),
 dict(ch=_c2, v=1.1, L=[('mel', 'vln', _a2, .95, 12), ('mel', 'horn', _a2, .85), ('harm', 'vla', _a2, .6), ('pad', .5), ('spic', .5, 'vlaS', S8, .5, 50), ('bass', .8), ('perc', 'bdq', '6.......4.....3.', .7), ('perc', 'fd', '..3...3.', .6)])])

# 3 숲 「검은 가지 사이」: 가단조, 오보에와 하프
_a1 = 'E5:3 D5:1 | C5:1.5 B4:.5 A4:2 | B4:2 D5:1 G4:1 | A4:4 | C5:1.5 D5:.5 E5:2 | G5:2 E5:1 C5:1 | D5:1.5 C5:.5 B4:2 | B4:3 -:1'
_a2 = 'E5:3 A5:1 | F#5:1.5 E5:.5 D5:2 | C5:1 D5:1 F5:1 A5:1 | G5:3 E5:1 | F5:1.5 E5:.5 D5:1 F5:1 | E5:2 C5:2 | A4:1 C5:1 B4:1 G#4:1 | A4:4'
_c1, _c2 = 'Am Am G Am F C/E G E', 'Am D F C Dm Am/C F+E Am'
SONGS['forest'] = dict(bpm=80, meter=4, hall=2.8, war=W(st=.25, pt=S16), form=[
 dict(ch='Am F G Am', v=.75, L=[('harp', 1, H8), ('pad', .35)]),
 dict(ch=_c1, v=.85, L=[('mel', 'ob', _a1, 1), ('harp', .9, H8), ('bass', .5), ('pad', .3)]),
 dict(ch=_c2, v=.95, L=[('mel', 'ob', _a2, .95), ('harm', 'cl', _a2, .55), ('harp', .8, H8), ('bass', .6), ('pad', .55)]),
 dict(ch='F G Em Am F G C E', v=1, L=[('mel', 'fl', 'A5:2 C6:2 | B5:1.5 A5:.5 G5:2 | G5:1 E5:1 B4:2 | C5:4 | A4:1 C5:1 F5:1 A5:1 | G5:2 D5:1 F5:1 | E5:3 D5:1 | B4:4', .9), ('pad', .7), ('bass', .6), ('harp', .6, H8), ('chime', .25)]),
 dict(ch=_c2, v=1, L=[('mel', 'vc', _a2, .95, -12), ('mel', 'ob', _a2, .5), ('pad', .55), ('harp', .8, H8), ('bass', .5)])])

# 4 던전 「내려가는 계단」: 다단조, 느린 낮은 현과 종
SONGS['dungeon'] = dict(bpm=60, meter=4, hall=3.6, war=W(st=.25, pt=S16), form=[
 dict(ch='Cm Cm Ab G', v=.7, L=[('bass', .9), ('bell', .6, 4), ('trem', .3), ('perc', 'go', '3' + '.' * 31, .5, 4)]),
 dict(ch='Cm Cm Ab G Cm Fm Db G', v=.85, L=[('mel', 'vc', 'C3:3 D3:1 | Eb3:3 D3:1 | C3:2 Ab2:2 | B2:4 | G3:3 F3:1 | Ab3:2 F3:2 | F3:1 Eb3:1 Db3:2 | D3:3 B2:1', 1.1), ('pad', .45), ('bass', .6), ('timp', '3.......', .6), ('bell', .4, 4)]),
 dict(ch='Cm Eb/Bb Ab Fm Db Cm/G G Cm', v=.95, L=[('mel', 'cl', 'G4:3 F4:1 | Eb4:2 Bb3:2 | C4:3 Eb4:1 | Ab4:4 | F4:2 Db4:2 | Eb4:3 C4:1 | D4:2 B3:2 | C4:4', .95), ('mel', 'bsn', 'G3:3 F3:1 | Eb3:2 Bb2:2 | C3:3 Eb3:1 | Ab3:4 | F3:2 Db3:2 | Eb3:3 C3:1 | D3:2 B2:2 | C3:4', .6), ('trem', .35), ('pad', .5), ('bass', .7), ('harp', .4, HS)]),
 dict(ch='Ab Fm G G', v=.8, L=[('horns', .5), ('bass', .8), ('timp', '3...3...', .5), ('bell', .5, 2)])])

# 5 불의 땅 「식지 않은 재」: 마 프리지안, 북과 금관
_a = 'E4:1.5 F4:.5 E4:1 B3:1 | C4:3 A3:1 | B3:1.5 C4:.5 D4:1 E4:1 | D4:3 A3:1 | E4:1.5 F4:.5 G4:1 B4:1 | A4:2 F4:1 C4:1 | D4:1 B3:1 C4:1 A3:1 | E4:4'
_c = 'Em F Em Dm Em F G+F Em'
_drm = [('perc', 'bd', '8.....5.7...5...', .9), ('perc', 'fd', '..4.4...4.4..44.', .7), ('perc', 'dk', '3.33.33.3.33.333', .5)]
SONGS['fire'] = dict(bpm=104, meter=4, war=[('perc', 'bdf', '9..6..9.6..6..99', .9), ('perc', 'fs', '.545.545.545.555', .7), ('perc', 'sn', '....5.......5..3', .5), ('timp', '9..7..5.9..7..55', .8), ('spic', .9, 'vcS', [0, 0, 0, 0, 0, 0, 1, 0], .25, 36), ('perc', 'cc', '6' + '.' * 31, .6, 4)], form=[
 dict(ch='Em Em F Em', v=.85, L=_drm + [('spic', .7, 'vcS', S8, .5, 36), ('bass', .5)]),
 dict(ch=_c, v=.95, L=_drm + [('mel', 'horn', _a, 1), ('mel', 'tbn', _a, .5, -12), ('spic', .7, 'vcS', S8, .5, 36), ('bass', .6)]),
 dict(ch='Am F C G Am F Dm E', v=1, L=_drm + [('mel', 'vln', 'E5:2 C5:1 A4:1 | F5:3 E5:1 | G5:2 E5:1 C5:1 | D5:4 | E5:1 A5:1.5 G5:.5 E5:1 | F5:2 A5:2 | F5:1 E5:1 D5:1 F5:1 | E5:4', 1), ('pad', .6), ('bass', .7), ('horns', .4)]),
 dict(ch=_c, v=1.05, L=_drm + [('mel', 'vln', _a, .8, 12), ('mel', 'horn', _a, .9), ('brass', .35), ('spic', .8, 'vcS', S8, .5, 36), ('bass', .7)]),
 dict(ch='F G Em Em', v=.9, L=_drm + [('trem', .5), ('horns', .5), ('bass', .7)])])

# 6 바다 「가라앉은 왕도」: 마단조 뱃노래, 클라리넷과 하프
_a1 = 'B4:2 G4:1 | A4:2 F#4:1 | G4:1.5 F#4:.5 E4:1 | D4:3 | C5:2 A4:1 | B4:2 G4:1 | E4:1 G4:1 A4:1 | F#4:3'
_a2 = 'B4:2 E5:1 | D5:2 A4:1 | C5:1.5 B4:.5 G4:1 | B4:3 | C5:1 B4:1 A4:1 | G4:2 E4:1 | F#4:1 A4:1 D#4:1 | E4:3'
_c1, _c2 = 'Em D C Bm Am G/B C B', 'Em D C G Am Em/G B Em'
SONGS['sea'] = dict(bpm=84, meter=3, hall=3.2, war=W3, form=[
 dict(ch='Em C Am B', v=.75, L=[('harp', 1, H3), ('pad', .4)]),
 dict(ch=_c1, v=.85, L=[('mel', 'cl', _a1, 1), ('harp', .9, H3), ('bass', .5), ('pad', .35)]),
 dict(ch=_c2, v=.9, L=[('mel', 'cl', _a2, 1), ('harm', 'bsn', _a2, .55), ('harp', .8, H3), ('bass', .6), ('pad', .55)]),
 dict(ch='C D G Em Am D B B', v=1, L=[('mel', 'solo', 'E5:2 G5:1 | F#5:2 D5:1 | B4:1 D5:1 G5:1 | G5:2 E5:1 | C5:1 E5:1 A5:1 | F#5:2 A5:1 | B5:2 A5:1 | F#5:3', .95), ('pad', .7), ('bass', .65), ('harp', .6, H3)]),
 dict(ch=_c2, v=1, L=[('mel', 'vln', _a2, .9), ('mel', 'cl', _a2, .55), ('harm', 'vla', _a2, .6), ('pad', .5), ('harp', .8, H3), ('bass', .65)])])

# 7 설원 「첫 눈의 노래」: 나단조, 독주 바이올린과 유리 같은 종
_a1 = 'F#5:3 E5:1 | D5:2 B4:2 | A4:1 D5:1 F#5:2 | E5:4 | F#5:1.5 G5:.5 A5:2 | B5:2 G5:2 | D5:1 E5:1 G5:1 B5:1 | A#5:3 F#5:1'
_a2 = 'D5:3 C#5:1 | B4:2 G5:2 | F#5:3 D5:1 | G5:1.5 F#5:.5 E5:2 | B5:2 A5:1 G5:1 | F#5:4 | E5:1 G5:1 F#5:1 C#5:1 | B4:4'
SONGS['snow'] = dict(bpm=64, meter=4, hall=3.4, war=W(st=.25, pt=S16), form=[
 dict(ch='Bm G D A', v=.7, L=[('chime', .8), ('trem', .3)]),
 dict(ch='Bm G D A Bm Em G F#', v=.85, L=[('mel', 'solo', _a1, 1), ('pad', .45), ('chime', .35), ('bass', .45)]),
 dict(ch='Bm G D/F# Em G D Em+F# Bm', v=.95, L=[('mel', 'solo', _a2, .95), ('harm', 'vla', _a2, .6), ('pad', .6), ('harp', .6, H8), ('bass', .6)]),
 dict(ch='G A F#m Bm Em G F# F#', v=.95, L=[('mel', 'fl', 'B5:2 G5:1 D5:1 | C#5:1 E5:1 A5:2 | A5:1.5 G5:.5 F#5:1 C#5:1 | D5:4 | G5:2 E5:1 B4:1 | D5:1 G5:1 B5:2 | A#5:2 C#6:2 | F#5:4', .85), ('pad', .7), ('bass', .6), ('chime', .3)])])

# 8 폭풍 「벼랑 위로」: 올림바단조, 몰아치는 현과 나팔
_a = 'C#4:1 F#4:1.5 G#4:.5 A4:1 | F#4:3 D4:1 | E4:1 A4:1.5 B4:.5 C#5:1 | B4:4 | C#5:1.5 B4:.5 A4:1 F#4:1 | A4:2 D5:2 | D5:1 C#5:1 B4:1 F#4:1 | G#4:4'
_c = 'F#m D A E F#m D Bm C#'
_ost = [('spic', .75, 'vcS', S16, .25, 36), ('spic', .5, 'vlaS', S16, .25, 54)]; _dr = [('perc', 'bd', '8...4...7.....5.', .8), ('timp', '6.......5.....4.', .7)]
SONGS['storm'] = dict(bpm=108, meter=4, war=[('perc', 'bdf', '9..7..5.8..7.55.', .9), ('perc', 'fd', '..5..5.5..5..5.5', .8), ('perc', 'sn', '....6..3....6.33', .5), ('perc', 'cc', '7' + '.' * 31, .6, 4), ('timp', '9..9..5.7..7.57.', .8), ('spic', .8, 'vlnS', [0, 1, 2, 1, 3, 2, 1, 2], .25, 66)], form=[
 dict(ch='F#m D Bm C#', v=.85, L=_ost + _dr + [('bass', .5), ('perc', 'cr', '............5...', .6, 4)]),
 dict(ch=_c, v=.95, L=_ost + _dr + [('mel', 'horn', _a, 1.05), ('bass', .6)]),
 dict(ch='D E F#m A D E C# C#', v=1, L=_ost + _dr + [('mel', 'vln', 'F#5:2 A5:2 | G#5:1.5 F#5:.5 E5:2 | A5:1 G#5:1 F#5:1 C#5:1 | E5:4 | F#5:1 A5:1 D6:2 | B5:1.5 A5:.5 G#5:2 | G#5:2 F5:2 | C#5:4', 1), ('pad', .6), ('horns', .45), ('bass', .7)]),
 dict(ch=_c, v=1.1, L=_ost + _dr + [('mel', 'tpt', _a, .75), ('mel', 'vln', _a, .85, 12), ('brass', .35), ('bass', .7), ('perc', 'cc', '5' + '.' * 63, .6, 4)]),
 dict(ch='D Bm F#m C#', v=.85, L=_ost + [('trem', .6), ('bass', .7), ('mel', 'horn', 'A4:2 F#4:2 | B4:3 F#4:1 | A4:4 | G#4:4', .8)])])

# 9 성소 「별이 내려온 자리」: 라 리디안, 플루트·하프·맑은 종
_a1 = 'F#5:3 E5:1 | G#5:2 B5:2 | A5:1 G5:1 D5:2 | F#5:4 | D5:1 F#5:1 B5:2 | G#5:2 E5:2 | G5:1.5 F#5:.5 D5:1 B4:1 | E5:4'
_a2 = 'A5:3 F#5:1 | E5:2 A5:2 | B5:1.5 A5:.5 F#5:2 | C#5:4 | D5:1 G5:1 B5:2 | A5:3 F#5:1 | G5:1 E5:1 C#5:2 | D5:4'
SONGS['holy'] = dict(bpm=68, meter=4, hall=3.6, war=W(st=.25, pt=S16), form=[
 dict(ch='D E/D G/D D', v=.7, L=[('chime', .7), ('pad', .5), ('harp', .7, H8)]),
 dict(ch='D E G D Bm E G A', v=.85, L=[('mel', 'fl', _a1, 1), ('pad', .55), ('harp', .8, H8), ('bass', .5)]),
 dict(ch='D A/C# Bm F#m G D/F# Em+A D', v=.95, L=[('mel', 'fl', _a2, .7), ('mel', 'vln', _a2, .75), ('harm', 'cl', _a2, .5), ('pad', .7), ('harp', .7, H8), ('bass', .7), ('chime', .25)]),
 dict(ch='Bm A G D/F# Em D G+A D', v=.95, L=[('mel', 'horn', 'D4:3 F#4:1 | E4:2 C#4:2 | B3:1 D4:1 G4:2 | F#4:4 | G4:1.5 F#4:.5 E4:2 | A4:3 F#4:1 | B4:2 A4:2 | D4:4', .9), ('pad', .8), ('bass', .7), ('harp', .6, H8), ('bell', .3, 4)])])

# 10 하늘 「빛고리 너머」: 바장조, 크게 날아오르는 현
_a1 = 'C5:1 F5:2 G5:1 | G5:1.5 E5:.5 C5:2 | D5:1 F5:1 A5:2 | Bb5:3 A5:1 | A5:1.5 G5:.5 F5:2 | D5:1 G5:1 Bb5:2 | A5:1 G5:1 F5:1 D5:1 | G5:4'
_a2 = 'C5:1 F5:2 A5:1 | G5:1.5 E5:.5 C6:2 | A5:1 D6:1.5 C6:.5 A5:1 | Bb5:4 | A5:1.5 G5:.5 F5:2 | G5:1 F5:1 D5:1 Bb5:1 | A5:2 G5:2 | F5:4'
_c1, _c2 = 'F C/E Dm Bb F/A Gm Bb C', 'F C/E Dm Bb F/A Bb C F'
SONGS['sky'] = dict(bpm=84, meter=4, hall=2.8, war=W(), form=[
 dict(ch='F Bb/F Dm C', v=.75, L=[('harp', 1, H8), ('pad', .5)]),
 dict(ch=_c1, v=.85, L=[('mel', 'fl', _a1, .95), ('harp', .8, H8), ('pad', .5), ('bass', .55)]),
 dict(ch=_c2, v=1, L=[('mel', 'vln', _a2, 1), ('harm', 'vla', _a2, .65), ('pad', .55), ('harp', .6, H8), ('bass', .7), ('horns', .35)]),
 dict(ch='Dm Am Bb F Gm Dm Eb C', v=.95, L=[('mel', 'horn', 'D4:3 F4:1 | E4:2 C4:2 | D4:1 F4:1 Bb4:2 | A4:4 | Bb4:1.5 A4:.5 G4:2 | F4:2 A4:2 | G4:1 Bb4:1 Eb5:2 | E4:4', 1), ('pad', .75), ('bass', .7), ('harp', .5, H8)]),
 dict(ch=_c2, v=1.1, L=[('mel', 'vln', _a2, 1), ('mel', 'fl', _a2, .45), ('mel', 'horn', _a2, .55, -12), ('pad', .6), ('harp', .6, H8), ('bass', .8), ('horns', .4), ('timp', '4.......', .6), ('perc', 'cr', '............4...', .5, 4)])])

# 11 잿빛 평원 「왕관이 식은 뒤」: 라단조, 독주 첼로
_a1 = 'A3:3 G3:1 | F3:2 D3:2 | C4:3 A3:1 | G3:4 | A3:1.5 Bb3:.5 D4:2 | Bb3:2 G3:2 | F3:1 G3:1 Bb3:1 D4:1 | C#4:3 A3:1'
_a2 = 'F5:3 E5:1 | C5:2 A4:2 | Bb4:1 D5:1 G5:2 | F5:4 | D5:1 F5:1 Bb5:2 | A5:3 F5:1 | G5:1 E5:1 C#5:1 E5:1 | D5:4'
SONGS['ash'] = dict(bpm=68, meter=4, hall=3, war=W(st=.25, pt=S16), form=[
 dict(ch='Dm Bb Gm A', v=.7, L=[('harp', .9, HS), ('pad', .45), ('bass', .4)]),
 dict(ch='Dm Bb F C Dm Gm Bb A', v=.9, L=[('mel', 'vc', _a1, 1.15), ('pad', .4), ('harp', .7, HS), ('bass', .45)]),
 dict(ch='Dm F Gm Dm Bb F/A Gm+A Dm', v=1, L=[('mel', 'vln', _a2, 1), ('harm', 'vla', _a2, .7), ('pad', .6), ('bass', .7), ('harp', .5, H8), ('horns', .35)]),
 dict(ch='Bb C Am Dm Gm Bb A Dm', v=.85, L=[('mel', 'vc', 'D4:2 F4:1 D4:1 | E4:1.5 D4:.5 C4:2 | C4:1 B3:1 A3:2 | D4:4 | Bb3:1 D4:1 G4:2 | F4:2 D4:2 | E4:2 C#4:2 | D4:4', 1.1), ('mel', 'ob', 'D5:4 | C5:4 | E5:3 C5:1 | F5:4 | D5:4 | D5:2 F5:2 | E5:4 | D5:4', .45), ('pad', .55), ('bass', .6), ('harp', .5, HS)])])

# 12 보스전 「왕관의 심판」: 라단조 빠른 곡, 온 관현악
_a = 'D4:1.5 A3:.5 D4:1 E4:1 | F4:3 E4:1 | D4:1 F4:1 Bb4:2 | A4:4 | D5:1.5 C5:.5 A4:1 F4:1 | G4:2 Bb4:2 | Bb4:1 G4:1 Eb4:2 | E4:2 C#4:2'
_c = 'Dm Dm Bb A Dm Gm Eb A'
_os = [('spic', .9, 'vcS', [0, 0, 1, 0, 2, 0, 1, 0], .5, 36), ('spic', .6, 'vlaS', [0, 0, 0, 1, 0, 0, 2, 1], .25, 50)]; _dd = [('perc', 'bdf', '9.....6.8...6...', .85), ('perc', 'fd', '..5.5...5.5..55.', .8), ('perc', 'sn', '....5.......5..3', .5), ('timp', '9.....5.7.....55', .8)]
SONGS['boss'] = dict(bpm=138, meter=4, hall=2.2, form=[
 dict(ch='Dm Dm Eb A', v=.95, L=_os + _dd + [('bass', .6), ('perc', 'cc', '8' + '.' * 63, .7, 4)]),
 dict(ch=_c, v=1, L=_os + _dd + [('mel', 'horn', _a, 1.1), ('mel', 'tbn', _a, .6, -12), ('bass', .7)]),
 dict(ch='Gm Dm Bb F Gm Dm Eb A', v=1.05, L=_os + _dd + [('mel', 'vln', 'Bb5:2 G5:1 D5:1 | A5:3 F5:1 | D5:1 F5:1 Bb5:1 D6:1 | C6:4 | Bb5:1.5 A5:.5 G5:1 Bb5:1 | A5:2 D5:2 | G5:1 Bb5:1 Eb6:2 | C#6:4', 1), ('horns', .55), ('pad', .5), ('bass', .8)]),
 dict(ch=_c, v=1.15, L=_os + _dd + [('mel', 'tpt', _a, .8), ('mel', 'vln', _a, .85, 12), ('brass', .45), ('bass', .8), ('perc', 'cc', '7' + '.' * 63, .7, 4)]),
 dict(ch='Bb C Dm Dm Bb Gm A A', v=.95, L=[('perc', 'bd', '8.......7.......', .9), ('timp', '7.......5...5...', .8), ('trem', .7), ('mel', 'vc', 'F4:2 D4:2 | E4:2 G4:2 | F4:3 E4:1 | D4:4 | D4:2 F4:2 | G4:2 Bb4:2 | A4:4 | C#4:4', 1.1), ('horns', .5), ('bass', .8), ('spic', .7, 'vcS', [0, 0, 1, 0, 2, 0, 1, 0], .5, 36)]),
 dict(ch=_c, v=1.15, L=_os + _dd + [('mel', 'horn', _a, .9), ('mel', 'tpt', _a, .55), ('mel', 'vln', _a, .9, 12), ('brass', .45), ('trem', .4), ('bass', .8), ('perc', 'cc', '7' + '.' * 63, .7, 4)])])

# 가락 균형: 부분마다 가락을 반주보다 2 dB 앞에 두려고 더하거나 뺀 크기(dB). 재서 정함
BAL = {'town': [0, 1, 2, 2, 6], 'field': [0, -5, -4, 7, -1], 'forest': [0, 2, 4, 3, 2], 'dungeon': [0, -1, -2, 0], 'fire': [0, -5, 5, 0, 0], 'sea': [0, 1, 2, 4, 4], 'snow': [0, -1, 5, 2], 'storm': [0, -2, 9, 4, 0], 'holy': [0, 1, 5, 1], 'sky': [0, 1, 8, 0, 3], 'ash': [0, -2, 6, -1], 'boss': [0, 1, 10, 7, 4, 4]}
for _n, _b in BAL.items():
    for _q, _d in zip(SONGS[_n]['form'], _b): _q['L'] = [(l[0], l[1], l[2], round(l[3] * 10 ** (_d / 20), 3), *l[4:]) if l[0] == 'mel' else l for l in _q['L']]
