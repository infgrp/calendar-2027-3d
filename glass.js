// 입체 달력의 유리: 풍경(해 질 녘 바다), 굴절하는 날짜 주사위, 젖빛 유리판, 글자·보석 재질
// Babylon.js(전역 BABYLON)와 earcut 이 먼저 실려 있어야 한다.
const B = window.BABYLON, V3 = B.Vector3;
export const HB = [.475, .475, .45];          // 주사위 반 크기
const BEV = .14;                              // 주사위 모서리 둥글기
const SUN = new V3(.36, .034, -1).normalize();
const DIG_PX = 320, LAB_W = 320, LAB_H = 160;  // 숫자·공휴일 글씨 그림 한 칸

// 큐브맵은 오른손 좌표로 구워져 y·z 가 뒤집혀 있다
const ENV_FLIP = 'vec3(1.,-1.,-1.)';
const WORLD = `
const vec3 SUN = vec3(${SUN.x.toFixed(5)}, ${SUN.y.toFixed(5)}, ${SUN.z.toFixed(5)});
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 lim(vec3 c, float m){ float l = dot(c, vec3(.3,.55,.15)); return c * (l > m ? (m + (l-m)*.12)/l : 1.); }   // 눈부신 빛 누르기
vec3 tone(vec3 c){ c *= .95; c = (c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.), vec3(1./2.2)); }`;
const SKY = `${WORLD}
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*ns(p); p=p*2.07+13.7; a*=.5; } return v; }
vec3 grad(vec3 d){ float y = max(d.y, 0.);
  float az = dot(normalize(d.xz + 1e-5), normalize(SUN.xz))*.5+.5; float a3 = pow(az, 9.);
  vec3 hor = mix(vec3(.10,.15,.36), vec3(.98,.44,.23), a3), mid = mix(vec3(.035,.09,.28), vec3(.21,.16,.31), a3);
  vec3 c = mix(hor, mid, smoothstep(0., .20, y)); c = mix(c, vec3(.006,.026,.115), smoothstep(.10, .55, y));
  float s = max(dot(d, SUN), 0.); return c + vec3(1.,.55,.22)*(pow(s, 26.)*.20 + pow(s, 260.)*1.1); }
vec3 sky(vec3 d, float t){ vec3 c = grad(d); float s = max(dot(d,SUN),0.);
  if (d.y > 0.) { vec2 uv = d.xz/(d.y+.13)*vec2(.42,1.25); float n = fbm(uv + vec2(t*.01, 0.));   // 노을을 받는 얇은 구름
    float m = smoothstep(.47,.78,n)*smoothstep(.0,.10,d.y)*(1.-smoothstep(.45,.8,d.y));
    c = mix(c, mix(vec3(.06,.09,.24), vec3(.95,.50,.36), pow(s,7.)), m*.72); }
  float disc = smoothstep(.99900,.99915,s); return mix(c, mix(vec3(4.2,1.5,.55), vec3(9.,5.6,3.0), smoothstep(-.012,.075,d.y)), disc); }
vec3 world(vec3 d, float t){ if (d.y >= 0.) return sky(d, t);
  float k = 1./max(-d.y,.004); vec2 p = d.xz*k; float far = 1./(1.+k*.05);                        // 잔물결 이는 바다
  vec2 g = vec2(ns(p*3.1+t*.35)+ns(p*7.3-t*.5)*.5, ns(p*2.7+40.-t*.3)+ns(p*6.7+90.+t*.45)*.5) - .75;
  g *= smoothstep(150., 25., k); vec3 n = normalize(vec3(g.x*.05, 1., g.y*.15*(.35+far))); vec3 r = reflect(d, n); r.y = abs(r.y)+.004; r = normalize(r);
  float f = mix(.12, 1., pow(1.-clamp(-d.y,0.,1.), 4.)), s = max(dot(r,SUN),0.);
  return grad(r)*f*.9 + vec3(.006,.02,.055) + vec3(4.6,2.5,1.25)*smoothstep(.9955,.9995,s)*f; }`;

const ST = B.Effect.ShadersStore, HEAD = 'precision highp float;\n';
ST.calSkyVertexShader = HEAD + `attribute vec3 position; uniform mat4 viewProjection; uniform vec3 eye; varying vec3 vD; void main(){ vD = position; gl_Position = viewProjection*vec4(position*400.+eye, 1.); }`;
ST.calSkyFragmentShader = HEAD + `varying vec3 vD; uniform float t, raw; ${SKY} void main(){ vec3 c = world(normalize(vD), t); gl_FragColor = vec4(raw > .5 ? min(c, vec3(24.)) : tone(c), 1.); }`;

// ── 날짜 주사위: 앞면으로 들어온 빛이 안에서 꺾이고(최대 두 번 되비치고) 나가 풍경의 어디를 보는지 계산한다 ──
// aInfo = (날짜, 종류 0평일 1빨강 2파랑 3오늘, 공휴일 글씨 번호 또는 -1, 기념일이면 1)
ST.calGlassVertexShader = HEAD + `attribute vec3 position, normal; attribute vec4 aInfo;
 #include<instancesDeclaration>
 uniform mat4 viewProjection; uniform vec3 eye; varying vec3 vL, vN, vC, vX, vY, vZ, vW; varying vec4 vI;
 void main(){
 #include<instancesVertex>
 vec4 w = finalWorld*vec4(position,1.); mat3 m = mat3(finalWorld); float s2 = max(dot(m[0],m[0]), 1e-8); vL = position; vN = normal; vI = aInfo; vW = w.xyz;
 vC = (transpose(m)*(eye-finalWorld[3].xyz))/s2; float s = sqrt(s2); vX = m[0]/s; vY = m[1]/s; vZ = m[2]/s; gl_Position = viewProjection*w; }`;
ST.calGlassFragmentShader = HEAD + `varying vec3 vL, vN, vC, vX, vY, vZ, vW; varying vec4 vI; uniform samplerCube env; uniform sampler2D digits, labels; uniform float t, sweep; ${WORLD}
 const vec3 HB = vec3(${HB.join(',')}); const float BV = ${BEV}; const float IOR = 1.5;
 vec3 E(vec3 d, float l){ return textureLod(env, d*${ENV_FLIP}, l).rgb; }
 vec3 W(vec3 v){ return vX*v.x + vY*v.y + vZ*v.z; }
 vec2 dg(vec3 p){ float lb = step(-.5, vI.z); vec2 u = (p.xy/(2.*HB.xy) - vec2(0., .105*lb))/mix(1., .90, lb) + .5; float d = floor(vI.x+.5)-1.;
  float in1 = step(.02,u.x)*step(u.x,.98)*step(.02,u.y)*step(u.y,.98); return texture2D(digits, vec2((mod(d,8.)+u.x)/8., 1.-(floor(d/8.)+1.-u.y)/4.)).rg*in1; }
 vec2 lbl(vec3 p){ vec2 u = (p.xy/(2.*HB.xy) - vec2(0.,-.232))/vec2(.70,.35) + .5; float i = floor(vI.z+.5);
  float in1 = step(.01,u.x)*step(u.x,.99)*step(.01,u.y)*step(u.y,.99)*step(-.5,vI.z); i = max(i,0.); return texture2D(labels, vec2((mod(i,4.)+u.x)/4., 1.-(floor(i/4.)+1.-u.y)/8.)).rg*in1; }
 float XT(vec3 p, vec3 r){ vec3 q = (sign(r)*HB-p)/(r+sign(r)*1e-5); return max(min(q.x,min(q.y,q.z)),0.); }
 vec3 NR(vec3 p){ return normalize(p - clamp(p, -(HB-BV), HB-BV) + 1e-6); }
 void main(){
  vec3 v = normalize(vL - vC), n0 = normalize(vN); float front = smoothstep(.9,1.,n0.z), ff = smoothstep(.25,.7,n0.z);
  vec3 n = normalize(n0 + vec3(vL.xy,0.)*.20*front);                                   // 앞면은 아주 살짝 볼록한 렌즈
  float F = .04+.96*pow(1.-clamp(-dot(v,n),0.,1.),5.);
  vec3 sig = vI.y<.5 ? vec3(.42,.30,.16) : vI.y<1.5 ? vec3(.10,1.25,.95) : vI.y<2.5 ? vec3(1.45,.50,.05) : vec3(.02,.22,.60);
  vec3 r = refract(v, n, 1./IOR), p = vL;
  float t1 = XT(p,r); vec3 p1 = p+r*t1, n1 = NR(p1), o1 = refract(r,-n1,IOR);
  vec3 r2 = reflect(r,-n1), q1 = p1-n1*.002; float t2 = XT(q1,r2); vec3 p2 = q1+r2*t2, n2 = NR(p2), o2 = refract(r2,-n2,IOR);
  vec3 r3 = reflect(r2,-n2), q2 = p2-n2*.002; float t3 = XT(q2,r3); vec3 p3 = q2+r3*t3, n3 = NR(p3), o3 = refract(r3,-n3,IOR);
  bool k1o = dot(o1,o1)>.1, k2o = dot(o2,o2)>.1;
  // 유리 속에 떠 있는 숫자·공휴일 이름
  float a = (.24-p.z)/r.z, b = (.10-p.z)/r.z, c = (.24-q1.z)/r2.z, e = (.36-p.z)/r.z;
  vec2 dA = dg(p+r*a)*step(0.,a)*step(a,t1), dB = dg(p+r*b)*step(0.,b)*step(b,t1), dC = dg(q1+r2*c)*step(0.,c)*step(c,t2), dL = lbl(p+r*e)*step(0.,e)*ff;
  float ink = max(dA.x*mix(.14,1.,ff), k1o?0.:dC.x*.16), shade = max(max(dA.y, dB.x*.6), dL.y)*ff;
  float dist = k1o ? t1 : k2o ? t1+t2 : t1+t2+t3; vec3 ne = k1o ? n1 : k2o ? n2 : n3, o = k1o ? o1 : k2o ? o2 : o3; r = k1o ? r : k2o ? r2 : r3;
  vec3 oR = refract(r,-ne,IOR-.022), oB = refract(r,-ne,IOR+.026); if (dot(o,o)<.1) o = r; if (dot(oR,oR)<.1) oR = o; if (dot(oB,oB)<.1) oB = o;   // 가장자리 무지갯빛
  float L = k1o ? 4.2*front : 0.; vec3 tr = vec3(E(W(oR),L).r, E(W(o),L).g, E(W(oB),L).b); tr = lim(tr, mix(1.4, .34, front)); vec3 ab = exp(-sig*dist*1.15), col = tr*ab + ab*vec3(.030,.040,.065);
  if (vI.y>2.5) col = mix(col, vec3(1.25,.86,.52), .60) + vec3(.5,.28,.12)*(.5+.10*sin(t*1.8))*exp(-dot(p1,p1)*3.);                             // 오늘: 안에서 켜진 등불
  vec3 rw = reflect(W(v), W(n)), rf = E(rw, 0.), wn = normalize(W(n0));
  float bev = 1.-smoothstep(.80,.985,max(abs(n0.x),max(abs(n0.y),abs(n0.z))));
  float sunSide = pow(clamp(dot(wn, normalize(vec3(SUN.x+.55, .35, .15)))*.5+.5,0.,1.),5.);
  col += bev*(vec3(1.7,.95,.55)*sunSide*.42 + vec3(.30,.36,.54)*pow(clamp(wn.y*.6+.4,0.,1.),2.)*.7) * (vI.y>2.5 ? 1.5 : 1.);
  float inner = smoothstep(.62,1.,max(abs(vL.x),abs(vL.y))/HB.x)*front; col += inner*ab*vec3(.10,.12,.17);
  float dgn = clamp((vL.y-vL.x)/(HB.x*2.)*.5+.5,0.,1.); col = mix(col, vec3(.40,.44,.60)*(.35+.65*ab), front*(.10+.26*dgn*dgn));                 // 왼쪽 위에서 흐르는 뽀얀 윤기
  float sd = dot(vW.xy, vec2(.6,.8)) - sweep; col += vec3(1.,.90,.78)*(exp(-sd*sd*4.)*.22 + exp(-(sd+.7)*(sd+.7)*30.)*.12);                        // ✨ 몇 초마다 지나가는 빛줄기
  vec3 k1 = normalize(vec3(-.55,.62,.75)), kx = normalize(cross(vec3(0,1,0),k1)), ky = cross(k1,kx); float kz = dot(rw,k1); vec2 kp = vec2(dot(rw,kx),dot(rw,ky))/max(kz,.01);
  float win = kz>0. ? smoothstep(.34,.30,abs(kp.x))*smoothstep(.22,.18,abs(kp.y))*smoothstep(.0,.02,abs(kp.x)-.012) : 0.;
  col = col*(1.-F) + rf*F + vec3(1.,.93,.82)*win*(.05+F*2.);
  vec3 outc = tone(col), dc = vI.y<.5 ? vec3(1.,.985,.95) : vI.y<1.5 ? vec3(1.,.88,.84) : vI.y<2.5 ? vec3(.88,.96,1.) : vec3(.13,.12,.27);
  if (vI.y < 2.5) outc *= 1.-.46*shade; else outc = mix(outc, vec3(1.,.95,.86), shade*.35);
  outc = mix(outc, dc, ink*(1.-F*.8)); outc = mix(outc, vI.w>.5 && vI.y<2.5 ? vec3(.86,.93,1.) : dc, dL.x);
  gl_FragColor = vec4(outc, 1.); }`;

// ── 젖빛 유리판·색유리 조각: 풍경의 흐린 단계를 여러 점 읽어 뽀얗게 번지게 한다 ──
// aP = (판 위의 x, y, 반너비, 반높이), aQ = (둥글기, 밝기, 색 진하기), aT = 색
ST.calFrostVertexShader = HEAD + `attribute vec3 position, aQ, aT; attribute vec4 aP; uniform mat4 world, viewProjection; varying vec3 vW, vQ, vT; varying vec4 vP;
 void main(){ vec4 w = world*vec4(position,1.); vW = w.xyz; vP = aP; vQ = aQ; vT = aT; gl_Position = viewProjection*w; }`;
ST.calFrostFragmentShader = HEAD + `varying vec3 vW, vQ, vT; varying vec4 vP; uniform vec3 eye; uniform samplerCube env; ${WORLD}
 vec3 E(vec3 d){ vec3 c = textureLod(env, d*${ENV_FLIP}, 3.6).rgb; return c*1.12/(1.+.55*dot(c, vec3(.3,.55,.15))); }
 void main(){ vec2 p = vP.xy, hs = vP.zw, q = abs(p)-hs+vQ.x; float sd = length(max(q,0.))+min(max(q.x,q.y),0.)-vQ.x, w = fwidth(sd), a = 1.-smoothstep(-w,w,sd); if (a < .004) discard;
  vec3 d = normalize(vW-eye); d = normalize(d + vec3(p/hs*.055, 0.)*smoothstep(-1.,0.,sd));
  vec3 u = normalize(cross(d, vec3(0.,1.,0.))), v = cross(u, d); float k = .085;
  vec3 c = (E(d)*2. + E(d+u*k) + E(d-u*k) + E(d+v*k) + E(d-v*k) + E(d+(u+v)*k*.75) + E(d-(u+v)*k*.75) + E(d+(u-v)*k*.75) + E(d-(u-v)*k*.75))/10.;
  float dg = clamp((p.y/hs.y-p.x/hs.x)*.25+.5,0.,1.), lit = .22+.78*pow(abs(dg*2.-1.),1.3);
  c = (c*vec3(.30,.31,.40) + vec3(.030,.034,.085) + vec3(.10,.11,.16)*pow(dg,2.2))*vQ.y; c = mix(c, vT, vQ.z);
  vec3 o = tone(c) + (h1(gl_FragCoord.xy)-.5)*.018; float ln = 1.-smoothstep(.012,.012+w*1.5,abs(sd+.018)); o = mix(o, vec3(1.,.97,.95), ln*lit*.85); o += exp(sd*5.)*.07*lit; a *= .96;
  gl_FragColor = vec4(o, a); }`;

// ── 글자·보석(빛 받는 불투명 재질)과 캔버스 글씨판 ──
ST.calSolidVertexShader = HEAD + `attribute vec3 position, normal;
 #include<instancesDeclaration>
 uniform mat4 viewProjection; varying vec3 vW, vN; void main(){
 #include<instancesVertex>
 vec4 w = finalWorld*vec4(position,1.); vW = w.xyz; vN = mat3(finalWorld)*normal; gl_Position = viewProjection*w; }`;
ST.calSolidFragmentShader = HEAD + `varying vec3 vW, vN; uniform vec3 eye, base; uniform float mir, gem; uniform samplerCube env; ${WORLD}
 void main(){ vec3 v = normalize(vW-eye), n = normalize(vN); if (dot(n,v)>0.) n = -n; float F = pow(1.-abs(dot(n,v)),3.); vec3 e = textureLod(env, reflect(v,n)*${ENV_FLIP}, 1.).rgb, c;
  if (gem > .5) { float kd = max(dot(n, normalize(vec3(-.4,.7,.6))),0.); vec3 h = normalize(normalize(vec3(.35,.5,.6))-v); c = base*base*(.30+1.5*kd) + e*base*.5 + vec3(1.,.95,.9)*pow(max(dot(n,h),0.),60.)*1.2; }
  else if (mir < 1.) { gl_FragColor = vec4(pow(base, vec3(1./2.2))*(.95+.05*n.y), 1.); return; }        // 글자는 색 그대로 또렷하게
  else c = base*(1.5+.4*n.y) + e*base*mir*.5;
  gl_FragColor = vec4(tone(c), 1.); }`;
ST.calTexVertexShader = HEAD + `attribute vec3 position; attribute vec2 uv; uniform mat4 worldViewProjection; varying vec2 vU; void main(){ vU = uv; gl_Position = worldViewProjection*vec4(position,1.); }`;
ST.calTexFragmentShader = HEAD + `varying vec2 vU; uniform sampler2D tex; void main(){ gl_FragColor = texture2D(tex, vU); if (gl_FragColor.a < .003) discard; }`;

ST.calLineVertexShader = HEAD + `attribute vec3 position; uniform mat4 worldViewProjection; void main(){ gl_Position = worldViewProjection*vec4(position,1.); }`;
ST.calLineFragmentShader = HEAD + `void main(){ gl_FragColor = vec4(.17); }`;

// 모서리가 둥근 상자
function boxData([hx, hy, hz], b, seg) {
  const h = [hx, hy, hz]; b = Math.min(b, hx * .98, hy * .98, hz * .98); const pos = [], nor = [], idx = [];
  const line = (e) => { const a = []; for (let i = 0; i <= seg; i++) a.push(-e + b * (1 - Math.cos(i / seg * Math.PI / 2))); return [...a, ...a.map((x) => -x).reverse()]; }, L = h.map(line);
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, base = pos.length / 3, A = L[u], C = L[v], n = A.length;
    for (const cv of C) for (const cu of A) {
      const p = [0, 0, 0]; p[ax] = sg * h[ax]; p[u] = cu; p[v] = cv;
      const q = p.map((x, i) => Math.max(-(h[i] - b), Math.min(h[i] - b, x))), d = p.map((x, i) => x - q[i]), l = Math.hypot(...d) || 1;
      for (let i = 0; i < 3; i++) { d[i] /= l; pos.push(q[i] + d[i] * b); } nor.push(...d);
    }
    for (let j = 0; j < C.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = base + j * n + i, t = [a, a + 1, a + n + 1, a, a + n + 1, a + n]; idx.push(...(sg < 0 ? t : t.reverse())); }
  }
  return { pos, nor, idx };
}
const lin = (hex) => { const c = B.Color3.FromHexString(hex).toLinearSpace(); return [c.r, c.g, c.b]; };

export function createGlass(scene, FONT) {
  const eyeMats = [];
  const mk = (name, shader, attributes, uniforms, samplers = [], extra = {}) => {
    const m = new B.ShaderMaterial(name, scene, shader, { attributes, uniforms: ['world', 'viewProjection', 'worldViewProjection', 'eye', ...uniforms], samplers, ...extra });
    if (shader !== 'calTex') eyeMats.push(m); return m;
  };
  // 하늘: 화면용 하나, 유리에 비칠 큐브맵을 굽는 데 하나
  const sky = B.MeshBuilder.CreateSphere('sky', { diameter: 2, segments: 24 }, scene); sky.alwaysSelectAsActiveMesh = true; sky.isPickable = false;
  const skyMat = mk('sky', 'calSky', ['position'], ['t', 'raw']), rawMat = new B.ShaderMaterial('skyRaw', scene, 'calSky', { attributes: ['position'], uniforms: ['viewProjection', 'eye', 't', 'raw'] });
  for (const [m, raw] of [[skyMat, 0], [rawMat, 1]]) { m.backFaceCulling = false; m.disableDepthWrite = true; m.setFloat('raw', raw); m.setFloat('t', 40); m.setVector3('eye', V3.Zero()); }
  sky.material = skyMat; scene.setRenderingOrder(0, (a, b) => (a.getMesh() === sky) - (b.getMesh() === sky));   // 하늘은 맨 뒤에 그려 가려진 곳을 건너뛴다
  const probe = new B.ReflectionProbe('env', 512, scene, true, true), ENV = probe.cubeTexture; probe.position = V3.Zero(); probe.renderList.push(sky);
  ENV.setMaterialForRendering(sky, rawMat); scene.customRenderTargets.push(ENV); probe.refreshRate = 1; let baked = 0;
  scene.onAfterRenderObservable.add(() => { if (baked < 4 && rawMat.isReady(sky) && ++baked === 4) probe.refreshRate = 0; });   // 네 번 굽고 나면 멈춘다

  // 글씨 그림: 1~31 과 그 해 공휴일 이름. R = 글자, G = 글자 뒤 그늘
  const digits = new B.DynamicTexture('digits', { width: DIG_PX * 8, height: DIG_PX * 4 }, scene, true), labels = new B.DynamicTexture('labels', { width: LAB_W * 4, height: LAB_H * 8 }, scene, true);
  for (const x of [digits, labels]) { x.anisotropicFilteringLevel = 16; x.wrapU = x.wrapV = 0; }
  const inkText = (g, s, x, y, blur) => { g.shadowColor = '#0f0'; g.shadowBlur = blur; g.fillStyle = '#0f0'; g.fillText(s, x, y); g.shadowBlur = 0; g.fillStyle = '#f00'; g.fillText(s, x, y); };
  const black = (tx) => { const g = tx.getContext(), { width: w, height: h } = tx.getSize(); g.globalCompositeOperation = 'source-over'; g.shadowBlur = 0; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.textAlign = 'center'; g.textBaseline = 'middle'; return g; };
  const cell = (g, x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
  { const g = black(digits); g.font = `700 ${DIG_PX * .44}px "Noto Sans KR"`;
    for (let d = 1; d <= 31; d++) { const x = (d - 1) % 8 * DIG_PX, y = ((d - 1) / 8 | 0) * DIG_PX; cell(g, x, y, DIG_PX, DIG_PX, () => inkText(g, String(d), x + DIG_PX / 2, y + DIG_PX * .523, DIG_PX * .17)); }
    digits.update(true); }
  function setLabels(list, big) {   // 다섯 글자가 넘으면 두 줄로 나눠 크게 적는다
    const g = black(labels);
    list.slice(0, 32).forEach((s, i) => { const x = i % 4 * LAB_W, y = (i / 4 | 0) * LAB_H, n = [...s];
      const sp = s.indexOf(' '), lines = n.length <= 4 ? [s] : sp > 0 ? [s.slice(0, sp), s.slice(sp + 1)] : [n.slice(0, n.length === 5 ? 2 : Math.ceil(n.length / 2)).join(''), n.slice(n.length === 5 ? 2 : Math.ceil(n.length / 2)).join('')];
      let fs = lines.length === 1 ? (n.length < 3 ? (big ? 118 : 90) : n.length < 4 ? (big ? 100 : 82) : 74) : 66; do g.font = `700 ${fs--}px "Noto Sans KR"`; while (Math.max(...lines.map((l) => g.measureText(l).width)) > LAB_W * .94 && fs > 12);
      cell(g, x, y, LAB_W, LAB_H, () => lines.forEach((l, j) => inkText(g, l, x + LAB_W / 2, y + LAB_H * (lines.length === 1 ? .42 : .27 + j * .46), 22))); });
    labels.update(true);
  }

  const glassMat = mk('glass', 'calGlass', ['position', 'normal', 'aInfo'], ['t', 'sweep'], ['env', 'digits', 'labels']);
  glassMat.setTexture('env', ENV); glassMat.setTexture('digits', digits); glassMat.setTexture('labels', labels); glassMat.setFloat('sweep', -99); glassMat.setFloat('t', 0);
  const cubeData = boxData(HB, BEV, 4);
  function cubes(info) {   // 한 달 주사위를 한 번에 그린다. info: 주사위마다 네 값
    const m = new B.Mesh('cubes', scene), vd = new B.VertexData(), n = info.length / 4, buf = new Float32Array(n * 16);
    vd.positions = cubeData.pos; vd.normals = cubeData.nor; vd.indices = cubeData.idx; vd.applyToMesh(m); m.material = glassMat; m.alwaysSelectAsActiveMesh = true; m.isPickable = false;
    m.thinInstanceSetBuffer('matrix', buf, 16, false); m.thinInstanceSetBuffer('aInfo', new Float32Array(info), 4, true); return { mesh: m, buf };
  }

  const plateMat = mk('plate', 'calFrost', ['position', 'aP', 'aQ', 'aT'], [], ['env'], { needAlphaBlending: true }); plateMat.setTexture('env', ENV); plateMat.backFaceCulling = false; plateMat.disableDepthWrite = true;
  const fill = (m, w, h, r, bright, mix, tint) => { const p = m.getVerticesData('position'), n = p.length / 3, P = [], Qv = [], T = [], c = lin(tint); for (let i = 0; i < n; i++) { P.push(p[i * 3], p[i * 3 + 1], w / 2, h / 2); Qv.push(r, bright, mix); T.push(...c); }
    m.setVerticesData('aP', P, false, 4); m.setVerticesData('aQ', Qv, false, 3); m.setVerticesData('aT', T, false, 3); return m; };
  function plate(w, h, { r = .3, bright = 1, mix = 0, tint = '#ffffff', bend = null } = {}) {   // 젖빛 판 (bend: x → z 로 휘게)
    const nx = bend ? 48 : 1, pos = [], nor = [], idx = [];
    for (let j = 0; j < 2; j++) for (let i = 0; i <= nx; i++) { const x = -w / 2 + w * i / nx; pos.push(x, (j - .5) * h, bend ? bend(x) : 0); nor.push(0, 0, 1); }
    for (let i = 0; i < nx; i++) idx.push(i, i + 1, i + nx + 2, i, i + nx + 2, i + nx + 1);
    const m = new B.Mesh('plate', scene), vd = new B.VertexData(); vd.positions = pos; vd.normals = nor; vd.indices = idx; vd.applyToMesh(m); fill(m, w, h, r, bright, mix, tint); m.material = plateMat; return m;
  }

  const solid = (hex, mir = 0, gem = 0) => { const m = mk('solid', 'calSolid', ['position', 'normal'], ['base', 'mir', 'gem'], ['env']); m.setColor3('base', new B.Color3(...lin(hex))); m.setFloat('mir', mir); m.setFloat('gem', gem); m.setTexture('env', ENV); m.backFaceCulling = false; return m; };
  const texts = {};
  function text(s, size, depth, mat) {   // 두께 있는 한글 글자 (같은 글자는 도형을 나눠 쓴다)
    const k = `${s}|${size}|${depth}`; let src = texts[k];
    if (!src) { src = B.MeshBuilder.CreateText('t', s, FONT, { size, depth, resolution: 10 }, scene, window.earcut); src.bakeCurrentTransformIntoVertices(); src.refreshBoundingInfo(); const bb = src.getBoundingInfo().boundingBox, c = bb.center;
      src.bakeTransformIntoVertices(B.Matrix.Translation(-c.x, -c.y, -c.z)); src.hw = bb.extendSize.x; src.setEnabled(false); texts[k] = src; }
    const m = src.clone('t'); m.setEnabled(true); m.isPickable = false; m.material = mat; m.hw = src.hw; return m;
  }
  function canvasPlane(wPx, hPx, worldW, draw) {   // 캔버스에 그린 글씨판 (2배로 그려 확대해도 또렷하게)
    const SC = 2, tx = new B.DynamicTexture('cv', { width: Math.ceil(wPx * SC), height: Math.ceil(hPx * SC) }, scene, true), g = tx.getContext(); g.scale(SC, SC); draw(g, wPx, hPx); tx.update(true, true); tx.anisotropicFilteringLevel = 8; tx.wrapU = tx.wrapV = 0;
    const m = B.MeshBuilder.CreatePlane('cv', { width: worldW, height: worldW * hPx / wPx, sideOrientation: B.Mesh.DOUBLESIDE }, scene), mt = mk('cv', 'calTex', ['position', 'uv'], [], ['tex'], { needAlphaBlending: true });
    mt.setTexture('tex', tx); mt.alphaMode = B.Constants.ALPHA_PREMULTIPLIED; mt.backFaceCulling = false; mt.disableDepthWrite = true; m.material = mt; m.own = () => { tx.dispose(); mt.dispose(); }; return m;
  }
  const lineMat = mk('line', 'calLine', ['position'], [], [], { needAlphaBlending: true }); lineMat.alphaMode = B.Constants.ALPHA_PREMULTIPLIED; lineMat.disableDepthWrite = true; lineMat.backFaceCulling = false;
  function hlines(x0, x1, ys, th = .014) {   // 은은한 가로줄 묶음
    const pos = [], idx = []; for (const y of ys) { const b = pos.length / 3; pos.push(x0, y - th / 2, 0, x1, y - th / 2, 0, x1, y + th / 2, 0, x0, y + th / 2, 0); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const m = new B.Mesh('lines', scene), vd = new B.VertexData(); vd.positions = pos; vd.indices = idx; vd.applyToMesh(m); m.material = lineMat; return m;
  }
  function kill(node) { for (const m of [node, ...node.getDescendants(false)]) m.own?.(); node.dispose(); }   // 이 물체만 쓰던 글씨 그림까지 함께 치운다

  // 부드러운 후광(오늘)과 별 반짝이
  const halo = new B.DynamicTexture('halo', 256, scene, true); { const g = halo.getContext(), q = g.createRadialGradient(128, 128, 0, 128, 128, 127); for (const [o, a] of [[0, .55], [.35, .30], [.7, .08], [1, 0]]) q.addColorStop(o, `rgba(255,205,150,${a})`); g.fillStyle = q; g.fillRect(0, 0, 256, 256); halo.update(true, true); }
  const haloMat = mk('halo', 'calTex', ['position', 'uv'], [], ['tex'], { needAlphaBlending: true }); haloMat.setTexture('tex', halo); haloMat.alphaMode = B.Constants.ALPHA_ONEONE; haloMat.disableDepthWrite = true; haloMat.backFaceCulling = false;
  const star = new B.DynamicTexture('star', 128, scene, true); { const g = star.getContext();
    for (const [w, h, a] of [[62, 1.6, 1], [1.6, 62, 1], [30, 1.2, .5], [1.2, 30, .5], [14, 14, 1]]) { g.save(); g.translate(64, 64); g.scale(w, h); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,246,228,${a})`); q.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } star.hasAlpha = true; star.update(); }
  const sm = new B.SpriteManager('stars', '', 60, 128, scene); sm.texture = star; sm.blendMode = B.Constants.ALPHA_ADD; sm.disableDepthWrite = true; sm.isPickable = false;
  const stars = Array.from({ length: 60 }, () => { const s = new B.Sprite('s', sm); s.size = 0; s.life = 1; s.max = .5; s.dur = .9; return s; });

  // 보석: 종류마다 다른 모양 (같은 모양은 인스턴스로)
  const poly = (type, size) => { const m = B.MeshBuilder.CreatePolyhedron('gem', { type, size }, scene); m.convertToFlatShadedMesh(); return m; };
  const starShape = () => { const p = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? .055 : .125, a = Math.PI / 2 + i * Math.PI / 5; p.push(new V3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
    const m = B.MeshBuilder.ExtrudePolygon('gem', { shape: p, depth: .055 }, scene, window.earcut); m.position.y = .0275; m.rotation.x = Math.PI / 2; m.bakeCurrentTransformIntoVertices(); m.convertToFlatShadedMesh(); return m; };
  const GEM = { work: () => poly(1, .09), class: () => poly(3, .068), me: () => poly(2, .068), trip: () => poly(11, .085), imp: starShape, etc: () => B.MeshBuilder.CreateTorus('gem', { diameter: .15, thickness: .06, tessellation: 28 }, scene) };
  const gemSrc = {}; const gem = (cat, color) => { let s = gemSrc[cat]; if (!s) { s = gemSrc[cat] = (GEM[cat] || GEM.etc)(); s.material = solid(color, 0, 1); s.setEnabled(false); s.isPickable = false; } const i = s.createInstance('gem'); i.setEnabled(true); i.isPickable = false; return i; };

  return {
    skyMat, glassMat, haloMat, cubes, plate, hlines, solid, text, canvasPlane, kill, setLabels, stars, gem,
    ready: () => baked >= 4 && skyMat.isReady(sky),
    frame(eye, t, sweep, still) { for (const m of eyeMats) m.setVector3('eye', eye); glassMat.setFloat('t', t); glassMat.setFloat('sweep', sweep); if (!still) skyMat.setFloat('t', 40 + t); },
  };
}
