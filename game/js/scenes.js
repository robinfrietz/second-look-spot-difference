// Procedural scenes: six worlds, each a painted backdrop plus a seeded cast
// of objects. Both panels paint the same object list, so they are identical
// except for the mutations differences.js plants in the twin.
import { makeRng, randRange, pick } from './rng.js';

export const W = 640, H = 480;

export const THEMES = [
  { id: 'city',   name: 'Night City',   kinds: ['window', 'sign', 'lamp', 'star', 'antenna', 'car'],
    palette: ['#ffd94d', '#ff7d9c', '#6ee7ff', '#b8ff9e', '#ffb340', '#e6e9ff'] },
  { id: 'garden', name: 'Sunny Garden', kinds: ['flower', 'butterfly', 'bee', 'mushroom', 'leaf', 'sun'],
    palette: ['#ff5d73', '#ffb340', '#fff3b0', '#7bd88a', '#c39bff', '#ff8fab'] },
  { id: 'beach',  name: 'Beach Day',    kinds: ['umbrella', 'shell', 'crab', 'boat', 'ball', 'cloud'],
    palette: ['#ff6b6b', '#ffd93d', '#4ecdc4', '#ff9f68', '#f7f7f7', '#5b8def'] },
  { id: 'space',  name: 'Deep Space',   kinds: ['planet', 'rocket', 'star', 'comet', 'alien', 'moon'],
    palette: ['#8be9fd', '#ff79c6', '#f1fa8c', '#50fa7b', '#bd93f9', '#ffb86c'] },
  { id: 'market', name: 'Night Market', kinds: ['lantern', 'stall', 'fruit', 'flag', 'bowl', 'cat'],
    palette: ['#ff5964', '#ffe74c', '#35a7ff', '#6bf178', '#ff9f1c', '#f15bb5'] },
  { id: 'study',  name: 'Cosy Study',   kinds: ['book', 'clock', 'cup', 'plant', 'frame', 'candle'],
    palette: ['#c1666b', '#4281a4', '#e4b363', '#7a9e7e', '#efe6dd', '#8d6e63'] },
];

// 12 levels: two per world, differences climb 3 -> 8, scenes get busier.
export const LEVELS = THEMES.flatMap((theme, t) => [0, 1].map((half) => {
  const n = t * 2 + half;
  return { n: n + 1, theme, seed: 1000 + n * 7919,
    differences: 3 + Math.floor(n / 2), objects: 26 + n * 3,
    time: 150 - n * 6 };
}));

// Build the object cast for a level: spread on a jittered grid, no overlaps.
export function buildScene(level) {
  const rng = makeRng(level.seed);
  const objects = [];
  const cols = 8, rows = 6, cw = W / cols, ch = H / rows;
  const cells = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push([c, r]);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  for (let i = 0; i < level.objects && i < cells.length; i++) {
    const [c, r] = cells[i];
    objects.push({
      id: i, kind: pick(rng, level.theme.kinds),
      x: c * cw + cw / 2 + randRange(rng, -14, 14),
      y: r * ch + ch / 2 + randRange(rng, -10, 10),
      s: randRange(rng, 15, 24), color: pick(rng, level.theme.palette),
      flip: rng() < 0.5 ? -1 : 1, rot: randRange(rng, -0.15, 0.15),
    });
  }
  return objects;
}

function backdrop(ctx, themeId) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const skies = { city: ['#101736', '#2a2f5e'], garden: ['#aee3ff', '#e8fbff'],
    beach: ['#7fd4ff', '#fff3cf'], space: ['#05060f', '#1b1040'],
    market: ['#2b1245', '#57235e'], study: ['#5d4037', '#8d6e63'] };
  const [top, bottom] = skies[themeId];
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const ground = { city: '#1c2142', garden: '#69b96f', beach: '#ffe3a3',
    space: '#0a0a1e', market: '#3d1a4d', study: '#4e342e' }[themeId];
  ctx.fillStyle = ground; ctx.fillRect(0, H - 78, W, 78);
  if (themeId === 'city' || themeId === 'market') {           // skyline / rooftops
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let x = 0; x < W; x += 64) ctx.fillRect(x, 120 + ((x * 37) % 90), 58, H);
  }
  if (themeId === 'beach') { ctx.fillStyle = '#3fa7d6'; ctx.fillRect(0, 250, W, 90); }
  if (themeId === 'garden') { ctx.fillStyle = '#8fd694';
    for (let x = 0; x < W; x += 90) { ctx.beginPath(); ctx.arc(x + 40, H - 70, 70, Math.PI, 0); ctx.fill(); } }
  if (themeId === 'study') { ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let y = 90; y < H - 80; y += 110) ctx.fillRect(24, y, W - 48, 10); }
  if (themeId === 'space' || themeId === 'city') {              // fixed starfield
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    const rng = makeRng(42);
    for (let i = 0; i < 90; i++) ctx.fillRect(rng() * W, rng() * 300, 2, 2);
  }
}

// One painter per object kind; all take (ctx, size, colour) at origin.
const PAINTERS = {
  star(c, s, col) { c.fillStyle = col; c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .45 : s, a = i * Math.PI / 5 - Math.PI / 2;
      c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); },
  window(c, s, col) { c.fillStyle = '#232a4d'; c.fillRect(-s, -s * 1.3, s * 2, s * 2.6);
    c.fillStyle = col; c.fillRect(-s * .7, -s, s * 1.4, s * 2);
    c.strokeStyle = '#232a4d'; c.beginPath(); c.moveTo(0, -s); c.lineTo(0, s);
    c.moveTo(-s * .7, 0); c.lineTo(s * .7, 0); c.stroke(); },
  sign(c, s, col) { c.fillStyle = col; roundRect(c, -s * 1.3, -s * .55, s * 2.6, s * 1.1, 6); c.fill();
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(-s, -s * .12, s * 2, s * .24); },
  lamp(c, s, col) { c.strokeStyle = '#cfd6ff'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, s * 1.4); c.lineTo(0, -s * .6); c.stroke();
    c.fillStyle = col; c.beginPath(); c.arc(0, -s * .85, s * .5, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,240,180,.25)'; c.beginPath(); c.arc(0, -s * .85, s, 0, 7); c.fill(); },
  antenna(c, s, col) { c.strokeStyle = col; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, s * 1.3); c.lineTo(0, -s); c.stroke();
    for (let i = 0; i < 3; i++) { const y = -s + i * s * .5, w = s * (0.9 - i * .2);
      c.beginPath(); c.moveTo(-w, y); c.lineTo(w, y); c.stroke(); }
    c.fillStyle = '#ff5964'; c.beginPath(); c.arc(0, -s * 1.15, 4, 0, 7); c.fill(); },
  car(c, s, col) { c.fillStyle = col; roundRect(c, -s * 1.4, -s * .35, s * 2.8, s * .8, 7); c.fill();
    roundRect(c, -s * .8, -s * .95, s * 1.6, s * .7, 7); c.fill();
    c.fillStyle = '#cfe8ff'; c.fillRect(-s * .65, -s * .85, s * .55, s * .45);
    c.fillRect(s * .1, -s * .85, s * .55, s * .45);
    c.fillStyle = '#222'; [-s * .85, s * .85].forEach(x => {
      c.beginPath(); c.arc(x, s * .5, s * .34, 0, 7); c.fill(); }); },
  flower(c, s, col) { c.strokeStyle = '#3e8e4f'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, s * 1.3); c.lineTo(0, 0); c.stroke();
    c.fillStyle = col;
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3;
      c.beginPath(); c.ellipse(Math.cos(a) * s * .55, Math.sin(a) * s * .55 - s * .3,
        s * .42, s * .26, a, 0, 7); c.fill(); }
    c.fillStyle = '#ffd94d'; c.beginPath(); c.arc(0, -s * .3, s * .34, 0, 7); c.fill(); },
  butterfly(c, s, col) { c.fillStyle = col;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => {
      c.beginPath(); c.ellipse(dx * s * .55, dy * s * .4, s * .6, s * .38, dx * dy * .6, 0, 7); c.fill(); });
    c.fillStyle = '#333'; c.beginPath(); c.ellipse(0, 0, s * .16, s * .8, 0, 0, 7); c.fill(); },
  bee(c, s, col) { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s * .95, s * .7, 0, 0, 7); c.fill();
    c.fillStyle = '#333'; [-.35, .15].forEach(dx => c.fillRect(dx * s, -s * .68, s * .28, s * 1.36));
    c.fillStyle = 'rgba(255,255,255,.8)';
    c.beginPath(); c.ellipse(-s * .2, -s * .85, s * .55, s * .3, -.5, 0, 7); c.fill(); },
  mushroom(c, s, col) { c.fillStyle = '#fff3e0'; c.fillRect(-s * .3, 0, s * .6, s);
    c.fillStyle = col; c.beginPath(); c.arc(0, 0, s, Math.PI, 0); c.fill();
    c.fillStyle = '#fff'; [[-.45, -.45], [.3, -.6], [.05, -.25]].forEach(([dx, dy]) => {
      c.beginPath(); c.arc(dx * s, dy * s, s * .16, 0, 7); c.fill(); }); },
  leaf(c, s, col) { c.fillStyle = col; c.beginPath();
    c.moveTo(0, -s); c.quadraticCurveTo(s, -s * .2, 0, s);
    c.quadraticCurveTo(-s, -s * .2, 0, -s); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.moveTo(0, -s); c.lineTo(0, s); c.stroke(); },
  sun(c, s, col) { c.strokeStyle = col; c.lineWidth = 5;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4;
      c.beginPath(); c.moveTo(Math.cos(a) * s * .8, Math.sin(a) * s * .8);
      c.lineTo(Math.cos(a) * s * 1.25, Math.sin(a) * s * 1.25); c.stroke(); }
    c.fillStyle = col; c.beginPath(); c.arc(0, 0, s * .72, 0, 7); c.fill(); },
  umbrella(c, s, col) { c.strokeStyle = '#8d6e63'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, s * 1.3); c.lineTo(0, -s * .2); c.stroke();
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff' : col; c.beginPath();
      c.moveTo(0, -s); c.arc(0, -s * .1, s * 1.35, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4);
      c.closePath(); c.fill(); } },
  shell(c, s, col) { c.fillStyle = col; c.beginPath(); c.arc(0, s * .4, s, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)';
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, s * .4);
      c.lineTo(i * s * .45, s * .4 - s * .9); c.stroke(); } },
  crab(c, s, col) { c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s, s * .65, 0, 0, 7); c.fill();
    [-1, 1].forEach(d => { c.beginPath(); c.arc(d * s * 1.15, -s * .55, s * .42, 0, 7); c.fill();
      c.strokeStyle = col; c.lineWidth = 4;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(d * s * .8, s * .3);
        c.lineTo(d * s * 1.4, s * (.5 + i * .3)); c.stroke(); } });
    c.fillStyle = '#fff'; [-.35, .35].forEach(dx => {
      c.beginPath(); c.arc(dx * s, -s * .55, s * .2, 0, 7); c.fill(); });
    c.fillStyle = '#222'; [-.35, .35].forEach(dx => {
      c.beginPath(); c.arc(dx * s, -s * .55, s * .1, 0, 7); c.fill(); }); },
  boat(c, s, col) { c.fillStyle = col; c.beginPath();
    c.moveTo(-s * 1.3, s * .3); c.lineTo(s * 1.3, s * .3); c.lineTo(s * .8, s); c.lineTo(-s * .8, s);
    c.closePath(); c.fill();
    c.strokeStyle = '#8d6e63'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, s * .3); c.lineTo(0, -s * 1.2); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -s * 1.2);
    c.lineTo(s * .95, s * .2); c.lineTo(0, s * .2); c.closePath(); c.fill(); },
  ball(c, s, col) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, s * .9, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, s * .9, -.6, .9); c.lineTo(0, 0); c.fill();
    c.fillStyle = '#ffd93d'; c.beginPath(); c.arc(0, 0, s * .9, 2.2, 3.4); c.lineTo(0, 0); c.fill(); },
  cloud(c, s, col) { c.fillStyle = col;
    [[-0.6, .15, .55], [0, -.15, .75], [.65, .15, .55]].forEach(([dx, dy, r]) => {
      c.beginPath(); c.arc(dx * s, dy * s, r * s, 0, 7); c.fill(); });
    c.fillRect(-s * 1.05, 0, s * 2.1, s * .45); },
  planet(c, s, col) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, s * .8, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.beginPath(); c.ellipse(-s * .25, -s * .3, s * .35, s * .2, -.4, 0, 7); c.fill();
    c.strokeStyle = '#f1fa8c'; c.lineWidth = 5; c.beginPath();
    c.ellipse(0, s * .15, s * 1.35, s * .38, -.25, 0, 7); c.stroke(); },
  rocket(c, s, col) { c.fillStyle = col; c.beginPath();
    c.moveTo(0, -s * 1.3); c.quadraticCurveTo(s * .7, -s * .4, s * .55, s * .6);
    c.lineTo(-s * .55, s * .6); c.quadraticCurveTo(-s * .7, -s * .4, 0, -s * 1.3); c.fill();
    c.fillStyle = '#8be9fd'; c.beginPath(); c.arc(0, -s * .35, s * .3, 0, 7); c.fill();
    c.fillStyle = '#ff5964'; [-1, 1].forEach(d => { c.beginPath();
      c.moveTo(d * s * .5, s * .1); c.lineTo(d * s * 1.05, s * .95); c.lineTo(d * s * .5, s * .7);
      c.closePath(); c.fill(); });
    c.fillStyle = '#ffb340'; c.beginPath(); c.moveTo(-s * .3, s * .65);
    c.lineTo(0, s * 1.35); c.lineTo(s * .3, s * .65); c.closePath(); c.fill(); },
  comet(c, s, col) { c.strokeStyle = col; c.lineWidth = 5; c.lineCap = 'round';
    [-.35, 0, .35].forEach(dy => { c.beginPath(); c.moveTo(-s * 1.4, dy * s - s * .5);
      c.lineTo(s * .2, dy * s * .4); c.stroke(); });
    c.fillStyle = '#fff'; c.beginPath(); c.arc(s * .45, 0, s * .55, 0, 7); c.fill(); },
  alien(c, s, col) { c.fillStyle = col; c.beginPath();
    c.ellipse(0, 0, s * .85, s, 0, 0, 7); c.fill();
    c.fillStyle = '#14213d'; [-.38, .38].forEach(dx => { c.beginPath();
      c.ellipse(dx * s, -s * .15, s * .24, s * .38, dx, 0, 7); c.fill(); });
    c.strokeStyle = col; c.lineWidth = 4;
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * s * .3, -s * .9);
      c.lineTo(d * s * .6, -s * 1.4); c.stroke();
      c.fillStyle = '#f1fa8c'; c.beginPath(); c.arc(d * s * .6, -s * 1.45, 5, 0, 7); c.fill(); }); },
  moon(c, s, col) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill();
    c.fillStyle = 'rgba(10,10,30,.85)'; c.beginPath(); c.arc(s * .45, -s * .25, s * .85, 0, 7); c.fill(); },
  lantern(c, s, col) { c.strokeStyle = '#ffe9a8'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -s * 1.4); c.lineTo(0, -s * .8); c.stroke();
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, s * .75, s * .95, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.3)';
    [-.45, 0, .45].forEach(dx => { c.beginPath();
      c.ellipse(dx * s, 0, s * .2, s * .95, 0, 0, 7); c.stroke(); });
    c.fillStyle = '#ffd94d'; c.fillRect(-s * .12, s * .95, s * .24, s * .5); },
  stall(c, s, col) { c.fillStyle = '#7a4a2b'; c.fillRect(-s * 1.1, 0, s * 2.2, s);
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#fff' : col; c.beginPath();
      c.moveTo(-s * 1.3 + i * s * .65, -s * .1); c.lineTo(-s * .95 + i * s * .65, -s);
      c.lineTo(-s * .3 + i * s * .65, -s); c.lineTo(-s * .65 + i * s * .65, -s * .1);
      c.closePath(); c.fill(); } },
  fruit(c, s, col) { c.fillStyle = col; c.beginPath(); c.arc(0, s * .15, s * .85, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.4)';
    c.beginPath(); c.ellipse(-s * .3, -s * .2, s * .3, s * .18, -.6, 0, 7); c.fill();
    c.strokeStyle = '#5d4037'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(0, -s * .6); c.quadraticCurveTo(s * .2, -s, s * .45, -s * 1.05); c.stroke();
    c.fillStyle = '#6bf178'; c.beginPath();
    c.ellipse(s * .55, -s * .95, s * .4, s * .2, .5, 0, 7); c.fill(); },
  flag(c, s, col) { c.strokeStyle = '#e8e8e8'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-s * .6, s * 1.3); c.lineTo(-s * .6, -s * 1.2); c.stroke();
    c.fillStyle = col; c.beginPath(); c.moveTo(-s * .6, -s * 1.2);
    c.quadraticCurveTo(s * .3, -s * 1.45, s * 1.1, -s * 1.05);
    c.quadraticCurveTo(s * .3, -s * .7, -s * .6, -s * .45); c.closePath(); c.fill(); },
  bowl(c, s, col) { c.fillStyle = col; c.beginPath(); c.arc(0, -s * .2, s, 0, Math.PI); c.fill();
    c.fillRect(-s * 1.05, -s * .35, s * 2.1, s * .22);
    c.strokeStyle = '#d7ccc8'; c.lineWidth = 4; c.lineCap = 'round';
    [-.4, .15].forEach(dx => { c.beginPath(); c.moveTo(dx * s, -s * .6);
      c.quadraticCurveTo(dx * s + s * .3, -s, dx * s, -s * 1.35); c.stroke(); }); },
  cat(c, s, col) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, s * .8, 0, 7); c.fill();
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * s * .65, -s * .5);
      c.lineTo(d * s * .8, -s * 1.25); c.lineTo(d * s * .1, -s * .8); c.closePath(); c.fill(); });
    c.fillStyle = '#222'; [-.32, .32].forEach(dx => {
      c.beginPath(); c.arc(dx * s, -s * .1, s * .11, 0, 7); c.fill(); });
    c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath();
    c.arc(0, s * .25, s * .28, .3, Math.PI - .3); c.stroke(); },
  book(c, s, col) { c.fillStyle = col; roundRect(c, -s * .75, -s, s * 1.5, s * 2, 5); c.fill();
    c.fillStyle = '#fff8e7'; c.fillRect(-s * .55, -s * .8, s * 1.15, s * 1.6);
    c.strokeStyle = 'rgba(0,0,0,.35)';
    for (let i = 0; i < 4; i++) { c.beginPath();
      c.moveTo(-s * .4, -s * .5 + i * s * .38); c.lineTo(s * .45, -s * .5 + i * s * .38); c.stroke(); } },
  clock(c, s, col) { c.fillStyle = col; c.beginPath(); c.arc(0, 0, s, 0, 7); c.fill();
    c.fillStyle = '#fff8e7'; c.beginPath(); c.arc(0, 0, s * .82, 0, 7); c.fill();
    c.strokeStyle = '#333'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * .6); c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.lineTo(s * .45, s * .2); c.stroke(); },
  cup(c, s, col) { c.fillStyle = col; c.beginPath();
    c.moveTo(-s * .8, -s * .5); c.lineTo(s * .8, -s * .5); c.lineTo(s * .6, s * .8);
    c.lineTo(-s * .6, s * .8); c.closePath(); c.fill();
    c.strokeStyle = col; c.lineWidth = 6; c.beginPath();
    c.arc(s * .95, 0, s * .42, -1.2, 1.2); c.stroke();
    c.fillStyle = '#6d4c41'; c.fillRect(-s * .8, -s * .62, s * 1.6, s * .2); },
  plant(c, s, col) { c.fillStyle = '#b5651d'; c.beginPath();
    c.moveTo(-s * .7, s * .2); c.lineTo(s * .7, s * .2); c.lineTo(s * .5, s * 1.2);
    c.lineTo(-s * .5, s * 1.2); c.closePath(); c.fill();
    c.fillStyle = col;
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .5;
      c.beginPath(); c.ellipse(Math.cos(a) * s * .55, s * .1 + Math.sin(a) * s * .55,
        s * .55, s * .24, a, 0, 7); c.fill(); } },
  frame(c, s, col) { c.fillStyle = '#8d6e63'; c.fillRect(-s, -s * .8, s * 2, s * 1.6);
    c.fillStyle = col; c.fillRect(-s * .8, -s * .6, s * 1.6, s * 1.2);
    c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(-s * .35, -s * .25, s * .28, 0, 7); c.fill();
    c.fillStyle = '#5b8def'; c.beginPath(); c.moveTo(-s * .8, s * .6);
    c.lineTo(-s * .1, -s * .1); c.lineTo(s * .45, s * .6); c.closePath(); c.fill(); },
  candle(c, s, col) { c.fillStyle = col; roundRect(c, -s * .45, -s * .2, s * .9, s * 1.4, 6); c.fill();
    c.fillStyle = '#ffb340'; c.beginPath();
    c.ellipse(0, -s * .75, s * .3, s * .55, 0, 0, 7); c.fill();
    c.fillStyle = '#fff3b0'; c.beginPath();
    c.ellipse(0, -s * .65, s * .15, s * .3, 0, 0, 7); c.fill(); },
};
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r); c.closePath();
}

export function paintScene(ctx, level, objects) {
  backdrop(ctx, level.theme.id);
  for (const o of objects) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot); ctx.scale(o.flip, 1);
    (PAINTERS[o.kind] || PAINTERS.star)(ctx, o.s, o.color);
    ctx.restore();
  }
}
