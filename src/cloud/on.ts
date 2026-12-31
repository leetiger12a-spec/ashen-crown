// 270 로그인 켜고 끄기. 연결 값(__FB__)은 저장소 설정(Secrets 의 FIREBASE_CONFIG)에서 배포할 때만 들어옴(vite.config.ts). 값이 없거나 아래가 거짓이면 예전처럼 로그인 없이 열림
import type { FbCfg } from './rest.ts';
declare const __FB__: FbCfg | null;
const LOGIN = true;
export const FB: FbCfg | null = LOGIN && typeof __FB__ !== 'undefined' ? __FB__ : null;
/** 운영자가 켜 준 혜택(몬스터 경험치·떨어진 골드 배수). 로그인이 꺼져 있으면 늘 1 */
export const OPB = { x: 1, g: 1 };
