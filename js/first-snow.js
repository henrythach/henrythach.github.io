// 1. First snow. A garage gym left open at night. Click the snow and he walks there.
import * as THREE from 'three';
import { V, lambert, glowing, lerp, clamp, smooth, rng, mesh, box, cyl, nameCells, GroundMap, patch, falling, steam, halo, Person, LOOK, mug, barbell } from './kit.js';

export function firstSnow(stage) {
  const tall = stage.portrait, R = rng(7), scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a1226');
  const at = tall ? { name: [-5.2, .6], house: V(1.6, 0, -8.2), lamp: V(-4.6, 0, -4.5) } : { name: [-11, -1.5], house: V(6.4, 0, -5.6), lamp: V(-6.6, 0, -5.2) };
  const MAP = 48;

  scene.add(new THREE.HemisphereLight('#6d8fdc', '#1c2950', .62));
  const moon = new THREE.DirectionalLight('#8fb2ff', .95);
  moon.position.set(-14, 16, -9); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); moon.shadow.bias = -.002; moon.shadow.normalBias = .04;
  scene.add(moon);

  // Snow: a depth map holds the name (red), tire tracks (green); footprints get their own.
  const marks = new GroundMap(MAP, 1536), prints = new GroundMap(MAP, 1024);
  const cw = tall ? .355 : .31, ch = tall ? .46 : .4;
  for (const c of nameCells(at.name[0], at.name[1], cw, ch)) {
    marks.blob(c.x + (R() - .5) * .05, c.z + (R() - .5) * .05, cw * 1.0, ch * .86, [255, 0, 0]);
  }
  const reveal = { value: 0 }, bounds = { value: new THREE.Vector4(at.name[0], at.name[1], 29 * cw, 16 * ch) };
  const road = x => at.house.z + 6.6 + (x - at.house.x + 3) * -.52;
  for (let x = -24; x < at.house.x - 1.6; x += .16) for (const o of [-.75, .75]) if (!tall) marks.blob(x, road(x) - 3.1 + o + Math.sin(x * .3) * .3, .22, .2, [0, 150 + R() * 60, 0]);
  marks.texture.needsUpdate = true;

  const snow = patch(lambert('#c9d8f2'), stage, { uMarks: { value: marks.texture }, uPrints: { value: prints.texture }, uReveal: reveal, uBox: bounds }, {
    pars: `uniform sampler2D uMarks,uPrints; uniform float uReveal; uniform vec4 uBox;
      float dent(vec2 p){ vec2 u=p/${MAP}.+.5; vec4 m=texture2D(uMarks,u);
        vec2 q=(p-uBox.xy)/uBox.zw; float ord=(step(.53,q.y)+clamp(q.x,0.,1.))*.5;
        return max(max(m.r*smoothstep(0.,.05,uReveal*1.06-ord), m.g*.4), texture2D(uPrints,u).r*.85); }
      float height(vec2 p){ vec2 c=abs(p-uBox.xy-uBox.zw*.5)-uBox.zw*.5; float calm=smoothstep(-.6,1.6,max(c.x,c.y));
        return (fbm(p*.33)*1.1+noise(p*1.7)*.07)*mix(.3,1.,calm)-dent(p)*.46; }`,
    normal: `vec2 e=vec2(.06,0.); float h=height(vW.xz);
      N=vec3(h-height(vW.xz+e.xy),.075,h-height(vW.xz+e.yx));`,
    color: `float dn=dent(vW.xz); diffuseColor.rgb*=mix(1.,.27,dn)*(.9+.2*fbm(vW.xz*.6));`,
    glow: `float g=hash(floor(vW.xz*19.)); float tw=sin(uTime*1.6+g*400.);
      totalEmissiveRadiance+=vec3(.35,.45,.6)*step(.9965,g)*smoothstep(.2,1.,tw);`,
  });
  const ground = mesh(new THREE.PlaneGeometry(90, 90), snow, 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;

  // Garage gym
  const house = new THREE.Group(); house.position.copy(at.house); house.rotation.y = -.52; scene.add(house);
  const wall = lambert('#3d4a63'), trim = lambert('#8d9ab5'), inside = lambert('#a5724f'), white = lambert('#dfe9fa');
  const W = 7, D = 5, H = 3.1, dw = 5, dh = 2.55;
  box(W, H, .2, inside, 0, H / 2, -D / 2, house);
  for (const s of [-1, 1]) { box(.2, H, D, wall, s * W / 2, H / 2, 0, house); box((W - dw) / 2, H, .2, wall, s * (dw / 2 + (W - dw) / 4), H / 2, D / 2, house); box(.14, dh, .3, trim, s * dw / 2, dh / 2, D / 2 + .04, house); }
  box(dw, H - dh, .2, wall, 0, dh + (H - dh) / 2, D / 2, house); box(dw + .3, .16, .32, trim, 0, dh, D / 2 + .04, house);
  const floor = box(W, .06, D, lambert('#6b4a3c'), 0, .03, 0, house); floor.castShadow = false;
  const gable = new THREE.Shape([new THREE.Vector2(-W / 2 - .1, 0), new THREE.Vector2(W / 2 + .1, 0), new THREE.Vector2(0, 1.7)]);
  mesh(new THREE.ExtrudeGeometry(gable, { depth: D + .1, bevelEnabled: false }), wall, 0, H, -D / 2, house);
  for (const s of [-1, 1]) { const r = box(4.35, .32, D + .9, white, s * 1.9, H + .98, 0, house); r.rotation.z = -s * .45; }
  const win = box(.75, .6, .08, glowing('#ffc070', 1.5), 0, H + .62, D / 2 + .12, house); win.castShadow = false;
  box(.05, .6, .1, wall, 0, H + .62, D / 2 + .15, house); box(.75, .05, .1, wall, 0, H + .62, D / 2 + .15, house);
  box(.6, 1.5, .6, wall, 1.9, H + 1.6, -1.2, house); box(.7, .16, .7, white, 1.9, H + 2.4, -1.2, house);
  const smoke = steam(stage, { n: 46, height: 3.6, width: .7, color: '#7f97c8', bright: .5, speed: .14, size: 3 }); smoke.position.set(1.9, H + 2.5, -1.2); house.add(smoke);

  // Squat rack, loaded bar, dumbbells, and a desk with the monitor on
  const steel = lambert('#22283a');
  for (const x of [-.95, .95]) { box(.12, 2.3, .12, steel, x - .9, 1.15, 1.5, house); box(.12, .1, 1.1, steel, x - .9, .1, 1.7, house); }
  box(1.9, .12, .12, steel, -.9, 2.28, 1.5, house);
  const bar = barbell(house, ['#d8362f', '#e8a92e'], 2.9); bar.position.set(-.9, 1.42, 1.68);
  const spare = barbell(house, ['#d8362f', '#3d7fd0', '#e8a92e'], 2.3); spare.position.set(-.9, .4, 2.15); spare.rotation.y = .1;
  box(1.5, .09, .8, lambert('#4b3128'), 1.6, .85, 1.9, house); box(.09, .85, .7, steel, 2.25, .42, 1.9, house); box(.09, .85, .7, steel, .95, .42, 1.9, house);
  box(1, .62, .06, steel, 1.6, 1.3, 1.8, house); const screen = box(.9, .52, .04, glowing('#59e0d4', 1.1), 1.6, 1.3, 1.85, house); screen.castShadow = false;
  [[.5, 0], [.32, .1], [.6, .2], [.26, .3]].forEach(([w, y], i) => { box(w, .045, .02, glowing(i % 2 ? '#103040' : '#1c4a58', 1), 1.23 + w / 2 + (i % 2 ? .12 : 0), 1.47 - y, 1.88, house).castShadow = false; });

  const bulb = new THREE.PointLight('#ff9d4d', 26, 7.5, 1.6); bulb.position.set(0, 2.4, .4); house.add(bulb);
  const front = new THREE.PointLight('#ff8a3c', 16, 5, 1.5); front.position.set(-.6, 2.3, 4.2); house.add(front);
  const spill = new THREE.SpotLight('#ff7420', 640, 26, .98, .35, 1.75); spill.position.set(0, 2.5, -1.7); spill.castShadow = true;
  spill.shadow.mapSize.set(1024, 1024); spill.shadow.bias = -.004; spill.shadow.camera.near = .5; spill.target.position.set(0, -.6, 6); house.add(spill, spill.target);
  const h1 = halo('#ff8a3c', 11, .22); h1.position.set(0, 1.5, D / 2 + 1); house.add(h1);

  // Street lamp
  const lamp = new THREE.Group(); lamp.position.copy(at.lamp); scene.add(lamp);
  cyl(.06, .1, 3.8, steel, 0, 1.9, 0, lamp); box(.5, .1, .5, white, 0, 4.15, 0, lamp); box(.32, .34, .32, glowing('#ffd890', 2.2), 0, 3.92, 0, lamp).castShadow = false;
  const ll = new THREE.PointLight('#ff7d2a', 26, 12, 1.7); ll.position.set(0, 3.7, 0); lamp.add(ll);
  const h2 = halo('#ff7a28', 5.5, .7); h2.position.set(0, 3.9, .3); lamp.add(h2);

  // Pines
  const green = lambert('#1c3f46'), bark = lambert('#2a2230');
  const pine = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = R() * 6; scene.add(g);
    cyl(.14, .18, .8, bark, 0, .4, 0, g); for (let i = 0; i < 4; i++) { const r = 1.25 - i * .28, y = 1.1 + i * .75;
      mesh(new THREE.ConeGeometry(r, 1.15, 9), green, 0, y, 0, g); mesh(new THREE.ConeGeometry(r * .82, .8, 9), white, 0, y + .22, 0, g).castShadow = false; } };
  (tall ? [[-5.6, -9.5, 1.2], [-3.6, -11.5, 1.5], [-6.6, -13, 1.4], [6.4, -4.4, 1], [6.6, 12.5, 1.1], [-6.6, 13.5, 1.3], [0, -15.5, 1.4], [4.5, -15.5, 1.5]]
    : [[-10.5, -8.6, 1.35], [-8.4, -10.6, 1.6], [-13, -6.4, 1.2], [-4.3, -10.8, 1.4], [-1.6, -9.6, 1.1], [.3, -11.4, 1.5], [12.6, -4, 1.25], [14, -7.5, 1.5], [12.8, 6.6, 1.3], [14.8, 3.6, 1.5], [-14.8, -2.6, 1.4], [-16, 6, 1.5]]).forEach(a => pine(...a));

  scene.add(falling(stage, 850, V(46, 16, 40), V(0, 0, 0), V(.55, -1.5, .25), '#dbe8ff', 1, 3));

  // Him, coffee in hand
  const man = new Person({ coat: LOOK.maroon, legs: LOOK.black, boots: LOOK.charcoal, scarf: LOOK.gray });
  man.group.scale.setScalar(1.42); scene.add(man.group);
  const cup = mug(man.group, 0, 0, 0, 1.15), vap = steam(stage, { n: 14, height: .9, width: .22, size: 1, bright: .5, speed: .45 }); man.group.add(vap);

  const stops = tall ? [V(.8, 0, -1.4), V(-3, 0, -1.6), V(3.4, 0, -.9)] : [V(2.6, 0, .8), V(6.6, 0, 3.8), V(1.4, 0, 5.6), V(9.6, 0, 2.6)];
  const pos = at.house.clone().add(V(-1.6, 0, 3.4)), goal = stops[0].clone();
  let heading = -.4, walk = 0, phase = 0, stop = 0, wait = 0, side = 1, moved = 0;
  if (!tall) for (let i = 0; i < 9; i++) stampAt(lerp(12, pos.x, i / 9), lerp(-1, pos.z, i / 9), -1.2, i % 2 ? 1 : -1);
  function stampAt(x, z, h, s) {
    prints.blob(x + Math.cos(h) * .19 * s, z - Math.sin(h) * .19 * s, .15, .27, [255, 255, 255], -h); prints.texture.needsUpdate = true;
  }

  return {
    scene, spread: .1, exposure: .98,
    palette: ['#070b1a', '#0c142c', '#131f42', '#1b2d5a', '#263f75', '#345390', '#486ba9', '#6488c0', '#89a9d6', '#b3cce9', '#dfecf8',
      '#21131f', '#43202d', '#71303a', '#a8443a', '#d8643c', '#f39148', '#ffc06a', '#ffe6a6', '#0f2530', '#1b4045',  '#e23b34', '#59e0d4', '#55486b', '#8a6f86', '#f3cfa0', '#5c1626', '#8f2238', '#41444f', '#dba274'],
    view: { pitch: 43, height: 15.5, minWidth: tall ? 12.4 : 24, target: tall ? [0, 0, -.6] : [0, 0, -.8] },
    click(p) { if (!p) return; goal.copy(p); const d = goal.clone().sub(at.house); if (d.length() < 5.4) goal.copy(at.house).add(d.setLength(5.4)); wait = 7; },
    finish() { reveal.value = 1; pos.copy(goal); },
    get busy() { return pos.distanceTo(goal) > .15; },
    update(dt, t) {
      reveal.value = clamp(reveal.value + dt / 5.5);
      bulb.intensity = 26 + Math.sin(t * 9) * .5;
      const d = goal.clone().sub(pos), far = d.length();
      walk = lerp(walk, far > .15 ? 1 : 0, 1 - Math.exp(-dt * 7));
      if (far > .15) {
        const want = Math.atan2(d.x, d.z); heading += Math.atan2(Math.sin(want - heading), Math.cos(want - heading)) * (1 - Math.exp(-dt * 6));
        const v = Math.min(1.75 * dt, far); pos.x += Math.sin(heading) * v; pos.z += Math.cos(heading) * v; phase += v * 3.3; moved += v;
        const out = pos.clone().sub(at.house); if (out.length() < 4.5) pos.copy(at.house).add(out.setLength(4.5));
        if (moved > .74) { moved = 0; side = -side; prints.ctx.globalCompositeOperation = 'source-over'; prints.ctx.fillStyle = 'rgba(0,0,0,.012)'; prints.ctx.fillRect(0, 0, prints.res, prints.res); prints.ctx.globalCompositeOperation = 'lighten'; stampAt(pos.x, pos.z, heading, side); }
      } else if (dt) heading += Math.atan2(Math.sin(-.55 - heading), Math.cos(-.55 - heading)) * (1 - Math.exp(-dt * 2.5));
      if (far <= .15 && dt && (wait -= dt) < 0) { stop = (stop + 1) % stops.length; goal.copy(stops[stop]); wait = 4; }
      man.group.position.copy(pos); man.group.rotation.y = heading;
      const s = Math.sin(phase) * walk, c = Math.cos(phase) * walk, sip = smooth(Math.sin(t * .7) * 3 - 1.8) * (1 - walk);
      const hold = [.14, lerp(1.12, 1.42, sip), lerp(.36, .24, sip)];
      man.pose({ hip: [.86 + Math.abs(s) * .03, 0], chest: [1.38 + Math.abs(s) * .03, .04 + walk * .03], look: .08 - sip * .2,
        feet: [[-.13, Math.max(0, c) * .16, s * .32], [.13, Math.max(0, -c) * .16, -s * .32]], hands: [[-.36, .84, -s * .26], hold] });
      cup.position.set(...hold); vap.position.set(hold[0], hold[1] + .24, hold[2]);
      if (tall) stage.pan.set(0, 0, 0); else stage.pan.set(clamp(pos.x * .06, -1, 1), 0, clamp(pos.z * .05, -.6, .6));
    },
  };
}
