// 변환해 넣은 움직이는 모델(뼈대·동작 GLB: public/lab/3d/<id>_lo.glb·_mid.glb). tools/art/k3d/hookup.sh 가 줄을 더한다.
// id 는 직업(content.ts CLS)이나 몬스터(defs.ts) 이름. 표에 없으면 대역: 직업은 기사, 몬스터는 흑기사.
// h: 모델 키(m, convert-list.json height). 시험 tests/unit/models3d.test.ts
export const RIGGED: Record<string, { h: number }> = {
  archer: { h: 1.86 },
  // hookup: 여기 위에 추가
};
/** 이 직업·몬스터가 쓸 모델 파일 이름(없으면 대역) */
export const modelOf = (id: string, fallback: string) => (id in RIGGED ? id : fallback);
