// Pixel engine: renders a scene at low resolution, then snaps every pixel to a
// small hand-picked palette with ordered dithering. This is where the look comes from.
import * as THREE from 'three';

const POST = `
precision highp float;
uniform sampler2D tex; uniform vec3 pal[32]; uniform int count;
uniform float spread, exposure, fade; uniform vec2 res;
varying vec2 vUv;
float bayer2(vec2 a){ a=floor(a); return fract(a.x/2.+a.y*a.y*.75); }
float bayer4(vec2 a){ return bayer2(.5*a)*.25+bayer2(a); }
float bayer8(vec2 a){ return bayer4(.5*a)*.25+bayer2(a); }
void main(){
  vec3 c = texture2D(tex, vUv).rgb * exposure;
  c = 1.-exp(-max(c,0.)*1.35);
  c = pow(c, vec3(1./2.2));
  vec2 q = vUv-.5;
  c *= 1.-dot(q,q)*.55;
  float b = bayer8(gl_FragCoord.xy)+.0078;
  c += (b-.5)*spread;
  float best = 1e9; vec3 o = pal[0];
  for(int i=0;i<32;i++){ if(i>=count) break;
    vec3 d = c-pal[i]; float l = dot(d, vec3(.3,.59,.11));
    float e = dot(d*d, vec3(.9,1.1,.8)) + l*l*1.6;
    if(e<best){ best=e; o=pal[i]; } }
  if(b > fade) o = pal[0];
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
    this.mirrorRT = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 140);
    this.mirrorCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 140);
    // Uniforms any scene's ground shader can read.
    this.shared = {
      uTime: { value: 0 }, uRes: { value: new THREE.Vector2() },
      uMirror: { value: this.mirrorRT.texture }, uMirrorPV: { value: new THREE.Matrix4() },
    };
    this.post = new THREE.ShaderMaterial({
      uniforms: { tex: { value: this.rt.texture }, pal: { value: Array.from({ length: 32 }, () => new THREE.Vector3()) },
        count: { value: 1 }, spread: { value: .1 }, exposure: { value: 1 }, fade: { value: 0 }, res: this.shared.uRes },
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
    this.mirrorRT.setSize(this.w, this.h);
    this.shared.uRes.value.set(this.w, this.h);
    if (this.world) this.frame();
  }

  use(world) {
    this.world = world;
    world.palette.forEach((h, i) => { const n = parseInt(h.slice(1), 16);
      this.post.uniforms.pal.value[i].set((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); });
    this.post.uniforms.count.value = world.palette.length;
    this.post.uniforms.spread.value = world.spread ?? .1;
    this.post.uniforms.exposure.value = world.exposure ?? 1;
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
    const c = this.camera, m = this.mirrorCam;
    for (const k of [c, m]) {
      k.left = -vh * aspect / 2; k.right = vh * aspect / 2; k.top = vh / 2; k.bottom = -vh / 2;
      k.updateProjectionMatrix();
    }
    const centre = new THREE.Vector3(x, 0, 0).addScaledVector(up, y);
    c.up.copy(up); c.position.copy(centre).addScaledVector(dir, 70); c.lookAt(centre); c.updateMatrixWorld();
    const flip = q => q.clone().setY(-q.y);
    m.up.copy(flip(up)); m.position.copy(flip(c.position)); m.lookAt(flip(centre)); m.updateMatrixWorld();
    this.shared.uMirrorPV.value.multiplyMatrices(m.projectionMatrix, m.matrixWorldInverse);
  }

  // Screen position to a point on the ground.
  ground(cx, cy) {
    const n = new THREE.Vector2(cx / (this.w * this.px) * 2 - 1, 1 - cy / (this.h * this.px) * 2);
    const ray = new THREE.Raycaster(); ray.setFromCamera(n, this.camera);
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
  }

  render() {
    const r = this.renderer, w = this.world;
    this.frame();
    r.shadowMap.needsUpdate = true;
    if (w.mirrorHide) {
      w.mirrorHide.forEach(o => o.visible = false);
      r.setRenderTarget(this.mirrorRT); r.render(w.scene, this.mirrorCam);
      w.mirrorHide.forEach(o => o.visible = true);
    }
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
