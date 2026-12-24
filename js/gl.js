// A small 3D renderer for floors: real materials, sun through windows, pieces that drop into place.
// One hidden WebGL canvas draws everything, then each picture is copied into its own plain canvas.
// If a phone cannot do WebGL 2, supported() is false and the flat drawings in floors.js are used.
// The programs are built in the background, so ask whenReady before counting on a picture.

const KIND = { slab: 0, carpetTile: 1, vct: 2, lvt: 3, lvp: 4, hardwood: 5, laminate: 6, tile: 7, sheet: 8, carpet: 9, court: 10, prep: 11, tape: 12, base: 13, gold: 14, white: 15, wall: 16, grout: 17 };

const VERT = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec2 aLoc; layout(location=3) in vec2 aHalf; layout(location=4) in vec4 aInfo;
uniform mat4 uVP; uniform float uDown, uFlight, uMax, uHigh, uShadow;
out vec3 vPos, vNrm; out vec2 vLoc; flat out vec2 vHalf; flat out vec4 vInfo; out float vA;
void main() {
  float t = clamp((uDown - aInfo.z) / uFlight, 0., 1.), f = 1. - t * t;
  vec3 c = vec3(aPos.xy - aLoc, 0.), q = aPos - c, n = aNrm;
  vLoc = aLoc; vHalf = aHalf; vInfo = aInfo; vA = smoothstep(0., .35, t);
  if (uShadow > .5) {
    float grow = 1. + f * .5; q = vec3(aLoc * grow, .004); vA = t >= 1. ? 0. : t * .75; vPos = c + q; vNrm = vec3(0, 0, 1);
  } else {
    float b = f * .7, a = f * .6 * (fract(aInfo.y * 7.31) - .5) * 2.;
    mat2 rb = mat2(cos(b), sin(b), -sin(b), cos(b)), ra = mat2(cos(a), sin(a), -sin(a), cos(a));
    q.yz = rb * q.yz; n.yz = rb * n.yz; q.xz = ra * q.xz; n.xz = ra * n.xz;
    vPos = c + q + vec3(0, 0, f * uHigh); vNrm = n;
  }
  gl_Position = (aInfo.z >= uMax || t <= 0. || (uShadow > .5 && aInfo.x > 16.5)) ? vec4(3., 3., 3., 1.) : uVP * vec4(vPos, 1.);
}`;

const FRAG = `#version 300 es
precision highp float;
in vec3 vPos, vNrm; in vec2 vLoc; flat in vec2 vHalf; flat in vec4 vInfo; in float vA;
uniform vec3 uCam; uniform float uShadow, uSun, uAmb, uFade, uFlat, uWin, uGlow; uniform vec2 uFocus; uniform vec4 uChalk; uniform sampler2D uTex, uNoise;
out vec4 frag;

float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
// smooth noise out of a small random picture that keeps the four corners of each square together
float vn(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec4 c = texelFetch(uNoise, ivec2(i) & 255, 0); vec2 r = mix(c.xz, c.yw, f.x); return mix(r.x, r.y, f.y); }
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
// detail that would turn into noise far away is faded out
float far(vec2 p) { vec2 w = fwidth(p); return clamp(1.2 - max(w.x, w.y) * 1.6, 0., 1.); }

struct Mat { vec3 col; float rough, spec, h; };

Mat wood(vec2 p, float seed, vec3 a, vec3 b, vec3 c, float grain, float rough) {
  vec2 q = vec2(p.x * grain, p.y * .45) + seed * vec2(13.7, 41.3);
  float warp = fbm(q * vec2(.5, .8)), g = fbm(vec2(q.x * 2.2 + warp * 2.4, q.y * .9)), ring = sin((q.x * 2.6 + warp * 7.) * 3.1416) * .5 + .5;
  vec2 fine = vec2(q.x * 34., q.y * 2.6); float pore = vn(fine) * far(fine);
  vec3 col = mix(a, b, smoothstep(.25, .75, g)); col = mix(col, c, smoothstep(.62, .98, ring) * .5 * (.4 + warp)); col *= .93 + .16 * pore;
  col *= .8 + .42 * h1(seed * 3.3);
  Mat m; m.col = col; m.rough = rough + .1 * pore; m.spec = .045; m.h = pore * .018 + g * .16; return m;
}
Mat slab(vec2 p) {
  float a = fbm(p * .55), b = fbm(p * 2.3 + 9.), c = fbm(p * 9.), d = vn(p * 60.) * far(p * 60.);
  vec3 col = mix(vec3(.17, .175, .18), vec3(.34, .335, .325), smoothstep(.25, .75, a * .55 + b * .45)); col *= .82 + .3 * c + .1 * d;
  float crack = abs(fbm(p * .8 + 20.) - .5); col *= mix(.62, 1., smoothstep(.0, .012, crack));
  Mat m; m.col = col; m.rough = .62 - .22 * smoothstep(.45, .7, b); m.spec = .04; m.h = c * .45 + d * .05; return m;
}
Mat material(float k, vec2 p, vec2 w, float seed, float turn) {
  Mat m; m.rough = .5; m.spec = .04; m.h = 0.; m.col = vec3(.5);
  vec2 q = turn > .5 ? p.yx : p;
  if (k < .5) return slab(w);
  if (k < 1.5) { // carpet tile
    vec2 l = q * vec2(52., 40.); float loop = (sin(l.x * 3.1416) * .5 + .5) * (.6 + .4 * sin(l.y * 3.1416 + floor(l.x) * 2.4)), f = far(l * 1.3), row = floor(l.x);
    float n = fbm(q * vec2(9., .9) + seed * 31.), yarn = vn(vec2(row * 1.7 + seed * 90., q.y * 2.6 + h1(row + seed) * 9.)), bright = smoothstep(.70, .86, yarn), deep = smoothstep(.42, .2, yarn);
    vec3 col = mix(vec3(.022, .036, .066), vec3(.048, .080, .150), smoothstep(.25, .75, n)); col = mix(col, vec3(.20, .29, .43), bright * .8); col = mix(col, vec3(.008, .012, .022), deep * .6); col *= mix(.82, .35 + .95 * loop, f);
    m.col = col * (turn > .5 ? 1.3 : .95); m.rough = 1.; m.spec = .0; m.h = loop * 1.2 * f; return m;
  }
  if (k < 2.5) { // VCT
    float pickc = h1(seed * 5.1); vec3 base = turn > .5 ? lin(vec3(.93, .91, .86)) : lin(vec3(.20, .33, .43));
    if (pickc > .93) base = lin(vec3(.86, .56, .16));
    vec2 s = p * vec2(7., 24.); s = mat2(.92, .39, -.39, .92) * s; float fl = smoothstep(.66, .8, vn(s + seed * 50.)), f2 = smoothstep(.7, .85, vn(s * 1.7 + seed * 80.));
    m.col = mix(base, base * .52, fl * .5); m.col = mix(m.col, vec3(.75), f2 * .16); m.rough = .24 + .06 * vn(p * 9.); m.spec = .045; m.h = vn(p * 5. + seed) * .12; return m;
  }
  if (k < 3.5) { // LVT, a stone look
    vec2 r = p * 1.1 + seed * vec2(37., 19.); float a = fbm(r + fbm(r * 1.7) * 1.4), v = abs(fbm(r * 1.3 + 7. + a) - .5);
    vec3 col = mix(lin(vec3(.60, .575, .54)), lin(vec3(.80, .775, .735)), smoothstep(.2, .8, a)); col = mix(col, lin(vec3(.46, .42, .38)), smoothstep(.05, .0, v) * .55); col *= .9 + .2 * h1(seed * 2.7);
    m.col = col; m.rough = .36; m.spec = .04; m.h = a * .3; return m;
  }
  if (k < 4.5) return wood(p, seed, lin(vec3(.42, .28, .18)), lin(vec3(.60, .42, .28)), lin(vec3(.26, .16, .10)), 5., .42);
  if (k < 5.5) return wood(p, seed, lin(vec3(.70, .47, .26)), lin(vec3(.86, .64, .40)), lin(vec3(.52, .31, .15)), 8., .26);
  if (k < 6.5) return wood(p, seed, lin(vec3(.74, .65, .53)), lin(vec3(.87, .80, .69)), lin(vec3(.58, .48, .37)), 5., .4);
  if (k < 7.5) { // porcelain
    vec2 r = p * 1.3 + seed * vec2(17., 29.); float a = fbm(r * 1.2), v = abs(fbm(r + a * 1.8) - .48);
    vec3 col = mix(lin(vec3(.90, .90, .89)), lin(vec3(.97, .97, .96)), a); col = mix(col, lin(vec3(.52, .55, .58)), smoothstep(.055, .0, v) * .6);
    m.col = col; m.rough = .1; m.spec = .05; return m;
  }
  if (k < 8.5) { // sheet vinyl
    vec3 col = lin(vec3(.47, .60, .56)); for (int i = 0; i < 3; i++) { float s = 13. + float(i) * 11.; vec2 g = w * s + float(i) * 7.7, c = floor(g), f = fract(g) - .5; float o = h2(c + float(i) * 13.); vec2 j = (vec2(h2(c + 3.1), h2(c + 8.7)) - .5) * .5;
      float d = smoothstep(.3, .2, length((f - j) * vec2(1., 1.5 + o)) ) * step(.45, o); vec3 t = o > .82 ? lin(vec3(.93, .93, .88)) : o > .64 ? lin(vec3(.24, .35, .34)) : lin(vec3(.66, .77, .72)); col = mix(col, t, d * .85 * clamp(1.3 - max(fwidth(g).x, fwidth(g).y), 0., 1.)); }
    m.col = col; m.rough = .3; m.spec = .045; m.h = vn(w * 4.) * .1; return m;
  }
  if (k < 9.5) { // broadloom
    vec2 l = w * 58.; float f = far(l * 1.2), tuft = vn(l * 1.5), n = fbm(w * 1.3); vec2 cell = fract(w * 2.2 + vec2(0., .5 * mod(floor(w.x * 2.2), 2.))) - .5; float dot1 = smoothstep(.10, .06, abs(cell.x) + abs(cell.y));
    vec3 col = mix(vec3(.060, .058, .056), vec3(.120, .114, .106), n); col = mix(col, vec3(.40, .29, .15), dot1 * .75); col *= mix(.85, .4 + .9 * tuft, f); m.col = col; m.rough = 1.; m.spec = 0.; m.h = tuft * 1.8 * f; return m;
  }
  if (k < 10.5) { // pickleball court, 20 by 44 feet at 0.25 units a foot, centered
    vec2 f = w / .25; vec2 a = abs(f); float line = 0., lw = .1; vec3 col = lin(vec3(.10, .30, .27));
    if (a.x < 10. && a.y < 22.) col = a.y < 7. ? lin(vec3(.16, .42, .64)) : lin(vec3(.25, .20, .52));
    vec2 e = abs(a - vec2(10., 22.)); float aa = max(fwidth(f.x), fwidth(f.y)) * .8 + .01;
    if (a.y < 22.1) line = max(line, smoothstep(lw + aa, lw, e.x)); if (a.x < 10.1) { line = max(line, smoothstep(lw + aa, lw, e.y)); line = max(line, smoothstep(lw + aa, lw, abs(a.y - 7.))); } if (a.y > 7. && a.y < 22.) line = max(line, smoothstep(lw + aa, lw, a.x));
    col = mix(col, vec3(.86), line); float g = vn(w * 90.) * far(w * 90.); m.col = col * (.86 + .22 * g + .1 * fbm(w * 2.)); m.rough = .55; m.spec = .04; m.h = g * .5; return m;
  }
  if (k < 11.5) { // slab with fresh patches
    m = slab(w); float e = fbm(w * 1.1 + 4.) + .22 * fbm(w * 5.); float in1 = smoothstep(.56, .66, e); vec3 patchc = vec3(.40, .41, .42) * (.9 + .2 * fbm(w * vec2(14., 3.))); m.col = mix(m.col, patchc, in1 * .92); m.rough = mix(m.rough, .7, in1); m.h *= 1. - .7 * in1; return m;
  }
  if (k < 12.5) { vec2 t = vec2((p.x + vHalf.x) / (2. * vHalf.x), .5 - p.y / (2. * vHalf.y)); m.col = lin(texture(uTex, t).rgb); m.rough = .3; m.spec = .05; return m; }
  if (k < 13.5) { m.col = vec3(.012); m.rough = .5; return m; }
  if (k < 14.5) { m.col = lin(vec3(1., .74, .08)); m.rough = .28; m.spec = .08; return m; }
  if (k < 15.5) { m.col = vec3(.82); m.rough = .6; return m; }
  if (k < 16.5) { m.col = lin(vec3(.80, .78, .74)) * (.96 + .08 * vn(vPos.yz * 40.) * far(vPos.yz * 40.)); m.rough = .85; m.spec = .02; return m; }
  m.col = vec3(turn > .5 ? .30 : .018); m.rough = .95; m.spec = .0; return m;
}

// tall windows on the far wall, seen by the sun and in the shine of the floor
float panes(vec2 h, float s) {
  float x = mod(h.x + uWin, 5.2) - 2.6, m = smoothstep(1.9 + s, 1.9 - s, abs(x)) * smoothstep(.9 - s, .9 + s, h.y) * smoothstep(8.4 + s, 8.4 - s, h.y);
  float bar = .055 + s * .25; m *= smoothstep(bar * .4, bar, abs(x)) * smoothstep(bar * .4, bar, abs(h.y - 3.4)) * smoothstep(bar * .4, bar, abs(h.y - 5.9)); return m;
}
const vec3 L = vec3(-.44, .77, .41);
void main() {
  if (uShadow > .5) { vec2 d = vHalf - abs(vLoc) ; float a = smoothstep(0., .3, min(d.x, d.y)); frag = vec4(0., 0., 0., a * vA); return; }
  float k = vInfo.x; vec3 V = normalize(uCam - vPos), N = normalize(vNrm); Mat m = material(k, vLoc, vPos.xy, vInfo.y, vInfo.w);
  float ao = 1.;
  if (N.z > .5 && k > .5 && k < 14.5 && k != 10. && k != 11.) { // eased edges and the shadow in the joint
    vec2 d = vHalf - abs(vLoc); float soft = (k == 1. || k == 9.) ? .05 : k == 7. ? .02 : .014; vec2 s = sign(vLoc); vec2 b = 1. - smoothstep(0., soft, d); if (k == 8. || k == 9.) b.y = 0.;
    N = normalize(N + vec3(s * b * .55, 0.)); float e = max(b.x, b.y); ao = 1. - .55 * e * e;
  }
  if (m.h > 0.) { vec2 g = vec2(dFdx(m.h), dFdy(m.h)); vec2 px = vec2(length(dFdx(vPos)), length(dFdy(vPos))); N = normalize(N - .006 * (g.x * normalize(dFdx(vPos)) / max(px.x, .002) + g.y * normalize(dFdy(vPos)) / max(px.y, .002))); }
  if (k < .5 && uChalk.z + uChalk.w > 0.) { // snapped chalk lines
    vec2 d = abs(vPos.xy - uChalk.xy); float rough = .35 + .9 * vn(vPos.xy * 38.), aw = max(fwidth(vPos.x), fwidth(vPos.y));
    float a = smoothstep(.026 + aw, .012, d.x) * step(d.y, uChalk.z * 12.), b = smoothstep(.026 + aw, .012, d.y) * step(d.x, uChalk.w * 12.);
    float dust = (exp(-d.x * 9.) * step(d.y, uChalk.z * 12.) + exp(-d.y * 9.) * step(d.x, uChalk.w * 12.)) * .16 * vn(vPos.xy * 13.); float c = clamp(max(a, b) * rough + dust, 0., 1.);
    m.col = mix(m.col, vec3(.03, .17, .95), c); m.rough = mix(m.rough, 1., c);
  }
  vec3 l = normalize(L); float nl = max(dot(N, l), 0.);
  vec2 hit = vPos.xz + l.xz * (17. - vPos.y) / l.y; float sun = mix(panes(hit, .16), .8, uFlat) * uSun;
  vec3 H = normalize(l + V); float r = max(m.rough, .06), a2 = r * r * r * r, nh = max(dot(N, H), 0.), dd = nh * nh * (a2 - 1.) + 1., D = a2 / (3.1416 * dd * dd), nv = max(dot(N, V), .02);
  float F = m.spec + (max(1. - r, m.spec) - m.spec) * pow(1. - nv, 5.);
  vec3 R = reflect(-V, N); float refl = 0.; if (R.y > .02) { vec2 rh = vPos.xz + R.xz * (17. - vPos.y) / R.y; refl = panes(rh, .1 + r * 3.2); }
  vec3 warm = vec3(1., .83, .62) * 3.1, cool = vec3(.50, .64, .88);
  vec3 amb = mix(vec3(.10, .115, .145), vec3(.30, .34, .40), N.z * .5 + .5) * uAmb;
  vec3 c = m.col * (amb * ao + warm * nl * sun * ao);
  c += warm * sun * nl * min(D, 14.) * F * .35; c += cool * refl * F * 2.4 * uAmb * (1. - uFlat); c += vec3(.35, .42, .55) * F * .16 * uAmb;
  float away = length((vPos.xy - uFocus) * vec2(.85, 1.)); c *= exp(-away * away * uFade) * mix(smoothstep(15., 7.5, vPos.y), 1., uFlat);
  c += uGlow * vec3(1., .72, .2) * m.col;
  c = c * 1.18; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); frag = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) * vA, vA);
}`;

/* ---------- the ball ---------- */

const BALL_V = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; uniform mat4 uVP; uniform vec3 uAt, uRight, uUp; uniform float uR, uShade; out vec2 vQ;
void main() { vQ = aQ; vec3 p = uShade > .5 ? vec3(uAt.x + aQ.x * uR * (1.1 + uAt.z * .35) - uAt.z * -.5, uAt.y + aQ.y * uR * (1.1 + uAt.z * .35) - uAt.z * .8, .006) : uAt + (uRight * aQ.x + uUp * aQ.y) * uR; gl_Position = uVP * vec4(p, 1.); }`;
const BALL_F = `#version 300 es
precision highp float; in vec2 vQ; uniform vec3 uRight, uUp, uFwd; uniform float uSpin, uShade; uniform vec3 uAt; out vec4 frag;
void main() {
  float d = dot(vQ, vQ); if (uShade > .5) { float a = smoothstep(1., .1, d) * .55 / (1. + uAt.z * .9); frag = vec4(0., 0., 0., a); return; }
  if (d > 1.) discard; vec3 n = uRight * vQ.x + uUp * vQ.y - uFwd * sqrt(1. - d); float c = cos(uSpin), s = sin(uSpin); vec3 q = vec3(n.x, c * n.y - s * n.z, s * n.y + c * n.z); q.xy = mat2(.8, .6, -.6, .8) * q.xy;
  float hole = 0.; for (int i = 0; i < 26; i++) { float z = 1. - (2. * float(i) + 1.) / 26., r = sqrt(1. - z * z), a = float(i) * 2.39996; hole = max(hole, smoothstep(.962, .972, dot(q, vec3(cos(a) * r, sin(a) * r, z)))); }
  vec3 l = normalize(vec3(-.46, .74, .62)); float nl = max(dot(n, l) * .75 + .25, 0.); vec3 col = vec3(.66, .84, .06) * (.16 + 1.25 * nl); col = mix(col, vec3(.10, .13, .01) * (.4 + nl), hole);
  vec3 h = normalize(l - uFwd); col += vec3(1., .95, .8) * pow(max(dot(n, h), 0.), 40.) * .5 * (1. - hole); col = (col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14); float a = smoothstep(1., .965, d); frag = vec4(pow(clamp(col, 0., 1.), vec3(.4545)) * a, a);
}`;

/* ---------- setting up ---------- */

let gl = null, canvas = null, state = '', waiting = [], main, ball, quad, tex = null, texFor = '';
const names = ['uVP', 'uDown', 'uFlight', 'uMax', 'uHigh', 'uShadow', 'uCam', 'uSun', 'uAmb', 'uFade', 'uFlat', 'uWin', 'uGlow', 'uFocus', 'uChalk', 'uTex', 'uNoise'];
const ballNames = ['uVP', 'uAt', 'uRight', 'uUp', 'uFwd', 'uR', 'uShade', 'uSpin'];

function begin(vs, fs) {
  const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); gl.attachShader(p, x); return x; });
  gl.linkProgram(p);
  return { p, parts };
}
function finish({ p, parts }, list) {
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || parts.map((x) => gl.getShaderInfoLog(x)).join(' ') || 'no program');
  return { p, at: Object.fromEntries(list.map((k) => [k, gl.getUniformLocation(p, k)])) };
}
function noise() {
  const r = seeded(4242), n = 256, v = new Uint8Array(n * n).map(() => r() * 256), d = new Uint8Array(n * n * 4), at = (x, y) => v[(y & 255) * n + (x & 255)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.set([at(x, y), at(x + 1, y), at(x, y + 1), at(x + 1, y + 1)], (y * n + x) * 4);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); gl.activeTexture(gl.TEXTURE0);
}
const tell = (now) => { state = now; const list = waiting; waiting = []; list.forEach((fn) => fn(now === 'ready')); };
function setUp() {
  state = 'off';
  canvas = document.createElement('canvas');
  gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!gl) return;
  state = 'building';
  const mine = gl, quick = gl.getExtension('KHR_parallel_shader_compile'), a = begin(VERT, FRAG), b = begin(BALL_V, BALL_F);
  canvas.addEventListener('webglcontextlost', () => { if (gl === mine) { gl = null; state = ''; } }); // set up again the next time a picture is needed
  const done = () => {
    if (gl !== mine) { waiting.forEach((fn) => whenReady(fn)); return; }
    if (quick && ![a, b].every((x) => gl.getProgramParameter(x.p, quick.COMPLETION_STATUS_KHR))) { setTimeout(done, 16); return; }
    try {
      main = finish(a, names); ball = finish(b, ballNames);
      quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      noise();
      tex = null; texFor = '';
      built.clear();
      tell('ready');
    } catch (e) { console.warn('3D is off:', e.message); gl = null; tell('off'); }
  };
  setTimeout(done, 0);
}
export function supported() {
  if (!state) { try { setUp(); } catch (e) { console.warn('3D is off:', e.message); gl = null; state = 'off'; } }
  return state !== 'off';
}
export const isReady = () => supported() && state === 'ready';
// Calls back with true once pictures can be drawn, or false if this phone cannot.
export function whenReady(fn) { if (!supported()) fn(false); else if (state === 'ready') fn(true); else waiting.push(fn); }

/* ---------- pieces ---------- */

const seeded = (n) => () => { n = (n * 1103515245 + 12345) % 2147483648; return n / 2147483648; };
const THICK = { carpetTile: 0.045, carpet: 0.045, tile: 0.05, sheet: 0.02, vct: 0.022, lvt: 0.024, lvp: 0.034, hardwood: 0.05, laminate: 0.04, gold: 0.06 };

// Every piece of a floor, in the order it is laid. Tile starts where the chalk lines cross, planks start at a wall, rolls go strip by strip.
export function pieces(kind, x0 = -9, y0 = -4, x1 = 9, y1 = 14) {
  const r = seeded(17), out = [], add = (x, y, w, h, o, turn = 0) => {
    const a = Math.max(x, x0), b = Math.max(y, y0), c = Math.min(x + w, x1), d = Math.min(y + h, y1);
    if (c - a > 0.02 && d - b > 0.02) out.push({ x: a, y: b, w: c - a, h: d - b, kind, o, turn, seed: r() });
  };
  const wide = { lvp: 0.5, hardwood: 0.3, laminate: 0.56 }[kind];
  if (wide) {
    const long = { lvp: 3.6, hardwood: 3, laminate: 3.3 }[kind];
    for (let i = 0, x = x0; x < x1; i++, x += wide) for (let y = y0 - ((i * 0.37) % 1) * long; y < y1; y += long * (0.8 + 0.4 * r())) { const L = long * 1.2, e = Math.min(y1, y + L); add(x, y, wide, e - y, i * 50 + y); }
    // rows were cut long so none leaves a gap: trim each one where the next starts
    const rows = new Map();
    out.forEach((p) => rows.set(p.x, [...(rows.get(p.x) || []), p]));
    rows.forEach((l) => l.sort((a, b) => a.y - b.y).forEach((p, i) => { if (l[i + 1]) p.h = l[i + 1].y - p.y; }));
  } else if (kind === 'sheet' || kind === 'carpet') {
    for (let i = 0, x = x0; x < x1; i++, x += 4) for (let y = y1 - 1; y >= y0; y--) add(x, y, 4, 1, i * 100 + (y1 - y));
  } else if (kind === 'lvt') {
    for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0) - 2; y < y1; y += 2) add(x, y + (Math.abs(x) % 2), 1, 2, Math.abs(x + 0.5) + Math.abs(y + (Math.abs(x) % 2) + 1 - 3));
  } else {
    for (let x = Math.floor(x0); x < x1; x++) for (let y = Math.floor(y0); y < y1; y++) add(x, y, 1, 1, Math.abs(x + 0.5) + Math.abs(y + 0.5 - 3) + r() * 0.4, Math.abs(x + y) % 2);
  }
  return out.sort((a, b) => a.o - b.o).map((p, i) => ({ ...p, o: i }));
}

const GAP = { tile: 0.022, lvp: 0.004, hardwood: 0.003, laminate: 0.004, vct: 0.003, lvt: 0.004, carpetTile: 0.002 };
function mesh(list, ground) {
  const d = [];
  const face = (p, n, corners) => { for (const i of [0, 1, 2, 0, 2, 3]) { const [x, y, z] = corners[i]; d.push(x, y, z, ...n, x - p.cx, y - p.cy, p.hw, p.hh, KIND[p.kind] ?? 0, p.seed, p.o, p.turn || 0); } };
  const base = ground && { cx: 0, cy: 0, hw: 40, hh: 40, kind: ground, seed: 0.3, o: -1e6 };
  if (base) face(base, [0, 0, 1], [[-40, -40, 0], [40, -40, 0], [40, 40, 0], [-40, 40, 0]]);
  for (const q of list) {
    const g = (GAP[q.kind] ?? 0) / 2, z = q.z ?? THICK[q.kind] ?? 0.03, z0 = q.z0 || 0, a = q.x + g, b = q.y + g, c = q.x + q.w - g, e = q.y + q.h - g;
    const p = { ...q, cx: (a + c) / 2, cy: (b + e) / 2, hw: (c - a) / 2, hh: (e - b) / 2 };
    if (g) face({ ...p, kind: 'grout', turn: q.kind === 'tile' ? 1 : 0 }, [0, 0, 1], [[q.x, q.y, z0 + 0.006], [q.x + q.w, q.y, z0 + 0.006], [q.x + q.w, q.y + q.h, z0 + 0.006], [q.x, q.y + q.h, z0 + 0.006]]); // what shows in the joint
    face(p, [0, 0, 1], [[a, b, z], [c, b, z], [c, e, z], [a, e, z]]);
    face(p, [0, -1, 0], [[a, b, z0], [c, b, z0], [c, b, z], [a, b, z]]);
    face(p, [0, 1, 0], [[c, e, z0], [a, e, z0], [a, e, z], [c, e, z]]);
    face(p, [-1, 0, 0], [[a, e, z0], [a, b, z0], [a, b, z], [a, e, z]]);
    face(p, [1, 0, 0], [[c, b, z0], [c, e, z0], [c, e, z], [c, b, z]]);
  }
  const buf = gl.createBuffer(), vao = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
  let at = 0;
  [3, 3, 2, 2, 4].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, at); at += n * 4; });
  gl.bindVertexArray(null);
  return { vao, buf, count: d.length / 14, first: base ? 6 : 0 };
}
const built = new Map();
function meshFor(key, make, ground) {
  if (!built.has(key)) {
    if (built.size > 14) { const [old, m] = built.entries().next().value; gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.buf); built.delete(old); }
    built.set(key, mesh(make(), ground));
  }
  return built.get(key);
}

/* ---------- camera ---------- */

const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a.reduce((t, v, i) => t + v * b[i], 0), unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function camera(eye, to, fov, aspect, shift = 0, up0 = [0, 0, 1]) {
  const f = unit(sub(to, eye)), r = unit(cross(f, up0)), u = cross(r, f), k = 1 / Math.tan(fov / 2), n = 0.05, z = 80;
  const kx = k / aspect, c = (z + n) / (n - z), d = (2 * z * n) / (n - z);
  // shift slides the picture up or down inside the frame without tilting the camera
  const rows = [[r[0] * kx, r[1] * kx, r[2] * kx, -dot(r, eye) * kx], [u[0] * k + f[0] * shift, u[1] * k + f[1] * shift, u[2] * k + f[2] * shift, -dot(u, eye) * k - dot(f, eye) * shift], [-f[0] * c, -f[1] * c, -f[2] * c, dot(f, eye) * c + d], [f[0], f[1], f[2], -dot(f, eye)]];
  return { m: new Float32Array([0, 1, 2, 3].flatMap((col) => rows.map((x) => x[col]))), f, r, u };
}

/* ---------- drawing ---------- */

// The tape blade is a picture made with ordinary drawing, then laid on the floor.
function tapeTexture(from) {
  if (texFor === String(from)) return;
  texFor = String(from);
  const c = document.createElement('canvas'), W = 2048, H = 192, span = 14, x = c.getContext('2d');
  c.width = W; c.height = H;
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#f2b300'); g.addColorStop(0.5, '#ffcf3f'); g.addColorStop(1, '#eba900'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#15181b'; x.font = '700 78px Cut, "Arial Narrow", sans-serif'; x.textAlign = 'center';
  for (let i = 0; i <= span * 16; i++) { const px = (i / 16) * (W / span), l = i % 16 === 0 ? H : i % 8 === 0 ? 74 : i % 4 === 0 ? 56 : i % 2 === 0 ? 40 : 28; x.fillRect(px - 1.5, 0, i % 16 ? 3 : 4, l); }
  for (let i = 0; i < span; i++) { const v = from + i; if (v > 0) x.fillText(String(v), (i * W) / span - 42 + (i ? 0 : 84), 166); }
  gl.activeTexture(gl.TEXTURE0);
  if (tex) gl.deleteTexture(tex);
  tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const any = gl.getExtension('EXT_texture_filter_anisotropic'); if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 8);
}

// Draws one picture into a plain canvas. o: { key, list, ground, eye, to, fov, shift, down, max, flight, sun, amb, fade, focus, chalk, win, flat, glow, ball, tape }
export function paint(out, o) {
  if (!isReady()) return false;
  const w = out.width, h = out.height;
  if (!w || !h) return false;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const aspect = w / h, cam = camera(o.eye, o.to, o.fov ?? 0.9, aspect, o.shift || 0, o.up), m = meshFor(o.key, o.list, o.ground), u = main.at;
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, o.clear ? 0 : 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  if (o.tape !== undefined) tapeTexture(o.tape);
  gl.useProgram(main.p); gl.uniformMatrix4fv(u.uVP, false, cam.m); gl.uniform3fv(u.uCam, o.eye); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uNoise, 1);
  const max = o.max ?? 1e6;
  gl.uniform1f(u.uMax, max); gl.uniform1f(u.uFlight, o.flight || 1); gl.uniform1f(u.uDown, o.down ?? 1e7); gl.uniform1f(u.uHigh, o.high ?? 2.4);
  gl.uniform1f(u.uSun, o.sun ?? 1); gl.uniform1f(u.uAmb, o.amb ?? 1); gl.uniform1f(u.uFade, o.fade ?? 0.016); gl.uniform1f(u.uFlat, o.flat ? 1 : 0); gl.uniform1f(u.uWin, o.win ?? 0.6); gl.uniform1f(u.uGlow, o.glow || 0);
  gl.uniform2fv(u.uFocus, o.focus || [0, 3]); gl.uniform4fv(u.uChalk, o.chalk || [0, 3, 0, 0]);
  gl.bindVertexArray(m.vao);
  gl.uniform1f(u.uShadow, 0); if (m.first) gl.drawArrays(gl.TRIANGLES, 0, m.first);
  if (o.down !== undefined) { gl.depthMask(false); gl.uniform1f(u.uShadow, 1); gl.drawArrays(gl.TRIANGLES, m.first, m.count - m.first); gl.uniform1f(u.uShadow, 0); gl.depthMask(true); }
  gl.drawArrays(gl.TRIANGLES, m.first, m.count - m.first);
  gl.bindVertexArray(null);
  if (o.ball) {
    const b = ball.at;
    gl.useProgram(ball.p); gl.uniformMatrix4fv(b.uVP, false, cam.m); gl.uniform3fv(b.uAt, o.ball.at); gl.uniform3fv(b.uRight, cam.r); gl.uniform3fv(b.uUp, cam.u); gl.uniform3fv(b.uFwd, cam.f); gl.uniform1f(b.uR, o.ball.r); gl.uniform1f(b.uSpin, o.ball.spin || 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.depthMask(false); gl.uniform1f(b.uShade, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.uniform1f(b.uShade, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disableVertexAttribArray(0);
  }
  if (gl.isContextLost()) return false;
  const x = out.getContext('2d');
  x.globalCompositeOperation = 'copy'; x.drawImage(canvas, 0, 0);
  return true;
}
