// Spring. Prescott Park, on the Piscataqua River. Flowers spell the name, and open wherever the pointer goes.
import * as THREE from 'three';
import { V, lambert, lerp, clamp, smooth, rng, mesh, box, cyl, nameCells, patch, falling, steam, Person, OUTFIT, mug, kettlebell, laptop, leafyTree } from './kit.js';

export function prescottPark(stage) {
  const tall = stage.portrait, R = rng(11), scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b1a24');
  const at = tall ? { name: [-5.1, 1.2], man: V(-.6, 0, -2.3), tree: V(3.9, 0, -5.6), rug: V(2.5, 0, -1.9), pool: V(-2.6, 0, -7.2), river: 11.8 }
    : { name: [-10.8, -1.3], man: V(5.6, 0, -.4), tree: V(9.4, 0, -4.8), rug: V(8.9, 0, 2), pool: V(-2.5, 0, -5), river: 9.2 };
  // Distance from the middle of the brick path, in the shader and here.
  const bend = tall ? (x, z) => z + 7.5 + Math.sin(x * .5) * .8 - x * .25 : (x, z) => (x - .9 - z * .5 - Math.sin(z * .5) * .8) * .85;
  const bendGL = tall ? 'p.y+7.5+sin(p.x*.5)*.8-p.x*.25' : '(p.x-.9-p.y*.5-sin(p.y*.5)*.8)*.85';

  scene.add(new THREE.HemisphereLight('#c3cbe6', '#3c5a48', 1.5));
  const sun = new THREE.DirectionalLight('#ffcf9a', 3.1); sun.position.set(-13, 12, -8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04; scene.add(sun);

  const field = patch(lambert('#ffffff'), stage, { uPool: { value: new THREE.Vector3(at.pool.x, at.pool.z, 0) }, uRiver: { value: at.river } }, {
    pars: `uniform vec3 uPool; uniform float uRiver;
      float bend(vec2 p){ return min(abs(${bendGL}), max(0.,distance(p,uPool.xy)-1.85)); }
      float river(vec2 p){ return -(p.y+p.x*.42)-uRiver; }
      float hill(vec2 p){ return fbm(p*.3)*.9+noise(p*vec2(3.,1.6))*.1; }
      vec2 brick(vec2 p){ p=mat2(.8,.6,-.6,.8)*p*vec2(2.6,5.2); float r=floor(p.y); p.x+=mod(r,2.)*.5; vec2 f=fract(p); return vec2(step(.1,f.x)*step(.16,f.y),hash(floor(p))); }`,
    color: `vec2 p=vW.xz; float s=bend(p), path=1.-step(1.,s), kerb=step(1.,s)*(1.-step(1.16,s)), w=river(p), wet=step(0.,w), wall=step(-.7,w)*(1.-wet);
      path*=1.-max(wet,wall); kerb*=1.-max(wet,wall);
      float blade=hash(floor(p*vec2(15.,8.))), clump=fbm(p*.55+3.);
      vec3 g=mix(vec3(.07,.2,.14),vec3(.17,.36,.15),smoothstep(.3,.65,clump)); g*=.8+.45*blade*blade; g=mix(g,vec3(.26,.5,.17),step(.95,blade)*.35);
      vec2 bk=brick(p); g=mix(g,mix(vec3(.2,.13,.12),mix(vec3(.4,.17,.13),vec3(.56,.27,.19),bk.y),bk.x),path); g=mix(g,vec3(.5,.48,.47),kerb);
      g=mix(g,vec3(.7,.69,.72)*(.8+.35*noise(p*3.))*(.6+.4*step(.05,fract(p.x*.6))),wall); diffuseColor.rgb=mix(g,vec3(.02,.05,.08),wet);`,
    normal: `vec2 e=vec2(.15,0.); float h=hill(vW.xz); if(wet+path+wall<.5) N=vec3(h-hill(vW.xz+e.xy),.5,h-hill(vW.xz+e.yx));`,
    glow: `float rip=noise(vec2(p.x*.8+uTime*.35,p.y*4.-uTime*.8))+.5*noise(vec2(p.x*2.-uTime*.4,p.y*9.));
      totalEmissiveRadiance+=wet*(mirror(vec3(p.x,0.,p.y),vec2((rip-.75)*12.,(rip-.75)*10.))*.9+vec3(.03,.08,.13)+vec3(.06,.11,.15)*smoothstep(.5,1.,rip)+vec3(.45,.42,.38)*smoothstep(1.08,1.25,rip));
      float dew=hash(floor(p*17.)); totalEmissiveRadiance+=(1.-min(1.,path+wall+wet+kerb))*vec3(.6,.7,.5)*step(.9975,dew)*smoothstep(.3,1.,sin(uTime*1.3+dew*900.));`,
  });
  const ground = mesh(new THREE.PlaneGeometry(90, 90), field, 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;

  // Fountain in the middle of the walk
  const pool = new THREE.Group(), stone = lambert('#c9c4bf'), spray = '#dff2f6'; pool.position.copy(at.pool); scene.add(pool);
  const rim = mesh(new THREE.TorusGeometry(1.3, .16, 6, 22), stone, 0, .3, 0, pool); rim.rotation.x = Math.PI / 2; cyl(1.32, 1.4, .3, stone, 0, .15, 0, pool, 22);
  cyl(1.2, 1.2, .05, lambert('#4a7fae', { emissive: '#2c4f7c', emissiveIntensity: .8 }), 0, .32, 0, pool, 22); cyl(.14, .2, 1, stone, 0, .7, 0, pool); cyl(.62, .3, .16, stone, 0, 1.2, 0, pool, 14);
  const jets = new THREE.InstancedMesh(new THREE.BoxGeometry(.07, .07, .07), new THREE.MeshBasicMaterial({ color: spray }), 110); jets.frustumCulled = false; pool.add(jets);
  // Tulip beds along the path, and a sloop on the river
  const petals = ['#d8362f', '#ffd04f', '#f07fa4', '#ffffff'].map(c => lambert(c, { emissive: c, emissiveIntensity: .25 })), stem = lambert('#3c7a44');
  for (let i = 0, k = 0; i < 900 && k < 90; i++) { const x = (R() - .5) * 26, z = (R() - .5) * 26, d = Math.min(Math.abs(bend(x, z)), Math.hypot(x - at.pool.x, z - at.pool.z) - 1.85); if (d < 1.3 || d > 1.75 || -(z + x * .42) - at.river > -1.2) continue;
    if (x > at.name[0] - .4 && x < at.name[0] + 10.6 && z > at.name[1] - .5 && z < at.name[1] + 7.4) continue; k++;
    box(.05, .34, .05, stem, x, .17, z, scene); box(.17, .2, .17, petals[Math.floor(x * .35 + z * .5 + 40) % 4], x, .42, z, scene); }
  const sloop = new THREE.Group(); sloop.position.set(tall ? -1.4 : -9.2, 0, tall ? -14.4 : -7.6); sloop.rotation.y = .4; sloop.scale.setScalar(1.15); scene.add(sloop);
  { const s = new THREE.Shape(); s.moveTo(-1.5, -.45); s.lineTo(.4, -.5); s.quadraticCurveTo(1.4, -.35, 1.9, 0); s.quadraticCurveTo(1.4, .35, .4, .5); s.lineTo(-1.5, .45);
    mesh(new THREE.ExtrudeGeometry(s, { depth: .45, bevelEnabled: false }).rotateX(-Math.PI / 2), lambert('#f1f1f4', { emissive: '#f1f1f4', emissiveIntensity: .45 }), 0, 0, 0, sloop); box(1.7, .06, .55, lambert('#a8714f'), -.4, .47, 0, sloop); box(.8, .24, .45, lambert('#e6dcd6'), .3, .58, 0, sloop);
    cyl(.035, .035, 3.4, lambert('#a8714f'), .35, 2.1, 0, sloop, 5); box(1.6, .1, .1, lambert('#8f2238'), -.45, 1, 0, sloop); }

  const crown = leafyTree(scene, at.tree, R, { bark: '#4a2f36', tones: ['#ffb0c6', '#ff9fbc', '#f07fa4', '#ffc4d4', '#d86e92', '#f590b0'], glow: '#c86a88' });
  scene.add(falling(stage, 130, V(34, 9, 30), V(0, 0, 0), V(-1.1, -.55, .5), '#ffc6d4', 2, 4));

  // Him, swinging a kettlebell, with a picnic rug nearby
  const spot = new THREE.Group(); spot.position.copy(at.man); spot.rotation.y = -.75; spot.scale.setScalar(1.45); scene.add(spot);
  const man = new Person(OUTFIT.spring); spot.add(man.group);
  const bell = kettlebell(spot, 0, 0, 0); bell.scale.setScalar(.72);
  const rug = new THREE.Group(); rug.position.copy(at.rug); rug.rotation.y = .3; scene.add(rug);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) box(.56, .03, .56, lambert((i + j) % 2 ? '#f4efe6' : '#d8472f'), (i - 2) * .56, .03, (j - 1.5) * .56, rug);
  laptop(rug, -.35, .05, -.1, .35).scale.setScalar(1.4); mug(rug, .75, .05, .25, 1.5);
  const vap = steam(stage, { n: 18, height: 1, width: .2, size: 1, bright: .6, speed: .33 }); vap.position.set(.75, .4, .25); rug.add(vap);

  // Flowers. The first group spells the name; the rest wait in the grass until something wakes them.
  const cw = tall ? .35 : .31, ch = tall ? .45 : .4, flowers = [], heads = ['#ffffff', '#ffd9e2', '#ffd04f', '#ffffff', '#f79db6'].map(c => new THREE.Color(c));
  for (const c of nameCells(at.name[0], at.name[1], cw, ch)) for (let k = 0; k < 4; k++)
    flowers.push({ x: c.x + ((k % 2 + .5) / 2 - .5 + (R() - .5) * .25) * cw, z: c.z + (((k >> 1) + .5) / 2 - .5 + (R() - .5) * .25) * ch, named: true, wake: 1 + c.order * 4 + R() * .6, tone: [0, 1, 0, 3, 1][k] });
  const n0 = at.name;
  while (flowers.length < 2500) { const x = (R() - .5) * 32, z = (R() - .5) * 32; if (Math.abs(bend(x, z)) < 1.25 || Math.hypot(x - at.pool.x, z - at.pool.z) < 2.2 || -(z + x * .42) - at.river > -.9 || Math.hypot(x - at.rug.x, z - at.rug.z) < 1.8) continue;
    const inName = x > n0[0] - .4 && x < n0[0] + 29 * cw + .4 && z > n0[1] - .4 && z < n0[1] + 16 * ch + .4;
    flowers.push({ x, z, inName, wake: !inName && R() < .09 ? R() * 5 : 1e9, tone: Math.floor(R() * 5) }); }
  const N = flowers.length, geo = new THREE.PlaneGeometry(.21, .21).rotateX(-.75), inst = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .62 }), N);
  inst.castShadow = true; inst.receiveShadow = true; inst.frustumCulled = false; scene.add(inst);
  const o = new THREE.Object3D(); flowers.forEach((f, i) => { f.g = 0; f.k = R() * 6; f.s = f.named ? 1 : .8 + R() * .5; f.hop = 0; inst.setColorAt(i, heads[f.tone]); });
  let clock = 0, wave = 99; const hot = V(0, 0, 99), from = V();

  let swing = 0, rest = 0;
  const wakeNear = (p, r) => { for (const f of flowers) { const d = (f.x - p.x) ** 2 + (f.z - p.z) ** 2; if (d < r * r) { if (f.named) f.hop = 1; else if (!f.inName) f.wake = Math.min(f.wake, clock + d * .12); f.until = clock + 14; } } };
  return {
    scene, mirrorHide: [ground], spread: .09, exposure: 1.0,
    palette: ['#0b1a24', '#102a33', '#153d40', '#1d5349', '#2b6c4e', '#438a52', '#6aa858', '#9cc765', '#d3e28a', '#fbf3c4', '#4a2340', '#7a3558', '#b5527a', '#e07fa0', '#f7b3c4', '#ffe1e6', '#ffffff', '#ffd04f', '#2c4f7c', '#4a7fae', '#86b9d6', '#cfe9ee', '#e6dcd6', '#b3aeac', '#4a322f', '#8f5f48', '#7c4238', '#a85f49', '#d8472f', '#5c8044', '#8f2238', '#dba274'],
    view: { pitch: 45, height: 14.5, minWidth: tall ? 12.2 : 23.4, target: tall ? [0, 0, -.4] : [0, 0, -.6] },
    move(p) { if (p.distanceToSquared(hot) > .25) { hot.copy(p); wakeNear(p, 1.3); } },
    click(p) { from.copy(p); wave = 0; },
    finish() { clock = 20; flowers.forEach(f => { if (f.wake < 20) f.g = 1; }); },
    get busy() { return wave < 3 || flowers.some(f => f.hop > .02 || (clock > f.wake && f.g < .98)); },
    update(dt, t) {
      clock += dt;
      if (wave < 1.6) { const a = wave * 5; wave += dt; const b = wave * 5; for (const f of flowers) { const d = Math.hypot(f.x - from.x, f.z - from.z); if (d >= a && d < b) { if (f.named) f.hop = 1; else if (!f.inName) { f.wake = clock; f.until = clock + 14; } } } } else wave += dt;
      for (let i = 0; i < N; i++) { const f = flowers[i];
        if (!f.named && f.until && clock > f.until + (i % 50) * .15) { f.wake = 1e9; f.until = 0; }
        f.g += ((clock > f.wake ? 1 : 0) - f.g) * (1 - Math.exp(-dt * (clock > f.wake ? 5 : 1.5))); f.hop *= Math.exp(-dt * 2.5);
        const pop = f.g * (1 + Math.sin(f.g * Math.PI) * .5) * (1 + f.hop * .35 * Math.abs(Math.sin(f.hop * 9)));
        o.position.set(f.x + Math.sin(t * 1.4 + f.x * .6) * .03, .06 + f.g * .16 + f.hop * .2, f.z); o.rotation.set(0, Math.sin(f.k) * .5, f.k); o.scale.setScalar(Math.max(.001, pop * f.s)); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }
      inst.instanceMatrix.needsUpdate = true;
      crown.rotation.set(Math.sin(t * .8) * .008, 0, Math.sin(t * .6) * .012);
      for (let i = 0; i < 110; i++) { const a = i * 2.4, l = (t * .9 + i / 110 * 7.3) % 1, up = i % 3 === 0; // a jet, and water falling off the bowl
        const q = up ? l * .3 : .6 + l * .35, y = up ? 1.3 + l * 2.6 - l * l * 2.9 : 1.22 - l * l * .9; o.position.set(Math.cos(a) * q, y, Math.sin(a) * q); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); jets.setMatrixAt(i, o.matrix); }
      jets.instanceMatrix.needsUpdate = true; sloop.rotation.z = Math.sin(t * .8) * .03;
      // Twelve swings, then a breather
      if (swing >= 12) { if ((rest += dt) > 5) { swing = rest = 0; } } else swing += dt / 1.55;
      const on = swing < 12, u = on ? (1 - Math.cos(swing * Math.PI * 2)) / 2 : .52, h = smooth(u * 1.5), lift = on ? u : lerp(u, .3, clamp(rest * 2));
      const hand = on ? [lerp(.52, 1.3, u), lerp(-.14, .62, Math.pow(u, .8))] : [lerp(.9, .78, clamp(rest * 2)), .3];
      const hip = [lerp(.68, .88, h), lerp(-.3, .01, h)], chest = [lerp(1.08, 1.42, h), lerp(.16, -.03, h)];
      man.pose({ hip, chest, look: lerp(-.3, 0, h), feet: [[-.24, 0, 0], [.24, 0, 0]], hands: [[-.07, ...hand], [.07, ...hand]] });
      const dy = hand[0] - chest[0], dz = hand[1] - chest[1], a = Math.atan2(-dz, -dy); // hangs in line with the arms
      bell.rotation.x = a; bell.position.set(0, hand[0] - Math.cos(a) * .44, hand[1] - Math.sin(a) * .44);
      stage.pan.set(0, 0, 0);
    },
  };
}
