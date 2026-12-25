// Shaking the room: how hard, what flies around, and how he copes.
import * as THREE from 'three';
import { ROOF } from './flip.js';
import { V, rng, lerp, clamp, smooth, glowing, lambert, box, mesh } from './kit.js';
const PI = Math.PI;

const FLURRY = { winter: ['#ffffff', '#dfe9fa', '#ffffff'], spring: ['#f7a9c4', '#ffd0de', '#fff3f0'], summer: ['#ffe178', '#fff2a8', '#ffd048'], autumn: ['#d9572a', '#eea02f', '#a93a30'] };
// Loose things hide where they belong, jump out in a hard shake, and hop back afterwards
const LOOSE = [
  ...['#c62f3a', '#3d7fd0', '#e8c25a', '#2f6b62', '#efe6d8', '#8a5cc0'].map((c, i) => [c, [.12, .42, .3], 5.1 + i % 3 * .4, .8 + (i >> 1) * .7, .3]), // books
  ...['#d8362f', '#4f9d5c', '#e8a92e'].map((c, i) => [c, [.1, .3, .24], .25, 3.35, 4.3 + i * .5]), // games off the shelf
  ...[0, 1, 2, 3].map(i => ['#fdfaf0', [.34, .02, .26], 2.1 + i * .45, 1.33, .75]), // paper off the desk
  ['#33323f', [.13, .06, .2], 3.53, 1.36, 1.0], // mouse
  ['#e6b65c', [.45, .4, .16], 7.6, 1.0, 5.5], ['#efe6d8', [.4, .36, .16], 7.6, 1.0, 4.0], // cushions
  ['#c9573a', [.16, .2, .16], 5.2, .75, 4.9], ['#f4efe6', [.16, .2, .16], 5.6, 1.35, 6.8], // mugs
];

// Something to grab, by what he was doing: height and reach of the edge, from where he stands
export const EDGE = { code: [.95, .42], coffee: [.92, .3], play: [.95, .46], rest: [.98, .3], lift: [.44, .52] };

export function shaker(g, season) {
  const R = rng(88), o = new THREE.Object3D(), N = 260;
  let force = 0, level = 0, cling = 0, hanging = false, peak = 0, dizzy = 0, alarm = 0, look = season, up = false, pour = 0;

  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), N); bits.frustumCulled = false; bits.visible = false; g.add(bits);
  const air = Array.from({ length: N }, () => ({ p: V(), v: V(), life: 0, s: .07 + R() * .09, spin: R() * 6 }));
  const paint = () => { const C = FLURRY[look]; for (let i = 0; i < N; i++) bits.setColorAt(i, new THREE.Color(C[i % 3])); bits.instanceColor.needsUpdate = true; }; paint();

  const things = LOOSE.map(([c, size, x, y, z]) => { const m = box(...size, lambert(c), x, y, z, g); m.visible = false; return { m, home: V(x, y, z), v: V(), turn: V(), out: 0, half: size[1] / 2 }; });
  const stars = new THREE.Group(), bang = new THREE.Group(); g.add(stars, bang); stars.visible = bang.visible = false;
  for (let i = 0; i < 4; i++) mesh(new THREE.OctahedronGeometry(.21), glowing('#ffc400', 1.5), Math.cos(i * PI / 2) * .66, 0, Math.sin(i * PI / 2) * .66, stars);
  for (const x of [-.17, .17]) { box(.15, .42, .15, glowing('#ff3a18', 1.7), x, .42, 0, bang); box(.15, .15, .15, glowing('#ff3a18', 1.7), x, 0, 0, bang); }
  const glows = [bits];

  function move(dt, t) {
    // Snow globe bits, thrown up from everywhere while it shakes
    let alive = 0;
    air.forEach((a, i) => {
      if (a.life <= 0 && level > .12 && R() < level * dt * 5) { a.life = 2.5 + R() * 2; a.p.set(.4 + R() * 7.6, .1 + R() * 3, .4 + R() * 7.6); a.v.set(0, 2 + R() * 3, 0); }
      if (a.life <= 0 && pour > 0 && R() < dt * 1.6) { a.life = 3; a.p.set(.4 + R() * 7.6, .1 + R() * .8, .4 + R() * 7.6); a.v.set(0, 0, 0); }
      if (up && a.life > 0) a.life = Math.max(a.life, 2.4 + a.spin * .25); // it lies on the ceiling until the phone turns back
      if (a.life > 0) { a.life -= dt; const w = level * 26 * dt; a.v.x += (R() - .5) * w + Math.sin(t * 3 + a.spin) * dt; a.v.y += (R() - (up ? .65 : .35)) * w + (up ? 3.4 : -3.2) * dt; a.v.z += (R() - .5) * w; a.v.multiplyScalar(Math.exp(-dt * 1.7)); a.p.addScaledVector(a.v, dt);
        a.p.x = clamp(a.p.x, .2, 8.2); a.p.z = clamp(a.p.z, .2, 8.2); if (up && a.p.y > ROOF - .06) { a.p.y = ROOF - .06; a.v.set(0, 0, 0); } if (a.p.y > 4.8) { a.p.y = 4.8; a.v.y *= -.5; } if (a.p.y < .06) { a.p.y = .06; a.v.set(0, 0, 0); } }
      const s = a.life > 0 ? a.s * Math.min(1, a.life * 2) : 0; if (s) alive++; o.position.copy(a.p); o.scale.set(s, look === 'spring' || look === 'autumn' ? s * .4 : s, s * 1.2); o.rotation.set(a.spin + a.p.x, a.spin + a.p.y * 2, 0); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
    });
    bits.visible = alive > 0; bits.instanceMatrix.needsUpdate = true;
    things.forEach((b, i) => {
      if (!b.out && (level > .4 && R() < level * dt * 3 || up && R() < dt * 2.4)) { b.out = 1; b.rest = 0; b.v.set((R() - .5) * 3 + (b.home.x < 1 ? 2.5 : 0), 2.5 + R() * 3, (R() - .5) * 2 + (b.home.z < 1 ? 3 : 0)); b.turn.set(R() * 9 - 4.5, R() * 9 - 4.5, R() * 9 - 4.5); }
      const m = b.m; m.visible = b.out > 0; if (!b.out) return;
      if (b.out === 1) { // loose
        b.v.y += (up ? 11 : -13) * dt; if (level > .2) { b.v.x += (R() - .5) * level * 60 * dt; b.v.z += (R() - .5) * level * 60 * dt; }
        m.position.addScaledVector(b.v, dt); m.rotation.x += b.turn.x * dt; m.rotation.y += b.turn.y * dt; m.rotation.z += b.turn.z * dt;
        for (const q of ['x', 'z']) if (m.position[q] < .4 || m.position[q] > 8) { m.position[q] = clamp(m.position[q], .4, 8); b.v[q] *= -.6; }
        if (m.position.y < b.half + .06) { m.position.y = b.half + .06; b.v.y = level > .25 ? 2 + R() * 3.5 * level : Math.abs(b.v.y) * .35; b.v.x *= .6; b.v.z *= .6; b.turn.multiplyScalar(.5); }
        const lid = ROOF - b.half - .03; if (m.position.y > lid) { m.position.y = lid; b.v.y = -Math.abs(b.v.y) * (up ? .35 : .1); b.v.x *= .6; b.v.z *= .6; b.turn.multiplyScalar(.5); if (up && Math.abs(b.v.y) < .5) { b.v.set(0, 0, 0); b.turn.set(0, 0, 0); m.rotation.x = m.rotation.z = 0; } }
        b.rest = level < .08 && !up ? b.rest + dt : 0; if (b.rest > 1.6 + i * .13) { b.out = 2; b.from = m.position.clone(); b.spin = m.rotation.clone(); b.go = 0; }
      } else { // hopping home
        b.go = Math.min(1, b.go + dt * 1.9); const k = smooth(b.go); m.position.lerpVectors(b.from, b.home, k); m.position.y += Math.sin(k * PI) * 1.3; m.rotation.set(b.spin.x * (1 - k), b.spin.y * (1 - k), b.spin.z * (1 - k));
        if (level > .4 || up) { b.out = 1; b.rest = 0; } else if (b.go === 1) { b.out = 0; m.position.copy(b.home); m.rotation.set(0, 0, 0); }
      }
    });
  }

  const mix = (a, b, n) => { const f = (x, y) => Array.isArray(x) ? x.map((v, i) => f(v, y[i])) : lerp(x, y, n); return { hip: f(a.hip, b.hip), chest: f(a.chest, b.chest), feet: f(a.feet, b.feet), hands: f(a.hands, b.hands), look: lerp(a.look, b.look, n), elbow: a.elbow ?? -1 }; };

  return {
    glows, get level() { return level; }, get busy() { return up || level > 0 || dizzy > 0 || things.some(b => b.out) || bits.visible; },
    get stuck() { return cling > .05 || dizzy > 0; }, get cling() { return cling; }, get dizzy() { return dizzy; },
    season(s) { look = s; paint(); },
    hit(n) { force = clamp(Math.max(force, n)); },
    flip(on) { if (on && !up) pour = 2.2; if (on !== up) { force = 0; hanging = false; } up = on; },
    update(dt, t) {
      pour = up ? Math.max(0, pour - dt) : 0;
      force = Math.max(0, force - dt * 1.1); level = lerp(level, force, 1 - Math.exp(-dt * (force > level ? 14 : 5))); if (level < .01 && !force) level = 0;
      if (level > .1 && !peak) alarm = .8; peak = level > .1 ? Math.max(peak, level) : level > .03 ? peak : peak;
      if (level > .36) hanging = true; else if (level < .14 && hanging) { hanging = false; dizzy = 3.4; }
      if (hanging) dizzy = 0; if (level < .03 && !hanging) peak = 0; alarm = Math.max(0, alarm - dt); if (!hanging && cling < .3) dizzy = Math.max(0, dizzy - dt);
      cling = hanging ? Math.min(1, cling + dt * 6) : Math.max(0, cling - dt * 3); if (this.busy || bits.visible) move(dt, t);
    },
    // Takes the pose he'd have, and bends it to suit
    pose(p, doing, there, t) {
      if (level > .06 && cling < 1) { // arms out, trying to stay up
        const n = clamp(level * 3), a = Math.sin(t * 17), b = Math.cos(t * 13), arms = [[-.62, p.chest[0] + .1 + a * .28, .08], [.62, p.chest[0] + .1 - a * .28, .08]];
        p = mix(p, { hip: [p.hip[0] - .06, p.hip[1] + b * .08], chest: [p.chest[0] - .05, p.chest[1] + a * .13], feet: p.feet.map((f, i) => [f[0] * 1.5, f[1] + Math.max(0, i ? a : -a) * .16, f[2] + (i ? b : -b) * .1]), hands: arms, look: -.1 }, n);
      }
      if (cling > 0) { // holding on for dear life, legs flying
        const e = EDGE[doing], w = i => Math.sin(t * 23 + i * 2.2), u = Math.sin(t * 9) * .14, q = there ? { // off the ground, like a flag
          hip: [e[0] + .5 + u, e[1] - .98], chest: [e[0] + .28 + u * .4, e[1] - .47], feet: [[-.2, e[0] + .62 + u * 1.6 + w(0) * .24, e[1] - 1.72], [.2, e[0] + .62 + u * 1.6 + w(1.4) * .24, e[1] - 1.72]], hands: [[-.17, e[0], e[1]], [.17, e[0], e[1]]], look: -.55 }
          : { hip: [.24, -.35], chest: [.28 + Math.abs(w(0)) * .06, .15], feet: [[-.34, .06 + Math.max(0, w(0)) * .3, -1.1], [.34, .06 + Math.max(0, w(1.5)) * .3, -1.1]], hands: [[-.42, .08, .6], [.42, .08, .6]], look: -.7 }; // nothing to grab: flat on the floor
        p = mix(p, q, smooth(cling));
      }
      if (dizzy > 0 && cling < .5) { // woozy, then a quick shake of the head
        const n = Math.min(1, dizzy, (1 - cling * 2)), off = dizzy < .7, a = off ? Math.sin(t * 34) * .1 : Math.sin(t * 2.6) * .13, b = off ? 0 : Math.cos(t * 2.6) * .1;
        p = mix(p, { hip: [p.hip[0] - .05, p.hip[1]], chest: [p.chest[0] - .06, p.chest[1] + a], feet: p.feet, hands: [[-.3, p.hip[0] + .05, .12 + b], off ? [.3, p.hip[0] + .05, .12] : [.17, p.chest[0] + .32, .2]], look: .3 + b * 2 }, off ? 1 : n);
      }
      return p;
    },
    // Stars and "!!" above his head, given in the room's own space
    marks(at, t, also = {}) {
      const n = also.over ? -1 : 1; stars.visible = also.stars || dizzy > .7 && cling < .5; stars.position.copy(at).y += .5 * n; stars.rotation.y = t * 4; stars.children.forEach((s, i) => { s.rotation.y = -t * 7; s.position.y = Math.sin(t * 5 + i * 1.6) * .08; });
      bang.visible = also.bang || alarm > 0 && dizzy <= 0; bang.position.copy(at).y += (.55 + Math.abs(Math.sin(t * 12)) * .12) * n; bang.rotation.set(0, PI / 4, also.over ? PI : 0);
    },
  };
}
