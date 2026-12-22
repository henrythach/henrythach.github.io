// Autumn. A Portsmouth harbor bench after the rain. The pointer is the wind.
import * as THREE from 'three';
import { V, lambert, glowing, lerp, clamp, smooth, rng, mesh, box, cyl, nameCells, patch, steam, halo, Person, OUTFIT, mug, kettlebell, tugboat, leafyTree, leafShape, leafMaterial } from './kit.js';

export function lastLeaves(stage) {
  const tall = stage.portrait, R = rng(21), scene = new THREE.Scene();
  scene.background = new THREE.Color('#0d1524');
  const at = tall ? { name: [-5.1, 1.2], bench: V(1.4, 0, -4.4), tree: V(4.4, 0, -6.8), lamp: V(-2.6, 0, -5.8), quay: -9.4 }
    : { name: [-10.8, -1.3], bench: V(5.2, 0, -.9), tree: V(9.2, 0, -4.4), lamp: V(1.3, 0, -3.6), quay: -6.4 };

  scene.add(new THREE.HemisphereLight('#7d86c4', '#3b2a3c', 1));
  const sun = new THREE.DirectionalLight('#ff9a78', .75); sun.position.set(16, 13, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04; scene.add(sun);

  // One ground plane: harbor water at the back, wet stone in front, mirror-like puddles.
  const wet = patch(lambert('#ffffff'), stage, { uQuay: { value: at.quay } }, {
    pars: `uniform float uQuay; float edge(vec2 p){ return p.y-(uQuay-p.x*.34); }
      float puddle(vec2 p){ return smoothstep(.52,.6,fbm(p*vec2(.24,.36)+4.3)); }
      vec4 stones(vec2 p){ p=mat2(.947,.322,-.322,.947)*p; p*=vec2(.8,1.25); float r=floor(p.y); p.x+=mod(r,2.)*.5+hash(vec2(r,3.))*.2; vec2 i=vec2(floor(p.x),r),f=fract(p);
        float gap=min(min(f.x,1.-f.x)*1.2,min(f.y,1.-f.y)); return vec4(smoothstep(.02,.075,gap),hash(i),hash(i+9.),0.); }`,
    color: `float e=edge(vW.xz); vec4 st=stones(vW.xz); float pud=puddle(vW.xz)*step(0.,e), sea=step(e,0.);
      vec3 rock=mix(vec3(.15,.15,.23),vec3(.27,.24,.33),st.y)*(.75+.5*fbm(vW.xz*3.)); rock=mix(vec3(.05,.05,.09),rock,st.x);
      if(e<.75) rock=vec3(.36,.33,.42)*(.8+.4*noise(vW.xz*4.))*(.4+.6*step(.06,fract(vW.x*.55)));
      if(e<.1) rock=vec3(.06,.05,.09);
      diffuseColor.rgb=mix(rock,vec3(.03,.045,.08),max(pud*.85,sea));`,
    normal: `if(sea<.5&&pud<.5) N=vec3((st.y-.5)*.3,1.,(st.z-.5)*.3);`,
    glow: `vec2 fp=floor(gl_FragCoord.xy); float row=hash(vec2(fp.y,floor(uTime*5.))); 
      float wv=noise(vec2(vW.x*.7+uTime*.25,vW.z*4.-uTime*.7))+.5*noise(vec2(vW.x*1.8-uTime*.3,vW.z*9.));
      vec2 off=vec2(sin(vW.z*16.+uTime*1.4)*1.2,0.); if(sea>.5) off=vec2((wv-.75)*16.,(wv-.75)*20.);
      vec3 mr=mirror(vec3(vW.x,0.,vW.z),off); float sheen=.17+.2*st.y;
      totalEmissiveRadiance+=mr*(sea>.5?1.1:mix(sheen*st.x*.8,1.,pud));
      if(sea>.5){ float crest=smoothstep(1.02,1.2,wv); float path=exp(-pow((vW.x+${tall ? '4.' : '7.5'}+vW.z*.25)*.36,2.));
        totalEmissiveRadiance+=vec3(.06,.085,.17)*smoothstep(.4,1.1,wv)+vec3(.12,.17,.3)*crest+vec3(1.4,.42,.22)*path*smoothstep(.93,1.1,wv); }
      totalEmissiveRadiance+=vec3(.05,.055,.12)*pud*.5;`,
  });
  const ground = mesh(new THREE.PlaneGeometry(90, 90), wet, 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;

  // Mooring posts and rope along the quay
  const iron = lambert('#1c1c2b'), wood = lambert('#787c88'), rope = lambert('#9a8a8a');
  const qz = x => at.quay - x * .34 + .45; let prev;
  for (let x = tall ? -9 : -19; x < 20; x += 3.1) { const p = V(x, .85, qz(x)); cyl(.1, .13, 1, iron, x, .5, p.z, scene); mesh(new THREE.SphereGeometry(.15, 8, 6), iron, x, 1.03, p.z, scene);
    if (prev) for (let i = 0; i < 9; i++) { const a = prev.clone().lerp(p, i / 9), b = prev.clone().lerp(p, (i + 1) / 9); a.y -= Math.sin(i / 9 * 3.14) * .35; b.y -= Math.sin((i + 1) / 9 * 3.14) * .35;
      const m = box(.06, .06, a.distanceTo(b) + .02, rope, ...a.clone().add(b).multiplyScalar(.5).toArray(), scene); m.lookAt(b); } prev = p; }

  const tug = tall ? tugboat(scene, -2.4, -12.6, .33) : tugboat(scene, -5.4, -8.1, .33);

  // Lamp
  const lamp = new THREE.Group(); lamp.position.copy(at.lamp); scene.add(lamp);
  cyl(.06, .12, 3.9, iron, 0, 1.95, 0, lamp); cyl(.2, .24, .3, iron, 0, .15, 0, lamp); box(.5, .1, .5, iron, 0, 4.32, 0, lamp); lamp.children.forEach(c => c.castShadow = false); box(.34, .42, .34, glowing('#ffd48a', 2.6), 0, 4.06, 0, lamp).castShadow = false;
  const ll = new THREE.PointLight('#ff8a38', 105, 17, 1.75); ll.position.set(0, 3.8, .3); ll.castShadow = true; ll.shadow.mapSize.set(512, 512); ll.shadow.bias = -.01; lamp.add(ll);
  const hl = halo('#ff6a1c', 7, .95); hl.position.set(0, 4.05, .3); lamp.add(hl);

  // Bench, him, laptop, coffee, kettlebell
  const seat = new THREE.Group(); seat.position.copy(at.bench); seat.rotation.y = -.34; seat.scale.setScalar(1.18); scene.add(seat);
  for (const z of [-.18, .02, .22]) box(2.9, .07, .16, wood, 0, .5, z, seat);
  for (const y of [.72, .92, 1.12]) box(2.9, .15, .06, wood, 0, y, -.36 - (y - .7) * .15, seat);
  for (const x of [-1.25, 1.25]) { box(.09, .5, .6, iron, x, .25, 0, seat); box(.09, .75, .08, iron, x, .85, -.4, seat); box(.09, .07, .6, iron, x, .74, -.05, seat); }
  const man = new Person(OUTFIT.autumn); man.group.position.set(.15, 0, 0); seat.add(man.group);
  const lap = new THREE.Group(); lap.position.set(.15, .73, .38); seat.add(lap);
  box(.56, .035, .38, lambert('#9aa4ba'), 0, 0, 0, lap); const lid = box(.56, .38, .03, lambert('#9aa4ba'), 0, .18, .25, lap); lid.rotation.x = .32;
  const scr = box(.5, .31, .02, glowing('#8df0ff', 1.7), 0, .18, .23, lap); scr.rotation.x = .32; scr.castShadow = false;
  const face = new THREE.PointLight('#7fe4ff', 2.6, 2.6, 1.6); face.position.set(.15, 1.12, .52); seat.add(face);
  mug(seat, -.75, .54, .08, 1.35); const vap = steam(stage, { n: 18, height: 1.1, width: .2, color: '#ffe9d0', bright: .5, size: 1, speed: .33 }); vap.position.set(-.75, .84, .08); seat.add(vap);
  kettlebell(seat, 1.95, 0, .4);

  // Maple
  const crown = leafyTree(scene, at.tree, R, { bark: '#3a2630', tones: ['#e8622a', '#f28a2e', '#c93f28', '#f7b03c', '#a02c2c', '#dd4d2a'], glow: '#5a1c0c' });

  // Loose leaves. About half belong to a letter of the name and drift back to it.
  const cw = tall ? .35 : .31, ch = tall ? .45 : .4, leaves = [], o = new THREE.Object3D(), leafGeo = leafShape();
  const tones = ['#e8622a', '#f28a2e', '#c93f28', '#f7b03c', '#a02c2c', '#dd4d2a'].map(c => new THREE.Color(c));
  for (const c of nameCells(at.name[0], at.name[1], cw, ch)) for (let k = 0; k < 6; k++) leaves.push({ home: V(c.x + ((k % 2 + .5) / 2 - .5 + (R() - .5) * .3) * cw, 0, c.z + (((k >> 1) + .5) / 3 - .5 + (R() - .5) * .3) * ch), late: .6 + c.order * 3 + R() * 1.2 });
  const named = leaves.length;
  while (leaves.length < named + 520) { const near = R() < .5, a = R() * 6.28, r = Math.sqrt(R()) * 6; const p = near ? V(at.tree.x + Math.cos(a) * r, 0, at.tree.z + 1.5 + Math.sin(a) * r) : V((R() - .5) * 34, 0, (R() - .3) * 26);
    const n = at.name, inName = p.x > n[0] - .5 && p.x < n[0] + 29 * cw + .5 && p.z > n[1] - .5 && p.z < n[1] + 16 * ch + .4; if (!inName && p.z > at.quay - p.x * .34 + .8) leaves.push({ rest: p }); }
  const N = leaves.length, inst = new THREE.InstancedMesh(leafGeo, leafMaterial('#5a1c0c'), N); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; scene.add(inst);
  leaves.forEach((l, i) => { l.p = l.home ? V(l.home.x + 9 + R() * 14, 2 + R() * 5, l.home.z - 6 - R() * 8) : l.rest.clone(); l.v = V(); l.r = V(R() * .4, R() * 6, R() * .4); l.s = l.home ? .85 + R() * .3 : .7 + R() * .5; l.k = R() * 6.28; l.idle = 0;
    const tone = l.home ? [3, 1, 3, 3, 1, 3, 3][i % 7] : Math.floor(R() * 6); inst.setColorAt(i, tones[tone]); });
  const wind = { p: V(0, 0, 99), v: V() }; let clock = 0, calm = 9, swirl = 0;

  function place(l, i) { o.position.copy(l.p); o.position.y += .03 + (i % 7) * .004; o.rotation.set(l.r.x, l.r.y, l.r.z); o.scale.setScalar(l.s); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }

  return {
    scene, mirrorHide: [ground], spread: .095, exposure: 1.1,
    palette: ['#090d1a', '#101729', '#19223c', '#253052', '#35416a', '#4b5584', '#6a709f', '#9292b8', '#c1bcd2', '#1e1524', '#38202f', '#5a2b38', '#822f31', '#b03c2c', '#dc5a2a', '#f4842f', '#fcb046', '#ffdb85', '#fff3cc', '#6e4a4e', '#7fe4f2', '#46394f', '#8f2238', '#6b6f7c', '#a5a8b3', '#dba274'],
    view: { pitch: 45, height: 14.5, minWidth: tall ? 12.2 : 23.4, target: tall ? [0, 0, -.4] : [0, 0, -.6] },
    move(p, dx, dz) { wind.p.copy(p); wind.v.set(clamp(dx, -14, 14), 0, clamp(dz, -14, 14)); calm = 0; },
    click(p) { wind.p.copy(p); swirl = 1; calm = 0; },
    finish() { clock = 99; leaves.forEach(l => { if (l.home) { l.p.copy(l.home); l.v.set(0, 0, 0); l.r.x = l.r.z = .1; } }); },
    get busy() { return calm < 6; },
    update(dt, t) {
      clock += dt; calm += dt;
      const speed = wind.v.length(), sweep = Math.sin(t * .23) > .93;
      for (let i = 0; i < N; i++) { const l = leaves[i];
        if (dt) {
          const dx = l.p.x - wind.p.x, dz = l.p.z - wind.p.z, d2 = dx * dx + dz * dz;
          if (d2 < 7 && (speed > .8 || swirl)) { const f = Math.exp(-d2 * .5);
            l.v.x += (wind.v.x * 1.5 - dz * swirl * 14) * f * dt * 5; l.v.z += (wind.v.z * 1.5 + dx * swirl * 14) * f * dt * 5; l.v.y += (speed * .55 + swirl * 9) * f * dt * (3 + (i % 5)); if (f > .15) l.idle = 0; }
          else l.idle += dt;
          if (l.home) { if (clock > l.late && l.idle > 1.6) { const hx = l.home.x - l.p.x, hz = l.home.z - l.p.z, d = Math.hypot(hx, hz), pull = d > 2 ? 6.5 / d : 3.2;
              l.v.x += (hx * pull - l.v.x) * dt * 2.6; l.v.z += (hz * pull - l.v.z) * dt * 2.6; const wantY = d < .15 ? 0 : Math.min(d * .35, 1.6); l.v.y += ((wantY - l.p.y) * 3 - l.v.y) * dt * 5; }
            else if (clock > l.late) l.v.y -= 5 * dt; }
          else { l.v.y -= 4 * dt; if (sweep && l.p.y < .02 && (i * 7 + Math.floor(t)) % 40 === 0) { l.v.x -= 1.2; l.v.y += 1.1; } }
          const air = l.p.y > .04, drag = Math.exp(-dt * (air ? 1.3 : 7)); l.v.x *= drag; l.v.z *= drag; l.v.y *= Math.exp(-dt * 1.6);
          if (air) { l.p.x += Math.sin(t * 3 + l.k) * .5 * dt; l.p.z += Math.cos(t * 2.3 + l.k) * .4 * dt; l.r.x += Math.sin(t * 4 + l.k) * 4 * dt; l.r.y += 2 * dt; l.r.z += Math.cos(t * 5 + l.k) * 4 * dt; }
          else { l.r.x *= .85; l.r.z *= .85; }
          l.p.addScaledVector(l.v, dt); if (l.p.y < 0) { l.p.y = 0; l.v.y *= -.1; }
        }
        place(l, i); }
      inst.instanceMatrix.needsUpdate = true; wind.v.multiplyScalar(Math.exp(-dt * 7)); swirl = Math.max(0, swirl - dt * 1.6);
      tug.position.y = Math.sin(t * .9) * .06 - .05; tug.rotation.z = Math.sin(t * .7) * .012;
      crown.rotation.set(Math.sin(t * .8) * .008, 0, Math.sin(t * .6) * .012);
      const tap = Math.sin(t * 13) * .02 * (Math.sin(t * .9) > -.3 ? 1 : 0);
      man.pose({ hip: [.68, -.12], chest: [1.2, -.17], look: .28, feet: [[-.16, 0, .42], [.16, 0, .5]], hands: [[-.13, .8 + tap, .32], [.13, .8 - tap, .32]] });
      face.intensity = 2.5 + (Math.sin(t * 2.1) > .8 ? .5 : 0);
      stage.pan.set(0, 0, 0);
    },
  };
}
