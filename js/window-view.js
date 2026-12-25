// The view from the window: Portsmouth rooftops and the North Church steeple, by season and time of day.
import * as THREE from 'three';
import { rng } from './kit.js';

const W = 176, H = 132;
const LOOK = {
  winter: { day: ['#a9c4dc', '#e4edf4'], night: ['#101a3c', '#263d7c'], tree: null, roof: ['#e9f1fa', '#8fa3d0'], bits: '#ffffff', n: 70, fall: 11, drift: 3 },
  spring: { day: ['#8fd0ee', '#e6f5f0'], night: ['#141c44', '#34457f'], tree: ['#f3a3bd', '#8a5c8e'], roof: ['#6f7f96', '#1d2748'], bits: '#ffc4d4', n: 22, fall: 7, drift: 9 },
  summer: { day: ['#5fbdea', '#d6f1ee'], night: ['#151b48', '#4a4688'], tree: ['#5c9a4a', '#234a4a'], roof: ['#76788e', '#1c2446'], bits: '#ffe178', n: 16, fall: 0, drift: 2 },
  autumn: { day: ['#7fb0d4', '#f7ecd2'], night: ['#1c1a40', '#5a3a62'], tree: ['#e2702c', '#7c3a3a'], roof: ['#7c7484', '#201f3c'], bits: '#f4842f', n: 26, fall: 9, drift: 14 },
};

export class WindowView {
  constructor(season) {
    this.canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }); this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas); this.texture.colorSpace = THREE.SRGBColorSpace; this.texture.magFilter = THREE.NearestFilter; this.texture.generateMipmaps = false; this.texture.minFilter = THREE.LinearFilter;
    const R = rng(4); this.bits = Array.from({ length: 80 }, () => [R(), R(), R()]); this.last = -1; this.set(season);
  }
  set(season) { this.season = season; this.day = this.paint(false); this.night = this.paint(true); this.last = -1; }

  paint(night) {
    const c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'), L = LOOK[this.season], R = rng(8), snow = this.season === 'winter';
    const g = x.createLinearGradient(0, 0, 0, H), [a, b] = night ? L.night : L.day; g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const disc = (p, q, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(p, q, r, 0, 7); x.fill(); };
    if (night) { x.fillStyle = '#dfe9fa'; for (let i = 0; i < 46; i++) x.fillRect(R() * W | 0, R() * H * .6 | 0, 1, 1); disc(34, 26, 9, '#f4f1dc'); disc(38, 23, 8, a); }
    else for (const [p, q] of [[26, 24], [40, 19], [54, 25], [140, 40], [154, 35]]) disc(p, q, 9, '#ffffff');
    // Church: white tower, open belfry, tall spire
    const m = 112, white = night ? '#8d97c4' : '#fbf8f1', shade = night ? '#5a659c' : '#cfd3da'; x.fillStyle = white; x.fillRect(m - 11, H - 66, 22, 66); x.fillStyle = shade; x.fillRect(m + 5, H - 66, 6, 66);
    x.fillStyle = white; for (const q of [-9, -1, 7]) x.fillRect(m + q, H - 80, 3, 15); x.fillRect(m - 10, H - 83, 20, 4); x.fillRect(m - 6, H - 93, 12, 11); x.beginPath(); x.moveTo(m - 6, H - 92); x.lineTo(m, H - 126); x.lineTo(m + 6, H - 92); x.fill();
    disc(m - 1, H - 56, 5, night ? '#ffd98a' : '#3b3f55'); x.fillStyle = night ? '#ffca7a' : '#5b6078'; for (const q of [-7, 1]) x.fillRect(m + q, H - 44, 4, 12);
    for (let i = -1; i < 10; i++) { const bx = i * 19 + (R() * 5 | 0), bh = 22 + (R() * 20 | 0), top = H - bh; if (bx > m - 26 && bx < m + 8) continue;
      x.fillStyle = night ? ['#2a2548', '#332a4c', '#262a52'][i + 3 & 1] : ['#b0604e', '#a3564a', '#c98a6c'][(i + 3) % 3]; x.fillRect(bx, top, 19, bh);
      x.fillStyle = L.roof[night ? 1 : 0]; x.beginPath(); x.moveTo(bx - 2, top + 1); x.lineTo(bx + 9.5, top - 9); x.lineTo(bx + 21, top + 1); x.fill(); if (snow) x.fillRect(bx - 2, top, 23, 2);
      for (let p = 0; p < 2; p++) for (let q = 0; q < 3; q++) { x.fillStyle = night ? (R() < .62 ? '#ffca7a' : '#1a1a36') : '#4a4c66'; x.fillRect(bx + 4 + p * 7, top + 5 + q * 9, 4, 5); } }
    if (L.tree) for (const [p, q, r] of [[14, 14, 13], [30, 8, 11], [m - 18, 7, 10], [m + 22, 11, 12], [168, 13, 13]]) for (let k = 0; k < 9; k++) disc(p + (R() - .5) * r * 1.6, H - q + (R() - .5) * r, r * .5, k % 3 ? L.tree[night ? 1 : 0] : night ? '#3a2f58' : '#ffffff40');
    if (snow) { x.fillStyle = night ? '#6f84bd' : '#ffffff'; x.fillRect(0, H - 6, W, 6); }
    return c;
  }

  draw(night, t) {
    const frame = Math.floor(t * 10); if (frame === this.last) return; this.last = frame;
    const x = this.ctx, L = LOOK[this.season]; x.globalAlpha = 1; x.drawImage(this.day, 0, 0); if (night > 0) { x.globalAlpha = night; x.drawImage(this.night, 0, 0); } x.globalAlpha = 1;
    x.fillStyle = L.bits; const fly = this.season === 'summer'; if (fly && night < .5) { this.texture.needsUpdate = true; return; } // fireflies come out at night
    for (let i = 0; i < L.n; i++) { const [a, b, c] = this.bits[i]; if (fly && Math.sin(t * 2 + c * 40) < 0) continue;
      const px = ((a * W + t * L.drift * (.5 + c) + Math.sin(t + c * 9) * 4) % W + W) % W, py = fly ? H * .55 + b * H * .42 + Math.sin(t * .8 + c * 20) * 4 : ((b * H + t * L.fall * (.6 + c)) % H + H) % H; x.fillRect(px | 0, py | 0, c > .5 ? 2 : 1, c > .5 ? 2 : 1); }
    this.texture.needsUpdate = true;
  }
}
