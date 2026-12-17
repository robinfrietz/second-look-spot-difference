// Second Look — game state, input, rings, particles, timer and scoring.
import { LEVELS, buildScene, paintScene, W, H } from './scenes.js';
import { plantDifferences, hitDifference } from './differences.js';
import { sfx } from './audio.js';

const $ = (id) => document.getElementById(id);
const left = $('panel-left'), right = $('panel-right');
const lctx = left.getContext('2d'), rctx = right.getContext('2d');
const store = {
  get unlocked() { return Number(localStorage.getItem('secondlook-unlocked') || 1); },
  set unlocked(v) { localStorage.setItem('secondlook-unlocked', v); },
  stars(n) { return Number(localStorage.getItem('secondlook-stars-' + n) || 0); },
  setStars(n, v) { if (v > this.stars(n)) localStorage.setItem('secondlook-stars-' + n, v); },
  get best() { return Number(localStorage.getItem('secondlook-best') || 0); },
  set best(v) { if (v > this.best) localStorage.setItem('secondlook-best', v); },
};

const state = { level: null, objects: [], twin: [], differences: [],
  mode: 'relax', score: 0, combo: 1, lastFindAt: 0, hints: 3,
  lives: 3, timeLeft: 0, playing: false, particles: [], ripples: [],
  hintRing: null, misses: 0, startedAt: 0 };

function startLevel(n, keepScore = false) {
  state.level = LEVELS[n - 1];
  state.objects = buildScene(state.level);
  const planted = plantDifferences(state.level, state.objects);
  state.twin = planted.twin; state.differences = planted.differences;
  state.hints = 3; state.lives = 3; state.misses = 0; state.combo = 1;
  state.timeLeft = state.level.time; state.playing = true;
  state.particles = []; state.ripples = []; state.hintRing = null;
  state.startedAt = performance.now();
  if (!keepScore) state.score = 0;
  $('banner').classList.add('hidden');
  $('level-grid').classList.add('hidden');
  say(`Level ${n}: find ${state.differences.length} differences in ${state.level.theme.name}.`);
  syncHud(); draw();
}

function remaining() { return state.differences.filter((d) => !d.found).length; }

function syncHud() {
  $('level-pill').textContent = `Level ${state.level.n} · ${state.level.theme.name}`;
  $('remaining').textContent = remaining();
  $('score').textContent = state.score;
  $('combo').textContent = '×' + state.combo;
  $('hints-left').textContent = state.hints;
  $('hint-btn').disabled = state.hints <= 0 || !state.playing;
  $('lives-pill').textContent = state.mode === 'challenge'
    ? '♥'.repeat(Math.max(state.lives, 0)) + '♡'.repeat(3 - Math.max(state.lives, 0)) : '♥♥♥';
  $('timer').textContent = state.mode === 'challenge'
    ? Math.floor(state.timeLeft / 60) + ':' + String(Math.floor(state.timeLeft % 60)).padStart(2, '0')
    : '--';
  $('mode-label').textContent = state.mode === 'challenge' ? 'Challenge' : 'Relax';
}
function say(text) { $('message').textContent = text; }

// ---- drawing: scenes, found rings on BOTH panels, hint pulse, particles ----
function drawRings(ctx, now) {
  for (const d of state.differences) {
    if (!d.found) continue;
    const pulse = 1 + Math.sin(now / 280) * 0.05;
    ctx.strokeStyle = '#37e08b'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * pulse, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * pulse + 5, 0, 7); ctx.stroke();
    ctx.fillStyle = '#37e08b'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText('✓', d.x + d.r * .62, d.y - d.r * .62);
  }
  if (state.hintRing && now < state.hintRing.until) {
    const d = state.hintRing.d, grow = 1 + Math.sin(now / 120) * 0.25;
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 5; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 1.5 * grow, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
}
function draw(now = performance.now()) {
  paintScene(lctx, state.level, state.objects);
  paintScene(rctx, state.level, state.twin);
  drawRings(lctx, now); drawRings(rctx, now);
  for (const ctx of [lctx, rctx]) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(p.life, 0); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const r of state.ripples) {
      ctx.strokeStyle = r.good ? '#37e08b' : '#ff5964'; ctx.lineWidth = 4;
      ctx.globalAlpha = Math.max(r.life, 0);
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
function burst(x, y) {
  const colors = ['#ffd94d', '#37e08b', '#6ee7ff', '#ff7d9c'];
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 3.4;
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2,
      r: 2.5 + Math.random() * 3.5, life: 1, color: colors[i % colors.length] });
  }
}

// ---- play ----
function onTap(canvas, event) {
  if (!state.playing) return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * W / rect.width;
  const y = (event.clientY - rect.top) * H / rect.height;
  const hit = hitDifference(state.differences, x, y);
  if (hit) {
    hit.found = true;
    const now = performance.now();
    state.combo = now - state.lastFindAt < 9000 ? Math.min(state.combo + 1, 8) : 1;
    state.lastFindAt = now;
    const gained = 100 * state.combo;
    state.score += gained;
    burst(hit.x, hit.y);
    state.ripples.push({ x: hit.x, y: hit.y, r: 10, life: 1, good: true });
    sfx.found(state.combo);
    say(remaining() ? `Found it — ${hit.kind}! +${gained}. ${remaining()} to go.`
                    : 'That was the last one!');
    if (!remaining()) return winLevel();
  } else {
    state.misses++; state.combo = 1;
    state.ripples.push({ x, y, r: 8, life: 1, good: false });
    sfx.miss();
    if (state.mode === 'challenge') {
      state.lives--; state.timeLeft = Math.max(state.timeLeft - 5, 0);
      say(`Not there — ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} left, −5s.`);
      if (state.lives <= 0) return loseLevel('Out of lives!');
    } else say('Not there — keep looking, the twin is sneaky.');
  }
  syncHud(); draw();
}
left.addEventListener('pointerdown', (e) => onTap(left, e));
right.addEventListener('pointerdown', (e) => onTap(right, e));

function useHint() {
  if (!state.playing || state.hints <= 0) return;
  const open = state.differences.filter((d) => !d.found);
  if (!open.length) return;
  state.hints--; state.score = Math.max(state.score - 50, 0);
  state.hintRing = { d: open[Math.floor(Math.random() * open.length)],
    until: performance.now() + 2600 };
  sfx.hint(); say('Hint: look inside the golden ring. (−50)');
  syncHud();
}
function winLevel() {
  state.playing = false;
  const secs = Math.round((performance.now() - state.startedAt) / 1000);
  const stars = state.misses === 0 && state.hints === 3 ? 3
    : state.misses <= 3 ? 2 : 1;
  state.score += stars * 150 + (state.mode === 'challenge' ? Math.round(state.timeLeft) * 5 : 0);
  store.setStars(state.level.n, stars);
  store.unlocked = Math.max(store.unlocked, Math.min(state.level.n + 1, LEVELS.length));
  store.best = state.score;
  sfx.win();
  $('banner-title').textContent = state.level.n === LEVELS.length ? 'You beat Second Look!' : 'Level clear!';
  $('banner-stars').textContent = '★★★'.slice(0, stars) + '☆☆☆'.slice(0, 3 - stars);
  $('banner-text').textContent =
    `${state.differences.length} differences in ${secs}s · ${state.misses} misses · score ${state.score} (best ${store.best})`;
  $('banner-btn').textContent = state.level.n === LEVELS.length ? 'Play again' : 'Next level →';
  $('banner').classList.remove('hidden');
  syncHud(); draw();
}
function loseLevel(why) {
  state.playing = false; sfx.lose();
  $('banner-title').textContent = why;
  $('banner-stars').textContent = '☆☆☆';
  $('banner-text').textContent = `${remaining()} differences stayed hidden. Score ${state.score}.`;
  $('banner-btn').textContent = 'Try again';
  $('banner').classList.remove('hidden');
  syncHud(); draw();
}
$('banner-btn').addEventListener('click', () => {
  sfx.click();
  const next = state.level.n === LEVELS.length || remaining() > 0
    ? (remaining() > 0 ? state.level.n : 1) : state.level.n + 1;
  startLevel(next, remaining() === 0 && state.level.n < LEVELS.length);
});
$('hint-btn').addEventListener('click', useHint);
$('restart-btn').addEventListener('click', () => { sfx.click(); startLevel(state.level.n); });
$('mode-btn').addEventListener('click', () => {
  state.mode = state.mode === 'relax' ? 'challenge' : 'relax';
  sfx.click(); startLevel(state.level.n);
  say(state.mode === 'challenge'
    ? 'Challenge: beat the clock, 3 lives, misses cost 5 seconds.'
    : 'Relax: no clock, no lives, just the hunt.');
});
$('levels-btn').addEventListener('click', toggleLevels);
function toggleLevels() {
  const grid = $('level-grid');
  if (!grid.classList.contains('hidden')) return grid.classList.add('hidden');
  grid.innerHTML = '';
  for (const level of LEVELS) {
    const locked = level.n > store.unlocked;
    const card = document.createElement('button');
    card.className = 'level-card' + (locked ? ' locked' : '');
    card.innerHTML = `${locked ? '🔒' : level.n}. ${level.theme.name}` +
      `<span class="stars">${'★'.repeat(store.stars(level.n))}${'☆'.repeat(3 - store.stars(level.n))}</span>` +
      `${level.differences} differences`;
    card.disabled = locked;
    card.addEventListener('click', () => startLevel(level.n));
    grid.appendChild(card);
  }
  grid.classList.remove('hidden');
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'r') startLevel(state.level.n);
  else if (k === 'l' || k === 'escape') toggleLevels();
  else if (k === 'enter' && !state.playing) $('banner-btn').click();
});

// Animation + challenge clock.
let lastTick = performance.now();
function frame(now) {
  const dt = Math.min((now - lastTick) / 1000, 0.1); lastTick = now;
  state.particles = state.particles.filter((p) => (p.life -= dt * 1.4) > 0);
  for (const p of state.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.08; }
  state.ripples = state.ripples.filter((r) => (r.life -= dt * 1.8) > 0);
  for (const r of state.ripples) r.r += 90 * dt;
  if (state.playing && state.mode === 'challenge') {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; syncHud(); loseLevel('Time up!'); }
    else if (Math.floor(state.timeLeft) !== Math.floor(state.timeLeft + dt)) syncHud();
  }
  if (state.particles.length || state.ripples.length || state.hintRing) draw(now);
  requestAnimationFrame(frame);
}

// Demo hooks for screenshots: ?level=7&found=3&mode=challenge&score=850
const params = new URLSearchParams(location.search);
state.mode = params.get('mode') === 'challenge' ? 'challenge' : 'relax';
startLevel(Math.min(Math.max(Number(params.get('level') || 1), 1), LEVELS.length));
const demoFound = Math.min(Number(params.get('found') || 0), state.differences.length - 1);
for (let i = 0; i < demoFound; i++) {
  state.differences[i].found = true;
  burst(state.differences[i].x, state.differences[i].y);
}
if (params.get('score')) state.score = Number(params.get('score'));
if (demoFound) { state.combo = demoFound; state.lastFindAt = performance.now();
  say(`Found ${demoFound} — ${remaining()} still hiding.`); }
syncHud(); draw();
requestAnimationFrame(frame);
