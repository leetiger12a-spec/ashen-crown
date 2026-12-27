# 효과음 조리표(95-소리). 한 줄 = 한 파일, 겹마다 실제 녹음. python3 tools/audio/sfx.py <창고> <나올 폴더> [이름 앞글자]
import sys, os
from concurrent.futures import ProcessPoolExecutor
from mix import lay, mix, fin, save
LIB, OUT, ONLY = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else ''
O = lambda n: f'{LIB}/Meta-open-sound/corpora/oculus-audio-pack/ogg/{n}.ogg'
_L = f'{LIB}/free-sfx-library/sounds/lavender-cc0-sounds/'
def C(n): d = '80-CC0-RPG-SFX' if n.startswith('creature_') else '80-CC0-creature-SFX'; p = f'{_L}{d}/{n}.ogg'; return p if os.path.exists(p) else f'{_L}80-CC0-creature-sfx-2/{n}.ogg'
G = lambda n: f'{_L}80-CC0-RPG-SFX/{n}.ogg'
W = lambda n: f'{_L}40-cc0-water-splash-slime-sfx/{n}.ogg'
B = lambda n: f'{_L}75-cc0-breaking-falling-hit-sfx/bfh1_{n}.ogg'
M = lambda n: f'{_L}100-CC0-wood-metal-SFX/{n}.ogg'
Q = lambda n: f'{_L}100-cc0-sfx-2/sfx100v2_{n}.ogg'
E = lambda n: f'{_L}25-CC0-bang-sfx/{n}.ogg'
D = lambda n: f'{_L}25-CC0-mud-sfx/{n}.ogg'
I = lambda n: f'{_L}kenney_impactsounds/Audio/{n}.ogg'
P = lambda n: f'{_L}kenney_rpgaudio/Audio/{n}.ogg'
T = lambda n: f'{LIB}/free-sfx-library/sounds/soundkit/sfx/{n}.wav'
Y = lambda n: f'{LIB}/free-sfx-library/sounds/stargate-sample-pack/{n}.wav'
A = lambda n: f'{_L}beast_or_animal/{n}.wav'
HP = lambda n: f'{LIB}/VSCO-2-CE/Strings/Harp/KSHarp_{n}_mf.wav'
HN = lambda n: f'{LIB}/VSCO-2-CE/Brass/F Horn/sus/MOHorn_sus_{n}_1.wav'
PC = lambda n: f'{LIB}/VSCO-2-CE/Percussion/{n}.wav'
R = {}
def snd(name, layers, lv=-14, mx=0, tail=.03): R[name] = (layers, lv, mx, tail)
def L(f, db=0, r=1, at=0, **k): return (f, db, r, at, k)
def each(name, lst, **k):
    for i, x in enumerate(lst): snd(f'{name}{i}', x, **k)

# ---------- 무기가 닿는 소리: 몸 재질 ----------
pu = lambda i: O(f'FGHTImpt_PunchRegular_OS_0{i}'); ph = lambda i: O(f'FGHTImpt_PunchHarder_OS_0{i}')
sq = lambda a: L(O('GORESqsh_BloodSquishSlimy_OS_02'), -7, 1.05, .01, a=a, d=.28, lo=300)
each('hit_f', [[L(ph(2)), L(P('knifeSlice'), -8, 1.1), sq(.05)], [L(ph(3)), L(P('knifeSlice2'), -8, 1), sq(.75)], [L(ph(4)), L(P('chop'), -9, 1.2), sq(1.5)], [L(pu(5)), L(P('knifeSlice'), -7, .92), sq(2.0)]], lv=-13)
sc = O('WEAPSwrd_SwordClash_OS_01')
each('hit_m', [[L(sc), L(I('impactPlate_heavy_001'), -4), L(pu(1), -5)], [L(O('WEAPSwrd_Sword_OS_01')), L(I('impactPlate_heavy_003'), -3), L(pu(3), -5)], [L(O('WEAPSwrd_SwordScrape_OS_02'), -2), L(I('impactMetal_heavy_002'), -3), L(pu(2), -4)], [L(O('METLImpt_MetalHitSurface_OS_04'), -3), L(sc, -4, 1.12), L(pu(4), -5)]], lv=-15)
bb = lambda n, a: L(O(f'GOREBone_{n}'), -3, 1, 0, a=a, d=.25)
each('hit_b', [[bb('BonesBreaking_OS_02', 0), L(pu(3), -3), L(I('impactWood_light_001'), -4, 1.25)], [bb('BonesBreaking_OS_03', .3), L(pu(4), -3), L(I('impactWood_light_003'), -4, 1.2)], [bb('SkullCracking_OS_01', 0), L(pu(1), -3), L(I('impactWood_medium_002'), -5, 1.4)], [bb('SkullCracking_OS_02', .2), L(pu(5), -4), L(I('impactWood_light_004'), -4, 1.3)]], lv=-14)
each('hit_s', [[L(I('impactMining_000')), L(G('stones_02'), -5, .9), L(pu(1), -2, .8)], [L(I('impactMining_002')), L(G('stones_03'), -5, .85), L(pu(2), -2, .8)], [L(I('impactMining_003')), L(Q('stones_02'), -5, .9), L(pu(4), -2, .75)], [L(I('impactMining_004')), L(Q('stones_01'), -6, .9), L(pu(3), -2, .8)]], lv=-13.5, mx=.55)
each('hit_j', [[L(D('mud_18')), L(W('slime_04'), -4), L(pu(5), -8)], [L(W('slime_16'), 0, 1.05), L(W('slime_08'), -3), L(pu(2), -5)], [L(W('slime_16'), 0, .85), L(D('mud_20'), -3), L(pu(3), -8)], [L(D('mud_13')), L(W('slime_03'), -4, .9), L(pu(4), -8)]], lv=-15, mx=.45)
ax = lambda a: L(O('WEAPAxe_WoodCutAxe_OS_01'), 0, .95, 0, a=a, d=.34)
each('hit_w', [[L(P('chop'), 0, .9), L(I('impactPlank_medium_000'), -2, .85), L(M('wood_cracking_03'), -6)], [L(I('impactPlank_medium_002'), 0, .8), L(M('wood_breaking_02'), -6), L(pu(3), -4)], [L(P('chop'), 0, .8), L(I('impactPlank_medium_003'), -2, .9), L(B('wood_breaking_03'), -5)], [L(I('impactPlank_medium_004'), 0, .85), L(M('wood_cracking_04'), -5), L(pu(1), -4)]], lv=-14, mx=.5)
each('hit_g', [[L(I('impactGlass_heavy_000')), L(I('impactMining_001'), -5), L(pu(3), -6)], [L(I('impactGlass_heavy_002')), L(I('impactMining_003'), -5, 1.1), L(pu(4), -6)], [L(I('impactGlass_heavy_004')), L(I('impactMining_000'), -5, 1.1), L(pu(1), -6)]], lv=-16, mx=.6)
wh = lambda n: O(f'WHSH_WhooshMedium_OS_0{n}'); br = O('HMNBrth_FemaleBreathing_OS_01')
each('hit_e', [[L(C('creature_monster_03'), 0, .9, .01), L(O('CLOTHMvmt_ClothingMovement_OS_02'), 0, .9), L(pu(5), -7)], [L(wh(2), 0, .75, .01), L(O('CLOTHMvmt_ClothingMovement_OS_01'), 0, .9), L(pu(2), -7)], [L(wh(3), 0, .7, .01), L(O('CLOTHMvmt_ClothingMovement_OS_03'), 0, .85), L(pu(4), -7)]], lv=-16)
each('hit_c', [[L(O('FGHTImpt_PunchHardest_OS_01'), 0, .9), L(sc, -6, .85), L(B('hit_06'), -4, .7)], [L(O('FGHTImpt_PunchHardest_OS_01'), 0, .82), L(O('WEAPSwrd_Sword_OS_02'), -6, .9), L(B('hit_01'), -5, .8)]], lv=-12, mx=.6)
each('hit_a', [[L(B('wood_hit_03'), 0, 1.3), L(P('knifeSlice2'), -5, 1.25)], [L(I('impactWood_light_002'), 0, 1.1), L(P('knifeSlice'), -5, 1.3)], [L(B('wood_hit_01'), 0, 1.35), L(P('chop'), -4, 1.5)]], lv=-16, mx=.25)
fr = lambda n: G(f'spell_fire_0{n}')
each('hit_x', [[L(fr(2), 0, .9, d=.5), L(E('shot_01'), -4, .8)], [L(fr(1), 0, .85, d=.5), L(E('shot_03'), -4, .75)], [L(fr(6), 0, .9, d=.5), L(E('bang_08'), -6, .8)]], lv=-15, mx=.55)

# ---------- 휘두름 · 기술 ----------
ss = lambda n: O(f'SWSH_Swoosh_OS_0{n}')
each('swing', [[L(ss(1), 0, .85), L(wh(2), -3, .8)], [L(ss(3), 0, .88), L(wh(3), -3, .75)], [L(ss(4), 0, .82), L(wh(1), -3, .8)], [L(ss(6), 0, .9), L(wh(2), -3, .7)]], lv=-20)
each('slash', [[L(ss(2), 0, .75), L(P('drawKnife2'), -6), L(sc, -5, .95, .12), L(ph(1), -1, .85, .12)], [L(ss(5), 0, .72), L(P('drawKnife1'), -6), L(O('WEAPSwrd_Sword_OS_01'), -4, .9, .12), L(ph(4), -1, .85, .12)]], lv=-13)
snd('spin0', [L(ss(1), 0, .7), L(ss(4), 0, .74, .13), L(ss(2), 1, .66, .27), L(ss(6), 0, .7, .42), L(P('drawKnife3'), -9, 1, .05), L(ph(2), -3, .85, .3)], lv=-14)
each('cast', [[L(fr(7), 0, .85), L(fr(5), -3, .9, .03), L(ss(2), -5, .7)], [L(fr(7), 0, .78), L(fr(3), -3, 1, .03), L(ss(5), -5, .7)]], lv=-15, mx=1.1)
each('boom', [[L(E('cannon_02'), 0, .75), L(E('fw_05'), -3, .7), L(fr(5), -5, .7, .05), L(B('rock_falling_03'), -9, .8, .25)], [L(E('bang_10'), 0, .6), L(E('fw_03'), -2, .75), L(fr(3), -5, .75, .05), L(B('rock_falling_09'), -9, .7, .3)]], lv=-11.5, mx=1.6)
snd('meteor0', [L(ss(2), -6, .4, 0), L(fr(4), -5, .8, .02, d=.7), L(E('cannon_02'), 0, .62, .55), L(E('fw_03'), -2, .65, .55), L(B('falling_01'), -8, .7, .75), L(fr(5), -7, .7, .6)], lv=-11, mx=2.2)
each('bow', [[L(M('wood_squeak_01'), -10, .8), L(B('breaking_03'), 0, 1.35, .03, d=.16), L(ss(3), -3, 1.35, .04), L(P('clothBelt'), -10, 1.2)], [L(M('wood_squeak_02'), -10, .85), L(B('breaking_03'), 0, 1.25, .03, d=.16), L(ss(6), -3, 1.4, .04), L(P('clothBelt2'), -10, 1.2)]], lv=-17, mx=.4)
each('zap', [[L(fr(7), 0, 1.15), L(ss(4), -2, .95), L(fr(5), -5, 1.5, d=.6)], [L(fr(7), 0, 1.05), L(ss(6), -2, .9), L(fr(3), -5, 1.4, d=.7)]], lv=-16, mx=.6)
def rain(s): return [x for i in range(7) for x in (L(ss(1 + (i + s) % 6), -3, 1.3 + .07 * (i % 3), i * .055 + .012 * ((i * 5) % 3)), L((B('wood_hit_03'), I('impactWood_light_002'), B('wood_hit_01'))[(i + s) % 3], -1, 1.2 + .08 * (i % 4), i * .055 + .2 + .015 * ((i * 7) % 3)))]
snd('rain0', rain(0), lv=-14); snd('rain1', rain(2), lv=-14)
snd('breath0', [L(fr(5), 0, .6), L(fr(3), 0, .7, .1), L(C('weird_06'), -5, .55), L(ss(2), -4, .45)], lv=-13, mx=1.6)
snd('summon0', [L(O('CREAMnstr_CreatureCreepyReverb_OS_02'), 0, .9), L(O('DSGNImpt_ImpactCreepyReverb_OS_01'), -2, .9), L(ss(2), -6, .4)], lv=-15, mx=1.9)
each('splash', [[L(W('splash_04')), L(W('splash_11'), -3), L(B('hit_02'), -6)], [L(W('splash_13'), 0, .8), L(W('splash_01'), -3), L(B('hit_02'), -6)]], lv=-14, mx=1)
snd('warp0', [L(O('MAGSpel_MagicSpell_OS_01'), 0, 1.1, d=1.1), L(ss(5), -4, .6)], lv=-17, mx=1.1)
snd('portal0', [L(O('MAGSpel_MagicSpell_OS_02')), L(O('DSGNImpt_ImpactCreepyReverb_OS_01'), -8, 1.1)], lv=-16, mx=1.7)

# ---------- 하프·뿔피리·종: 실제 악기 ----------
ha = lambda ns, st, db=0, at=0: [L(HP(n), db, r, at + i * st) for i, (n, r) in enumerate(ns)]
snd('heal0', ha([('G5', 1), ('B5', 1), ('D6', 1), ('A6', .891)], .085) + [L(O('UIMisc_BelltreeUp_OS_01'), -10), L(br, -12, .9, 0, a=0, d=1, lo=900)], lv=-20, mx=1.9)
snd('lvl0', [L(O('MUSCStngr_LevelUpOrchestral_OS_01'))], lv=-15, mx=4)
snd('win0', [L(O('MUSCStngr_VictoryOrchestral_OS_02'))], lv=-15, mx=6)
snd('death0', [L(O('MUSCStngr_LossOrchestral_OS_02'))], lv=-16, mx=6)
snd('quest0', ha([('D4', 1), ('A4', 1), ('D6', .5), ('D6', .749), ('D6', 1)], .1) + [L(HN('D2_v2'), -7, 1, .1, d=1.6, fi=.05, fo=.5), L(HN('A2_v2'), -8, 1, .1, d=1.6, fi=.05, fo=.5)], lv=-18, mx=2.2)
gl = L(O('UIMisc_BelltreeUp_OS_01'), -7, 1, .08)
snd('gear0', [L(P('drawKnife1')), L(P('handleSmallLeather'), -5)], lv=-19); snd('gearb0', [L(P('drawKnife2')), L(O('METLImpt_HammerAnvil_OS_01'), -4, 1, .1)], lv=-19)
snd('gearc0', [L(O('WEAPSwrd_SwordScrape_OS_02'), 0, 1), gl], lv=-18, mx=1.4); snd('geard0', [L(O('WEAPSwrd_SwordScrape_OS_02'), 0, .9), gl] + ha([('D4', 1), ('A4', 1), ('D6', .5), ('D6', 1)], .09, -3, .1), lv=-17, mx=2.2)
an = O('METLImpt_HammerAnvil_OS_01')
snd('enchantOk0', [L(an, 0), L(an, 0, 1.03, .26), L(O('UIMisc_BelltreeUp_OS_01'), -5, 1, .42)] + ha([('C5', 1), ('E5', 1), ('G5', 1), ('C5', 2)], .08, -3, .45), lv=-16, mx=2.4)
snd('enchantNo0', [L(an, 0, .95), L(B('glass_falling_04'), -4, .8, .24), L(M('metal_falling_02'), -2, .8, .24), L(M('metal_slam_01'), -2, .8, .24), L(E('bang_03'), -5, .8, .24)], lv=-15, mx=1.5)

# ---------- 물건 · 창 ----------
each('coin', [[L(P('handleCoins'))], [L(P('handleCoins2'))], [L(G('item_coins_02'))]], lv=-20, mx=.6)
each('pick', [[L(P('handleSmallLeather'))], [L(P('handleSmallLeather2'))], [L(P('cloth1'))]], lv=-22)
snd('equip0', [L(P('clothBelt')), L(P('metalLatch'), -4, 1, .12)], lv=-20)
snd('potion0', [L(T('magic-potion-cork-pop')), L(W('bubble_01'), -2, 1, .16), L(W('bubble_03'), -6, 1, .3), L(C('eat_03'), -8, .9, .5)], lv=-19, mx=.9)
snd('potion1', [L(T('champagne-cork-pop'), -2, 1.2, d=.2), L(W('bubble_01'), -1, 1.1, .15), L(W('bubble_02'), -4, 1.2, .38)], lv=-19, mx=.9)
snd('open0', [L(O('OBJBag_KnapsackLeatherOpen_OS_01'))], lv=-22, mx=.6); snd('close0', [L(O('OBJBag_KnapsackLeatherClose_OS_01'))], lv=-22, mx=.6)
each('talk', [[L(P('bookFlip1'))], [L(P('bookFlip2'))]], lv=-23, mx=.5)
each('ui', [[L(I('impactWood_light_000'), 0, 1.3), L(P('metalClick'), -8)], [L(I('impactWood_light_002'), 0, 1.35), L(P('metalClick'), -8, 1.05)]], lv=-25, mx=.12)

# ---------- 발소리 ----------
for g, n in (('g', 'Grass'), ('s', 'Concrete'), ('w', 'Snow'), ('d', 'Dirt')):
    each(f'step_{g}', [[L(O(f'FEETHmn_Shoe{n}Run_OS_0{i}')), L(O(f'CLOTHMvmt_MovementWithGear_OS_0{1 + i % 4}'), -15)] for i in range(1, 6)], lv=-24, mx=.3)
each('step_p', [[L(Q(f'footstep_wet_0{i}')), L(W(f'splash_0{s}'), -5)] for i, s in ((1, 3), (2, 9), (3, 3))], lv=-24, mx=.35)

# ---------- 주인공 목소리(맞을 때·쓰러질 때) ----------
for c, n in (('m', '01'), ('l', '02')):
    each(f'ouch_{c}', [[L(O(f'VOXMale_Male{n}Hurt_OS_0{i}'))] for i in (1, 2, 3)], lv=-17, mx=.6)
    snd(f'fall_{c}0', [L(O(f'VOXMale_Male{n}Death_OS_01'))], lv=-15, mx=1.2); snd(f'eff_{c}0', [L(O(f'VOXEfrt_Male{n}Effort_OS_01'))], lv=-18)
each('hurt', [[L(pu(1)), L(P('cloth1'), -10)], [L(pu(2)), L(P('clothBelt'), -9)], [L(pu(4)), L(O('CLOTHMvmt_MovementWithGear_OS_02'), -9)]], lv=-16.5)

# ---------- 쓰러지는 몸 ----------
bd = lambda i, r=.8: L(I(f'impactSoft_heavy_00{i}'), 0, r)
snd('die_f0', [bd(0), L(O('CLOTHMvmt_ClothingMovement_OS_04'), -8)], lv=-15); snd('die_f1', [bd(2, .75), L(O('GORESqsh_BloodSquishSlimy_OS_01'), -8, 1, 0, d=.5)], lv=-15)
snd('die_m0', [bd(1), L(M('metal_falling_01'), -1), L(I('impactPlate_heavy_000'), -2, .85), L(I('impactPlate_medium_002'), -5, .9, .17)], lv=-15, mx=.9); snd('die_m1', [bd(3), L(M('metal_falling_02'), -2, .9), L(I('impactPlate_heavy_004'), -2, .8), L(I('impactPlate_medium_001'), -5, .85, .2)], lv=-15, mx=.9)
snd('die_b0', [L(O('GOREBone_BonesBreaking_OS_02')), L(Y('karoryfer/percussion/bones_down'), 0, 1, .1), L(I('impactWood_light_001'), -6, 1.3, .25), L(I('impactWood_light_004'), -8, 1.4, .38)], lv=-15, mx=1); snd('die_b1', [L(O('GOREBone_BonesBreaking_OS_03')), L(Y('karoryfer/percussion/cow_teeth_drop'), 0, .9, .15), L(I('impactWood_light_003'), -6, 1.25, .3)], lv=-15, mx=1)
snd('die_s0', [bd(1, .6), L(B('rock_falling_01'), -1, .7), L(B('rock_falling_03'), -2, .75, .15), L(G('stones_01'), -4, .8, .35), L(I('impactMining_001'), -2, .7)], lv=-13, mx=1.4); snd('die_s1', [bd(4, .6), L(B('falling_01'), -1, .7), L(B('rock_breaking_02'), -3, .75, .1), L(G('stones_03'), -4, .7, .4)], lv=-13, mx=1.4)
snd('die_j0', [L(W('splash_08'), 0, .85), L(O('GORESqsh_BloodSquishSlimy_OS_03'), -2, 1, 0, d=.7), L(D('mud_18'), -1, .8)], lv=-15); snd('die_j1', [L(W('splash_04'), 0, .9), L(O('GORESqsh_BloodSquishSlimy_OS_01'), -2, 1, 0, d=.7), L(D('mud_08'), -1, .8)], lv=-15)
snd('die_w0', [bd(2, .7), L(M('wood_breaking_01'), 0, .75), L(M('wood_falling_01'), -3, .8, .25), L(M('wood_cracking_03'), -4, .8)], lv=-14, mx=1.3); snd('die_w1', [L(O('WOODImpt_LargeWoodDrop_OS_01'), 0, .9, .25), L(Q('wood_02'), -1, .8), L(M('wood_falling_05'), -3, .8, .3)], lv=-14, mx=1.3)
snd('die_g0', [L(B('glass_falling_04'), 0, .85), L(I('impactGlass_heavy_001'), 0, .9), L(B('glass_breaking_04'), -5, .9, .2), L(I('impactMining_002'), -6)], lv=-17, mx=1.1); snd('die_g1', [L(O('GLASBrk_GlassBottleBreak_OS_01'), 0, .9), L(I('impactGlass_heavy_003'), 0, .85), L(B('glass_falling_02'), -5, .9, .15)], lv=-17, mx=1.1)
snd('die_e0', [L(O('CLOTHMvmt_ClothingMovement_OS_02'), 0, .7), L(ss(5), -2, .5), L(ss(2), -4, .42, .05)], lv=-18)

# ---------- 몬스터 목소리: v_갈래 = 덤빌 때 ----------
PPL = ('knight', 'chant', 'wail', 'whisper')
def fam(k, atk, lv=-14, mx=0):   # 225 덤빌 때는 짧고 날카롭게: 1.12배 빠르게, .6초 안쪽(용 .9). 사람은 말소리라 그대로
    if k not in PPL: atk = [[(f, db, r * 1.12, at, {**o, 'lo': o.get('lo') or 160}) for f, db, r, at, o in x] for x in atk]; mx = min(mx or .6, .9 if k == 'dragon' else .6)
    each(f'v_{k}', atk, lv=lv, mx=mx)
tr = lambda n: O(f'CREAHmn_Troll{n}'); og = lambda n: O(f'CREAHmn_Ogre{n}'); gi = lambda n: O(f'CREAHmn_Giant{n}')
gm = lambda i: O(f'CLOTHMvmt_MovementWithGear_OS_0{i}')
wp = O('VOXWhsp_WhispersCreepyReverb_OS_01'); ev = lambda i: O(f'VOXLaff_EvilLaugh_OS_0{i}')
# 224: 몸에 맞는 목소리. 짐승·돌·나무·유령에는 사람 녹음(VOX*, CREAHmn_*, human_*)을 쓰지 않고, 사람인 몬스터(기사 knight · 사제 chant · 여왕 wail · 왕 whisper)만 기합·주문·웃음. 아파하는 소리(Hurt·Death·Groan)는 어디에도 안 씀
AN = lambda n: f'{_L}MissLavs Sounds/angerdog{n}.ogg'; HR = O('ANMLHors_HorseNeigh_OS_01'); PG = lambda i: O(f'ANMLFarm_PigSqueal_OS_0{i}'); DG = lambda i: O(f'ANMLDog_DogBark_OS_0{i}')
CH = O('MUSCChim_WindChimes_LOOP_01'); W6 = C('weird_06'); W4 = C('weird_04'); CR = lambda i: C(f'creature_roar_0{i}'); ef = lambda n: O(f'VOXEfrt_{n}Effort_OS_01')
fam('growl', [[L(DG(1), 0, .72), L(AN(6), -3, .9, d=.6, fo=.2)], [L(DG(2), 0, .68), L(AN(2), -4, .85, d=.6, fo=.2)], [L(AN(5), 0, .85, d=.75, fo=.25)]])
fam('fox', [[L(DG(1), 0, 1.5), L(DG(1), -2, 1.65, .16)], [L(DG(2), 0, 1.45), L(DG(1), -3, 1.6, .15)], [L(AN(2), 0, 1.35, d=.35, fo=.12), L(DG(2), -2, 1.5, .2)]], lv=-16)
fam('ghoul', [[L(AN(1), 0, .64, d=.7, fo=.25), L(D('mud_18'), -8, .8)], [L(W4, 0, .85, fo=.25), L(AN(5), -4, .6, d=.6, fo=.2)], [L(C('monster_07'), 0, .8, fo=.25), L(D('mud_08'), -7, .75)]], mx=1.1)
fam('screech', [[L(C('alien_03'), 0, 1), L(C('misc_14'), -3, .9)], [L(C('alien_02'), 0, 1), L(C('spit_02'), -2, .8)], [L(C('misc_17'), 0, 1), L(C('alien_03'), -4, 1.15, .06)]], lv=-15.5, mx=.9)
fam('grunt', [[L(C('misc_22'), 0, 1), L(PG(1), -5, 1.2, d=.4, fo=.15)], [L(PG(1), 0, 1.05, d=.45, fo=.15), L(gm(1), -10)], [L(C('misc_22'), 0, .85), L(C('eat_04'), -5, .95)], [L(PG(2), 0, 1.15, d=.45, fo=.15), L(gm(3), -10)]], lv=-15, mx=.7)
fam('squeak', [[L(C('attack_03'), 0, 1.55), L(C('misc_17'), -7, 1.55, .04)], [L(C('spit_02'), 0, 1.3), L(C('misc_17'), -4, 1.5)], [L(W('slime_06'), 0, 1.3), L(C('misc_17'), -3, 1.45, .06)]], lv=-18)
fam('rattle', [[L(Y('karoryfer/percussion/bones_up'), 0, 1), L(sc, -9, .9, .1)], [L(Y('karoryfer/percussion/antlers_large_clash'), 0, 1.05)], [L(O('GOREBone_SkullCracking_OS_02'), -2, .9), L(Y('karoryfer/percussion/cow_teeth_drop'), 0, 1.1, .05)]], lv=-16, mx=.9)
fam('moan', [[L(ss(5), 0, .42), L(HR, -4, .4, a=.15, d=.45, fi=.12, fo=.4, hi=1400)], [L(ss(2), 0, .4), L(C('creature_monster_03'), -1, .55, .05)], [L(W6, -1, .62, fi=.12, fo=.35, hi=800), L(ss(4), -1, .4)]], lv=-16.5, mx=1.3)
fam('knight', [[L(ef('Male01'), 0, .84), L(gm(2), -5), L(O('WEAPSwrd_SwordScrape_OS_02'), -10, .9)], [L(ef('Male02'), 0, .8), L(gm(3), -5)], [L(gm(4), 0), L(O('WEAPSwrd_SwordScrape_OS_02'), -3, .85), L(ss(2), -4, .8, .08)], [L(P('drawKnife1'), 0, .75), L(gm(1), -1), L(ss(5), -4, .75, .06)]], mx=.9)
fam('whisper', [[L(ev(1), 0, .8, d=1.1, fo=.3), L(wp, -7, .8, a=.3, d=1.1)], [L(ev(3), 0, .78, d=1.1, fo=.3), L(wp, -7, .78, a=1.6, d=1.1)], [L(wp, 0, .74, a=2.6, d=1.1, fo=.3), L(ss(5), -4, .45)]], lv=-15)
fam('dragon', [[L(W6, 0, .68, fo=.3), L(A('Growl 2'), -5, 1, d=1.4, fo=.3)], [L(CR(2), 0, .72), L(W6, -4, .75, .08, fo=.3)], [L(A('Growl 2'), 0, 1.05, d=.9, fo=.2), L(AN(2), -8, .75, .05, d=.6)]], lv=-12.5, mx=1.8)
hs = Q('air_01')
fam('hiss', [[L(hs, 0, 1, a=.02, d=.45, fo=.2), L(W('slime_09'), -5, 1)], [L(hs, 0, .85, a=.1, d=.4, fo=.2), L(C('bug_12'), -4, .9)], [L(C('monster_14'), -2, .8), L(hs, -2, 1.1, a=0, d=.4, fo=.2)]], lv=-17)
fam('bug', [[L(C('bug_12'), 0, .85), L(P('knifeSlice'), -5, .9, .08)], [L(C('bug_02'), 0, .85), L(C('bug_13'), -2, .8, .06)], [L(C('bug_07'), 0, .75), L(C('monster_14'), -4, 1.1), L(P('knifeSlice2'), -6, .95, .1)]], lv=-16.5, mx=.8)
fam('stone', [[L(B('rock_breaking_02'), 0, .75), L(A('Growl 2'), -2, .75, d=.9, fo=.35, hi=1500)], [L(G('stones_02'), 0, .7), L(I('impactMining_002'), -3, .7), L(CR(1), -3, .65, fo=.3, hi=1500)], [L(Q('stones_01'), 0, .75), L(B('rock_falling_02'), -2, .75), L(W4, -4, .65, fo=.3, hi=1500)]], lv=-13, mx=1.3)
bub = W('loop_bubbles_1')
fam('gurgle', [[L(bub, 0, .95, a=.4, d=.8, fo=.25), L(gm(2), -5), L(CR(1), -6, .7, hi=700)], [L(W('slime_16'), 0, .8), L(bub, -2, 1.1, a=1.6, d=.7, fo=.2), L(gm(3), -7)], [L(C('burble_02'), 0, .8), L(gm(4), -5), L(W('splash_11'), -7, 1)]], lv=-15, mx=1.1)
fam('chant', [[L(wp, 0, .95, a=.5, d=.9, fo=.25), L(fr(5), -7, 1, .1, d=.5, fo=.2)], [L(wp, 0, .92, a=2, d=.9, fo=.25), L(ss(4), -5, .6, .1)], [L(wp, 0, .9, a=3.2, d=.8, fo=.25), L(CH, -14, 1, .1, a=1, d=.7, fo=.4)]], lv=-16)
fam('wail', [[L(ef('Female02'), 0, .92), L(ss(4), -6, .6)], [L(ef('Female01'), 0, .86), L(ss(2), -6, .55)], [L(O('VOXLaff_Female02Laugh_OS_02'), 0, .88, d=1.3, fo=.3)]], lv=-15.5)
cr = lambda i: P(f'creak{i}')
fam('wood', [[L(cr(1), 0, .75), L(M('wood_cracking_03'), -2, .8), L(ss(5), -5, .5)], [L(cr(2), 0, .75), L(Q('wood_02'), -2, .8), L(W4, -8, .6, hi=900)], [L(cr(3), 0, .75), L(M('wood_cracking_04'), -2, .8), L(M('wood_squeak_01'), -5, .6)]], mx=1.3)
fam('bird', [[L(C('misc_14'), 0, .85), L(C('alien_03'), -4, 1.1)], [L(C('alien_02'), 0, 1.05), L(O('CLOTHFlp_FlagFlapping_LOOP_01'), -9, 1.3, a=1, d=.4)], [L(C('attack_03'), 0, .75), L(C('misc_14'), -2, 1.05, .08)]], lv=-17)
fam('bat', [[L(C('attack_03'), 0, 1.2), L(P('cloth2'), -6, 1.3)], [L(C('alien_07'), 0, 1.2), L(P('cloth3'), -6, 1.3)], [L(C('bug_10'), 0, 1.35), L(C('misc_17'), -4, 1.7, .05)]], lv=-18.5)
gs = lambda n: Q(f'glass_0{n}')
fam('spirit', [[L(C('attack_03'), -3, .8, fo=.15), L(ss(4), 0, .8), L(gs(4), -8, 1.1, .05)], [L(CH, 0, 1.2, a=2, d=.6, fi=.02, fo=.35), L(ss(3), -1, .75)], [L(C('alien_07'), -4, 1, fo=.15), L(ss(6), 0, .75), L(gs(1), -9, 1.1, .05)]], lv=-18)
fam('slime', [[L(W('slime_03'), 0, .85), L(C('burble_01'), -2, .8)], [L(D('mud_12'), 0, .8), L(W('slime_08'), -2, .85)], [L(C('slime_08'), 0, .85), L(D('mud_17'), -2, .85)]], lv=-17)
fam('neigh', [[L(HR, 0, 1.05, a=.1, d=.8, fo=.3), L(gm(2), -9)], [L(O('ANMLHors_HorseNeigh_OS_01'), 0, .95, a=.35, d=.7, fi=.03, fo=.3), L(ss(2), -5, .75)]], lv=-15)

# ---------- 몬스터 쓰러짐(223): x_갈래. 사람 목소리(VOX*, CREAHmn_*, human_*)는 쓰지 않음. 짐승 울음과 몸이 부서지는 소리로만 ----------
IM = lambda i: O(f'DSGNImpt_ImpactCreepyReverb_OS_0{i}'); SC = lambda i: O(f'METLFric_ScratchCreepy_OS_0{i}')
def die(k, lst, lv=-14, mx=0): each(f'x_{k}', lst, lv=lv, mx=mx)
# 225 쓰러질 때는 덤빌 때와 다른 울음을 V 로: 높이가 처지고 어두워지며 꺼짐. 몸이 땅에 닿는 소리(die_*)는 게임에서 .75초 뒤에 남
def V(f, db=0, r=1, at=0, gl=.5, **k): return L(f, db, r, at, **{'fo': .2, 'gl': gl, **k})
DA = O('ANMLDog_DogAttention_OS_01'); SH = lambda i: O(f'ANMLFarm_Sheep_OS_0{i}')
die('growl', [[V(DA, 0, .95, a=0, d=.7, gl=.45)], [V(DA, 0, .8, a=.3, d=.8, gl=.5), V(AN(2), -9, .7, .3, d=.7)]])
die('fox', [[V(DA, 0, 1.35, a=0, d=.8, gl=.5), V(DA, -5, 1.1, .5, a=0, d=.7, gl=.5)]], lv=-16, mx=1.5)
die('ghoul', [[V(C('monster_07'), 0, .8, gl=.4), V(SH(1), -6, .5, .1, d=.7, hi=1500), L(D('mud_18'), -8, .7, .5)], [V(C('monster_07'), 0, .66, gl=.45), V(AN(2), -7, .6, .2, d=.7, gl=.5), L(D('mud_08'), -6, .7, .5)]], mx=1.9)
die('screech', [[V(C('misc_17'), 0, .8, gl=.4), V(C('misc_17'), -3, .6, .25, gl=.4), V(C('alien_02'), -8, .7, .1, gl=.4)], [V(PG(2), 0, 1.3, gl=.4), V(PG(2), -4, 1, .3, gl=.4)]], lv=-15.5, mx=1.4)
die('grunt', [[V(PG(2), 0, 1.15, gl=.45), V(PG(2), -3, .85, .3, gl=.4)], [V(SH(2), 0, 1.1, d=.9, gl=.5), V(SH(1), -4, .85, .35, d=.8, gl=.45)]], lv=-15, mx=1.5)
die('squeak', [[V(PG(2), 0, 1.8, gl=.5), V(PG(2), -4, 1.5, .2, gl=.4)]], lv=-18, mx=1)
die('rattle', [[L(Y('karoryfer/percussion/bones_down'), 0, .92), L(O('GOREBone_SkullCracking_OS_01'), -3, .8, .1), L(Y('karoryfer/percussion/cow_teeth_drop'), -2, .9, .4), L(Y('karoryfer/percussion/cow_teeth_drop'), -6, 1.1, .8)]], lv=-16)
die('moan', [[V(HR, 0, .55, a=.1, d=.9, fi=.08, gl=.4, hi=2200), L(ss(5), -7, .3, .5)], [V(SH(2), 0, .5, d=.9, fi=.1, gl=.45, hi=2000), L(ss(2), -7, .28, .5)]], lv=-16.5, mx=2.2)
die('knight', [[L(SC(1), 0, .7, d=.9, fo=.4), L(O('METLImpt_MetalObjDrop_OS_02'), -1, .8, .45), L(O('METLImpt_MetalObjDrop_OS_01'), -4, .9, .75)], [L(SC(2), 0, .7, d=.9, fo=.4), L(M('metal_falling_02'), -1, .8, .4), L(O('METLImpt_MetalObjDrop_OS_03'), -4, .9, .8)]], lv=-15, mx=1.8)
die('whisper', [[L(IM(2), 0, .8), V(W6, -2, .6, .1, gl=.4), L(Y('karoryfer/percussion/bones_down'), 0, .8, .6), L(Y('karoryfer/percussion/cow_teeth_drop'), -3, .75, 1.1)]], mx=2.8)
die('dragon', [[V(W6, 0, .75, gl=.35), V(CR(2), -2, .7, .1, gl=.35), V(A('Growl 2'), -4, .75, .5, d=2.2, gl=.5)]], lv=-12.5, mx=3.8)
die('hiss', [[V(hs, 0, .75, a=0, d=.8, gl=.35), L(O('GORESqsh_BloodSquishSlimy_OS_02'), -1, .8, .3, d=.8)]], lv=-17, mx=1.4)
die('bug', [[L(C('slime_01'), 0, .75), L(C('creature_slime_01'), 0, .75, .12), V(C('monster_14'), -2, .8, .15, gl=.35)], [L(O('GOREBone_BonesBreaking_OS_03'), 0, .95, d=.7, fo=.2), L(C('creature_slime_01'), -1, .7, .25), V(C('misc_17'), -5, .7, .1, gl=.4)]], lv=-16, mx=1.3)
die('stone', [[L(B('rock_breaking_02'), -2, .6), L(B('rock_falling_01'), 0, .65, .2), L(B('rock_falling_03'), -1, .6, .7), L(G('stones_01'), -4, .7, 1)], [L(B('rock_falling_03'), 0, .7), L(B('rock_falling_01'), -1, .55, .4), L(G('stones_03'), -3, .65, .9)]], lv=-13, mx=2.4)
die('gurgle', [[V(bub, 0, .9, a=2.2, d=1.3, gl=.4), L(O('METLImpt_MetalObjDrop_OS_03'), -3, .65, .4), L(W('splash_11'), -2, .7, .75)]], lv=-15, mx=1.9)
die('chant', [[V(CH, 0, 1, a=1, d=1.2, fi=.01, gl=.4), L(I('impactPlank_medium_003'), 0, .8, .45), L(M('wood_falling_01'), -3, 1, .6), L(O('CLOTHMvmt_ClothingMovement_OS_03'), -5, .7, .5)], [V(CH, 0, .95, a=3, d=1.2, fi=.01, gl=.4), L(I('impactPlank_medium_001'), 0, .75, .5), L(M('wood_falling_05'), -3, 1, .65), L(O('CLOTHMvmt_ClothingMovement_OS_01'), -5, .7, .55)]], lv=-16, mx=1.7)
die('wail', [[V(HR, 0, .7, d=1.1, gl=.4), V(CH, -5, .8, .1, a=1, d=1.4, gl=.4), L(B('glass_falling_03'), -3, .7, .8), L(IM(1), -4, .8, .1)]], lv=-15, mx=2.6)
die('wood', [[L(M('wood_breaking_01'), 0, .7), V(cr(3), -1, .7, .15, gl=.5), L(O('WOODImpt_LargeWoodDrop_OS_01'), 0, .75, .75), L(M('wood_falling_01'), -4, .7, .9)]], mx=2.4)
die('bird', [[V(O('BIRDFowl_Chicken_OS_01'), 0, 1, a=0, d=.7, gl=.45), L(O('CLOTHFlp_FlagFlapping_LOOP_01'), -6, 1.1, .2, a=1, d=.8, fo=.4)]], lv=-17, mx=1.4)
die('bat', [[V(C('misc_17'), 0, 1.6, gl=.35), L(P('cloth4'), -4, .8, .3), L(P('cloth2'), -6, .9, .6)]], lv=-18.5, mx=1.1)
die('spirit', [[V(CH, 0, 1.3, a=1, d=1.1, fi=.01, gl=.4), L(B('glass_falling_03'), -1, .85, .35), L(ss(5), -8, .4, .3)]], lv=-18, mx=1.7)
die('slime', [[L(O('GORESqsh_BloodSquishSlimy_OS_03'), 0, .75, 0, d=.9), V(C('burble_02'), -3, .8, .2, gl=.4), L(W('splash_08'), -5, .7, .45)]], lv=-17, mx=1.4)
die('neigh', [[V(HR, 0, 1.0, d=1.2, gl=.4), L(O('METLImpt_MetalObjDrop_OS_01'), -5, .75, .9)]], lv=-15, mx=2.2)

each('roar', [[L(C('weird_04'), -1, .6), L(C('creature_roar_02'), 0, .55, .05), L(A('Growl 1'), -3, .8, d=2)], [L(A('Growl 2'), 0, .78, d=2, fo=.6), L(C('weird_06'), 0, .5), L(E('bang_03'), -8, .5)]], lv=-11.5, mx=2.6)

each('roarh', [[L(ev(2), 0, .74, fo=.4), L(O('DSGNImpt_ImpactCreepyReverb_OS_01'), -4, .8), L(wp, -9, .7, a=1, d=2)], [L(ev(1), 0, .7, fo=.4), L(O('DSGNImpt_ImpactCreepyReverb_OS_02'), -5, .8)]], lv=-13, mx=2.6)

def one(a):
    n, (ls, lv, mx, tl) = a; s = fin(mix([lay(f, db, r, at, **k) for f, db, r, at, k in ls]), lv, mx, tl); save(s, f'{OUT}/{n}.mp3'); return n, len(s) / 44100
# ---------- 보스 기운(3D v139): b_ 등장·쓰러짐에서 터지는 큰 소리, bh_ 공격이 터지는 짧은 소리 ----------
OW = lambda n: O(n); RE = lambda n: f'{LIB}/free-sfx-library/sounds/redeclipse-ambience/{n}.ogg'; GO = lambda n: f'{_L}100-CC0-SFX/gong_0{n}.ogg'
gb = lambda n, r=1, db=0, at=0: L(B(f'glass_breaking_0{n}'), db, r, at); rf = lambda n, r=1, db=0, at=0: L(B(f'rock_falling_0{n}'), db, r, at)
AURA = dict(
  fire=[L(E('cannon_02'), 0, .6), L(fr(5), -2, .6, .03), L(fr(4), -4, .55, .1), L(E('fw_05'), -4, .6), rf(3, .7, -10, .5)],
  ice=[gb(1, .62), gb(3, .8, -3, .06), L(I('impactGlass_heavy_002'), -1, .55), L(O('GLASBrk_WindowPaneSmallBreak_OS_01'), -4, .8, .12), rf(9, .9, -10, .3), L(O('MUSCChim_WindChimes_LOOP_01'), -16, 1.3, .35, a=1, d=1.8, lo=1500, fo=1)],
  holy=[L(GO(1), 0, .7, fo=1.2), L(PC('BellTree_Stroke1_v1_Sum'), -7, .9, .02, d=2.4, fo=1), L(HP('C3'), -6, 1), L(HP('G3'), -7, 1, .06), L(E('cannon_02'), -8, .7)],
  void=[L(PC('bassdrum_rub1_v1'), -7, .7, d=1.7, fo=.8), L(C('weird_06'), 0, .5), L(GO(2), -5, .42, d=1.3, fo=.9), L(RE('eerie_wind'), -5, .85, a=2, d=2, fi=.3, fo=1), L(E('cannon_02'), -8, .6)],
  star=[L(PC('BellTree_Stroke3_v1_Sum'), -2, 1.05, d=2.2, fo=1), L(E('fw_04'), -1, .85), gb(4, 1.25, -7, .04), L(E('cannon_02'), -5, .8), L(HP('G5'), -8, 1, .1)],
  water=[L(W('splash_04'), 0, .6), L(W('splash_13'), -2, .55, .08), L(W('splash_11'), -3, .7, .22), L(O('WATRFall_Waterfall_LOOP_01'), -9, .8, .05, a=1, d=1.8, fi=.1, fo=1.2), L(E('cannon_02'), -9, .6)],
  root=[L(M('wood_cracking_01'), 0, .55), L(M('wood_breaking_02'), -1, .55, .05), L(M('wood_cracking_04'), -3, .6, .25), L(O('WOODFric_CreaksCreepyReverb_OS_01'), -7, .6, .1, d=1.4, fo=.8), rf(3, .7, -5, .1), L(O('WOODImpt_LargeWoodDrop_OS_01'), -4, .6)],
  wind=[L(wh(1), 0, .45), L(wh(3), -1, .5, .18), L(wh(2), -2, .42, .4), L(RE('eerie_wind'), -5, 1.15, 0, a=2, d=2.4, fi=.15, fo=1.3), L(E('cannon_02'), -12, .6)],
  storm=[L(E('bang_10'), 0, .9), L(Q('thunder_01'), 0, .9, .02), L(E('fw_03'), -4, 1.2), L(E('cannon_02'), -4, .5, .12)],
  rock=[rf(3, .6), rf(9, .55, -1, .15), L(I('impactMining_000'), -2, .5), L(E('cannon_02'), -3, .5), L(B('falling_01'), -5, .55, .3), L(G('stones_02'), -7, .7, .55)])
for k, l in AURA.items(): snd(f'b_{k}0', l, lv=-11.5, mx=2.6)
for k, l in AURA.items(): snd(f'bh_{k}0', [(f, db, r * 1.25, at * .5, o) for f, db, r, at, o in l[:4]], lv=-13.5, mx=.95)
snd('bgather0', [L(PC('bassdrum_rub2_v1'), 0, .9, d=1, fi=.5, fo=.12), L(wh(1), -4, .5, .1, fi=.3), L(RE('eerie_wind'), -8, .9, 0, a=4, d=.9, fi=.6, fo=.1)], lv=-15, mx=1.05)
snd('bfall0', [L(B('falling_01'), 0, .5), L(E('cannon_02'), -3, .45), L(O('WOODImpt_LargeWoodDrop_OS_01'), -4, .5), rf(9, .6, -7, .12)], lv=-12, mx=1.8)

# ---------- 지하던전(3D v141): 가시·금 가는 바닥·무너짐·돌문·횃대·상자 ----------
snd('spikeup0', [L(P('drawKnife3'), 0, .75), L(I('impactPlate_heavy_001'), -5, 1.1, .02), L(I('impactMining_003'), -8, .9)], lv=-17, mx=.6)
snd('spike0', [L(P('knifeSlice2'), 0, .85), L(O('WEAPSwrd_SwordClash_OS_01'), -5, .9), L(ph(3), -1, .9, .01)], lv=-13, mx=.6)
snd('crack0', [L(B('rock_breaking_02'), 0, .9), L(B('rock_falling_05'), -6, 1.1, .1)], lv=-15, mx=.7)
snd('crumble0', [L(B('rock_breaking_01'), 0, .7), L(B('rock_falling_03'), -1, .7, .08), L(B('rock_falling_09'), -4, .6, .3), L(E('cannon_02'), -10, .5)], lv=-12.5, mx=1.7)
snd('plunge0', [L(wh(1), -2, .5), L(B('rock_falling_07'), -5, .8, .1), L(B('rock_falling_01'), 0, .6, .75), L(ph(2), -2, .7, .75)], lv=-13, mx=1.7)
snd('gate0', [L(O('MECHLock_DoorUnlockKey_OS_02'), -2, .8), L(O('DOORMetl_HatchOpen_OS_01'), -3, .55, .35), L(B('rock_falling_03'), -5, .5, .5), L(B('rock_falling_09'), -5, .45, .9), L(E('cannon_02'), -9, .45, 1.6)], lv=-13, mx=2.6)
snd('kindle0', [L(fr(5), 0, .7), L(fr(3), -4, .6, .06), L(ss(2), -7, .6)], lv=-14.5, mx=1.4)
snd('chest0', [L(P('metalLatch'), 0, .8), L(P('creak2'), -2, .85, .15), L(P('handleCoins2'), -2, .9, .65), L(P('handleCoins'), -5, .8, .9)], lv=-14, mx=1.6)
# 4·5층(3D v142): 부푼 버섯이 부풀고 터짐, 고드름이 금 가고 떨어짐, 간수왕의 사슬
snd('puffin0', [L(O('GORESqsh_BloodSquishSlimy_OS_02'), 0, .6), L(O('WOODFric_CreaksCreepy_OS_02'), -8, .8, .05, d=.8, fo=.2)], lv=-17, mx=.85)
snd('puff0', [L(O('GORESqsh_BloodSquishSlimy_OS_01'), 0, .7), L(W('splash_04'), -5, .5, .02), L(ss(2), -4, .55, .08), L(wh(1), -6, .5, .05), L(E('cannon_02'), -9, .7)], lv=-13, mx=1.5)
snd('iciclein0', [L(I('impactGlass_heavy_002'), -4, .8), L(B('rock_breaking_02'), 0, 1.3, .05), gb(4, 1.3, -9, .25)], lv=-16, mx=.8)
snd('icicle0', [gb(1, .75), L(O('GLASBrk_WindowPaneSmallBreak_OS_01'), -2, .75, .03), L(I('impactGlass_heavy_002'), -2, .5), L(ph(2), -3, .7)], lv=-13, mx=1.2)
snd('chainwhip0', [L(O('CHAINMvmt_ChainsCreepy_OS_01'), 0, 1.15, d=1.3, fo=.4), L(wh(1), -3, .6, .1), L(I('impactPlate_heavy_001'), -3, .6, .55), L(O('CHAINMvmt_ChainsCreepy_OS_02'), -3, .9, .5, d=1, fo=.5)], lv=-13, mx=1.7)
# 6·7층(3D v143): 용암 틈이 끓다 솟음, 왕의 문장이 울리고 칼이 솟음
snd('gushin0', [L(O('WATRBubl_WaterBubbles_LOOP_01'), 0, .5, a=1, d=.95, fi=.1, fo=.1), L(B('rock_breaking_02'), -5, .7, .1), L(ss(2), -9, .6, .3)], lv=-16, mx=1)
snd('gush0', [L(E('cannon_02'), -1, .6), L(fr(5), 0, .6, .02), L(fr(4), -3, .5, .1), L(W('splash_11'), -6, .5, .05), rf(3, .8, -8, .5)], lv=-12.5, mx=2)
snd('bladesin0', [L(GO(1), 0, .55, d=.9, fi=.05, fo=.3), L(P('drawKnife3'), -5, .55, .25)], lv=-16, mx=1)
snd('blades0', [L(P('drawKnife3'), 0, .8), L(P('knifeSlice2'), -1, .7, .02), L(O('WEAPSwrd_SwordClash_OS_01'), -4, .75, .03), L(I('impactMining_003'), -4, .7)], lv=-13, mx=1.1)
# 영혼석(178): 자람(유리 울림이 겹쳐 오름)·흩어짐·깃듦
snd('soulup0', [L(PC('BellTree_Stroke1_v1_Sum'), 0, 1, d=1.7, fo=.7), L(gs(1), -8, .8), rf(3, 1.3, -10, .05)], lv=-15, mx=1.9)
snd('soulfail0', [gb(4, 1.05, 0), L(ph(2), -5, .7), L(ss(2), -8, .6, .1)], lv=-15, mx=1.4)
snd('soulset0', [L(P('drawKnife3'), -5, .9), L(PC('BellTree_Stroke3_v1_Sum'), -4, 1.3, .1, d=.9, fo=.5)], lv=-16.5, mx=1.2)
# 직업별 새 스킬 16개(187): 이름은 sk_스킬. 때는 state.ts 가 부르는 순간이 0 (칼질은 닿는 순간, 나머지는 시전)
TM = lambda n, v=3: PC(f'Timpani/Timpani{n}_Hit_v{v}_rr1_Sum'); TR = lambda n: PC(f'Timpani/Rolls/Timpani{n}_Roll_v5_rr1_Sum'); BT = lambda n: PC(f'BellTree_Stroke{n}_v1_Sum'); lf = lambda n: O(f'VEGELeaf_MovementThroughBushes_OS_0{n}')
snd('sk_bash0', [L(I('impactPlate_heavy_001'), 0, .62), L(M('metal_sheet_03'), -5, .7), L(O('METLImpt_MetalHitSurface_OS_04'), -4, .6), L(ph(3), -1, .7), L(TM(1), -8, 1, .01, d=.7, fo=.4)], lv=-12, mx=1)
snd('sk_rend0', [L(P('drawKnife2'), -4, .8), L(O('METLFric_ScratchCreepy_OS_01'), -5, 1.15, 0, d=.4, fo=.2), L(P('knifeSlice2'), 0, .75, .02), L(O('GORESqsh_BloodSquishSlimy_OS_01'), -4, .95, .07, d=.6, fo=.25), L(M('metal_falling_02'), -13, 1.1, .16, d=.5)], lv=-13, mx=1)
snd('sk_taunt0', [L(O('VOXEfrt_Male01Effort_OS_01'), 0, .72, .1, fo=.25), L(I('impactPlate_heavy_003'), -3, .75), L(I('impactPlate_heavy_001'), -3, .7, .16), L(TR(2), -8, 1, 0, d=1.1, fi=.05, fo=.6), L(HN('D2_v2'), -6, 1, .06, d=1.3, fi=.06, fo=.7)], lv=-13, mx=1.6)
snd('sk_counter0', [L(O('WEAPSwrd_SwordScrape_OS_01'), 0, .85), L(P('metalLatch'), -5, .8, .02), L(O('WEAPSwrd_Sword_OS_02'), -7, 1.1, .3), L(GO(1), -14, 1.4, .3, d=1, fo=.7)], lv=-16, mx=1.5)
snd('sk_ctr0', [L(sc, 0, 1.12), L(P('knifeSlice'), -3, 1.1, .02)], lv=-17, mx=.45); snd('sk_ctr1', [L(O('WEAPSwrd_Sword_OS_01'), 0, 1.15), L(P('knifeSlice2'), -3, 1.1, .02)], lv=-17, mx=.45)
snd('sk_trap0', [L(lf(2), -5, 1.2, 0, d=.35, fo=.1), L(M('wood_squeak_02'), -9, .7, .05), L(M('wood_breaking_02'), 0, .8, .28), L(M('wood_cracking_03'), -3, .75, .3), rf(3, .9, -9, .3), L(P('knifeSlice2'), -5, .85, .33), L(lf(3), -8, .9, .34, d=.7, fo=.4)], lv=-14, mx=1.3)
snd('sk_venom0', [L(ss(3), -4, 1.2), L(W('slime_08'), -3, 1.15, .05), L(O('WATRBubl_WaterBubbles_LOOP_01'), -5, 1.35, .14, a=1, d=.9, fi=.08, fo=.5), L(C('weird_06'), -14, 1.5, .05, lo=900)], lv=-17, mx=1.1)
snd('sk_prey0', [L(M('wood_squeak_01'), -5, .75), L(TM(3), -2, 1.1, .1, d=.6, fo=.35), L(TM(3), -4, 1.1, .34, d=.7, fo=.45), L(P('drawKnife3'), -10, 1.2, .1)], lv=-17, mx=1.1)
snd('sk_focus0', [L(br, -4, .85, 0, a=0, d=1.1, fo=.4, lo=300), L(M('wood_squeak_02'), -6, .8, .15), L(BT(2), -9, .9, .25, d=1.1, fo=.6), L(ss(5), -12, .6, .1)], lv=-19, mx=1.5)
snd('sk_nova0', [L(B('rock_breaking_02'), -1, 1.3), L(gs(1), -5, .8, .02), gb(1, .8, -4, .08), gb(4, 1.2, -8, .22), L(I('impactGlass_heavy_002'), -2, .55), L(wh(1), -6, .6)], lv=-14, mx=1.3)
snd('sk_ember0', [L(fr(6), 0, .75), L(fr(3), -4, .9, .08), L(E('bang_08'), -9, .7), L(W('slime_04'), -12, 1.5, .1, lo=1500)], lv=-15.5, mx=1.2)
_c = [f'hit_{n}' for n in ('08', '09', '05')] + ['wood_breaking_01', 'wood_breaking_02']
snd('sk_firewall0', [L(fr(5), 0, .5), L(fr(4), -2, .55, .05), L(ss(2), -6, .45)] + [L(fr((3, 5, 4, 5, 3, 4)[i]), -7, .55 + .05 * (i % 3), .75 + i * .72, fi=.15, fo=.35) for i in range(6)] + [L(B(_c[i * 7 % 5]), -15 - i % 3 * 2, 1.6 + .2 * (i % 4), .5 + i * .19 + .05 * (i * 5 % 3), lo=900) for i in range(24)], lv=-15, mx=5.4)
snd('sk_siphon0', [L(O('MAGSpel_MagicSpell_OS_02'), 0, 1.25, d=1, fo=.4), L(ss(4), -5, .6, .1), L(BT(4), -10, 1.1, .25, d=.9, fo=.5)], lv=-17, mx=1.4)
snd('sk_awe0', [L(TM(1), 0, .85, 0, fo=.5), L(HN('D2_v2'), -2, 1, .02, d=1.5, fi=.04, fo=.8), L(HN('A2_v2'), -4, 1, .02, d=1.5, fi=.04, fo=.8), L(GO(1), -9, .7, 0, d=1.4, fo=.8), rf(3, .7, -13, .1)], lv=-13.5, mx=1.8)
snd('sk_execute0', [L(ph(4), 0, .65), L(P('knifeSlice2'), -2, .65), L(O('WEAPSwrd_SwordClash_OS_01'), -4, .7, .01), L(E('cannon_02'), -8, .55), L(O('GORESqsh_BloodSquishSlimy_OS_01'), -8, .8, .05, d=.6)], lv=-11.5, mx=1.2)
snd('sk_rally0', [L(HN('D2_v2'), -2, 1, 0, d=1.9, fi=.12, fo=.9), L(HN('A2_v2'), -3, 1, .22, d=1.8, fi=.12, fo=.9)] + ha([('D4', 1), ('A4', 1), ('D6', .5), ('D6', .749), ('D6', 1)], .11, -2, .2), lv=-17, mx=2.4)
snd('sk_domain0', [x for i in range(5) for x in (L(P('drawKnife' + str(1 + i % 3)), -4, .75 + .05 * i, i * .07), L(I('impactMining_00' + str(i)), -3, .8, .05 + i * .07))] + [L(TM(2), -2, .9, .02, d=1.2, fo=.7), L(HN('D2_v2'), -7, 1, .1, d=1.5, fi=.1, fo=.8)], lv=-13.5, mx=1.8)
# 있던 버프 6개: 레벨 업 음악 대신 제 소리
snd('sk_block0', [L(I('impactPlate_heavy_003'), 0, .7), L(P('clothBelt'), -6), L(P('metalLatch'), -5, .75, .08)], lv=-16, mx=.9)
snd('sk_guard0', [L(O('WEAPSwrd_SwordScrape_OS_02'), -6, .8), L(HN('D2_v2'), -3, 1, .08, d=1.4, fi=.08, fo=.8), L(TM(2), -5, .95, .05, d=.9, fo=.5)], lv=-16, mx=1.6)
snd('sk_aegis0', [L(HN('A2_v2'), -2, 1, .04, d=1.5, fi=.08, fo=.8), L(HN('D2_v2'), -4, 1, .04, d=1.5, fi=.08, fo=.8), L(TM(1), -4, 1, 0, d=.9, fo=.5)], lv=-16, mx=1.7)
snd('sk_swift0', [L(ss(2), 0, .7), L(ss(5), -3, .9, .12), L(wh(3), -4, .7, .05), L(BT(1), -13, 1.1, .15, d=.8, fo=.5)], lv=-18, mx=1.1)
snd('sk_mshield0', [L(gs(2), -4, .7), L(BT(3), -5, .85, .05, d=1.2, fo=.7), L(wh(2), -7, .55)], lv=-17.5, mx=1.4)
snd('sk_cry0', [L(O('VOXEfrt_Male02Effort_OS_01'), 0, .74, 0, fo=.25), L(HN('A2_v2'), -3, 1, .05, d=1.3, fi=.05, fo=.7), L(TM(3), -5, .9, .02, d=.8, fo=.5)], lv=-14.5, mx=1.5)
each('sk_domt', [[L(ss(1), 0, .8), L(sc, -5, .95, .05), L(P('knifeSlice'), -4, .85, .04)], [L(ss(4), 0, .76), L(O('WEAPSwrd_Sword_OS_01'), -5, .9, .05), L(P('knifeSlice2'), -4, .85, .04)]], lv=-18, mx=.6)

if __name__ == '__main__':
    w = [x for x in R.items() if x[0].startswith(ONLY)]
    with ProcessPoolExecutor(4) as p: r = list(p.map(one, w, chunksize=4))
    print('효과음', len(r), '개', round(sum(x[1] for x in r)), '초')
