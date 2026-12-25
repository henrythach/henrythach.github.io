// The corner room: what's in it, how it's lit, and what he does in it.
import * as THREE from 'three';
import { V, rng, lerp, smooth, lambert, glowing, mesh, box, cyl, mug, kettlebell, steam, nameCells, Person, OUTFIT } from './kit.js';
import { G, noShadow, halo, paint, floor, plant, shelf, bookcase, chair, bellRack, coffeeBar, sofa, rug, poster } from './furniture.js';
import { WindowView } from './window-view.js';
import { Backdrop } from './backdrop.js';
import { shaker, EDGE } from './shake.js';
import { flipper } from './flip.js';
import { decorate, bulbColors } from './decor.js';
import { PALETTES } from './palettes.js';

const PI = Math.PI, W = 8.4, D = 8.4, H = 5;
const col = c => new THREE.Color(c), mix = (a, b, n) => new THREE.Color().lerpColors(a, b, n);

// Merge everything that never moves into a few big meshes, so a phone can draw it.
function bake(group) {
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), bins = new Map(), used = [];
  group.traverse(m => { if (!m.isMesh || m.material.map || !(m.material.isMeshLambertMaterial || m.material.isMeshBasicMaterial)) return;
    const a = m.material, key = [a.type, a.side, m.castShadow, a.emissive?.getHex(), a.emissiveIntensity].join(); if (!bins.has(key)) bins.set(key, []); bins.get(key).push(m); used.push(m); });
  for (const list of bins.values()) { const pos = [], nor = [], colr = [];
    for (const m of list) { const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(inv.clone().multiply(m.matrixWorld)), p = g.attributes.position.array, q = g.attributes.normal.array, c = m.material.color; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(q[i]); } for (let i = 0; i < p.length / 3; i++) colr.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
    const mat = list[0].material.clone(); mat.color.set('#ffffff'); mat.vertexColors = true; const out = new THREE.Mesh(g, mat); out.castShadow = list[0].castShadow; out.receiveShadow = true; group.add(out); }
  used.forEach(m => m.removeFromParent());
}

// A little screen we can redraw.
function screen(w, h, W3, H3, k) { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const m = mesh(new THREE.PlaneGeometry(W3, H3), new THREE.MeshBasicMaterial({ map: t, color: col('#ffffff').multiplyScalar(k) })); m.castShadow = m.receiveShadow = false; return { m, x: c.getContext('2d'), t, w, h }; }

export function cornerRoom(stage, season, festive) {
  const scene = new THREE.Scene(), g = G(scene, 0, 0, -5.94, -PI / 4), still = G(g), R = rng(12), glows = [];
  const backdrop = new Backdrop(season);
  const left = G(still, 0, 0, 0, PI / 2); // the left wall; x runs from the front (-D) to the corner (0)

  // Shell. Walls and floor stay separate because daylight changes their color.
  const wallR = lambert('#fff'), wallL = lambert('#fff'), white = lambert('#efe6d8'), t = .3;
  const boards = G(g); floor(boards, W, D, ['#e6bb8c', '#deb07f', '#ecc79b', '#d9a873'], R); bake(boards);
  box(W + t, H, t, wallR, W / 2 - t / 2, H / 2 - .1, -t / 2, g); box(t, H, D, wallL, -t / 2, H / 2 - .1, D / 2, g);
  box(W + t + .06, .14, t + .08, white, W / 2 - t / 2, H - .05, -t / 2, still); box(t + .08, .14, D, white, -t / 2, H - .05, D / 2, still); box(W, .22, .07, white, W / 2, .11, .04, still); box(.07, .22, D, white, .04, .11, D / 2, still);
  // The base carries the name: HENRY on one face, THACH on the other.
  const base = lambert('#fff'), deep = 2.45; box(W + t, deep, D + t, base, W / 2 - t / 2, -.17 - deep / 2, D / 2 - t / 2, g);
  const letters = new THREE.MeshLambertMaterial({ color: '#fff' }), cell = .255, off = (W - 29 * cell) / 2;
  const name = G(g); for (const c of nameCells(0, 0, cell, cell)) { const second = c.order >= .5, y = -.55 - (second ? c.z - 9 * cell : c.z); if (second) box(.14, cell, cell, white, W + .04, y, D - off - c.x, name); else box(cell, cell, .14, white, off + c.x, y, D + .04, name); }
  bake(name); name.children.forEach(m => { letters.vertexColors = false; m.material = letters; });

  // Window
  const view = new WindowView(season), win = G(g, 2.85, 3.2, 0), ww = 3.1, wh = 2.35, frame = G(still, 2.85, 3.2, 0);
  const pane = mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: view.texture }), 0, 0, .06, win); pane.castShadow = pane.receiveShadow = false;
  box(ww + .3, .14, .16, white, 0, wh / 2 + .07, .06, frame); box(ww + .5, .14, .36, white, 0, -wh / 2 - .07, .13, frame); for (const s of [-1, 1]) box(.14, wh, .16, white, s * (ww / 2 + .07), 0, .06, frame); box(ww, .07, .1, white, 0, 0, .08, frame); box(.07, wh, .1, white, 0, 0, .08, frame);

  // Desk
  const top = lambert('#b9794f'), dark = lambert('#33323f'), dk = G(still, 2.85, 0, .1); box(3.1, .1, 1.15, top, 0, 1.25, .62, dk); for (const a of [-1, 1]) box(.1, 1.2, .95, dark, a * 1.43, .6, .62, dk);
  const mons = [-1, 1].map(i => { const x = i * .65, turn = -i * .15, s = G(dk, x, 1.3, .32, turn); box(.4, .04, .28, dark, 0, .02, 0, s); box(.07, .35, .07, dark, 0, .2, 0, s); box(1.28, .78, .06, dark, 0, .72, 0, s); const m = screen(96, 56, 1.2, .7, 1.1); G(g, 2.85 + x, 1.3, .42, turn).add(m.m); m.m.position.set(0, .72, .035); return m; });
  box(.95, .045, .3, white, 0, 1.33, .88, dk); for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) box(.075, .03, .06, lambert(c % 5 ? '#8b8f9c' : '#8f2238'), -.4 + c * .1, 1.365, .79 + r * .09, dk); box(.13, .05, .19, dark, .68, 1.33, .9, dk);
  chair(still, 2.85, 1.95, PI);
  const lampAt = V(4.0, 1.3, .55), red = lambert('#8f2238', { side: THREE.DoubleSide }), dl = G(still, lampAt.x, lampAt.y, lampAt.z); cyl(.14, .16, .05, red, 0, .02, 0, dl); cyl(.025, .025, .6, red, 0, .3, 0, dl, 5).rotation.z = -.25; mesh(new THREE.ConeGeometry(.2, .24, 10, 1, true), red, .2, .62, 0, dl);

  // Bookcase, arcade cabinet, art
  bookcase(still, 5.55, 0, R, 1.4, 3.1); plant(still, 5.55, 3.1, .3, .8, R); poster(still, 7.2, 3.6, .9, 1.2, 'sun');
  const ac = G(still, 7.3, 0, .05), cab = lambert('#8f2238'); box(1, 1.15, .95, cab, 0, .58, .5, ac); box(1, 1.7, .55, cab, 0, 1.9, .3, ac); box(1.02, .1, .55, dark, 0, 1.25, .8, ac); cyl(.05, .05, .13, lambert('#ff5a4a'), -.22, 1.36, .85, ac, 6); for (let i = 0; i < 3; i++) cyl(.045, .045, .05, lambert(['#ffc040', '#4fd8ff', '#9be08a'][i]), .05 + i * .14, 1.32, .85, ac, 6); box(.9, .28, .05, glowing('#ffb84f', 1.1), 0, 2.55, .59, ac);
  const game = screen(26, 20, .78, .62, 1.2); g.add(game.m); game.m.position.set(7.3, 1.82, .64);

  // Gym corner on the left wall
  box(3.3, .05, 3.4, lambert('#26262f'), 2, .03, 4.7, still); bellRack(G(still, .05, 0, 5.1, PI / 2), 0, .05); kettlebell(still, 3.1, 0, 7.7); kettlebell(still, 3.7, 0, 7.9, '#e8a92e').scale.setScalar(.8);
  // The one he swings. It hangs from its handle, so it can turn with his arms.
  const BELL = .82, bell = G(g), bellHome = V(2.56, .66 * BELL * 1.1, 3.61); kettlebell(bell, 0, -.66 * BELL * 1.1, 0).scale.setScalar(BELL * 1.1); bell.position.copy(bellHome); bell.rotation.order = 'YXZ';
  shelf(left, -4.9, 3.1, 0, 2.6, R, 'games'); poster(left, -2.05, 3.4, .9, 1.2, 'wave'); poster(left, -7.3, 3.1, .9, 1.2, 'bell');

  // Coffee bar, sofa, table, lamp
  coffeeBar(still, 4.9, 7.3, 2.6).rotation.y = PI; sofa(still, 7.9, 4.7, -PI / 2, '#5d6f9a');
  const tb = G(still, 5.4, 0, 4.7); cyl(.6, .6, .08, lambert('#a06a48'), 0, .62, 0, tb, 14); cyl(.06, .3, .6, dark, 0, .3, 0, tb); box(.36, .05, .26, lambert('#e6ddd0'), -.2, .69, -.05, tb); box(.3, .05, .24, lambert('#2f6b62'), -.18, .74, -.05, tb);
  const fl = G(still, 7.7, 0, 7.6); cyl(.26, .3, .06, dark, 0, .03, 0, fl); cyl(.035, .035, 2.5, dark, 0, 1.25, 0, fl, 6);
  const shade = lambert('#ffe0b0', { emissive: '#ffa65a' }); noShadow(cyl(.26, .42, .5, shade, 7.7, 2.6, 7.6, g, 12));
  bake(still);
  const looks = Object.fromEntries(['winter', 'spring', 'summer', 'autumn'].map(s => { const d = decorate(g, s, festive), keep = []; d.traverse(m => { if (m.isInstancedMesh) keep.push([m, m.parent]); }); keep.forEach(([m]) => m.removeFromParent()); bake(d); keep.forEach(([m, p]) => p.add(m)); return [s, d]; }));

  // String lights along the top of both walls
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 6, 4), new THREE.MeshBasicMaterial(), 46), o = new THREE.Object3D(); g.add(bulbs);
  for (let i = 0; i < 46; i++) { const k = (i % 23) / 22, y = 4.6 - Math.sin(k * PI * 3) ** 2 * .22; o.position.set(i < 23 ? .3 + k * 7.8 : .12, y, i < 23 ? .12 : .3 + k * 7.8); o.updateMatrix(); bulbs.setMatrixAt(i, o.matrix); bulbs.setColorAt(i, col('#fff')); }

  // Light
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1), sun = new THREE.DirectionalLight('#fff', 1); scene.add(hemi, sun); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: .5, far: 60 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04;
  const point = (c, x, y, z, far, shadow) => { const l = new THREE.PointLight(c, 0, far, 1.6); l.position.set(x, y, z); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -.008; l.shadow.normalBias = .04; } g.add(l); return l; };
  const bigLamp = point('#ffa65a', 7.7, 2.35, 7.7, 9, true), deskLight = point('#ffae5e', 4.25, 1.85, .75, 5, false), monLight = point('#7fd8f2', 2.85, 2.2, 1.1, 4.5, false), gameLight = point('#ffb84f', 7.3, 2, 1.3, 3, false);
  const treeLight = point('#ffb070', 2, 1.5, 2.9, 5, false);
  const H1 = halo(g, '#ffa65a', 3.4, .45, 7.7, 2.6, 7.8), H2 = halo(g, '#ff9a48', 1.8, .4, 4.2, 1.85, .7); glows.push(H1, H2);
  const bulbGlow = noShadow(mesh(new THREE.SphereGeometry(.09, 8, 6), glowing('#ffe0a0', 2), 4.2, 1.86, .55, g));

  // Him
  // One outfit per season, all maroon and black. No scarf indoors.
  const S = 1.4, him = G(g); him.scale.setScalar(S);
  const wardrobe = Object.fromEntries(Object.entries(OUTFIT).map(([k, o]) => { const p = new Person({ ...o, scarf: null, boots: OUTFIT.spring.boots }); him.add(p.group); return [k, p]; }));
  let man; const dress = s => { man = wardrobe[s]; for (const p of Object.values(wardrobe)) p.group.visible = p === man; for (const k in looks) looks[k].visible = k === s; }; dress(season);
  const cup = mug(him, 0, 0, 0, 1.1), barMug = mug(g, 4.2, 1.25, 6.75, 1.15), handheld = G(him); box(.3, .16, .05, dark, 0, 0, 0, handheld); box(.17, .11, .02, glowing('#9be08a', 1.1), 0, 0, -.03, handheld);
  const vap = steam(stage, { n: 16, height: 1, width: .2, size: 1, bright: .5, speed: .35 }); g.add(vap); glows.push(vap);

  // Places he can go. `via` is the last clear spot on the floor; `at` is where he ends up.
  const spots = { A: [3.3, 3.1], side: [4.05, 2.0], C: [3.7, 4.4], G: [2.9, 4.6], F: [3.9, 6.0], Fr: [4.2, 5.95], D: [5.7, 2.9], E: [7.3, 2.0], S: [6.6, 3.3] };
  const links = { A: ['side', 'C', 'D'], side: ['A', 'D'], C: ['A', 'G', 'F', 'D'], G: ['C'], F: ['C', 'Fr'], Fr: ['F'], D: ['A', 'side', 'C', 'E', 'S'], E: ['D', 'S'], S: ['D', 'E'] };
  const DO = {
    code: { via: 'side', at: [2.85, 1.9], face: PI, stay: 16, label: 'Write some code' },
    lift: { via: 'G', at: [1.9, 3.85], face: PI / 2 + .35, stay: 11.6, label: 'Swing a kettlebell' },
    coffee: { via: 'Fr', at: [4.2, 6.0], face: 0, stay: 11, label: 'Make a coffee' },
    play: { via: 'E', at: [7.3, 1.72], face: PI, stay: 11, label: 'Play a game' },
    rest: { via: 'S', at: [7.3, 4.7], face: -PI / 2, stay: 14, label: 'Take a break' },
  };
  const order = ['code', 'coffee', 'lift', 'rest', 'play'];
  function route(from, to) { const seen = { [from]: null }, q = [from]; while (q.length) { const a = q.shift(); if (a === to) break; for (const b of links[a]) if (!(b in seen)) { seen[b] = a; q.push(b); } } const out = []; for (let a = to; a; a = seen[a]) out.unshift(a); return out; }

  const shake = shaker(g, season); glows.push(...shake.glows); const flip = flipper(g, bell, bellHome); glows.push(...flip.glows);

  // Click targets, slightly larger than the furniture
  const hit = (what, label, w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(x, y, z); m.userData = { what, label }; g.add(m); return m; };
  const targets = [hit('code', DO.code.label, 3.3, 1.5, 2.3, 2.85, .95, 1.2), hit('lift', DO.lift.label, 3, 1.5, 3.5, 1.7, .75, 4.9), hit('coffee', DO.coffee.label, 2.8, 2.2, 1.2, 4.9, 1.1, 6.9), hit('play', DO.play.label, 1.1, 2.9, 1.3, 7.3, 1.4, .6), hit('rest', DO.rest.label, 1.3, 1.3, 3.1, 7.4, .7, 4.7),
    hit('season', 'Change the season', ww, wh - .5, .2, 2.85, 3.45, .1), hit('time', 'Flip the lights', .9, 3, .9, 7.7, 1.5, 7.6)];

  let doing = 'code', path = [], pos = V(2.85, 0, 1.9), heading = PI, phase = 0, walk = 0, settle = 1, clock = 0, here = 'side', night = 1, goalNight = 1, typed = 0, seasonNow = season, press = 0;
  const go = what => { if (flip.active) { doing = what; return; } if (shake.stuck) return; if (what === doing && path.length === 0) { clock = Math.min(clock, 1); return; } const from = path.length ? path[0] : here; doing = what; const r = route(from, DO[what].via); path = r; settle = 0; clock = 0; };
  const DAY = { sky: ['#ffffff', '#e9b8a4', 2.1], sun: ['#fff0cf', 2.6, [7, 13, 5]], wr: '#f2d3c0', wl: '#e9bfae', board: '#ffffff', base: '#8f2238', name: '#fff6ea' }, NIGHT = { sky: ['#7288cc', '#4a3450', 1.2], sun: ['#8fb2ff', .5, [6, 14, 9]], wr: '#4a5a86', wl: '#3f4c76', board: '#9c8a8c', base: '#6a2444', name: '#ffe0b0' };

  function relight(n, t) {
    hemi.color.copy(mix(col(DAY.sky[0]), col(NIGHT.sky[0]), n)); hemi.groundColor.copy(mix(col(DAY.sky[1]), col(NIGHT.sky[1]), n)); hemi.intensity = lerp(DAY.sky[2], NIGHT.sky[2], n);
    sun.color.copy(mix(col(DAY.sun[0]), col(NIGHT.sun[0]), n)); sun.intensity = lerp(DAY.sun[1], NIGHT.sun[1], n); sun.position.set(...DAY.sun[2].map((v, i) => lerp(v, NIGHT.sun[2][i], n)));
    wallR.color.copy(mix(col(DAY.wr), col(NIGHT.wr), n)); wallL.color.copy(mix(col(DAY.wl), col(NIGHT.wl), n)); boards.children.forEach(m => m.material.color.copy(mix(col(DAY.board), col(NIGHT.board), n)));
    base.color.copy(mix(col(DAY.base), col(NIGHT.base), n)); letters.color.copy(mix(col(DAY.name), col(NIGHT.name), n)); letters.emissive.set('#ffb45e'); letters.emissiveIntensity = n * .85;
    pane.material.color.setScalar(lerp(.95, .9, n));
    bigLamp.intensity = 25 * n; deskLight.intensity = 7.5 * n; monLight.intensity = 6 * n; gameLight.intensity = 3 * n; treeLight.intensity = seasonNow === 'winter' && festive ? 7 * n : 0; shade.emissiveIntensity = 1.1 * n; bulbGlow.material.color.set('#ffe0a0').multiplyScalar(lerp(.7, 2, n)); H1.material.uniforms.c.value.set('#ffa65a').multiplyScalar(.45 * n); H2.material.uniforms.c.value.set('#ff9a48').multiplyScalar(.4 * n);
    for (let i = 0; i < 46; i++) bulbs.setColorAt(i, col(bulbColors(seasonNow)[i % 4]).multiplyScalar(lerp(.75, 1.5 + Math.sin(t * 1.5 + i * 2.1) * .45, n))); bulbs.instanceColor.needsUpdate = true;
    const u = stage.post.uniforms; u.exposure.value = lerp(.82, 1.15, n); u.spread.value = lerp(.04, .07, n); u.edges.value = lerp(.55, .75, n); u.blend.value = n;
  }

  // Code scrolls while he types; otherwise the cursor just blinks. The arcade plays its own demo.
  let lastFrame = -1;
  function screens(t, coding) {
    const f = Math.floor(t * 8); if (f === lastFrame) return; lastFrame = f; if (coding) typed += 1;
    mons.forEach((m, k) => { const { x, w, h } = m; x.fillStyle = '#122036'; x.fillRect(0, 0, w, h); const row = Math.floor(typed / 7) + k * 40, C = ['#7fe4f2', '#ffca7a', '#f07fa4', '#9be08a', '#dfe9fa'];
      for (let r = 0; r < 12; r++) { const L = rng((row + r) * 7 + k), last = r === 11 && k === 0; let q = 4 + (L() * 4 | 0) * 5, room = last ? (typed % 7) / 7 * 70 : 90; for (let i = 0; i < 1 + L() * 3; i++) { const l = 5 + L() * 15 | 0; x.fillStyle = C[L() * 5 | 0]; if (q < room) x.fillRect(q, 4 + r * 4, Math.min(l, room - q), 2); q += l + 3; } if (last && f % 8 < 5) { x.fillStyle = '#ffffff'; x.fillRect(Math.min(q, room) + 1, 3 + r * 4, 2, 4); } } m.t.needsUpdate = true; });
    const { x } = game; x.fillStyle = '#0b1030'; x.fillRect(0, 0, 26, 20); const s = Math.abs(f / 3 % 12 - 6) | 0; x.fillStyle = '#9be08a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if ((i * 3 + j * 5 + (f >> 5)) % 7) x.fillRect(1 + s + i * 5, 3 + j * 4, 3, 2); x.fillStyle = '#ffca7a'; const me = 11 + Math.round(Math.sin(t * 1.7) * 8); x.fillRect(me, 17, 4, 2); x.fillStyle = '#ffffff'; x.fillRect(me + 1, 16 - (f * 2 % 14), 1, 2); game.t.needsUpdate = true;
  }

  const seasons = ['winter', 'spring', 'summer', 'autumn'], api = {
    scene, glows, targets, get palettes() { return PALETTES[seasonNow]; },
    get view() { // squarish windows step back and leave room for the caption underneath
      const tight = !stage.portrait && innerWidth / innerHeight < 1.5; return { pitch: 30 - 42 * flip.view, height: stage.portrait ? 14 : tight ? 17.5 : 14.6, minWidth: 12.7, target: [0, stage.portrait ? 1.9 : tight ? -.85 : 1.15, 0] }; },
    activities: DO, get doing() { return doing; },
    do(what) { if (what === 'season') { api.season(seasons[(seasons.indexOf(seasonNow) + 1) % 4]); press = 1; } else if (DO[what]) go(what); },
    next() { if (flip.up) flip.next(); else go(order[(order.indexOf(doing) + 1) % order.length]); },
    season(s) { seasonNow = s; view.set(s); dress(s); backdrop.set(s); shake.season(s); stage.colors(PALETTES[s]); }, light(n, now) { goalNight = n; if (now) night = n; },
    finish() { path = []; settle = 1; here = DO[doing].via; }, shake: shake.hit, flip(on) { flip.set(on); shake.flip(on); }, get flipped() { return flip.up; }, get stunt() { return flip.mode; }, get shaking() { return shake.level; }, get mood() { return shake.cling > .5 ? 'clinging' : shake.dizzy > 0 ? 'dizzy' : shake.level > .06 ? 'wobbling' : 'fine'; },
    get busy() { return shake.busy || flip.busy || night !== goalNight || path.length > 0 || settle < 1 || press > 0 || (doing === 'lift' && clock < 11.2); },
    update(dt, t) {
      shake.update(dt, t); const rattle = shake.level; stage.shake = Math.max(rattle * 5, flip.thud); const stuck = shake.stuck || flip.active;
      press = Math.max(0, press - dt); night = goalNight > night ? Math.min(goalNight, night + dt / 1.5) : Math.max(goalNight, night - dt / 1.5); relight(smooth(night), t); backdrop.draw(stage, smooth(night), t, [stage.turn.x, stage.turn.y], rattle, dt, flip.up); view.draw(smooth(night), t + backdrop.wind);
      if (rattle > .3) for (const l of [bigLamp, deskLight, treeLight, gameLight]) if (Math.sin(t * 41 + l.position.x * 7) + Math.sin(t * 67) > .5) l.intensity *= .15; // the lights flicker
      const spot = DO[doing], P = p => V(p[0], 0, p[1]);
      // Walk the route, then step into place.
      let target = path.length ? P(spots[path[0]]) : P(spot.at), d = target.clone().sub(pos), far = d.length(), moving = far > .03;
      if (path.length && far < .12) { here = path.shift(); }
      if (moving && !stuck) { const v = Math.min((path.length ? 2.5 : 1.7) * dt, far); pos.addScaledVector(d.normalize(), v); phase += v * 3.1; }
      const arrived = !path.length && !moving, want = moving && (path.length || far > .5) ? Math.atan2(d.x, d.z) : spot.face + (doing === 'rest' && shake.cling > 0 ? PI : 0);
      heading += Math.atan2(Math.sin(want - heading), Math.cos(want - heading)) * (1 - Math.exp(-dt * 9)); walk = lerp(walk, moving && !stuck ? 1 : 0, 1 - Math.exp(-dt * 10));
      settle = arrived ? Math.min(1, settle + dt * 2.2) : Math.max(0, settle - dt * 5); if (stuck) clock = 0; else if (arrived) clock += dt; if (clock > spot.stay && dt && !flip.up) api.next();
      const k = smooth(settle), s = Math.sin(phase) * walk, c = Math.cos(phase) * walk, use = arrived || settle > 0, L3 = (a, b) => a.map((v, i) => lerp(v, b[i], k));
      const stand = { hip: [.88, 0], chest: [1.42, .02 * walk], feet: [[-.13, Math.max(0, c) * .14, s * .3], [.13, Math.max(0, -c) * .14, -s * .3]], hands: [[-.36, .85, -s * .25], [.36, .85, s * .25]], look: .05 };
      let to = stand, held = null; cup.visible = handheld.visible = false; barMug.visible = true; vap.visible = false;
      if (doing === 'code') { const q = Math.sin(t * 15) * .025; to = { hip: [.5, -.05], chest: [1.02, -.06], look: .1, feet: [[-.17, 0, .42], [.17, 0, .42]], hands: [[-.2, .96 + q, .46], [.2, .96 - q, .46]] }; }
      if (doing === 'rest') { to = { hip: [.5, -.02], chest: [1.0, -.12], look: .32, feet: [[-.17, 0, .5], [.17, 0, .55]], hands: [[-.13, .86, .36], [.13, .86, .36]] }; handheld.visible = k > .5; handheld.position.set(0, .88, .42); handheld.rotation.x = -.7; }
      if (doing === 'play') { const q = Math.sin(t * 9) * .02; to = { hip: [.88, -.06], chest: [1.4, .04], look: .12, feet: [[-.17, 0, -.05], [.17, 0, 0]], hands: [[-.16 + q, .98, .42], [.17, .97 + Math.abs(q), .42]] }; }
      if (doing === 'coffee') { const sip = clock > 5 ? smooth(Math.sin((clock - 5) * 1.5) * 2 - .6) : 0, have = clock > 4.2; to = { hip: [.88, 0], chest: [1.42, .03], look: have ? -.05 - sip * .15 : .22, feet: [[-.15, 0, 0], [.15, 0, .03]], hands: have ? [[-.36, .86, .05], [.15, lerp(1.12, 1.42, sip), lerp(.36, .25, sip)]] : [[-.22, 1.0, .4], [.16, 1.02 + Math.sin(t * 5) * .02, .44]] }; cup.visible = have && k > .5; barMug.visible = !cup.visible; vap.visible = k > .5; }
      const swing = (c, end = 10.6) => { // reach down, hike it back, some swings, set it down
        const grab = { hip: [.62, -.34], chest: [1.02, .2], hand: [.44, .5], tilt: 0 };
        const at = u => { const s = .5 - .5 * Math.cos(u * 2 * PI), h = .5 - .5 * Math.cos(Math.min(1, u * 1.12) * 2 * PI), a = lerp(-.45, 1.38, s), y = lerp(1.08, 1.44, h), z = lerp(.16, -.03, h); return { hip: [lerp(.7, .9, h), lerp(-.34, .05, h)], chest: [y, z], hand: [y - .62 * Math.cos(a), z + .62 * Math.sin(a)], tilt: a }; };
        const mixPose = (a, b, n) => ({ hip: a.hip.map((v, i) => lerp(v, b.hip[i], n)), chest: a.chest.map((v, i) => lerp(v, b.chest[i], n)), hand: a.hand.map((v, i) => lerp(v, b.hand[i], n)), tilt: lerp(a.tilt, b.tilt, n) });
        const q = c < .9 ? grab : c < 1.3 ? mixPose(grab, at(0), smooth((c - .9) / .4)) : c < end ? at((c - 1.3) / 1.55 % 1) : mixPose(at(0), grab, smooth((c - end) / .4));
        return { hip: q.hip, chest: q.chest, look: q.tilt < .3 ? .1 : 0, feet: [[-.27, 0, 0], [.27, 0, 0]], hands: [[-.07, ...q.hand], [.07, ...q.hand]], hand: q.hand, tilt: q.tilt }; };
      if (doing === 'lift') { to = swing(clock); held = arrived && clock > .9 && clock < 11 ? to : null; }
      if (stuck || rattle > .06) { held = null; cup.visible = handheld.visible = vap.visible = false; barMug.visible = true; }
      const usual = { hip: L3(stand.hip, to.hip), chest: L3(stand.chest, to.chest), look: lerp(stand.look, to.look, k), feet: stand.feet.map((f, i) => L3(f, to.feet[i])), hands: stand.hands.map((f, i) => L3(f, to.hands[i])), elbow: to.elbow ?? -1 };
      const upset = flip.update(dt, t, { pos, heading, there: arrived, edge: EDGE[doing] }, usual, c => swing(c, 1.3 + 1.55 * 3), (at, where, face) => { // back on the floor, and back to what he was doing
        if (at) { pos.set(where.x, 0, where.z); heading = face; here = at; path = route(at, DO[doing].via); settle = 0; clock = 0; } else if (here !== DO[doing].via) { path = route(here, DO[doing].via); settle = 0; } });
      const pose = upset ? upset.free ? shake.pose(upset.pose, doing, false, t) : upset.pose : shake.pose(usual, doing, arrived, t); man.pose(pose);
      if (upset) { him.position.copy(upset.at); him.rotation.set(0, upset.face, upset.roll, 'YXZ'); if (upset.pad) { handheld.visible = true; handheld.position.set(0, .58, .46); handheld.rotation.x = -.7; } } else { him.position.copy(pos); him.rotation.set(0, heading, 0, 'YXZ'); }
      him.updateMatrix(); shake.marks(V(0, pose.chest[0] + .5, pose.chest[1]).applyMatrix4(him.matrix), t, { stars: upset?.stars, bang: upset?.bang, over: upset && Math.cos(upset.roll) < 0 });
      flip.swingBell(dt, upset?.held, him);
      if (held && !flip.iron) { him.updateMatrix(); bell.position.set(0, held.hand[0], held.hand[1]).applyMatrix4(him.matrix); bell.rotation.set(-held.tilt, heading, 0); }
      else if (!flip.iron) { const n = 1 - Math.exp(-dt * 14); bell.position.lerp(bellHome, n); bell.rotation.x *= 1 - n; if (rattle > .1 && shake.cling < .5) bell.position.y = bellHome.y + Math.abs(Math.sin(t * 19)) * rattle * .25; }
      if (cup.visible) { cup.position.set(pose.hands[1][0], pose.hands[1][1] - .03, pose.hands[1][2] + .07); him.updateMatrix(); vap.position.copy(cup.position).add(V(0, .24, 0)).applyMatrix4(him.matrix); } else vap.position.set(4.2, 1.5, 6.75);
      screens(t, doing === 'code' && k > .9 && !stuck);
    },
  };
  return api;
}
