import { defineConfig } from 'vite';
// GitHub Pages serves from /<repo>/ ; relative base works for any repo name.
// assetsInlineLimit 0: 작은 그림·효과음을 JS 안에 base64로 넣지 않음(메인 JS 해석 시간 감소, 필요할 때만 받기, 브라우저 캐시 따로)
export default defineConfig({ base: './', build: { assetsInlineLimit: 0 } });
