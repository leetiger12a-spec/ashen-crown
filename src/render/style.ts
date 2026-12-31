// 화풍 확정 세팅값 (06-graphics.md 19장). 원작 들판 화면과 수치 비교로 맞춘 값 — 바꿀 땐 tools/art/stylecheck.sh 로 확인
export const STYLE = {
  // 땅 기본색 [어두운 쪽, 밝은 쪽] RGB. 0 풀, 1 흙길·모래, 4 숲바닥, 5 재, 7 마른풀
  pal: {
    0: [[100, 112, 26], [140, 140, 36]], 1: [[184, 168, 136], [214, 202, 170]], 4: [[64, 94, 54], [90, 120, 68]],
    5: [[66, 52, 48], [92, 74, 66]], 7: [[119, 126, 90], [148, 150, 111]],
  } as Record<number, number[][]>,
  stone: { town: [146, 128, 104], ruin: [112, 104, 96], under: [74, 68, 84] },   // 마을석·폐허석·지하 판석 기본색
  desat: .2,             // 땅 채도 빼기(물 제외)
  grain: [4, 4, 3],      // 픽셀 잔점 세기 R,G,B
  texGain: { grass: 2.1, sand: 1.25 },   // 땅 질감 밝기 차이 배율
  edgeR: 8,              // 지형 경계 섞기 폭(px)
  edgeBrightCut: .35,    // 밝은 색이 어두운 땅으로 번질 때 섞기 비율(빛나는 띠 방지)
  soften: 3,             // 땅 1-2-1 흐림 횟수(뭉갠 느낌)
  water: {
    deep: [60, 93, 116], shallowAdd: [10, 12, 8], ripple: [5, 6, 7],   // 깊은 물색, 얕은 곳 더하기, 잔물결
    shoreR: [.6, 1.5],   // 얕은 물 판정 반지름(칸)
    waveGain: 1.5,       // 물결 질감 대비
    shoreMix: .22,       // 물가 회색(젖은 모래) 섞기
  },
  zoneTint: [0xfff2e0, 0xffffff, 0xd6e6c8, 0xccc8cc, 0xffa486, 0x4a4060, 0xc4dce6, 0xffffff, 0xffffff, 0xffc4a0, 0xffffff, 0xd4e2ff, 0xffffff, 0xc4c8d8, 0xffffff, 0xb8b0d8, 0xffffff, 0xfff0d4, 0xffffff, 0xe8d4c8, 0xffffff, 0xd4dce8, 0xffffff, 0xf4e0cc, 0xffffff, 0xfff0d8, 0xffffff, 0xfff4dc, 0xffffff, 0xf4f8e8, 0xffffff, 0xe8f0fc, 0xffffff, 0xf0f8ec, 0xffffff, 0xf4ecdc, 0xffffff, 0xecf6e0, 0xffffff, 0xeef8e4, 0xffffff, 0xeef6fa, 0xffffff, 0xdce4f0, 0xffffff, 0xf0ece0, 0xffffff, 0xeef4fa, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xffffff, 0xfff0dc, 0xffffff, 0xffe2c4, 0xffffff, 0xc8b4ff, 0xd0f0ff, 0xe0dcff, 0xffe2b4, 0xcff4e2],   // 지역 조명: 마을, 들판, 숲, 폐허, 화산, 지하(쓰지 않음), 2장 외곽(물빛), 수몰·전장(dark), 그을린 황무지(그을림), 심연(dark), 잿눈 설원(차가운 빛), 왕릉(dark) — 빠진 구역은 2D 에서 검게 됐음
  dark: { 5: [0x4a4060, 1], 7: [0x3a5870, .7], 8: [0x5a3428, .85], 10: [0x5a3020, .8], 12: [0x3a5068, .8], 14: [0x5a4a30, .8], 16: [0x403058, .85], 18: [0x4a5a78, .7], 20: [0x5a3a30, .8], 22: [0x34404e, .85], 24: [0x5a3020, .8], 26: [0x5a4a30, .75], 28: [0x5a4a28, .7], 30: [0x58543c, .65], 32: [0x3c4a60, .65], 34: [0x3c5a48, .65], 36: [0x5a5040, .7], 38: [0x405a3c, .7], 40: [0x48603c, .65], 42: [0x485868, .65], 44: [0x404a5c, .7], 46: [0x4c4838, .7], 48: [0x44546a, .65], 49: [0x54483a, .92], 50: [0x50403c, .95], 51: [0x34505a, .97], 52: [0x46502e, .95], 53: [0x40607c, .88], 54: [0x5a3422, .95], 55: [0x40384e, .95], 57: [0x4c4238, .95], 59: [0x5a4038, .7] } as Record<number, [number, number]>,   // 11 늘 어두운 구역: [색, 밤 정도] — 지하 성채·수몰 왕궁·잿불 전장
  petLight: [0xff9a50, 110, .55] as [number, number, number],   // 11 동료 주변 빛 [색, 반경, 세기]
  veg: { fieldTreeToGrass: .45, forestTreeToGrass: .3, fieldTreeShade: [18, 8, 170, 64] as [number, number, number, number] },
  fade: { alpha: .35, minH: 36, mobRange: 22 },   // 가림 반투명: 투명도, 대상 최소 키(px), 몬스터 판정 거리(칸)
};
