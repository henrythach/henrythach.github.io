// Sets the light from the visitor's clock and the season from the date in Portsmouth, then runs the room.
import { canTilt, startTilt, stopTilt } from './tilt.js';

const $ = s => document.querySelector(s), canvas = $('#view'), act = $('#act'), tip = $('#tip'), calm = matchMedia('(prefers-reduced-motion: reduce)');

export function seasonNow(date = new Date()) {
  const month = Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'America/New_York' }).format(date));
  return ['winter', 'spring', 'summer', 'autumn'][Math.floor(month % 12 / 3)];
}
// Roughly sunrise and sunset in New England for each season, on the visitor's own clock.
const DAYLIGHT = { winter: [7, 16.5], spring: [6, 19.5], summer: [5.5, 20.25], autumn: [6.5, 18] };
export function timeNow(date = new Date()) {
  const h = date.getHours() + date.getMinutes() / 60, [up, down] = DAYLIGHT[seasonNow(date)];
  return h >= up && h < down ? 'day' : 'night';
}

// Portsmouth's month decides if the Christmas tree is up
const december = (date = new Date()) => new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'America/New_York' }).format(date) === '12';
const still = () => { $('#still').src = `stills/${seasonNow()}-${time}-${innerWidth / innerHeight < .85 ? 'tall' : 'wide'}.png`; };

let stage, room, time, chosen = ['day', 'night'].includes(location.hash.slice(1)) ? location.hash.slice(1) : null, fade = 0, turning = false, last = 0, settled = false;
function setTime(t, now) {
  time = t; document.querySelectorAll('[data-time]').forEach(b => b.setAttribute('aria-pressed', b.dataset.time === t));
  document.documentElement.dataset.light = t; if (room) room.light(t === 'night' ? 1 : 0, now || calm.matches); else if (!$('#still').hidden) still(); settled = false;
}
const choose = t => { chosen = t; history.replaceState(null, '', '#' + t); setTime(t); };
document.querySelectorAll('[data-time]').forEach(b => b.addEventListener('click', () => choose(b.dataset.time)));
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (['day', 'night'].includes(h)) { chosen = h; setTime(h); } });
setInterval(() => { if (!chosen && timeNow() !== time) setTime(timeNow()); }, 60000);

function use(what) { if (what === 'time') choose(time === 'day' ? 'night' : 'day'); else if (what === 'season' && !calm.matches) turning = true; else room.do(what); settled = false; }
const point = e => { const o = room && stage.pick(e.clientX, e.clientY, room.targets); canvas.classList.toggle('on', !!o); tip.hidden = !o || e.pointerType === 'touch'; if (o) { tip.textContent = o.userData.label; tip.style.left = Math.min(innerWidth - 90, Math.max(90, e.clientX)) + 'px'; tip.style.top = Math.max(60, e.clientY) + 'px'; } return o; };
canvas.addEventListener('pointermove', point); addEventListener('pointermove', e => { if (room && e.pointerType === 'mouse' && !calm.matches) stage.aim.set((e.clientX / innerWidth * 2 - 1) * .6, (1 - e.clientY / innerHeight * 2) * .5); }); canvas.addEventListener('pointerleave', () => { tip.hidden = true; });
// Grab the room and drag it back and forth to shake it, no sensors needed
const shakeIt = force => { if (room && !calm.matches) { room.shake(force); settled = false; } };
let grab = null, dragged = false;
// Upside down: gravity flips in the room, and the words turn over so they can still be read.
// The page may have swung to landscape on the way round, so it's turned back to match the phone.
let over = false, turned = 0;
function hold(spin) { turned = spin; const wide = Math.abs(spin) === 90, B = document.body.style; stage.spin = spin; stage.sideways = wide; document.documentElement.classList.toggle('held', !!spin); document.documentElement.classList.toggle('sideways', wide);
  B.width = spin ? (wide ? innerHeight : innerWidth) + 'px' : ''; B.height = spin ? (wide ? innerWidth : innerHeight) + 'px' : ''; B.transform = spin ? `translate(-50%, -50%) rotate(${spin}deg)` : ''; stage.resize(); settled = false; }
const facing = () => { const a = ((screen.orientation?.angle ?? window.orientation ?? 0) + 360) % 360; return a > 180 ? 360 - a : -a; };
function flip(on, spin = on ? facing() : 0) { if (!room || calm.matches) return; over = on; document.documentElement.classList.toggle('flipped', on); hold(spin); room.flip(on); }

canvas.addEventListener('pointerdown', e => { grab = { x: e.clientX, y: e.clientY, far: 0, sx: 0, sy: 0, run: 0, turns: [] }; dragged = false; });
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => { grab = null; });
addEventListener('pointermove', e => {
  if (!grab) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.x = e.clientX; grab.y = e.clientY; grab.far += Math.hypot(dx, dy); if (grab.far > 14) dragged = true;
  if (dx * grab.sx + dy * grab.sy < 0) { if (grab.run > 24) { const now = e.timeStamp; grab.turns = grab.turns.filter(t => now - t < 900); grab.turns.push(now); const n = grab.turns.length; if (n > 1) shakeIt(Math.min(1, .1 + n * .15)); } grab.run = 0; }
  if (dx || dy) { grab.sx = dx; grab.sy = dy; } grab.run += Math.hypot(dx, dy);
});
canvas.addEventListener('click', e => { if (dragged) return; const o = point(e); if (o) use(o.userData.what); });
act.addEventListener('click', () => { room.next(); settled = false; });

// Phones get a corner button for tilt. Nothing moves or asks for permission until it's tapped.
function setUpTilt() {
  const button = $('#tilt'), label = button.querySelector('span'); if (!canTilt() || calm.matches) return;
  button.hidden = false; let on = false;
  button.addEventListener('click', async () => {
    if (on) { on = false; stopTilt(); stage.aim.set(0, 0); if (over) flip(false); }
    else { try { on = await startTilt((x, y) => stage.aim.set(x, y), shakeIt, flip); } catch (err) { console.warn(err); } if (!on) { label.textContent = 'Motion is blocked'; setTimeout(() => { label.textContent = 'Tilt to look around'; }, 3000); return; } }
    button.setAttribute('aria-pressed', on); label.textContent = on ? 'Now give it a shake' : 'Tilt to look around'; if (on) ['Or flip it upside down', 'Tilt is on'].forEach((text, i) => setTimeout(() => { if (on) label.textContent = text; }, 6000 * (i + 1)));
  });
}

function tick(now) {
  requestAnimationFrame(tick);
  if (window.HOLD || now - last < 31) return;
  const dt = Math.min((now - last) / 1000, .06); last = now; const was = fade; 
  if (turning) { fade = Math.max(0, fade - dt * 3.5); if (!fade) { turning = false; room.do('season'); } } else fade = Math.min(1, fade + dt * 1.6); // the season changes behind a quick fade
  stage.post.uniforms.fade.value = fade * 1.02;
  if (calm.matches && !room.busy) { if (was !== fade || !settled) { room.update(0, stage.time); stage.render(); } settled = fade === 1; return; }
  settled = false; stage.step(dt);
}

setTime(chosen ?? timeNow());
try {
  const [{ Stage }, { cornerRoom }] = await Promise.all([import('./engine.js'), import('./room.js')]);
  stage = new Stage(canvas); room = cornerRoom(stage, seasonNow(), december()); setTime(time, true); room.finish(); stage.use(room);
  act.textContent = 'Do something else'; act.hidden = false;
  setUpTilt();
  addEventListener('resize', () => { if (over && turned !== 180) hold(facing()); else hold(turned); });
  window.demo = { stage, room, flip }; requestAnimationFrame(tick);
} catch (err) { console.error(err); stage = room = null; canvas.hidden = act.hidden = true; $('#still').hidden = false; still(); } // no 3D: show a picture
