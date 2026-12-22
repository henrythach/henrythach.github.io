// Summer. Golden hour on the beach. Draw in the sand with the pointer; the tide clears it.
import * as THREE from 'three';
import { V, lambert, glowing, lerp, clamp, smooth, rng, mesh, box, cyl, nameCells, GroundMap, patch, Person, LOOK, barbell, laptop } from './kit.js';

export function highTide(stage) {
  const tall = stage.portrait, R = rng(3), scene = new THREE.Scene(), MAP = 48;
  scene.background = new THREE.Color('#0b1c33');
  const at = tall ? { name: [-5.1, -.6], man: V(-1.6, 0, -5.4), camp: V(2.6, 0, -7), n: V(.25, 0, .968), edge: 8.6 }
    : { name: [-10.8, -2.4], man: V(4.4, 0, -3), camp: V(8.6, 0, -5.4), n: V(.42, 0, .907), edge: 5.3 };

  scene.add(new THREE.HemisphereLight('#d9cde8', '#9a6a54', 1.7));
  const sun = new THREE.DirectionalLight('#ffb878', 3.6); sun.position.set(-14, 9, -7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 60 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04; scene.add(sun);

  // Red: the name. A second map holds whatever visitors draw.
  const marks = new GroundMap(MAP, 1536), drawn = new GroundMap(MAP, 1024), cw = tall ? .35 : .31, ch = tall ? .44 : .4;
  for (const c of nameCells(at.name[0], at.name[1], cw, ch)) marks.blob(c.x, c.z, cw * 1.0, ch * .84, [255, 0, 0]);
  marks.texture.needsUpdate = true;
  const u = { uMarks: { value: marks.texture }, uDrawn: { value: drawn.texture }, uReveal: { value: 0 }, uRun: { value: 0 }, uWet: { value: 1 }, uReach: { value: 0 }, uWash: { value: 0 },
    uN: { value: new THREE.Vector3(at.n.x, at.n.z, at.edge) }, uBox: { value: new THREE.Vector4(at.name[0], at.name[1], 29 * cw, 16 * ch) } };
  const beach = patch(lambert('#ffffff'), stage, u, {
    pars: `uniform sampler2D uMarks,uDrawn; uniform float uReveal,uRun,uWet,uReach,uWash; uniform vec3 uN; uniform vec4 uBox;
      float sea(vec2 p){ return dot(p,uN.xy)-uN.z+(noise(p*.45)-.5)*1.5+(noise(p*1.9)-.5)*.3; }
      float dent(vec2 p){ vec2 v=p/${MAP}.+.5, q=(p-uBox.xy)/uBox.zw; float ord=(step(.53,q.y)+clamp(q.x,0.,1.))*.5;
        return max(texture2D(uMarks,v).r*smoothstep(0.,.05,uReveal*1.06-ord)*(1.-uWash*smoothstep(-.3,.6,sea(p)+uReach)), texture2D(uDrawn,v).r*.85); }
      float height(vec2 p){ return fbm(p*.3)*.8+sin((p.y*.8+p.x*.35+noise(p*.7)*2.4)*9.)*.012+noise(p*2.4)*.05-dent(p)*.4; }`,
    color: `vec2 p=vW.xz; float s=sea(p), under=step(-uRun,s), damp=smoothstep(-uWet-.5,-uWet+.25,s), dn=dent(p);
      float grain=hash(floor(p*18.));
      vec3 sand=vec3(.92,.74,.52)*(.88+.2*grain)*(.85+.3*fbm(p*.5)); sand=mix(sand,vec3(.27,.185,.17),damp*.85); sand*=mix(1.,.42,dn); sand*=1.-.45*step(.9955,grain)*(1.-damp);
      float deep=smoothstep(-1.,7.,s); vec3 water=mix(vec3(.10,.36,.36),vec3(.015,.075,.15),deep);
      diffuseColor.rgb=mix(sand,water,under);`,
    normal: `if(under<.5){ vec2 e=vec2(.06,0.); float h=height(vW.xz); N=vec3(h-height(vW.xz+e.xy),.1,h-height(vW.xz+e.yx)); N=mix(N,vec3(0.,.1,0.),damp*.5*(1.-dn)); }`,
    glow: `float w=noise(vec2(dot(p,vec2(uN.y,-uN.x))*.8,s*3.+uTime*1.1))+.5*noise(vec2(p.x*2.,p.y*7.+uTime*1.5));
      float front=s+uRun, lace=noise(p*3.2+vec2(0.,uTime*.25))+.5*noise(p*8.);
      float foam=under*(1.-smoothstep(.05,.28+.2*noise(p*1.3),front)); foam=max(foam,under*step(.98,lace+.55*(1.-smoothstep(0.,2.4,front))-.12)*(1.-smoothstep(1.8,3.2,front)));
      float roll=fract((s+uTime*.55+(noise(p*.35)-.5)*1.4)/4.2); float crest=under*smoothstep(1.2,2.6,s)*smoothstep(.86,.97,roll)*step(.42,noise(p*vec2(1.1,2.)+uTime*.1));
      vec3 mr=mirror(vec3(p.x,0.,p.y),vec2((w-.75)*8.*under,(w-.75)*8.*under));
      totalEmissiveRadiance+=mr*mix(.3*damp*(1.-dn),.35,under)+vec3(.13,.09,.12)*damp*(1.-under);
      totalEmissiveRadiance+=vec3(.75,.8,.74)*clamp(foam,0.,1.)+vec3(.6,.72,.7)*crest*step(.35,hash(floor(p*9.))) + under*vec3(1.,.5,.22)*smoothstep(1.13,1.28,w)*smoothstep(.5,3.,s)+under*vec3(.03,.12,.13)*smoothstep(.7,1.,w);`,
  });
  const ground = mesh(new THREE.PlaneGeometry(90, 90), beach, 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;

  // Umbrella, towel, laptop, iced coffee
  const camp = new THREE.Group(); camp.position.copy(at.camp); camp.rotation.y = -.35; scene.add(camp);
  const brolly = new THREE.Group(); brolly.rotation.set(.12, 0, .2); brolly.position.set(.9, 0, -.7); camp.add(brolly);
  cyl(.05, .05, 3, lambert('#f4efe6'), 0, 1.5, 0, brolly, 6);
  for (let i = 0; i < 10; i++) mesh(new THREE.CylinderGeometry(.06, 1.9, .75, 3, 1, false, i * Math.PI / 5, Math.PI / 5), lambert(i % 2 ? '#fff3dc' : '#d8362f', { side: THREE.DoubleSide, emissive: i % 2 ? '#fff3dc' : '#d8362f', emissiveIntensity: .3 }), 0, 2.75, 0, brolly);
  for (let i = 0; i < 7; i++) box(.36, .03, 1.5, lambert(i % 2 ? '#fff3dc' : '#2f909c'), -1.9 + i * .36, .03, 1.1, camp);
  laptop(camp, -.55, .05, 1.0, .1).scale.setScalar(1.5);
  const cup = new THREE.Group(); cup.position.set(-1.5, .04, 1.2); cup.scale.setScalar(1.5); camp.add(cup); cyl(.12, .09, .26, lambert('#6b3d2a'), 0, .13, 0, cup); cyl(.125, .12, .09, lambert('#f3e2c8'), 0, .29, 0, cup); cyl(.018, .018, .32, lambert('#d8362f'), .03, .42, 0, cup, 5).rotation.z = -.2;

  // Him, pressing a barbell overhead
  const spot = new THREE.Group(); spot.position.copy(at.man); spot.rotation.y = -.3; spot.scale.setScalar(1.5); scene.add(spot);
  const man = new Person({ coat: LOOK.maroon, legs: LOOK.black, boots: LOOK.white }); spot.add(man.group);
  const bar = barbell(spot, ['#d8362f', '#2f909c', '#ffc040'], 2.6);
  // His footprints, up from the water
  for (let i = 0; i < 9; i++) { const k = i / 9, s = i % 2 ? 1 : -1; drawn.blob(lerp(at.man.x, at.man.x + at.n.x * 7, k) + s * .2, lerp(at.man.z + .5, at.man.z + at.n.z * 7, k), .13, .22, [220, 220, 220], -.4); }
  drawn.texture.needsUpdate = true;

  let clock = 0, cycle = 7, big = false, run = 0, prev = null, away = 0, rep = 0;
  const reach = tall ? 6.2 : 5.4;
  // Smooth away every mark the wave went over.
  const wipe = () => { const c = drawn.ctx, s = drawn.res / MAP; c.save(); c.globalCompositeOperation = 'source-over'; c.translate(drawn.res / 2, drawn.res / 2); c.scale(s, s); c.rotate(Math.atan2(at.n.z, at.n.x));
    const g = c.createLinearGradient(at.edge - reach - .8, 0, at.edge - reach + .8, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); c.fillStyle = g; c.fillRect(at.edge - reach - .8, -40, 80, 80); c.restore(); drawn.texture.needsUpdate = true; };
  const scratch = p => { const a = prev && prev.distanceTo(p) < 4 ? prev : p, n = Math.max(1, Math.ceil(a.distanceTo(p) / .1)); for (let i = 1; i <= n; i++) drawn.blob(lerp(a.x, p.x, i / n), lerp(a.z, p.z, i / n), .17, .17, [235, 235, 235]); prev = p.clone(); away = 0; drawn.texture.needsUpdate = true; };
  let wiped = true;

  return {
    scene, mirrorHide: [ground], spread: .09, exposure: 1.12,
    palette: ['#191428', '#2b2340', '#3a2436', '#5a3644', '#7f4c4c', '#a66a54', '#c98a5f', '#e3ac73', '#f3cd92', '#fde9bf', '#0b1c33', '#103150', '#164b6c', '#1f6b85', '#2f909c', '#5ab9b2', '#9bdcca', '#e2f7ea', '#d8362f', '#ff7a4a', '#ffc040', '#6a4a6a', '#5c1626', '#8f2238', '#dba274', '#1b1b22'],
    view: { pitch: 46, height: 14.5, minWidth: tall ? 12.2 : 23.4, target: tall ? [0, 0, -.2] : [0, 0, -.6] },
    move(p) { scratch(p); }, lift() { prev = null; },
    click(p) { scratch(p); },
    poke() { if (!big) { big = true; wiped = false; cycle = 0; } },
    finish() { u.uReveal.value = 1; }, get busy() { return big || away < .3 || u.uWash.value > .01; },
    update(dt, t) {
      clock += dt; away += dt; if (away > .4) prev = null;
      u.uReveal.value = clamp(u.uReveal.value + dt / 5);
      // Small waves lap; about every twenty seconds a big one runs up the beach.
      const lap = .6 + Math.sin(t * .85) * .7 + Math.sin(t * .37) * .3; cycle += dt;
      if (!big && cycle > 21 && clock > 9) { big = true; wiped = false; cycle = 0; }
      let surge = 0;
      if (big) { const k = cycle / 6.5; surge = k < .36 ? smooth(k / .36) : 1 - smooth((k - .36) / .64); if (k >= .36 && !wiped) { wiped = true; wipe(); u.uReach.value = reach; } if (k >= .3 && k < .4) u.uWash.value = Math.max(u.uWash.value, clamp((k - .3) / .06) * .85); if (k >= 1) { big = false; cycle = 0; } }
      if (!big || cycle > 3.6) u.uWash.value = Math.max(0, u.uWash.value - dt * .22);
      if (big) u.uReach.value = Math.max(surge * reach, u.uWash.value > .02 ? u.uReach.value : 0);
      run = lerp(lap, reach, surge); u.uRun.value = run; u.uWet.value = Math.max(run, u.uWet.value - dt * .38);
      // Press, hold, lower, breathe
      rep = (rep + dt) % 4.2; const h = rep < .9 ? smooth(rep / .9) : rep < 1.7 ? 1 : rep < 2.7 ? 1 - smooth(rep - 1.7) : 0, dip = rep > 3.9 ? Math.sin((rep - 3.9) / .3 * Math.PI) * .05 : 0;
      const hand = [lerp(1.42, 2.02, h) - dip, lerp(.24, .02, h)]; bar.position.set(0, ...hand); bar.rotation.z = Math.sin(t * 30) * .004 * (h > 0 && h < 1 ? 1 : 0);
      man.pose({ hip: [.88 - dip, 0], chest: [1.42 - dip, lerp(-.05, .01, h)], look: lerp(-.25, 0, h), feet: [[-.2, 0, 0], [.2, 0, 0]], hands: [[-.38, ...hand], [.38, ...hand]], elbow: .6 });
      stage.pan.set(0, 0, 0);
    },
  };
}
