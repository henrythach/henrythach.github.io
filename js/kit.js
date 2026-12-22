// Shared building blocks: shapes, people, particles, and the lettering.
import * as THREE from 'three';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const lambert = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
export const glowing = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

// Repeatable random numbers, so a scene looks the same on every visit.
export function rng(s = 1) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true; parent?.add(m); return m;
}
export const box = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
export const cyl = (r1, r2, h, mat, x, y, z, p, n = 10) => mesh(new THREE.CylinderGeometry(r1, r2, h, n), mat, x, y, z, p);

const LETTERS = {
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  N: ['10001', '11001', '11101', '10111', '10011', '10001', '10001'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
};
// Ground positions for each block of the name, written on two lines.
export function nameCells(x0, z0, w, h) {
  const out = [];
  ['HENRY', 'THACH'].forEach((word, line) => [...word].forEach((ch, i) =>
    LETTERS[ch].forEach((row, r) => [...row].forEach((bit, c) => {
      if (bit === '1') out.push({ x: x0 + (i * 6 + c + .5) * w, z: z0 + (line * 9 + r + .5) * h, order: (line * 29 + i * 6 + c) / 58 });
    }))));
  return out;
}

// A square canvas mapped onto the ground, `size` world units across.
export class GroundMap {
  constructor(size, res = 1024) {
    this.size = size; this.res = res;
    this.canvas = Object.assign(document.createElement('canvas'), { width: res, height: res });
    this.ctx = this.canvas.getContext('2d');
    this.ctx.fillStyle = '#000'; this.ctx.fillRect(0, 0, res, res);
    this.ctx.globalCompositeOperation = 'lighten';
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.flipY = false; this.texture.generateMipmaps = false; this.texture.minFilter = THREE.LinearFilter;
  }
  px(v) { return (v / this.size + .5) * this.res; }
  // Soft round dent. rgb channels can carry different things.
  blob(x, z, rx, rz, rgb = [255, 255, 255], rot = 0) {
    const c = this.ctx, s = this.res / this.size;
    c.save(); c.translate(this.px(x), this.px(z)); c.rotate(rot); c.scale(rx * s, rz * s);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1), k = a => `rgb(${rgb.map(v => v * a | 0)})`;
    g.addColorStop(0, k(1)); g.addColorStop(.55, k(.92)); g.addColorStop(1, k(0));
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  }
}

export const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return noise(p)*.5+noise(p*2.03+7.1)*.27+noise(p*4.1+3.7)*.15+noise(p*8.2)*.08; }`;

// Add to a lit material: `color`, `normal` (a world normal called N) and `glow` snippets.
export function patch(mat, stage, uniforms, { pars = '', color = '', normal = '', glow = '' }) {
  mat.customProgramCacheKey = () => pars + color + normal + glow; // or Three.js reuses another season's ground
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, stage.shared, uniforms);
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = `varying vec3 vW; uniform float uTime; uniform vec2 uRes; uniform sampler2D uMirror; uniform mat4 uMirrorPV;
      ${NOISE}
      vec3 mirror(vec3 p, vec2 off){ vec4 q=uMirrorPV*vec4(p,1.); return texture2D(uMirror,q.xy*.5+.5+off/uRes).rgb; }
      ${pars}\n` + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + color)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>\n{ vec3 N=vec3(0.,1.,0.); ${normal} normal=normalize((viewMatrix*vec4(normalize(N),0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + glow);
  };
  return mat;
}

// Endless falling specks (snow).
export function falling(stage, n, size, centre, vel, color, px, seed = 1) {
  const R = rng(seed), p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = R() * size.x; p[i * 3 + 1] = R() * size.y; p[i * 3 + 2] = R() * size.z; s[i] = R(); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uTime: stage.shared.uTime, size: { value: size }, c0: { value: centre }, vel: { value: vel }, color: { value: new THREE.Color(color) }, px: { value: px } },
    vertexShader: `uniform float uTime,px; uniform vec3 size,c0,vel; attribute float s;
      void main(){ vec3 p=position+vel*(.6+s*.8)*uTime; p.x+=sin(uTime*(.5+s)+s*40.)*.35; p=mod(p,size)-size*vec3(.5,0.,.5)+c0;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=s>.82?px+1.:px; }`,
    fragmentShader: 'uniform vec3 color; void main(){ gl_FragColor=vec4(color,1.); }',
  });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}

// Rising steam from a point: coffee, breath, a chimney.
export function steam(stage, { n = 26, height = 1, width = .16, color = '#ffffff', bright = .5, speed = .4, size = 2 }) {
  const s = new Float32Array(n), g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) s[i] = (i + .5) / n;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { uTime: stage.shared.uTime, H: { value: height }, W: { value: width }, color: { value: new THREE.Color(color) }, B: { value: bright }, sp: { value: speed }, size: { value: size } },
    vertexShader: `uniform float uTime,H,W,sp,size; attribute float s; varying float a;
      void main(){ float l=fract(s*7.31+uTime*sp*(.7+s*.6)); vec3 p=vec3(sin(l*6.+uTime*1.3+s*3.)*W*l+(fract(s*91.7)-.5)*W*(.3+l), l*H, 0.);
      a=smoothstep(0.,.15,l)*(1.-l); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_PointSize=size*(1.+l*1.4); }`,
    fragmentShader: 'uniform vec3 color; uniform float B; varying float a; void main(){ gl_FragColor=vec4(color,a*B); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}

// Soft light bloom that dithers nicely.
export function halo(color, size, k = 1) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(color).multiplyScalar(k) }, S: { value: size } },
    vertexShader: 'uniform float S; varying vec2 u; void main(){ u=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*S; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'uniform vec3 c; varying vec2 u; void main(){ float a=max(0.,1.-length(u)); gl_FragColor=vec4(c*a*a*a,1.); }' });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); o.frustumCulled = false; return o;
}

const UP = V(0, 1, 0);
function limb(m, a, b) {
  const d = b.clone().sub(a), l = d.length();
  m.position.copy(a).addScaledVector(d, .5); m.scale.y = l; m.quaternion.setFromUnitVectors(UP, d.divideScalar(l || 1));
}
// Two-bone joint (knee or elbow), bending toward `pole`.
function joint(a, b, len, pole) {
  const mid = a.clone().add(b).multiplyScalar(.5), d = a.distanceTo(b) / 2;
  const ax = b.clone().sub(a).normalize(), p = pole.clone().addScaledVector(ax, -pole.dot(ax)).normalize();
  return mid.addScaledVector(p, Math.sqrt(Math.max(0, len * len - d * d)));
}

// Always a maroon top and black bottoms, cut to suit the weather.
const SKIN = '#dba274', HAIR = '#15131a', MAROON = '#8f2238', GRAY = '#8b8f9c', BLACK = '#1b1b22', WHITE = '#f1f1f4';
const top = { skin: SKIN, coat: MAROON, legs: BLACK, boots: WHITE };
export const OUTFIT = {
  winter: { ...top, boots: '#41444f', scarf: GRAY },   // coat, scarf and boots
  spring: { ...top, sleeves: SKIN },                   // sleeves pushed up, joggers
  summer: { ...top, sleeves: SKIN, shins: SKIN },      // T-shirt and shorts
  autumn: { ...top, scarf: GRAY },                     // sweater and scarf
};

// A little self-light keeps his clothes their own color in any scene.
const cloth = (c, k = .5) => lambert(c, { emissive: c, emissiveIntensity: k });
// A small posable person. Local +z is forward, feet at y=0, about 1.8 tall.
export class Person {
  constructor({ coat, legs, boots, shins = legs, sleeves = coat, skin = SKIN, hat, scarf }) {
    const g = this.group = new THREE.Group(), C = cloth(coat), L = cloth(legs), B = cloth(boots), S = cloth(skin, .7);
    const part = (r, m) => cyl(r, r, 1, m, 0, 0, 0, g, 8);
    this.thigh = [part(.115, L), part(.115, L)]; this.shin = [part(.09, cloth(shins)), part(.09, cloth(shins))];
    this.up = [part(.085, C), part(.085, C)]; this.fore = [part(.075, cloth(sleeves)), part(.075, cloth(sleeves))];
    this.foot = [box(.16, .13, .32, B, 0, 0, 0, g), box(.16, .13, .32, B, 0, 0, 0, g)];
    this.hand = [box(.12, .12, .12, S, 0, 0, 0, g), box(.12, .12, .12, S, 0, 0, 0, g)];
    this.torso = box(.5, 1, .3, C, 0, 0, 0, g);
    this.head = new THREE.Group(); g.add(this.head);
    box(.26, .28, .27, S, 0, .1, 0, this.head);
    if (hat) { box(.31, .17, .32, cloth(hat), 0, .24, 0, this.head); box(.1, .09, .1, cloth(hat), 0, .36, 0, this.head); }
    const H = cloth(HAIR); // short black hair: top, back and sides, with a side-swept fringe
    if (!hat) { box(.3, .13, .31, H, 0, .265, -.005, this.head); box(.17, .05, .04, H, -.05, .2, .145, this.head); }
    box(.3, .2, .1, H, 0, .15, -.11, this.head); for (const s of [-1, 1]) { box(.03, .1, .14, H, s * .14, .17, -.02, this.head); box(.045, .045, .02, H, s * .065, .1, .137, this.head); }
    if (scarf) box(.36, .12, .34, cloth(scarf), 0, -.08, 0, this.head);
  }
  // hip and chest: [y, z]. feet and hands: [x, y, z] for left, right.
  pose({ hip, chest, feet, hands, look = 0, knees = 1, elbow = -1 }) {
    const h = V(0, ...hip), c = V(0, ...chest);
    limb(this.torso, h.clone().add(V(0, -.08, 0)), c.clone().add(V(0, .06, 0)));
    const d = c.clone().sub(h).normalize();
    this.head.position.copy(c).addScaledVector(d, .2); this.head.rotation.x = look;
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, f = V(...feet[i]), a = f.clone().add(V(0, .1, 0)), hp = h.clone().add(V(s * .13, 0, 0));
      const k = joint(hp, a, .45, V(s * .25, .1, knees));
      limb(this.thigh[i], hp, k); limb(this.shin[i], k, a); this.foot[i].position.copy(f).add(V(0, .065, .05));
      const sh = c.clone().add(V(s * .29, -.02, 0)), hd = V(...hands[i]), e = joint(sh, hd, .33, V(s * .4, -.2, elbow));
      limb(this.up[i], sh, e); limb(this.fore[i], e, hd); this.hand[i].position.copy(hd);
    }
  }
}

export function mug(parent, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  cyl(.085, .07, .2, lambert('#f4efe6'), 0, .1, 0, g); cyl(.088, .082, .09, lambert('#c9573a'), 0, .1, 0, g); return g;
}

export function barbell(parent, plates = ['#d8362f', '#e8a92e'], len = 2.5) {
  const g = new THREE.Group(); parent.add(g);
  const bar = cyl(.03, .03, len, lambert('#b9c4d4'), 0, 0, 0, g, 6); bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) plates.forEach((c, i) => {
    const r = .36 - i * .07, p = cyl(r, r, .1, lambert(c), s * (len / 2 - .42 + i * .12), 0, 0, g, 18); p.rotation.z = Math.PI / 2;
  });
  return g;
}

export function kettlebell(parent, x, y, z, band = '#d8362f') {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  mesh(new THREE.SphereGeometry(.27, 12, 9), lambert('#565a78'), 0, .25, 0, g); mesh(new THREE.TorusGeometry(.15, .045, 6, 12), lambert('#7a7e9c'), 0, .53, 0, g);
  cyl(.275, .275, .07, lambert(band), 0, .26, 0, g, 12); return g;
}

export function laptop(parent, x, y, z, turn = 0) {
  const g = new THREE.Group(), shell = lambert('#aab4c8'); g.position.set(x, y, z); g.rotation.y = turn; parent.add(g);
  box(.62, .04, .44, shell, 0, .02, .06, g); const lid = box(.62, .42, .03, shell, 0, .23, -.18, g), scr = box(.54, .34, .02, glowing('#7fe4f2', 1.3), 0, .23, -.155, g);
  lid.rotation.x = scr.rotation.x = -.25; scr.castShadow = false; return g;
}

export const leafShape = () => new THREE.PlaneGeometry(.24, .24).rotateX(-Math.PI / 2);
export const leafMaterial = glow => new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: glow, emissiveIntensity: .45 });

// A tree with a crown of loose leaves or blossom. Returns the crown so it can sway.
export function leafyTree(scene, at, R, { bark, tones, glow, n = 2300 }) {
  const wood = lambert(bark), tree = new THREE.Group(), o = new THREE.Object3D(); tree.position.copy(at); scene.add(tree);
  const branch = (a, b, r1, r2) => { const d = b.clone().sub(a), m = cyl(r2, r1, d.length(), wood, ...a.clone().addScaledVector(d, .5).toArray(), tree, 7); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
  branch(V(), V(-.25, 2.6, 0), .42, .28);
  const tips = [V(-2.5, 4.3, .8), V(-1, 5.4, -.9), V(1.4, 5, .2), V(.3, 4.5, 1.9), V(-2.1, 5, -1.3), V(2.4, 4, 1.1)];
  tips.forEach(p => branch(V(-.25, 2.5, 0), p, .22, .07));
  const colors = tones.map(c => new THREE.Color(c)), crown = new THREE.InstancedMesh(leafShape(), leafMaterial(glow), n); crown.castShadow = crown.receiveShadow = true;
  for (let i = 0; i < n; i++) { const c = tips[i % tips.length], a = R() * 6.28, b = Math.acos(R() * 2 - 1), r = 1.65 * Math.cbrt(.25 + R() * .75);
    o.position.set(c.x + Math.cos(a) * Math.sin(b) * r, c.y + Math.cos(b) * r * .72, c.z + Math.sin(a) * Math.sin(b) * r); o.rotation.set(R() * 2 - 1, R() * 6, R() * 2 - 1); o.scale.setScalar(1.1 + R() * .7); o.updateMatrix(); crown.setMatrixAt(i, o.matrix);
    crown.setColorAt(i, colors[clamp(Math.floor((1 - (o.position.y - 3) / 4) * 3 + R() * 3), 0, 5)]); }
  tree.add(crown); return crown;
}

// A harbor tug like the ones tied up on Ceres Street.
export function tugboat(parent, x, z, turn) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; parent.add(g);
  const hull = lambert('#23222e'), red = lambert('#b8322c', { emissive: '#b8322c', emissiveIntensity: .12 }), pale = lambert('#e9dfd2'), warm = glowing('#ffd48a', 1.6), tire = lambert('#14131b');
  const plan = k => { const s = new THREE.Shape(); s.moveTo(-3 * k, -1 * k); s.lineTo(1.4 * k, -1.1 * k); s.quadraticCurveTo(3 * k, -.8 * k, 3.5 * k, 0); s.quadraticCurveTo(3 * k, .8 * k, 1.4 * k, 1.1 * k); s.lineTo(-3 * k, 1 * k); s.quadraticCurveTo(-3.4 * k, 0, -3 * k, -1 * k); return s; };
  const deck = (k, h, y, m) => mesh(new THREE.ExtrudeGeometry(plan(k), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), m, 0, y, 0, g);
  deck(1, .75, 0, hull); deck(1.03, .14, .7, red); deck(.93, .06, .8, lambert('#6b4a42'));
  box(3, .95, 1.35, red, -.1, 1.3, 0, g); box(3.1, .1, 1.5, pale, -.1, 1.82, 0, g);
  box(1.25, .8, 1.15, pale, .75, 2.25, 0, g); box(1.4, .1, 1.35, red, .75, 2.7, 0, g);
  for (const s of [-1, 1]) { box(1, .32, .03, warm, .75, 2.32, s * .59, g).castShadow = false; for (const k of [-1.1, -.4, .3]) box(.26, .26, .03, warm, k, 1.35, s * .69, g).castShadow = false; }
  box(.03, .32, .9, warm, 1.39, 2.32, 0, g).castShadow = false;
  cyl(.3, .34, 1.1, hull, -.85, 2.35, 0, g); cyl(.31, .31, .16, pale, -.85, 2.6, 0, g); cyl(.03, .03, 1.5, pale, .3, 3.3, 0, g, 5);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(.2, .08, 5, 9), tire, -2.6 + i * .85, .5, s * 1.1, g);
  return g;
}
