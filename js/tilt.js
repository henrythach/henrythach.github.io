// Turns the phone's angle into a small turn of the view, and notices when it's upside down. Off until the visitor taps the button.
const clamp = v => Math.max(-1, Math.min(1, v)), rad = Math.PI / 180;

export const canTilt = () => 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches;
let listener = null, jolt = null, over = false, busy = 0; // busy: until when the phone is mid-turn, so shaking doesn't count
export function stopTilt() { removeEventListener('deviceorientation', listener); removeEventListener('devicemotion', jolt); listener = jolt = null; over = false; }

// Calls onTurn(x, y), each -1 to 1, onShake(force), 0 to 1, and onFlip(upsideDown). Resolves to true once the phone sends its first reading.
// Must be called from a tap: that is when an iPhone will ask the visitor for permission.
export async function startTilt(onTurn, onShake, onFlip) {
  // Both are asked for in the same tap, and an iPhone shows one question for the pair
  const ask = E => E?.requestPermission ? E.requestPermission() : 'granted', motion = Promise.resolve(ask(window.DeviceMotionEvent)).catch(() => 'denied');
  if (await ask(DeviceOrientationEvent) !== 'granted') return false;
  motion.then(yes => { if (yes === 'granted' && listener) startShake(onShake); });
  return new Promise(done => {
    let rest = null, before = 0, since = 0, slow = null;
    setTimeout(() => { if (!rest) stopTilt(); done(rest !== null); }, 1500);
    listener = e => {
      if (e.beta === null || e.gamma === null) return;
      // Which way is down, seen from the screen. This stays steady even when the phone is upright.
      const b = e.beta * rad, g = e.gamma * rad, now = e.timeStamp;
      const u = Math.cos(b) * Math.sin(g), v = -Math.sin(b), w = -Math.cos(b) * Math.cos(g);
      // A big, steady turn is somebody flipping the phone, not shaking it
      const lag = 1 - Math.exp(-Math.min(100, now - before) / 350); slow ??= [u, v, w]; slow = [u, v, w].map((q, i) => slow[i] + (q - slow[i]) * lag); if (Math.hypot(u - slow[0], v - slow[1], w - slow[2]) > .75) busy = now + 350;
      // Upside down: the top edge points well below level, and stays there a moment
      if (over ? v < .15 : v > .55) { since ||= now; if (now - since > 180) { over = !over; since = 0; rest = null; busy = now + 700; onFlip(over); } } else since = 0;
      const s = over ? 0 : (screen.orientation?.angle ?? window.orientation ?? 0) * rad; // when flipped, the page is held the way the phone is
      const x = u * Math.cos(s) - v * Math.sin(s), y = u * Math.sin(s) + v * Math.cos(s);
      const side = Math.asin(clamp(x)), lean = Math.atan2(-y, -w);
      if (!rest || rest.s !== s) rest = { side, lean, s };
      // However it's being held becomes level again after a few seconds
      const k = 1 - Math.exp(-Math.min(100, now - before) / 7000), off = Math.atan2(Math.sin(lean - rest.lean), Math.cos(lean - rest.lean)); before = now; rest.side += (side - rest.side) * k; rest.lean += off * k;
      const step = q => Math.round(clamp(q) * 60) / 60; onTurn(step(-(side - rest.side) / (15 * rad)), step(off / (18 * rad))); done(true);
    };
    addEventListener('deviceorientation', listener);
  });
}

// A knock on the table is short. Only shaking that lasts builds up.
function startShake(onShake) {
  let energy = 0, before = 0, slow = null;
  jolt = e => {
    let a = e.acceleration; if (a?.x == null) { // some phones only report gravity and movement together
      const g = e.accelerationIncludingGravity; if (g?.x == null) return; slow ??= { x: g.x, y: g.y, z: g.z }; for (const q of ['x', 'y', 'z']) slow[q] += (g[q] - slow[q]) * .08; a = { x: g.x - slow.x, y: g.y - slow.y, z: g.z - slow.z }; }
    const now = e.timeStamp, dt = Math.min(100, now - before); before = now; energy += (Math.hypot(a.x, a.y, a.z) - energy) * (1 - Math.exp(-dt / 140));
    if (now < busy) energy = 0;
    if (energy > 5.5) onShake(Math.min(1, (energy - 5.5) / 11));
  };
  addEventListener('devicemotion', jolt);
}
