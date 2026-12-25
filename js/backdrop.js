// The sky around the room: a huge sun or moon, seasonal branches, a bank of clouds, and whatever
// is in the air. Painted in 2D at the room's own pixel size. Still parts are painted once and kept.
import * as THREE from 'three';
import { rng, clamp } from './kit.js';

const LOOK = {
  winter: { day: { sky: ['#8fb4d6', '#a9c8e0', '#c6dcec', '#e2edf5', '#f2f6fa'], disc: '#fbf8ea', cloud: ['#ffffff', '#cfdfec'], bark: '#4a3a44', leaf: ['#ffffff'], air: ['#ffffff', '#ffffff', '#ffffff'] },
    night: { sky: ['#0d1430', '#141f46', '#1e2f60', '#2d457d', '#48639c'], disc: '#e9e6d4', cloud: ['#6f8ac2', '#4a639e'], bark: '#0d1026', leaf: ['#7d95c8'], air: ['#a9bce8', '#dfe9fa', '#ffffff'] } },
  spring: { day: { sky: ['#6fbfe6', '#92d2ec', '#b6e2ee', '#d9eee6', '#f7e6e6'], disc: '#fff0dc', cloud: ['#fffafa', '#f3cfd8'], bark: '#4a3a44', leaf: ['#f29ab8', '#ffc9d8'], air: ['#f7a9c4', '#ffd0de', '#ee8fb0'] },
    night: { sky: ['#12163a', '#1d2350', '#2f3468', '#4b467f', '#6f5a90'], disc: '#f1dfe0', cloud: ['#9a83b4', '#6e5f97'], bark: '#0d1026', leaf: ['#b56f9c', '#d592b6'], air: ['#c987ac', '#e6a6c4', '#a86f9c'] } },
  summer: { day: { sky: ['#3f9fdd', '#5fb6e6', '#8accec', '#b9e2ee', '#e4f1e0'], disc: '#fff0a0', cloud: ['#ffffff', '#c8e4ee'], bark: '#4a3a44', leaf: ['#2c6b4a', '#4f9a55'], air: ['#ffffff'] },
    night: { sky: ['#10143c', '#1a2154', '#2b2f6c', '#4a3f80', '#7a5486'], disc: '#f7e4a4', cloud: ['#8f78ac', '#5f5490'], bark: '#0d1026', leaf: ['#1f5a55', '#2f7a68'], air: ['#fff2a8'] } },
  autumn: { day: { sky: ['#6fa6cf', '#98bdd2', '#c8d0c6', '#efd6a8', '#f6c184'], disc: '#ff9d55', cloud: ['#fff3dc', '#f0c08a'], bark: '#5a2c26', leaf: ['#b93a2a', '#e8872c'], air: ['#d9572a', '#eea02f', '#a93a30'] },
    night: { sky: ['#15132f', '#231c44', '#3b2856', '#5e365e', '#8a4a58'], disc: '#f3b060', cloud: ['#a8687a', '#74465f'], bark: '#0d1026', leaf: ['#b04a34', '#d8813a'], air: ['#c2582c', '#e0913a', '#8f3438'] } },
};
const AIR = { winter: 1, spring: .32, summer: .2, autumn: .3 }; // how much is falling, per thousand pixels
const mod = (a, n) => (a % n + n) % n;
const PAD = 14; // spare pixels each side, so layers can slide

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const sheet = (w, h) => { const c = Object.assign(document.createElement('canvas'), { width: Math.max(1, w), height: Math.max(1, h) }); return [c, c.getContext('2d')]; };
const DOTS = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);

// A gradient in flat steps, with a dithered seam between them
function sky(x, W, H, colors) {
  const d = x.getImageData(0, 0, W, H), C = colors.map(hex);
  for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) {
    const p = y / H * (C.length - 1), i = Math.floor(p), on = (p - i - .5) * 3 + .5 > DOTS[(y & 3) * 4 + (q & 3)], c = C[Math.min(C.length - 1, i + (on ? 1 : 0))], o = (y * W + q) * 4;
    d.data[o] = c[0]; d.data[o + 1] = c[1]; d.data[o + 2] = c[2]; d.data[o + 3] = 255;
  }
  x.putImageData(d, 0, 0);
}
function disc(x, cx, cy, r, color) { x.fillStyle = color; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y + r * .8)); x.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2 + 1, 1); } }
function cloud(x, cx, cy, s, [light, shade], R) {
  const puffs = [[-1.5, 0, .55], [-.7, -.35, .8], [.25, -.6, 1], [1.1, -.2, .75], [1.8, .05, .5]].map(([a, b, r]) => [cx + a * s, cy + b * s, Math.max(2, Math.round(r * s * (.85 + R() * .3)))]);
  for (const [a, b, r] of puffs) disc(x, a, b + 1 + s * .14, r, shade);
  for (const [a, b, r] of puffs) disc(x, a - 1, b - s * .08, Math.max(1, r - 1), light);
}
// A leaf or petal, in one of three turns
function leaf(x, a, b, turn, color, s = 1) { x.fillStyle = color; for (const [q, r, w, h] of [[[0, 0, 3, 2], [1, -1, 3, 2]], [[0, 0, 2, 3], [1, 1, 2, 3]], [[0, 0, 4, 1], [1, 1, 2, 1]]][turn]) x.fillRect(a + q * s, b + r * s, w * s, h * s); }

function branch(x, a, b, angle, length, width, season, look, R) {
  for (let k = 0; k < length; k++) {
    angle += (R() - .5) * .22; a += Math.cos(angle); b += Math.sin(angle);
    const w = Math.max(1, Math.floor(width * (1 - k / length) + .6)); x.fillStyle = look.bark; x.fillRect(Math.floor(a), Math.floor(b), w, w);
    if (width > .7 && R() < .085) branch(x, a, b, angle + (R() < .5 ? -1 : 1) * (.5 + R() * .5), length * .45, width * .55, season, look, R);
    const color = look.leaf[R() * look.leaf.length | 0];
    if (season === 'winter') { if (R() < .3) { x.fillStyle = color; x.fillRect(Math.floor(a), Math.floor(b) - 1, 2, 1); } }
    else if (season === 'spring') { if (R() < .3) disc(x, a + (R() - .5) * 9, b + (R() - .5) * 9, 1 + R() * 2 | 0, color); }
    else if (R() < .42) leaf(x, a + (R() - .5) * 11 | 0, b + (R() - .5) * 11 | 0, R() * 3 | 0, color, R() < .35 ? 2 : 1);
  }
}

export class Backdrop {
  constructor(season) {
    [this.canvas, this.ctx] = sheet(4, 4); this.season = season; this.kept = new Map(); this.frame = -1;
    this.texture = this.wrap();
    const R = rng(77); this.air = Array.from({ length: 700 }, () => [R(), R(), R(), R()]);
  }
  wrap() { const t = new THREE.CanvasTexture(this.canvas); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; }
  set(season) { this.season = season; this.kept.clear(); this.frame = -1; }

  // Where the room sits, in pixels, so the sun lands behind it and the clouds under it.
  resize({ w, h, texel, portrait, world }) {
    const [, y] = world.view.target, tall = portrait, mid = h / 2, at = u => mid - (u - y * .866) / texel; // u: height in the room's units
    const key = [w, h, texel].join(); if (key === this.key) return; this.key = key;
    this.w = w; this.h = h; this.tall = tall; this.r = Math.round(tall ? w * .54 : 8.18 / texel); this.cy = Math.round(tall ? h * .46 : at(1.58)); this.low = at(tall ? -5.6 : -4.85);
    this.canvas.width = w; this.canvas.height = h; this.texture.dispose(); this.texture = this.wrap(); this.kept.clear(); this.frame = -1;
  }

  layers(night) {
    const key = night ? 'night' : 'day'; if (this.kept.has(key)) return this.kept.get(key);
    const { w: W, h: H, tall, r, cy, season } = this, look = LOOK[season][key], R = rng(5), s = tall ? 13 : 19;
    const [back, x] = sheet(W, H); sky(x, W, H, look.sky);
    const stars = []; if (night) for (let i = 0; i < W * H / 900; i++) { const a = R() * W | 0, b = R() * H * .7 | 0, big = R() < .09; x.fillStyle = ['#8fa3d8', '#dfe9fa', '#ffffff'][R() * 3 | 0]; x.fillRect(a, b, 1, 1); if (big) stars.push([a, b, R() * 6]); }
    const [sun, y] = sheet(r * 2 + 24, r * 2 + 24), c = r + 12; disc(y, c, c, r + 9, look.disc + '48'); disc(y, c, c, r, look.disc);
    if (night) for (const [a, b, q] of [[-.82, -.2, .1], [-.72, .16, .06], [.8, -.32, .08], [.86, .1, .05], [.1, -.88, .07]]) disc(y, c + a * r, c + b * r, Math.max(2, q * r | 0), '#00000012');
    const puffs = (tall ? [[.12, .23, .7, 1.1], [.86, .28, .8, .8]] : [[.13, .52, .9, 1], [.88, .58, 1, .7], [.27, .1, .6, 1.3]]).map(([a, b, k, speed]) => { const [p, z] = sheet(s * k * 6 + 8, s * k * 4); cloud(z, p.width / 2, p.height * .6, s * k, look.cloud, R); return { p, a, b, speed }; });
    // Two sheets of cloud under the room, higher toward the edges, that slide against each other
    const banks = [0, 1].map(() => sheet(W + PAD * 2, H + PAD)), n = Math.ceil(30 * Math.max(1, W / (tall ? 195 : 480))), rows = Math.max(3, Math.ceil((H - this.low) / s) + 1);
    for (let row = 0; row < rows; row++) { // each nearer row gets a shaded edge, so the bank reads as layers
      const heap = [], z = banks[row % 2][1]; for (let i = 0; i < n / 3; i++) { const a = (i + .5 * (row % 2) + R() * .5) / (n / 3 - 1), up = row ? 0 : Math.abs(a - .5) * H * (tall ? .06 : .15), k = s * (1 + R() * .7); for (const [q, e, r] of [[-1, 0, .6], [0, -.4, .95], [1, -.05, .7]]) heap.push([PAD + W * a + q * k, this.low + row * s * (tall ? 1.7 : 1.05) - up + s * .5 + e * k, Math.round(r * k)]); }
      const top = Math.round(this.low + row * s * (tall ? 1.7 : 1.05) + s * .9); for (const [color, lift] of row ? [[look.cloud[1], 2], [look.cloud[0], 0]] : [[look.cloud[0], 0]]) { for (const [a, b, r] of heap) disc(z, a, b - lift, r, color); z.fillStyle = color; z.fillRect(0, top - lift, W + PAD * 2, H + PAD * 2); }
    }
    const arms = [0, 1].map(side => { const [p, z] = sheet(W + PAD * 2, H), B = rng(5 + side * 8), L = tall ? 95 : Math.min(150, W * .29), at = side ? W + PAD * 2 : 0, turn = side ? Math.PI : 0, S = side ? -1 : 1;
      for (const [f, angle, len, width] of side ? [[tall ? .08 : .06, .35, 1, 5], [tall ? .2 : .34, -.1, .6, 3.5]] : [[tall ? .05 : .1, .25, 1, 5], [tall ? .17 : .42, -.25, .6, 3.5]]) branch(z, at, H * f, turn + S * angle, (L + PAD) * len, width, season, look, B); return p; });
    const made = { back, sun, puffs, banks: banks.map(b => b[0]), arms, stars, look }; this.kept.set(key, made); return made;
  }

  paint(night, t, alpha) {
    const { ctx: x, w: W, h: H, season, slide, rise, gust } = this, L = this.layers(night), px = Math.round; x.globalAlpha = alpha;
    x.drawImage(L.back, 0, 0); x.fillStyle = '#ffffff'; for (const [a, b, c] of L.stars) if (Math.sin(t * 1.3 + c * 3) > -.2) { x.fillRect(a - 1, b, 3, 1); x.fillRect(a, b - 1, 1, 3); }
    x.drawImage(L.sun, px(W / 2 - L.sun.width / 2 + slide), px(this.cy - L.sun.height / 2 - rise));
    for (const { p, a, b, speed } of L.puffs) { const span = W + p.width; x.drawImage(p, px((a * W + p.width / 2 + t * speed * 1.4 + slide * .8) % span + span) % span - p.width, px(H * b - p.height * .6 - rise * .8)); }
    L.banks.forEach((b, i) => x.drawImage(b, px(-PAD + Math.sin(t * .16 + i * 2.4) * 5 + slide * (.7 - i * .3)), px(Math.sin(t * .3 + i * 2) * 1.2 - rise * (.4 - i * .2))));
    L.arms.forEach((a, i) => x.drawImage(a, px(-PAD + Math.sin(t * .55 + i * 1.7) * 1.4 + Math.sin(t * 31 + i) * gust * 4 - slide * .8), px(Math.sin(t * .7 + i) * .8 + rise * .6)));
    const n = Math.min(700, W * H / 1000 * AIR[season] * (season === 'summer' && !night ? .5 : 1) * (1 + this.storm * 3)), air = L.look.air, fly = season === 'summer';
    t += this.wind; // shaking hurries everything along
    for (let i = 0; i < n; i++) { const [a, b, c, d] = this.air[i];
      if (season === 'winter') { const s = c < .16 ? 3 : c < .45 ? 2 : 1; x.fillStyle = air[s - 1]; x.fillRect(px(mod(a * W + Math.sin(t * .7 + d * 9) * 6 + t * 3, W)), px(mod(b * H + t * (7 + s * 5), H + 4)) - 3, s, s); continue; }
      if (fly) { const u = night ? clamp(Math.sin(t * 1.4 + c * 40) * 2 + .6) : .85, p = px(mod(a * W + Math.sin(t * .4 + c * 20) * 12 + (night ? 0 : t * 4), W)), q = px(night ? H * (.35 + b * .6) + Math.sin(t * .6 + d * 20) * 7 : ((b * H - t * 3) % H + H) % H); if (u > .1) { x.globalAlpha = alpha * u; if (night) { x.fillStyle = '#ffd86a44'; x.fillRect(p - 2, q - 1, 5, 3); x.fillRect(p - 1, q - 2, 3, 5); } x.fillStyle = air[0]; x.fillRect(p, q, 1, 1); x.globalAlpha = alpha; } continue; }
      leaf(x, px(mod(a * W + Math.sin(t * .9 + d * 9) * 9 + t * 6 * (.5 + c), W + 8)) - 4, px(mod(b * H + t * (6 + c * 9), H + 8)) - 4, mod(Math.floor(t * (1 + c) + d * 3), 3), air[i % 3]); }
    x.globalAlpha = 1;
  }

  draw(stage, n, t, [x, y], gust = 0, dt = 0, up = false) { // up: the weather falls upward. n: 0 day, 1 night. x and y: how far the view has turned, -1 to 1
    this.resize(stage); this.gust = gust; this.storm = Math.max(gust, (this.storm ?? 0) - dt * .25); this.fall = (this.fall ?? 1) + ((up ? -1.8 : 1) - (this.fall ?? 1)) * (1 - Math.exp(-dt * 3)); this.wind = (this.wind ?? 0) + dt * ((1 + gust * 7) * this.fall - 1); this.slide = x * 7; this.rise = y * 5;
    const key = [Math.floor(t * (gust > .05 ? 30 : 15)), n, Math.round(x * 14), Math.round(y * 10)].join(); if (key === this.frame) return; this.frame = key;
    if (n < 1) this.paint(false, t, 1); if (n > 0) this.paint(true, t, n);
    this.texture.needsUpdate = true; stage.post.uniforms.back.value = this.texture;
  }
}
