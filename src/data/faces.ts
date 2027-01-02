// 투구를 벗을 수 있는 직업(222): 얼굴 크기와 머리뼈에서 본 자리. 모델은 public/lab/3d/head/<직업>.glb
export const FACES: Record<string, { s: number; y: number; z: number; /** 이마에 두르는 얇은 금관(229): 얼굴 모델에서 본 높이 */ band?: number }> = { knight: { s: .325, y: .118, z: .028 }, lord: { s: .325, y: .118, z: .028, band: .272 }, knight_f: { s: .292, y: .098, z: .020 } };
export const hasFace = (cls: string) => !!FACES[cls];
