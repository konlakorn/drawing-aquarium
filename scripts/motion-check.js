import { pathToFileURL } from 'node:url';
import { reconcile, stepSchool } from '../public/school.js';
import { mulberry32 } from './synth.js';

export function measureMotion({ count, aspect, seconds = 60, warmup = 20, seed = 7 }) {
  const rand = mulberry32(seed);
  const school = new Map();
  const snapshot = Array.from({ length: count }, (_, i) => ({ id: `f${i}`, name: `f${i}`, facing: 'left' }));
  reconcile(school, snapshot, { initial: true, now: 0, rand });
  const dt = 1 / 60;
  const spans = new Map();
  for (let i = 0; i * dt < seconds; i++) {
    const now = i * dt * 1000;
    stepSchool(school, dt, now, { aspect }, { rand });
    if (i * dt < warmup) continue;
    for (const f of school.values()) {
      const s = spans.get(f.id) ?? { x0: f.x, x1: f.x, y0: f.y, y1: f.y };
      s.x0 = Math.min(s.x0, f.x); s.x1 = Math.max(s.x1, f.x);
      s.y0 = Math.min(s.y0, f.y); s.y1 = Math.max(s.y1, f.y);
      spans.set(f.id, s);
    }
  }
  const roam = [...spans.values()].map((s) => Math.max(s.x1 - s.x0, (s.y1 - s.y0) / aspect)).sort((a, b) => a - b);
  return { least: roam[0], median: roam[Math.floor(roam.length / 2)], stuck: roam.filter((r) => r < 0.1).length };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const aspect of [16 / 9, 21 / 9, 32 / 9]) {
    for (const count of [10, 20]) {
      const m = measureMotion({ count, aspect });
      console.log(`aspect ${aspect.toFixed(2)} fish ${count}: stuck ${m.stuck}, least roam ${m.least.toFixed(3)}, median ${m.median.toFixed(3)}`);
    }
  }
}
