// 투구를 벗을 수 있는 직업(222): 얼굴 크기와 머리뼈에서 본 자리. 모델은 public/lab/3d/head/<직업>.glb
export const FACES: Record<string, { s: number; y: number; z: number }> = { knight: { s: .325, y: .118, z: .028 } };
export const hasFace = (cls: string) => !!FACES[cls];
