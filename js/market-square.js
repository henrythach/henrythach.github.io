// Summer. Market Square in the evening, with the North Church steeple falling across it as a shadow.
// Draw on the bricks in sidewalk chalk; a passing shower washes it off.
import * as THREE from 'three';
import { V, lambert, glowing, lerp, clamp, smooth, rng, mesh, box, cyl, nameCells, GroundMap, patch, Person, OUTFIT, kettlebell, laptop, leafyTree } from './kit.js';

export function marketSquare(stage) {
  const tall = stage.portrait, R = rng(17), scene = new THREE.Scene(), MAP = 48;
  scene.background = new THREE.Color('#2a1a24');
  const at = tall ? { name: [-5.1, .6], man: V(.2, 0, -2.6), shop: V(2.6, 0, -8.6), tree: V(-5.4, 0, -10.6), church: V(-9.5, 0, -17.4) }
    : { name: [-10.8, -1.9], man: V(5.3, 0, .1), shop: V(8.2, 0, -6.6), tree: V(-8.6, 0, -10.4), church: V(-6.2, 0, -17) };

  const hemi = new THREE.HemisphereLight('#c9c4ee', '#7a4e44', 1.35); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffb574', 3.3); sun.position.set(-14, 26, -33); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 100 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04; scene.add(sun);

  // Red: the name. The second map keeps whatever visitors draw, in color.
  const marks = new GroundMap(MAP, 1536), drawn = new GroundMap(MAP, 1024), cw = tall ? .35 : .31, ch = tall ? .45 : .4;
  for (const c of nameCells(at.name[0], at.name[1], cw, ch)) for (let k = 0; k < 3; k++) marks.blob(c.x + (R() - .5) * .08, c.z + (k - 1) * ch * .33, cw * .72, ch * .3, [255, 0, 0], -.25);
  marks.texture.needsUpdate = true;
  const u = { uMarks: { value: marks.texture }, uDrawn: { value: drawn.texture }, uReveal: { value: 0 }, uRain: { value: 0 }, uWet: { value: 0 }, uWash: { value: 0 }, uBox: { value: new THREE.Vector4(at.name[0], at.name[1], 29 * cw, 16 * ch) } };
  const paving = patch(lambert('#ffffff'), stage, u, {
    pars: `uniform sampler2D uMarks,uDrawn; uniform float uReveal,uRain,uWet,uWash; uniform vec4 uBox;
      vec3 bricks(vec2 p){ p=mat2(.94,.34,-.34,.94)*p*vec2(1.25,2.5); float r=floor(p.y); p.x+=mod(r,2.)*.5; vec2 f=fract(p),i=floor(p); return vec3(step(.07,f.x)*step(.13,f.y),hash(i),hash(i+31.)); }`,
    color: `vec2 p=vW.xz; vec3 b=bricks(p); float pud=smoothstep(.56,.62,fbm(p*vec2(.3,.45)+2.))*uWet;
      vec3 c=mix(vec3(.5,.24,.18),vec3(.72,.4,.28),b.y); c=mix(c,vec3(.42,.24,.24),step(.86,b.z)); c*=.82+.3*fbm(p*2.); c=mix(vec3(.17,.1,.11),c,b.x);
      c*=mix(1.,.5,uWet); c=mix(c,vec3(.05,.05,.08),pud*.8);
      vec2 v=p/${MAP}.+.5, q=(p-uBox.xy)/uBox.zw; float ord=(step(.53,q.y)+clamp(q.x,0.,1.))*.5;
      float grain=.62+.38*step(.3,hash(floor(p*19.)))*step(.2,noise(p*vec2(14.,5.))), keep=1.-smoothstep(uWash*1.25-.25,uWash*1.25,noise(p*1.6)*.8+.1);
      keep=uWash<=0.?1.:1.-keep; float nm=smoothstep(.25,.6,texture2D(uMarks,v).r)*smoothstep(0.,.03,uReveal*1.04-ord);
      vec3 dr=texture2D(uDrawn,v).rgb; float dm=smoothstep(.2,.55,max(dr.r,max(dr.g,dr.b)));
      vec3 nameCol=mix(vec3(1.,.97,.9),vec3(1.,.95,.84),step(.53,q.y));
      float chalk=max(nm,dm)*grain*keep*mix(.55,1.,b.x); vec3 cc=mix(nameCol,dr/max(.01,max(dr.r,max(dr.g,dr.b))),dm); c=mix(c,cc,chalk*.95); diffuseColor.rgb=c;`,
    normal: `if(pud<.4) N=vec3((b.y-.5)*.16,1.,(b.z-.5)*.16);`,
    glow: `vec2 cell=floor(p*1.6), in2=fract(p*1.6)-.5; float ph=fract(uTime*1.7+hash(cell+floor(uTime*1.7+hash(cell)*9.)*.37)); float ring=smoothstep(.07,.0,abs(length(in2+(hash(cell+4.)-.5)*.4)-ph*.35))*(1.-ph)*step(.5,hash(cell+floor(uTime*1.7+hash(cell)*9.)*.7+2.));
      totalEmissiveRadiance+=mirror(vec3(p.x,0.,p.y),vec2(sin(p.y*14.+uTime*3.)*.8*uRain,0.))*(uWet*.16+pud*.75)+ring*uRain*vec3(.35,.38,.5);
      totalEmissiveRadiance+=chalk*cc*.34;`,
  });
  const ground = mesh(new THREE.PlaneGeometry(90, 90), paving, 0, 0, 0, scene); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;

  // The church itself stands out of view. Only its shadow reaches the square.
  const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), church = new THREE.Group(); church.position.copy(at.church); church.rotation.y = .4; church.scale.setScalar(tall ? .85 : 1); scene.add(church);
  box(2.5, 5.6, 2.5, unseen, 0, 2.8, 0, church); box(2.9, .25, 2.9, unseen, 0, 5.6, 0, church);
  for (const x of [-.8, .8]) for (const z of [-.8, .8]) box(.34, 3.4, .34, unseen, x * 1.1, 7.3, z, church); // open belfry
  box(2.2, .25, 2.2, unseen, 0, 9, 0, church); cyl(.7, .8, 1.3, unseen, 0, 9.7, 0, church, 8); cyl(.95, .95, .15, unseen, 0, 10.4, 0, church, 8); cyl(.04, .62, 3.6, unseen, 0, 12.2, 0, church, 8);
  mesh(new THREE.SphereGeometry(.17, 8, 6), unseen, 0, 14.1, 0, church); box(.9, .1, .1, unseen, 0, 14.5, 0, church); box(.07, .8, .07, unseen, 0, 14.4, 0, church);

  // Brick cafe with an awning
  const shop = new THREE.Group(); shop.position.copy(at.shop); shop.rotation.y = -.34; scene.add(shop);
  const wall = lambert('#9a4c3c', { emissive: '#9a4c3c', emissiveIntensity: .3 }), trim = lambert('#efe6d8', { emissive: '#efe6d8', emissiveIntensity: .15 }), dark = lambert('#262430'), warm = glowing('#ffca7a', 1.15);
  box(10, 5.4, 3, wall, 0, 2.7, -1.6, shop); box(10.2, .3, 3.3, trim, 0, 5.4, -1.6, shop); box(8.2, .5, .14, lambert('#23423f'), .2, 2.75, 0, shop);
  for (const x of [-2.6, 2.2]) { box(2.9, 1.9, .1, trim, x, 1.5, -.08, shop); box(2.65, 1.65, .12, warm, x, 1.5, -.05, shop).castShadow = false; for (const k of [-.45, .45]) box(.07, 1.7, .14, trim, x + k, 1.5, -.04, shop); }
  box(1.15, 2.3, .12, lambert('#23423f'), -.2, 1.15, -.05, shop); box(.8, 1.2, .14, warm, -.2, 1.45, -.03, shop).castShadow = false;
  for (let i = 0; i < 16; i++) { const a = box(.52, .06, 1.35, lambert(i % 2 ? '#f4efe6' : '#2f6b62', { emissive: i % 2 ? '#f4efe6' : '#2f6b62', emissiveIntensity: .22 }), -3.9 + i * .52, 2.32, .58, shop); a.rotation.x = .42; }
  for (const x of [-4.3, 4.3]) { cyl(.32, .24, .5, lambert('#b0603f'), x, .25, .5, shop); for (let i = 0; i < 9; i++) mesh(new THREE.DodecahedronGeometry(.17, 0), lambert(['#4f8a4a', '#d8362f', '#3c7a44', '#ffc040'][i % 4]), x + (R() - .5) * .5, .62 + R() * .25, .5 + (R() - .5) * .5, shop); }
  const glow = new THREE.PointLight('#ffb45e', 9, 6, 1.6); glow.position.set(0, 1.6, 1.4); shop.add(glow);

  // Tables, a parasol, and his things
  const iron = lambert('#2b2a36'), cloth = lambert('#e6ddd0');
  const table = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); cyl(.62, .62, .07, cloth, 0, 1.02, 0, g, 16); cyl(.05, .05, 1, iron, 0, .5, 0, g, 6); cyl(.3, .34, .06, iron, 0, .03, 0, g, 12); return g; };
  const chair = (g, x, z, turn) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = turn; g.add(c); box(.55, .06, .55, iron, 0, .6, 0, c); box(.55, .6, .06, iron, 0, .95, -.27, c); for (const a of [-.23, .23]) for (const b of [-.23, .23]) box(.05, .6, .05, iron, a, .3, b, c); };
  const his = table(at.man.x + 1.35, at.man.z + .25); laptop(his, -.05, 1.06, -.02, -.35).scale.setScalar(1.25); chair(his, 1.05, -.2, -1.5);
  if (!tall) { const other = table(11.2, 2.4); chair(other, -1, .3, 1.4); chair(other, .5, 1, 3.5); const brolly = new THREE.Group(); other.add(brolly); cyl(.04, .04, 3, cloth, 0, 1.6, 0, brolly, 6);
    for (let i = 0; i < 8; i++) { const c = i % 2 ? '#f4efe6' : '#2f6b62'; mesh(new THREE.CylinderGeometry(.05, 1.6, .6, 3, 1, false, i * Math.PI / 4, Math.PI / 4), lambert(c, { side: THREE.DoubleSide, emissive: c, emissiveIntensity: .22 }), 0, 2.8, 0, brolly); } }
  kettlebell(scene, at.man.x + 1.5, 0, at.man.z + 1.4);
  const crown = leafyTree(scene, at.tree, R, { bark: '#4a3230', tones: ['#7fae4e', '#5c9a4a', '#a5c258', '#3f7f48', '#2f6b45', '#4f9148'], glow: '#2c5a2a' });
  const pit = cyl(1, 1, .1, lambert('#3a2a2a'), at.tree.x, .04, at.tree.z, scene, 4); pit.rotation.y = .4;

  // Him, with an iced coffee
  const man = new Person(OUTFIT.summer); man.group.position.copy(at.man); man.group.rotation.y = -.35; man.group.scale.setScalar(1.45); scene.add(man.group);
  const cup = new THREE.Group(); man.group.add(cup); cyl(.09, .07, .2, lambert('#7a4a30', { emissive: '#7a4a30', emissiveIntensity: .3 }), 0, .1, 0, cup); cyl(.095, .092, .06, lambert('#f4efe6', { emissive: '#f4efe6', emissiveIntensity: .3 }), 0, .22, 0, cup); cyl(.016, .016, .22, lambert('#d8362f'), .02, .33, 0, cup, 5);

  // Rain, as short falling streaks
  const n = 900, rp = new Float32Array(n * 6), re = new Float32Array(n * 2), rg = new THREE.BufferGeometry(), size = V(40, 14, 40);
  for (let i = 0; i < n; i++) { const a = [R() * size.x, R() * size.y, R() * size.z]; rp.set([...a, ...a], i * 6); re[i * 2 + 1] = 1; }
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('e', new THREE.BufferAttribute(re, 1));
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ uniforms: { uTime: stage.shared.uTime, size: { value: size }, uRain: u.uRain },
    vertexShader: 'uniform float uTime,uRain; uniform vec3 size; attribute float e; void main(){ vec3 p=mod(position+vec3(-1.6,-15.,0.)*uTime,size)-size*vec3(.5,0.,.5); p+=e*vec3(.07,.65,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(fract(position.x*7.31)>uRain) gl_Position=vec4(9.); }',
    fragmentShader: 'void main(){ gl_FragColor=vec4(.42,.46,.6,1.); }' })); rain.frustumCulled = false; scene.add(rain);

  const chalks = [[255, 250, 235], [255, 150, 180], [150, 215, 255], [255, 225, 120], [175, 240, 165]];
  let prev = null, away = 9, color = 0, shower = -1, since = 0, doodled = false, cleared = false;
  const scratch = p => { const a = prev && prev.distanceTo(p) < 4 ? prev : p, k = Math.max(1, Math.ceil(a.distanceTo(p) / .07)); if (a === p && away > .5) color = (color + 1) % chalks.length;
    for (let i = 1; i <= k; i++) drawn.blob(lerp(a.x, p.x, i / k), lerp(a.z, p.z, i / k), .14, .14, chalks[color]); prev = p.clone(); away = 0; doodled = true; drawn.texture.needsUpdate = true; };
  const pour = () => { if (shower < 0) { shower = 0; cleared = false; } };

  return {
    scene, mirrorHide: [ground, rain], spread: .09, exposure: 1.0,
    palette: ['#1a1420', '#2b1f2c', '#432c36', '#5e3a3c', '#7c4840', '#9a5844', '#b86f50', '#d08a60', '#e6ab78', '#f6cf9a', '#fff0d2', '#ffffff', '#ffca7a', '#6d5566', '#8d7684', '#b7a8b2', '#1d3a2c', '#2f6b45', '#5c9a4a', '#a5c258', '#2f6b62', '#7fe4f2', '#d8362f', '#5c1626', '#8f2238', '#dba274', '#1b1b22', '#ff96b4', '#96d2f5', '#ffe178'],
    view: { pitch: 45, height: 14.5, minWidth: tall ? 12.2 : 23.4, target: tall ? [0, 0, -.4] : [0, 0, -.6] },
    move(p) { scratch(p); }, lift() { prev = null; }, click(p) { scratch(p); }, poke: pour,
    finish() { u.uReveal.value = 1; }, get busy() { return shower >= 0 || away < .3 || u.uReveal.value < 1; },
    update(dt, t) {
      away += dt; if (away > .4) prev = null;
      // Doodles stay for a while, then a shower passes through on its own.
      since = doodled && shower < 0 ? since + dt : 0; if (since > 40) pour();
      let fall = 0;
      if (shower >= 0) { shower += dt; fall = smooth(shower / .8) * (1 - smooth((shower - 5) / 1)); u.uWash.value = clamp((shower - 1) / 3.2);
        if (shower > 4.6 && !cleared) { cleared = true; drawn.ctx.globalCompositeOperation = 'source-over'; drawn.ctx.fillStyle = '#000'; drawn.ctx.fillRect(0, 0, drawn.res, drawn.res); drawn.ctx.globalCompositeOperation = 'lighten'; drawn.texture.needsUpdate = true; doodled = false; u.uReveal.value = 0; }
        if (shower > 7) { shower = -1; u.uWash.value = 0; } }
      else u.uReveal.value = clamp(u.uReveal.value + dt / 5);
      u.uRain.value = fall; u.uWet.value = clamp(u.uWet.value + (fall > .3 ? dt * .5 : -dt * .12));
      sun.intensity = lerp(3.3, .7, fall); hemi.intensity = lerp(1.35, 1.1, fall);
      crown.rotation.set(Math.sin(t * .8) * .008, 0, Math.sin(t * .6) * .012);
      const sip = smooth(Math.sin(t * .6) * 3 - 1.7), sway = Math.sin(t * 1.1) * .012, hold = [.17, lerp(1.08, 1.4, sip), lerp(.36, .25, sip)];
      man.pose({ hip: [.88, 0], chest: [1.42, -.02 + sway], look: .05 - sip * .2, feet: [[-.15, 0, .02], [.17, 0, .1]], hands: [[-.36, .84, .04 + sway], hold] }); cup.position.set(hold[0], hold[1] - .02, hold[2] + .05);
      stage.pan.set(0, 0, 0);
    },
  };
}
