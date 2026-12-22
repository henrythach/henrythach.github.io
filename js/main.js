// Picks the season, runs the clock, and passes clicks to the scene.
const SEASONS = {
  winter: { load: () => import('./first-snow.js').then(m => m.firstSnow), act: 'Send him for a walk' },
  spring: { load: () => import('./prescott-park.js').then(m => m.prescottPark), act: 'Make it bloom' },
  summer: { load: () => import('./market-square.js').then(m => m.marketSquare), act: 'Bring on the rain' },
  autumn: { load: () => import('./last-leaves.js').then(m => m.lastLeaves), act: 'Kick up a gust' },
};
// The season in Portsmouth right now, wherever the visitor is. Winter is December to February, and so on.
export function seasonNow(date = new Date()) {
  const month = Number(new Intl.DateTimeFormat('en-US', { month: 'numeric', timeZone: 'America/New_York' }).format(date));
  return ['winter', 'spring', 'summer', 'autumn'][Math.floor(month % 12 / 3)];
}

const $ = s => document.querySelector(s), canvas = $('#view'), act = $('#act'), calm = matchMedia('(prefers-reduced-motion: reduce)');
const fromLink = () => { const h = location.hash.slice(1); return SEASONS[h] ? h : seasonNow(); };
const worlds = {}; let stage, current, world, next = null, fade = 0, last = 0, pen = null, settled = false;

function label(name) {
  document.querySelectorAll('[data-season]').forEach(b => b.setAttribute('aria-pressed', b.dataset.season === name));
  act.textContent = SEASONS[name].act;
}
function picture(name) { canvas.hidden = act.hidden = true; $('#still').hidden = false; $('#still').src = `stills/${name}.png`; }

async function build(name) {
  const make = await SEASONS[name].load(), key = name + stage.portrait;
  return worlds[key] ??= make(stage);
}
function show(name, w) {
  world = w; current = name; settled = false;
  if (calm.matches) world.finish();
  stage.use(world);
}
let wanted;
async function go(name) {
  if (name === wanted) return;
  wanted = name; label(name);
  if (!stage) return picture(name);
  try { const w = await build(name); if (wanted === name) next = { name, w }; } catch (err) { console.error(err); }
}

function tick(now) {
  requestAnimationFrame(tick);
  if (window.HOLD || now - last < 31) return; // about 30 frames a second suits pixel art and saves battery
  const dt = Math.min((now - last) / 1000, .06); last = now;
  // Seasons swap with a dithered dissolve.
  const was = fade; fade = Math.min(1, Math.max(0, fade + dt * (next ? -3.5 : 1.6)));
  if (next && fade === 0) { show(next.name, next.w); next = null; }
  stage.post.uniforms.fade.value = fade * 1.02;
  if (calm.matches && !world.busy) { if (was !== fade || !settled) { world.update(0, stage.time); stage.render(); } settled = fade === 1; return; }
  settled = false; stage.step(dt);
}

const spots = [[.55, .75], [.8, .8], [.45, .9], [.7, .6]]; let spot = 0;
act.addEventListener('click', () => {
  if (world.poke) return world.poke();
  const s = current === 'winter' ? spots[spot++ % 4] : [stage.portrait ? .5 : .28, .52];
  world.click(stage.ground(s[0] * innerWidth, s[1] * innerHeight));
});
canvas.addEventListener('pointerdown', e => { pen = null; world?.lift?.(); world?.click(stage.ground(e.clientX, e.clientY)); });
canvas.addEventListener('pointermove', e => {
  if (!world?.move) return;
  const p = stage.ground(e.clientX, e.clientY), t = e.timeStamp;
  if (pen && t > pen.t) { const s = 1000 / Math.max(t - pen.t, 8); world.move(p, (p.x - pen.p.x) * s, (p.z - pen.p.z) * s); }
  pen = { p, t };
});
canvas.addEventListener('pointerleave', () => { pen = null; world?.lift?.(); });
document.querySelectorAll('[data-season]').forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.season; go(b.dataset.season); }));
addEventListener('hashchange', () => go(fromLink()));

wanted = fromLink(); label(wanted);
try {
  const { Stage } = await import('./engine.js');
  stage = new Stage(canvas); show(wanted, await build(wanted)); act.hidden = false;
  addEventListener('resize', async () => { const was = stage.portrait; stage.resize(); settled = false; if (stage.portrait !== was) show(current, await build(current)); });
  window.demo = { stage };
  requestAnimationFrame(tick);
} catch (err) { console.error(err); stage = null; picture(wanted); } // no WebGL, or Three.js didn't load
