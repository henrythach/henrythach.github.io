// Turning the phone upside down: gravity points at the ceiling, and he has to live with it.
import * as THREE from 'three';
import { V, lerp, clamp, smooth, glowing, lambert, box, mesh } from './kit.js';
const PI = Math.PI;

export const ROOF = 4.84; // the underside of the ceiling
const S = 1.4, MID = .9 * S, REACH = 1.95; // his scale, the middle of him, and how high his hands go
const SAFE = { A: [3.3, 3.1], C: [3.7, 4.4], D: [5.7, 2.9], F: [3.9, 6.0], S: [6.6, 3.3] }; // clear floor to land on, by the room's own spot names
const UPSTAIRS = [[4.9, 2.8], [3.0, 4.8], [6.4, 3.2]], BELL_UP = [3.8, 5.8], VIEWER = PI / 4;
const ACTS = [['shrug', 1.6], ['wave', 2], ['swing', 6.9, [3.3, 5.3]], ['sit', 9, [6.2, 3.1]], ['wave', 2, [5.4, 3.0]]];
const nearest = (list, p) => list.reduce((a, b) => Math.hypot(b[0] - p.x, b[1] - p.z) < Math.hypot(a[0] - p.x, a[1] - p.z) ? b : a);

export function flipper(g, bell, bellHome) {
  let up = false, since = 0, roof = 0, view = 0, mode = 'home', m = 0, hold = 0, vy = 0, roll = 0, face = 0, thud = 0, act = 0, there = true, phase = 0, walk = 0, bounce = 0;
  const c = V(), start = V(), hand = V(), goal = V(), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), Z = V(0, 0, 1), X = V(1, 0, 0), Y = V(0, 1, 0);

  // A ceiling slides out over the room, so there's something to land on. It only shows from below.
  const top = new THREE.Group(), trim = lambert('#efe6d8'), W = 8.4; top.position.y = ROOF; top.visible = false; g.add(top);
  box(.14, .1, W, trim, W, .05, W / 2, top); box(W, .1, .14, trim, W / 2, .05, W, top);
  mesh(new THREE.PlaneGeometry(W, W).rotateX(PI / 2), lambert('#8f9cc4'), W / 2, .02, W / 2, top);
  const spot = mesh(new THREE.CircleGeometry(.55, 14).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#0b1124', transparent: true, opacity: .4, depthWrite: false, side: THREE.DoubleSide }), 0, ROOF + .01, 0, g); spot.visible = false;
  top.traverse(o => { o.castShadow = o.receiveShadow = false; }); spot.castShadow = spot.receiveShadow = false;

  const enter = next => { mode = next; m = 0; };
  const leap = () => { const p = up ? nearest(UPSTAIRS, c) : nearest(Object.values(SAFE), c); goal.set(p[0], 0, p[1]); vy = 0; enter('air'); };

  // The kettlebell comes too. It's the heaviest thing in the room, so it lands like it.
  const iron = { out: false, v: 0, rest: 0 };
  function swingBell(dt, held, him) {
    if (up && !iron.out && since > .45) { iron.out = true; iron.v = 0; }
    if (!iron.out) return;
    if (held) { bell.position.set(0, held.hand[0], held.hand[1]).applyMatrix4(him.matrix); bell.quaternion.copy(him.quaternion).multiply(turn.setFromAxisAngle(X, -held.tilt)); iron.v = 0; return; }
    const p = bell.position, end = up ? ROOF - bellHome.y : bellHome.y, on = up ? p.y >= end : p.y <= end;
    if (!on || Math.abs(iron.v) > .1) { iron.v += (up ? 11 : -11) * dt; p.y += iron.v * dt; iron.rest = 0; if (up ? p.y >= end : p.y <= end) { if (Math.abs(iron.v) > 2.5) thud = 5; p.y = end; iron.v *= -.22; if (Math.abs(iron.v) < .6) iron.v = 0; } } else { p.y = end; iron.rest += dt; }
    const k = 1 - Math.exp(-dt * 5), home = !up && iron.rest > .9; if (up || home) { p.x = lerp(p.x, up ? BELL_UP[0] : bellHome.x, k); p.z = lerp(p.z, up ? BELL_UP[1] : bellHome.z, k); }
    bell.quaternion.slerp(q.setFromAxisAngle(Z, up ? PI : 0), 1 - Math.exp(-dt * 9)); if (home && iron.rest > 2.2) { iron.out = false; p.copy(bellHome); bell.rotation.set(0, 0, 0); }
  }

  const stand = { hip: [.88, 0], chest: [1.42, 0], feet: [[-.13, 0, 0], [.13, 0, 0]], hands: [[-.36, .85, 0], [.36, .85, 0]], look: .05 };
  const flat = t => ({ hip: [.2, -.3], chest: [.24, .2], feet: [[-.34, .04, -1.05], [.34, .04 + Math.max(0, Math.sin(t * 16)) * .16, -1.05]], hands: [[-.5, .05, .55], [.5, .05, .55]], look: -.5 });
  const flail = t => ({ hip: [.88, 0], chest: [1.42, 0], feet: [[-.3, .2 + Math.sin(t * 19) * .15, Math.sin(t * 19) * .4], [.3, .2 - Math.sin(t * 19) * .15, -Math.sin(t * 19) * .4]], hands: [[-.62, 1.5 + Math.sin(t * 24) * .35, Math.cos(t * 24) * .3], [.62, 1.5 - Math.sin(t * 24) * .35, -Math.cos(t * 24) * .3]], look: -.3 });
  const woozy = t => { const a = Math.sin(t * 2.6) * .08; return { hip: [.16, -.1], chest: [.7, -.12 + a], feet: [[-.24, 0, .68], [.24, 0, .68]], hands: [[-.17, 1.0, .1 + a], [.17, 1.0, .1 + a]], look: .25 + a }; };
  const mix = (a, b, n) => { const f = (x, y) => Array.isArray(x) ? x.map((v, i) => f(v, y[i])) : lerp(x, y, n); return { hip: f(a.hip, b.hip), chest: f(a.chest, b.chest), feet: f(a.feet, b.feet), hands: f(a.hands, b.hands), look: lerp(a.look, b.look, n) }; };

  // What he gets up to on the ceiling
  function living(dt, t, swing) {
    const [what, long, at] = ACTS[act], to = at ? V(at[0], 0, at[1]) : V(c.x, 0, c.z), d = V(to.x - c.x, 0, to.z - c.z), far = d.length(), moving = far > .04; let pose = stand, held = null, want = VIEWER, pad = false;
    if (moving) { const v = Math.min(1.8 * dt, far); c.addScaledVector(d.normalize(), v); phase += v * 3.1; m = 0; if (far > .3) want = Math.atan2(d.x, d.z); }
    face += Math.atan2(Math.sin(want - face), Math.cos(want - face)) * (1 - Math.exp(-dt * 8)); walk = lerp(walk, moving ? 1 : 0, 1 - Math.exp(-dt * 10));
    const s = Math.sin(phase) * walk, k = Math.cos(phase) * walk, n = moving ? 0 : smooth(Math.min(m * 4, (long - m) * 4));
    pose = { ...stand, feet: [[-.13, Math.max(0, k) * .14, s * .3], [.13, Math.max(0, -k) * .14, -s * .3]], hands: [[-.36, .85, -s * .25], [.36, .85, s * .25]] };
    if (what === 'shrug') { const u = smooth(Math.sin(clamp(m / long) * PI) * 1.6); pose = mix(pose, { ...stand, chest: [1.45, -.03], hands: [[-.6, 1.24, .28], [.6, 1.24, .28]], look: -.12 }, u); }
    if (what === 'wave') pose = mix(pose, { ...stand, hands: [[-.36, .85, 0], [.52 + Math.sin(t * 13) * .15, 1.88, .1]], look: -.1 }, n);
    if (what === 'sit') { pose = mix(pose, { hip: [.15, 0], chest: [.68, .02], feet: [[-.1, 0, .42], [.1, 0, .46]], hands: [[-.14, .55, .4], [.14, .55, .4]], look: .3 }, n); pad = n > .5; }
    if (what === 'swing' && !moving) { const w = swing(m); pose = mix(pose, w, Math.min(1, m * 4)); if (m > .3 && m < 6.6) held = w; }
    m += moving ? 0 : dt; if (m > long) { m = 0; act = (act + 1) % ACTS.length; if (!act) act = 1; }
    return { pose, held, pad };
  }

  return {
    glows: [spot], get up() { return up; }, get active() { return mode !== 'home'; }, get mode() { return mode === 'act' ? ACTS[act][0] : mode; }, get view() { return smooth(view); }, get thud() { return thud; },
    get busy() { return up || roof > 0 || mode !== 'home' || iron.out; }, get iron() { return iron.out; },
    set(on) { if (on === up) return; up = on; since = 0; },
    next() { if (mode === 'act') { m = 0; act = act % (ACTS.length - 1) + 1; } },
    // `now` is how the room has him: where he stands, which way he faces and what he could grab.
    // Calls home(spot) once he's back on his feet on the floor.
    update(dt, t, now, pose, swing, home) {
      since += dt; thud = Math.max(0, thud - dt * 14); roof = clamp(roof + (up || mode !== 'home' && c.y > 2.6 ? dt * 3 : -dt * 1.6)); top.visible = roof > 0; view = clamp(view + (up && ['air', 'heap', 'dizzy', 'act'].includes(mode) ? dt * 1.5 : -dt * 1.8)); const k = smooth(roof); top.scale.set(Math.max(.001, k), 1, Math.max(.001, k));
      let out = null; m += mode === 'act' || mode === 'home' ? 0 : dt;
      if (mode === 'home' && up) { face = now.heading; roll = 0; hold = 0; act = 0; there = now.there; c.set(now.pos.x, MID, now.pos.z); start.copy(c); hand.set(Math.sin(face) * now.edge[1] * S + c.x, now.edge[0] * S, Math.cos(face) * now.edge[1] * S + c.z); enter(there ? 'dangle' : 'oops'); }
      if (mode === 'home') { spot.visible = false; return null; }
      if (mode === 'dangle') { // hanging off the furniture by his hands, then by one hand, then not
        hold = clamp(hold + (up ? dt * 3.6 : -dt * 3)); const n = smooth(hold), slip = m > 1.35, w = i => Math.sin(t * (slip ? 15 : 9) + i * 2.4); roll = n * (PI + Math.sin(t * 5) * (slip ? .2 : .1));
        const L = (.9 - REACH) * S; c.set(hand.x - Math.sin(roll) * L * Math.cos(face), hand.y + Math.cos(roll) * L, hand.z + Math.sin(roll) * L * Math.sin(face)); c.lerpVectors(start, c, n);
        const hang = { hip: [.86, 0], chest: [1.4, 0], feet: [[-.18, .1 + Math.max(0, w(0)) * .25, w(0) * .32], [.18, .1 + Math.max(0, w(1.3)) * .25, w(1.3) * .32]], hands: [slip ? [-.55 + w(0) * .1, 1.55 + w(1) * .28, .15] : [-.17, REACH, 0], [.17, REACH, 0]], look: slip ? -.4 : -.15 };
        out = { pose: mix(pose, hang, n) }; if (!up && hold === 0) { enter('home'); home(null); return null; } if (up && m > 2.1) leap();
      } else if (mode === 'air') {
        vy += (up ? 10 : -10) * dt; c.y += vy * dt; const goalRoll = up ? PI : 0, e = 1 - Math.exp(-dt * 5); roll += clamp(goalRoll - roll, -dt * 6.5, dt * 6.5); c.x = lerp(c.x, goal.x, e); c.z = lerp(c.z, goal.z, e); out = { pose: flail(t) };
        if (up ? c.y >= ROOF - MID : c.y <= MID) { c.y = up ? ROOF - MID : MID; thud = 4; bounce = Math.min(.5, Math.abs(vy) * .09); enter('heap'); }
      } else if (up !== c.y > 2.4) { // gravity just changed its mind: a beat to notice, then off he goes
        if (mode !== 'oops') enter('oops'); out = { pose: mix(stand, flail(t), .8) }; if (m > .4) leap();
      } else if (mode === 'heap') { const e = 1 - Math.exp(-dt * 20); roll = lerp(roll, up ? PI : 0, e); out = { pose: flat(t), lift: bounce * Math.abs(Math.sin(m * 9)) * Math.exp(-m * 5) }; if (m > .85) enter('dizzy');
      } else if (mode === 'dizzy') { out = { pose: mix(flat(t), woozy(t), smooth(m * 4)) }; if (m > 2) { out.pose = mix(woozy(t), stand, smooth((m - 2) * 2.5)); if (m > 2.4) { if (up) { enter('act'); m = 0; } else { const at = nearest(Object.values(SAFE), c), name = Object.keys(SAFE).find(n => SAFE[n] === at); enter('home'); home(name, c, face); return null; } } }
      } else if (mode === 'oops') { out = { pose: flail(t) }; if (m > .4) leap(); } // caught mid-walk
      else out = living(dt, t, swing);
      const lift = (out.lift ?? 0) * (up ? -1 : 1), L = -MID; out.at = V(c.x - Math.sin(roll) * L * Math.cos(face), c.y + Math.cos(roll) * L + lift, c.z + Math.sin(roll) * L * Math.sin(face)); out.face = face; out.roll = roll;
      out.stars = mode === 'dizzy' && m < 2; out.bang = mode === 'oops' || mode === 'dangle' && m < .8 && up; out.free = mode === 'act' || mode === 'dizzy';
      spot.visible = up && mode !== 'dangle' && mode !== 'oops'; spot.position.x = c.x; spot.position.z = c.z; spot.scale.setScalar(clamp(1 - (ROOF - MID - c.y) / 2, .2, 1));
      return out;
    },
    swingBell,
  };
}
