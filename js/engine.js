// Pixel engine: renders a scene at low resolution, then snaps every pixel to a
// small hand-picked palette with ordered dithering. This is where the look comes from.
import * as THREE from 'three';

const POST = `
precision highp float;
uniform sampler2D tex, nrm, dep; uniform vec3 pal[32], pal2[32]; uniform float blend, edges, raw;
uniform float spread, exposure, fade; uniform vec2 res;
varying vec2 vUv;
float bayer2(vec2 a){ a=floor(a); return fract(a.x/2.+a.y*a.y*.75); }
float bayer4(vec2 a){ return bayer2(.5*a)*.25+bayer2(a); }
float bayer8(vec2 a){ return bayer4(.5*a)*.25+bayer2(a); }
vec3 snap(vec3 c, bool second){ float best=1e9; vec3 o=c;
  for(int i=0;i<32;i++){ vec3 p=second?pal2[i]:pal[i], d=c-p; float e=dot(d*d,vec3(.9,1.2,.8)); if(e<best){ best=e; o=p; } } return o; }
void main(){
  vec3 c = texture2D(tex, vUv).rgb * exposure;
  // Dark lines where one thing stands in front of another, light ones along its corners.
  float d = texture2D(dep, vUv).r, dark = 0., lite = 0.; vec3 n = texture2D(nrm, vUv).rgb;
  for(int i=0;i<4;i++){ vec2 q = (i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1))/res; float dd = texture2D(dep, vUv+q).r-d;
    dark = max(dark, step(.0045, dd)); if(abs(dd)<.004 && (i==0||i==2)) lite = max(lite, step(.35, distance(texture2D(nrm, vUv+q).rgb, n))); }
  c *= (1.-dark*.5*edges)*(1.+lite*.35*edges*(1.-dark));
  c = pow(1.-exp(-max(c,0.)*1.35), vec3(1./2.2));
  float b = bayer8(gl_FragCoord.xy)+.0078; vec3 o;
  if(raw>.5){ gl_FragColor=vec4(c,1.); return; }
  bool empty = d>.9999; if(!empty) c += (b-.5)*spread; // flat backdrop, dithered room
  if(empty) o = c; else o = blend<=0. ? snap(c,false) : blend>=1. ? snap(c,true) : snap(c, b<blend);
  if(b > fade) o = vec3(.04,.05,.09);
  gl_FragColor = vec4(o,1.);
}`;

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
    r.setPixelRatio(1);
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.shadowMap.autoUpdate = false;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.normals = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.normalMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 80);
    this.shared = { uTime: { value: 0 }, uRes: { value: new THREE.Vector2() } };
    this.post = new THREE.ShaderMaterial({
      uniforms: { tex: { value: this.rt.texture }, pal: { value: Array.from({ length: 32 }, () => new THREE.Vector3()) },
        pal2: { value: Array.from({ length: 32 }, () => new THREE.Vector3()) }, nrm: { value: this.normals.texture }, dep: { value: this.normals.depthTexture }, blend: { value: 0 }, edges: { value: .6 }, raw: { value: 0 }, spread: { value: .075 }, exposure: { value: 1 }, fade: { value: 0 }, res: this.shared.uRes },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: POST, depthTest: false, depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post);
    this.quad.frustumCulled = false;
    this.postScene = new THREE.Scene().add(this.quad);
    this.pan = new THREE.Vector3();
    this.shake = 0;
    this.time = 0;
    this.resize();
  }

  resize() {
    const W = innerWidth, H = innerHeight;
    this.px = W < 600 || H < 500 ? 2 : Math.max(2, Math.round(H / 290));
    this.w = Math.ceil(W / this.px); this.h = Math.ceil(H / this.px);
    this.portrait = W / H < .85;
    this.renderer.setSize(this.w, this.h, false);
    this.canvas.style.width = this.w * this.px + 'px';
    this.canvas.style.height = this.h * this.px + 'px';
    this.rt.setSize(this.w, this.h);
    this.normals.setSize(this.w, this.h);
    this.shared.uRes.value.set(this.w, this.h);
    if (this.world) this.frame();
  }

  use(world) {
    this.world = world;
    world.palettes.forEach((pal, k) => pal.forEach((h, i) => { const n = parseInt(h.slice(1), 16);
      this.post.uniforms[k ? 'pal2' : 'pal'].value[i].set((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); }));
    this.frame();
  }

  // Fit the view, and move the camera only in whole pixels so nothing shimmers.
  frame() {
    const v = this.world.view, aspect = this.w / this.h;
    const vh = Math.max(v.height, v.minWidth / aspect);
    this.texel = vh / this.h;
    const p = v.pitch * Math.PI / 180;
    const dir = new THREE.Vector3(0, Math.sin(p), Math.cos(p));
    const up = new THREE.Vector3(0, Math.cos(p), -Math.sin(p));
    const t = new THREE.Vector3().fromArray(v.target).add(this.pan);
    const snap = n => Math.round(n / this.texel) * this.texel;
    const x = snap(t.x), y = snap(t.dot(up)) + Math.round(this.shake * Math.sin(this.time * 70)) * this.texel;
    const c = this.camera;
    c.left = -vh * aspect / 2; c.right = vh * aspect / 2; c.top = vh / 2; c.bottom = -vh / 2; c.updateProjectionMatrix();
    const centre = new THREE.Vector3(x, 0, 0).addScaledVector(up, y);
    c.up.copy(up); c.position.copy(centre).addScaledVector(dir, 38); c.lookAt(centre); c.updateMatrixWorld();
  }

  // What a screen position points at, out of `targets`.
  pick(cx, cy, targets) {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(cx / (this.w * this.px) * 2 - 1, 1 - cy / (this.h * this.px) * 2), this.camera);
    return ray.intersectObjects(targets, false)[0]?.object;
  }

  render() {
    const r = this.renderer, w = this.world;
    this.frame();
    r.shadowMap.needsUpdate = true;
    const bg = w.scene.background; // second look at the scene: shapes only, for the outlines
    const lit = w.glows.filter(o => o.visible); lit.forEach(o => o.visible = false); w.scene.overrideMaterial = this.normalMat; w.scene.background = null;
    r.setRenderTarget(this.normals); r.clear(); r.render(w.scene, this.camera);
    lit.forEach(o => o.visible = true); w.scene.overrideMaterial = null; w.scene.background = bg;
    r.setRenderTarget(this.rt); r.render(w.scene, this.camera);
    r.setRenderTarget(null); r.render(this.postScene, this.camera);
  }

  step(dt) {
    this.time += dt; this.shared.uTime.value = this.time;
    this.shake = Math.max(0, this.shake - dt * 9);
    this.world.update(dt, this.time);
    this.render();
  }
}
