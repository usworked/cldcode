// 3D shader pass: turns each flat cartoon frame into lit, enamel-like relief with a
// per-shot jewel-tone gradient light, specular sheen, bloom and a soft vignette.
let gl, prog, tex, U = {};
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; uv.y = 1.-uv.y; gl_Position = vec4(p,0,1); }`;
const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D T; uniform vec2 R; uniform vec3 cA, cB, cL; uniform vec2 lDir; uniform float time, ang;
float lum(vec3 c){ return dot(c, vec3(.299,.587,.114)); }
// height: blurred luminance at two radii -> soft "inflated" relief, crisp bevel at the ink lines
float H(vec2 u){
  float h = 0.;
  for (int i = 0; i < 8; i++) { float a = float(i)*.7854; vec2 d = vec2(cos(a), sin(a));
    h += lum(texture(T, u + d*5./R).rgb)*.55 + lum(texture(T, u + d*14./R).rgb)*.45; }
  return h/8. + lum(texture(T,u).rgb)*.35;
}
vec3 sat(vec3 c, float s){ float l = lum(c); return mix(vec3(l), c, s); }
void main(){
  vec3 base = texture(T, uv).rgb;
  vec2 e = vec2(2.5)/R;
  float hx = H(uv+vec2(e.x,0.)) - H(uv-vec2(e.x,0.));
  float hy = H(uv+vec2(0.,e.y)) - H(uv-vec2(0.,e.y));
  vec3 n = normalize(vec3(-hx*9., -hy*9., 1.));
  vec3 L = normalize(vec3(lDir, .9));
  float diff = clamp(dot(n, L), 0., 1.);
  vec3 V = vec3(0,0,1), Hh = normalize(L+V);
  float spec = pow(clamp(dot(n, Hh), 0., 1.), 60.);
  float rim = pow(1.-n.z, 1.5);
  // the gradient: a diagonal two-tone light across the frame, per shot
  vec2 q = uv - .5; float gt = clamp(.5 + dot(q, vec2(cos(ang), sin(ang)))*1.1, 0., 1.);
  vec3 grad = mix(cA, cB, smoothstep(0., 1., gt));
  vec3 c = sat(base, 1.45);
  c = pow(c, vec3(1.12));                          // richer, deeper midtones
  c *= .62 + .55*diff;                             // relief shading
  c = mix(c, c*grad*1.9, .32);                     // gradient light tints the shapes
  c += grad*.10*(1.-lum(base));                    // coloured shadows
  c += cL*spec*.55 + cL*rim*.25;                   // satin sheen + rim light
  // bloom from bright areas
  vec3 b = vec3(0.);
  for (int i = 0; i < 12; i++) { float a = float(i)*.5236; vec2 d = vec2(cos(a), sin(a))*22./R;
    vec3 s = texture(T, uv + d).rgb; b += max(s - .72, 0.); }
  c += b/12.*grad*1.4;
  // vignette + a soft lens glow from the light side
  float v = smoothstep(1.05, .25, length(q*vec2(1.,1.25)));
  c *= mix(.5, 1.06, v);
  c += cL*.06*smoothstep(.9, 0., length(uv - (.5 - lDir*.45)));
  c = c/(1.+c*.12);                                 // gentle filmic shoulder
  o = vec4(clamp(c, 0., 1.), 1.);
}`;
const PAIRS = [ // luxurious jewel tones: [A, B, light]
  ['#ff3d7f', '#ffcc4d', '#fff1d6'], ['#5b2bd9', '#ff6fb5', '#ffe9f5'], ['#00b4b0', '#3b2bd9', '#e6fffb'],
  ['#ff7a1a', '#c8147a', '#fff0dc'], ['#d4a017', '#7a1fa2', '#fff6d8'], ['#1fd1a5', '#ffb21a', '#f2fff6'],
  ['#e8175d', '#2b59ff', '#f5ecff'], ['#ffd166', '#ef476f', '#fffaf0'],
];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export function initShade(cv) {
  gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false });
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  for (const n of ['T', 'R', 'cA', 'cB', 'cL', 'lDir', 'time', 'ang']) U[n] = gl.getUniformLocation(prog, n);
  tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
export function shade(src, t, key) {
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  const [a, b, l] = PAIRS[((key * 5) % PAIRS.length + PAIRS.length) % PAIRS.length];
  const h = Math.sin(key * 12.9898) * 43758.5453 % 1;
  const ang = (Math.abs(h) * 6.283) + t * 0.15;      // the gradient turns slowly inside a shot
  gl.uniform1i(U.T, 0); gl.uniform2f(U.R, 1920, 1080);
  gl.uniform3fv(U.cA, hex(a)); gl.uniform3fv(U.cB, hex(b)); gl.uniform3fv(U.cL, hex(l));
  gl.uniform2f(U.lDir, -0.55 + 0.25 * Math.sin(t * 0.4), -0.65); gl.uniform1f(U.time, t); gl.uniform1f(U.ang, ang);
  gl.viewport(0, 0, 1920, 1080); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
