// 붓질 필터(일반화 쿠와하라): 원을 8조각으로 나눠 조각마다 평균·분산을 구하고, 고른(분산 작은) 조각을 더 많이 섞는다
// → 경계는 살리고 면은 붓자국처럼 뭉개 풍경화 느낌. 지면 청크를 구울 때 한 번만 GPU로 돌림(매 프레임 비용 없음). Blender 그림은 tools/art/paint.py 로 미리 구움
import { Filter, GlProgram, RenderTexture, Sprite, type Renderer, type Texture } from 'pixi.js';

const vertex = `in vec2 aPosition; out vec2 vTextureCoord;
uniform vec4 uInputSize; uniform vec4 uOutputFrame; uniform vec4 uOutputTexture;
void main(void) {
  vec2 p = aPosition * uOutputFrame.zw + uOutputFrame.xy;
  p.x = p.x * (2.0 / uOutputTexture.x) - 1.0; p.y = p.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
  gl_Position = vec4(p, 0.0, 1.0); vTextureCoord = aPosition * (uOutputFrame.zw * uInputSize.zw);
}`;
const fragment = `precision highp float;
in vec2 vTextureCoord; out vec4 finalColor;
uniform sampler2D uTexture; uniform vec4 uInputSize; uniform float uR;
const int R = 3;
void main(void) {
  vec3 m[8]; vec3 s[8]; float w[8];
  for (int k = 0; k < 8; k++) { m[k] = vec3(0.0); s[k] = vec3(0.0); w[k] = 0.0; }
  for (int y = -R; y <= R; y++) for (int x = -R; x <= R; x++) {
    vec2 v = vec2(float(x), float(y)) / float(R); float d = dot(v, v); if (d > 1.0) continue;
    vec3 c = texture(uTexture, vTextureCoord + vec2(float(x), float(y)) * uR * uInputSize.zw).rgb;
    float g = exp(-d * 2.0);
    if (x == 0 && y == 0) { for (int k = 0; k < 8; k++) { m[k] += c * g; s[k] += c * c * g; w[k] += g; } continue; }
    int k = int(mod(floor((atan(v.y, v.x) + 3.14159265) / 0.78539816), 8.0));
    for (int j = 0; j < 8; j++) if (j == k) { m[j] += c * g; s[j] += c * c * g; w[j] += g; }   // 구형 WebGL: 배열 첨자는 반복 변수만
  }
  vec3 o = vec3(0.0); float t = 0.0;
  for (int k = 0; k < 8; k++) {
    vec3 mk = m[k] / w[k]; vec3 sk = abs(s[k] / w[k] - mk * mk);
    float a = 1.0 / (1.0 + pow(1000.0 * (sk.r + sk.g + sk.b), 4.0)); o += mk * a; t += a;
  }
  finalColor = vec4(o / t, texture(uTexture, vTextureCoord).a);
}`;

let filt: Filter | null = null;
export function brushFilter(scale = 1): Filter {
  if (!filt) filt = new Filter({ glProgram: GlProgram.from({ vertex, fragment, name: 'brush' }), resources: { u: { uR: { value: scale, type: 'f32' } } } });
  (filt.resources.u as any).uniforms.uR = scale;
  return filt;
}

// 텍스처를 붓질 필터로 한 번 구워 새 텍스처로 돌려줌 (실패하면 원본)
export function paintBake(r: Renderer, tex: Texture, scale = 1): Texture {
  try {
    const s = new Sprite(tex); s.filters = [brushFilter(scale)];
    const rt = RenderTexture.create({ width: tex.width, height: tex.height, resolution: tex.source.resolution || 1 });
    r.render({ container: s, target: rt, clear: true }); s.destroy(); return rt;
  } catch (e) { console.warn('붓질 필터 실패:', e); return tex; }
}
