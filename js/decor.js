// What changes in the room with the season: tree, rug, curtains, throws, garland and small things.
import * as THREE from 'three';
import { V, rng, lambert, glowing, mesh, box, cyl, leafyTree } from './kit.js';
import { G, noShadow, plant, rug } from './furniture.js';
const PI = Math.PI;
const ball = (p, r, m, x, y, z, sy = 1) => { const b = mesh(new THREE.SphereGeometry(r, 9, 7), m, x, y, z, p); b.scale.y = sy; return b; };
const LOOK = {
  winter: { rug: ['#8f2238', '#efe6d8'], drape: '#8f2238', drape2: '#74192c', throw: ['#a02a35', '#efe6d8', '#2f5f4a'], pillow: '#efe6d8', bulbs: ['#ff6a4a', '#ffd070', '#6fdc7a', '#7fc4ff'] },
  spring: { rug: ['#f0b7c6', '#fdf3ea'], drape: '#f6cdd6', drape2: '#e8b0be', throw: ['#a9d3b0', '#fdf3ea', '#f0b7c6'], pillow: '#f7e08a', bulbs: ['#ffc4d4', '#fff0c0', '#c8f0c8', '#ffd8e8'] },
  summer: { rug: ['#f2c53d', '#fff8e4'], drape: '#fff6df', drape2: '#ead9b0', throw: ['#4fa8b8', '#fff8e4', '#f2c53d'], pillow: '#e8604c', bulbs: ['#ffe0a0', '#ffd48a', '#ffe9b8', '#ffd070'] },
  autumn: { rug: ['#b5541f', '#f0d3a0'], drape: '#b8581f', drape2: '#964316', throw: ['#d07a28', '#5e2f24', '#f0d3a0'], pillow: '#8f2238', bulbs: ['#ff9a48', '#ffc060', '#ff7a3a', '#ffd48a'] },
};
export const bulbColors = s => LOOK[s].bulbs;
const pot = (p, x, z, c, r = .4, h = .55) => cyl(r, r * .75, h, lambert(c), x, h / 2, z, p, 12);

export function decorate(parent, season, festive) {
  const g = G(parent), L = LOOK[season], R = rng(31), white = lambert('#f7f2e8'), wood = lambert('#8a5a3c');
  rug(g, 5.7, 4.6, 3.6, 2.8, L.rug[0], L.rug[1]);
  if (season === 'summer') for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) noShadow(box(.55, .02, .5, lambert('#fff8e4'), 4.6 + i * .55, .065, 3.85 + j * .5, g));
  // Curtains, a rail, and a throw over the back of the sofa
  for (const x of [1.12, 4.58]) for (let i = 0; i < 3; i++) box(.15, 2.75, .12 + (i % 2) * .06, lambert(i % 2 ? L.drape : L.drape2), x + (i - 1) * .14, 3.1, .16, g); cyl(.035, .035, 4, wood, 2.85, 4.5, .18, g, 6).rotation.z = PI / 2;
  const so = G(g, 7.9, 0, 4.7, -PI / 2); L.throw.forEach((c, i) => box(.36, 1.05, .37, lambert(c), .25 + i * .36, .86, .2, so)); box(.5, .45, .16, lambert(L.pillow), .72, .9, .5, so).rotation.set(-.3, -.3, 0);
  // Garland along the top of both walls
  const lane = (n, f) => { for (let i = 0; i < n * 2; i++) { const k = (i % n) / (n - 1), y = 4.52 - Math.sin(k * PI * 3) ** 2 * .3, a = .3 + k * 7.8; f(i < n ? [a, y, .14] : [.14, y, a], i, i < n); } };
  if (season === 'winter') lane(44, (p, i) => { ball(g, .13 + R() * .05, lambert(['#2f5f4a', '#3b7355', '#28523f'][i % 3]), p[0], p[1] + R() * .08, p[2]); if (i % 7 === 3) ball(g, .08, lambert('#c62f3a'), p[0] + (p[2] < .2 ? 0 : .1), p[1] - .1, p[2] + (p[0] < .2 ? 0 : .1)); });
  if (season === 'spring') lane(40, (p, i) => { ball(g, .08 + R() * .05, lambert(i % 3 ? '#8cc48a' : '#6fae74'), ...p); if (i % 3 === 1) ball(g, .11, lambert(['#f6a9c0', '#fff3f0', '#f7d774'][i % 9 / 3 | 0]), p[0] + .04, p[1] - .06, p[2] + .04); });
  if (season === 'autumn') lane(46, (p, i) => { const m = box(.2, .2, .05, lambert(['#d9572a', '#eea02f', '#a93a30', '#c97a2a'][i % 4]), p[0], p[1] + R() * .1, p[2], g); m.rotation.set(R() * .6, i < 46 ? 0 : PI / 2, R() * 3); });
  if (season === 'summer') lane(6, (p, i) => { const c = ['#f2685c', '#fff8e4', '#f2c53d', '#5cb8c4'][i % 4]; const m = mesh(new THREE.SphereGeometry(.27, 12, 9), lambert(c, { emissive: c, emissiveIntensity: .35 }), p[0] + (p[0] < .2 ? .25 : 0), p[1] - .42, p[2] + (p[2] < .2 ? .25 : 0), g); m.scale.y = .85; cyl(.09, .09, .05, wood, m.position.x, m.position.y + .24, m.position.z, g, 8); });

  const bar = G(g, 4.9, 0, 7.24), table = G(g, 5.4, .66, 4.7), corner = [.95, 1.9];
  const wreath = (p, x, y, z, r, cols, bow) => { for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; ball(p, .085, lambert(cols[i % cols.length]), x + Math.cos(a) * r, y + Math.sin(a) * r, z); } if (bow) { for (const s of [-1, 1]) box(.17, .12, .06, lambert(bow), x + s * .1, y - r, z + .08, p).rotation.z = s * .4; box(.08, .09, .08, lambert(bow), x, y - r, z + .09, p); } };

  if (season === 'winter') {
    if (!festive) plant(g, .8, 0, 1.95, 1.35, R, true);
    else { // the Christmas tree and presents, only in December
    const t = G(g, corner[0], 0, corner[1] - .1); cyl(.14, .16, .5, wood, 0, .25, 0, t); box(1.5, .04, 1.4, lambert('#a02a35'), .1, .05, .1, t);
    for (let i = 0; i < 5; i++) cyl(.05, 1.02 - i * .17, .85, lambert(['#2f6a4c', '#28593f'][i % 2]), 0, .75 + i * .5, 0, t, 10);
    const B = ['#ff5a4a', '#ffd070', '#6fb8ff', '#ff9ac0']; for (let i = 0; i < 44; i++) { const k = i / 44, a = i * 2.4, r = 1.0 * (1 - k) + .08; ball(t, i % 2 ? .085 : .065, i % 2 ? glowing(B[(i >> 1) % 4], 1.9) : lambert(['#c62f3a', '#e8c25a'][i % 4 / 2 | 0]), Math.cos(a) * r, .5 + k * 2.4, Math.sin(a) * r); }
    const star = mesh(new THREE.OctahedronGeometry(.17), glowing('#ffe08a', 2.6), 0, 3.28, 0, t); star.scale.y = 1.3;
    }
    if (festive) for (const [x, z, s, c, r] of [[1.85, 2.45, .5, '#c62f3a', '#fff3d8'], [1.3, 2.95, .42, '#2f6a4c', '#e8c25a'], [2.1, 3.0, .32, '#f3ead8', '#c62f3a']]) { box(s, s * .8, s, lambert(c), x, s * .4 + .03, z, g); box(s + .02, s * .82, .09, lambert(r), x, s * .41 + .03, z, g); box(.09, s * .82, s + .02, lambert(r), x, s * .41 + .03, z, g); }
    wreath(bar, 0, .62, .08, .3, ['#2f6a4c', '#3b7d5a', '#2f6a4c', '#c62f3a'], '#c62f3a'); for (let i = 0; i < 15; i++) ball(bar, .09, lambert(i % 2 ? '#2f6a4c' : '#3b7d5a'), -1.25 + i * .178, 1.12 - Math.sin(i / 14 * PI * 2) ** 2 * .1, .08);
    // Hot cocoa, a plate of cookies, and a sled against the front wall edge
    cyl(.26, .26, .04, white, .22, .06, .1, table); for (const a of [0, 2, 4]) cyl(.08, .08, .05, lambert('#c98a4a'), .22 + Math.cos(a) * .12, .1, .1 + Math.sin(a) * .12, table, 7);
    const sl = G(g, 1.2, 0, 7.6, .5); for (const s of [-1, 1]) { box(1.5, .07, .07, lambert('#c62f3a'), 0, .06, s * .28, sl); box(.07, .26, .07, lambert('#c62f3a'), .74, .16, s * .28, sl); for (const q of [-.4, .4]) box(.07, .2, .07, wood, q, .16, s * .28, sl); } for (let i = 0; i < 3; i++) box(1.4, .06, .2, lambert('#c98f5a'), 0, .28, -.24 + i * .24, sl); box(.5, .3, .4, lambert('#efe6d8'), -.2, .46, 0, sl); box(.52, .08, .42, lambert('#a02a35'), -.2, .46, 0, sl);
  }
  if (season === 'spring') {
    pot(g, ...corner, '#7fb7b0', .45, .6); const c = leafyTree(g, V(corner[0], .5, corner[1]), R, { bark: '#7a5446', tones: ['#e88fae', '#f3a7c0', '#f7bfd0', '#ffd3de', '#ffe4ea', '#f7b3c8'], glow: '#f7b3c8', n: 650 }); c.parent.scale.setScalar(.46); c.scale.setScalar(1);
    const flower = (p, x, y, z, col, h = .34) => { cyl(.02, .02, h, lambert('#5fa35a'), x, y + h / 2, z, p, 4); ball(p, .085, lambert(col), x, y + h, z, 1.25); };
    const F = ['#f2685c', '#f7d048', '#f49ab8', '#b48ae0', '#fff3f0']; for (const [x, z, k] of [[1.0, 7.5, 0], [1.75, 7.75, 1], [1.5, 7.0, 2]]) { pot(g, x, z, ['#d9805a', '#f3ead8', '#7fb7b0'][k], .3, .38); for (let i = 0; i < 7; i++) flower(g, x + Math.cos(i * 2.4) * .19, .36, z + Math.sin(i * 2.4) * .19, F[(k + i % 2 * 2) % 5], .3 + R() * .2); }
    cyl(.12, .09, .3, white, .2, .19, .05, table); for (let i = 0; i < 7; i++) flower(table, .2 + Math.cos(i * 2.4) * .12, .3, .05 + Math.sin(i * 2.4) * .12, F[i % 5], .22);
    for (let i = 0; i < 9; i++) { const m = mesh(new THREE.ConeGeometry(.15, .26, 3), lambert(['#f49ab8', '#f7d048', '#8cc48a', '#fff3f0'][i % 4]), -1.2 + i * .3, .95 - Math.sin(i / 8 * PI) * .12, .06, bar); m.rotation.x = PI; m.scale.z = .15; }
    const u = G(g, 2.4, 0, 8.0); cyl(.17, .14, .55, lambert('#5d6f9a'), 0, .28, 0, u, 10); cyl(.02, .13, .9, lambert('#f2c53d'), .02, .8, 0, u, 8).rotation.z = -.12;
  }
  if (season === 'summer') {
    pot(g, ...corner, '#f3ead8', .45, .6); for (let i = 0; i < 15; i++) { const a = i * 2.4, h = 1.2 + (i % 5) * .38, m = mesh(new THREE.SphereGeometry(.34, 8, 5), lambert(['#3f9a55', '#2f7f48', '#58b05e'][i % 3]), corner[0] + Math.cos(a) * .55, h, corner[1] + Math.sin(a) * .55, g); m.scale.set(1.15, .14, .75); m.rotation.set(Math.sin(a) * .5, -a, -Math.cos(a) * .4); cyl(.025, .025, h, lambert('#3f7a48'), corner[0] + Math.cos(a) * .26, h / 2 + .2, corner[1] + Math.sin(a) * .26, g, 4); }
    const f = G(g, 1.35, 0, 7.45, .7); cyl(.38, .42, .08, white, 0, .04, 0, f, 14); cyl(.045, .045, 1.5, white, 0, .8, 0, f, 6); const h = G(f, 0, 1.75, .08); const ring = mesh(new THREE.TorusGeometry(.5, .045, 6, 20), lambert('#5cb8c4'), 0, 0, .06, h); mesh(new THREE.TorusGeometry(.3, .02, 5, 16), white, 0, 0, .12, h); ball(h, .11, lambert('#5cb8c4'), 0, 0, .1); for (let i = 0; i < 3; i++) { const b = box(.2, .38, .03, lambert('#bfe3e6'), Math.sin(i * 2.1) * .24, Math.cos(i * 2.1) * .24, .02, h); b.rotation.set(.3, 0, -i * 2.1); } box(.24, .26, .3, white, 0, 0, -.16, h);
    // Lemonade, watermelon, sunflowers
    cyl(.13, .11, .36, lambert('#ffe27a'), .22, .22, .12, table); cyl(.135, .135, .04, white, .22, .41, .12, table); for (const [x, z] of [[-.05, .32], [.42, -.12]]) cyl(.06, .05, .15, lambert('#ffe9a0'), x, .12, z, table, 8);
    const slice = (x, z, r) => { const q = G(table, x, .06, z, r); mesh(new THREE.CylinderGeometry(.21, .21, .07, 12, 1, false, 0, PI), lambert('#3f9a55'), 0, .02, 0, q).rotation.x = PI / 2; mesh(new THREE.CylinderGeometry(.17, .17, .09, 12, 1, false, 0, PI), lambert('#f0524c'), 0, .02, 0, q).rotation.x = PI / 2; }; slice(.05, -.3, .3);
    const v = G(g, 2.35, 0, 7.95); cyl(.22, .16, .55, lambert('#5cb8c4'), 0, .28, 0, v, 10); for (let i = 0; i < 6; i++) { const a = i * 1.05, x = Math.cos(a) * .26, z = Math.sin(a) * .26, y = 1.15 + (i % 3) * .22; cyl(.025, .025, y - .4, lambert('#4f9a50'), x * .6, y / 2 + .2, z * .6, v, 4); const d = cyl(.2, .2, .05, lambert('#ffc62e'), x, y, z, v, 9); d.rotation.set(.9, 0, -.5); const e = cyl(.09, .09, .08, lambert('#6b3f22'), x + .015, y + .015, z + .02, v, 8); e.rotation.copy(d.rotation); }
    for (let i = 0; i < 4; i++) { ball(bar, .09, lambert(i % 2 ? '#ffd83a' : '#ff9a3a'), -.1 + (i % 2) * .16, 1.33 + (i > 1 ? .1 : 0), -.3 + (i % 3) * .08); }
  }
  if (season === 'autumn') {
    pot(g, ...corner, '#6b4a3a', .45, .6); const c = leafyTree(g, V(corner[0], .5, corner[1]), R, { bark: '#5a3a2e', tones: ['#a8322a', '#c94a28', '#e0692a', '#ee8f30', '#f4b040', '#d8562a'], glow: '#c94a28', n: 650 }); c.parent.scale.setScalar(.46);
    const pumpkin = (p, x, y, z, r, c = '#e2762a') => { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; ball(p, r * .62, lambert(i % 2 ? c : new THREE.Color(c).multiplyScalar(.86)), x + Math.cos(a) * r * .5, y + r * .55, z + Math.sin(a) * r * .5, .95); } cyl(r * .1, r * .14, r * .4, lambert('#5f7a3a'), x, y + r * 1.2, z, p, 5).rotation.z = .2; };
    pumpkin(g, 1.1, 0, 7.6, .52); pumpkin(g, 1.95, 0, 7.85, .36, '#f0a03a'); pumpkin(g, 1.75, 0, 7.05, .28, '#f1e3c4');
    const crate = G(g, 2.6, 0, 8.05); for (let i = 0; i < 3; i++) box(.75, .13, .5, wood, 0, .09 + i * .16, 0, crate); for (let i = 0; i < 9; i++) ball(crate, .1, lambert(['#c62f3a', '#d8472f', '#b9c04a'][i % 3]), -.24 + (i % 3) * .24, .54, -.14 + (i / 3 | 0) * .14);
    cyl(.25, .2, .08, lambert('#d9a766'), .2, .07, .08, table, 12); cyl(.21, .21, .03, lambert('#a9582a'), .2, .12, .08, table, 12); cyl(.06, .06, .2, white, -.02, .13, .36, table, 8); ball(table, .035, glowing('#ffc860', 2), -.02, .28, .36, 1.6);
    wreath(bar, 0, .62, .08, .3, ['#d9572a', '#eea02f', '#a93a30', '#c97a2a'], '#8f2238'); pumpkin(bar, -1.15, 1.25, -.25, .16);
    for (let i = 0; i < 16; i++) { const m = noShadow(box(.15, .02, .12, lambert(['#d9572a', '#eea02f', '#a93a30'][i % 3]), corner[0] + (R() - .35) * 2.2, .07, corner[1] + (R() - .3) * 2, g)); m.rotation.y = R() * 3; }
  }
  return g;
}
