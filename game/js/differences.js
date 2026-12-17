// Planting differences in the twin panel: six fair-but-sneaky mutation kinds.
import { makeRng, shuffled, pick } from './rng.js';
import { W, H } from './scenes.js';

export const MUTATIONS = ['vanished', 'recoloured', 'moved', 'resized', 'flipped', 'appeared'];

// Returns { twin, differences } — twin is the mutated object list for the
// right panel; each difference knows where to ring and how big the target is.
export function plantDifferences(level, objects) {
  const rng = makeRng(level.seed ^ 0x9e3779b9);
  const twin = objects.map((o) => ({ ...o }));
  const candidates = shuffled(rng, twin.filter((o) =>
    o.x > 60 && o.x < W - 60 && o.y > 55 && o.y < H - 55));
  const differences = [];
  const kinds = shuffled(rng, MUTATIONS);
  for (let i = 0; i < level.differences; i++) {
    const kind = kinds[i % kinds.length];
    if (kind === 'appeared') {
      const extra = { id: 1000 + i, kind: pick(rng, level.theme.kinds),
        x: 80 + rng() * (W - 160), y: 80 + rng() * (H - 170),
        s: 17 + rng() * 7, color: pick(rng, level.theme.palette),
        flip: rng() < 0.5 ? -1 : 1, rot: 0 };
      twin.push(extra);
      differences.push({ kind, x: extra.x, y: extra.y, r: extra.s * 1.7, found: false });
      continue;
    }
    const target = candidates[i];
    if (!target) break;
    const before = { x: target.x, y: target.y, s: target.s };
    if (kind === 'vanished') twin.splice(twin.indexOf(target), 1);
    if (kind === 'recoloured') {
      const others = level.theme.palette.filter((c) => c !== target.color);
      target.color = pick(rng, others);
    }
    if (kind === 'moved') { target.x += (rng() < 0.5 ? -1 : 1) * 34; target.y += (rng() < 0.5 ? -1 : 1) * 22; }
    if (kind === 'resized') target.s *= rng() < 0.5 ? 0.55 : 1.65;
    if (kind === 'flipped') target.flip *= -1;
    differences.push({ kind, x: before.x, y: before.y,
      tx: target.x, ty: target.y, r: Math.max(before.s, target.s) * 1.8, found: false });
  }
  return { twin, differences };
}

// A click hits a difference if it lands near it on either panel.
export function hitDifference(differences, x, y) {
  return differences.find((d) => !d.found &&
    (Math.hypot(x - d.x, y - d.y) <= d.r + 12 ||
     (d.tx !== undefined && Math.hypot(x - d.tx, y - d.ty) <= d.r + 12)));
}
