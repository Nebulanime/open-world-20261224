// npcVillagers.js — the people of the vale: named villagers who stroll
// their district, pause at stalls, carry baskets, and talk when you
// press E near them. Two of them can be escorted on tasks.
import { DISTRICTS, mulberry32 } from './worldMap.js';
import { VILLAGER_LINES } from './landmarkLore.js';

const VILLAGER_CAST = [
  ['Mara', 'tidepool', '#2a7f9e'], ['Ilya', 'lantern', '#8e5bb5'],
  ['Wren', 'pinewatch', '#d98e32'], ['Bram', 'saltmarsh', '#b84a39'],
  ['Sella', 'saltmarsh', '#c25e7a'], ['Odo', 'ember', '#d95f33'],
  ['Perrin', 'ember', '#7a4a2b'], ['Tamsin', 'pinewatch', '#2e7d52'],
  ['Yusuf', 'glass', '#e6d28a'], ['Nadia', 'glass', '#3e6b8e'],
  ['Fenn', 'tidepool', '#5b7f4a'], ['Liora', 'lantern', '#e8b04b'],
  ['Cas', 'saltmarsh', '#3e6b8e'], ['Miren', 'lantern', '#c25e7a'],
  ['Hob', 'tidepool', '#7a4a2b'], ['Alder', 'pinewatch', '#5b7f4a'],
  ['Runa', 'ember', '#b84a39'], ['Sef', 'glass', '#8e5bb5'],
];
export function createVillagers(seed = 99) {
  const rng = mulberry32(seed);
  return VILLAGER_CAST.map(([name, districtId, coat], i) => {
    const home = DISTRICTS.find((d) => d.id === districtId);
    return {
      name, district: districtId, coat,
      x: home.x + (rng() - 0.5) * 420, y: home.y + (rng() - 0.5) * 300,
      homeX: home.x, homeY: home.y,
      tx: home.x, ty: home.y, wait: rng() * 3,
      speed: 34 + rng() * 26, phase: rng() * 6.28,
      line: VILLAGER_LINES[i % VILLAGER_LINES.length],
      escort: null, facing: 1,
    };
  });
}
export function advanceVillagers(villagers, dt, player, elapsed) {
  for (const v of villagers) {
    if (v.escort) {
      // Escorted villagers follow a step behind the player.
      const dx = player.x - 46 - v.x, dy = player.y + 26 - v.y;
      const d = Math.hypot(dx, dy);
      if (d > 54) { v.x += (dx / d) * Math.min(d, 230 * dt); v.y += (dy / d) * Math.min(d, 230 * dt); v.facing = dx < 0 ? -1 : 1; }
      v.walking = d > 54;
      continue;
    }
    if (v.wait > 0) { v.wait -= dt; v.walking = false; continue; }
    const dx = v.tx - v.x, dy = v.ty - v.y, d = Math.hypot(dx, dy);
    if (d < 12) {
      v.wait = 1.5 + ((Math.sin(elapsed * 0.7 + v.phase) + 1) * 1.6);
      const a = v.phase + elapsed * 0.13;
      v.tx = v.homeX + Math.cos(a) * 240; v.ty = v.homeY + Math.sin(a * 1.3) * 165;
      v.walking = false;
    } else {
      v.x += (dx / d) * v.speed * dt; v.y += (dy / d) * v.speed * dt;
      v.facing = dx < 0 ? -1 : 1; v.walking = true;
    }
  }
}
export function nearestVillager(villagers, x, y, radius = 84) {
  let best = null, bestD = radius;
  for (const v of villagers) {
    const d = Math.hypot(v.x - x, v.y - y);
    if (d < bestD) { bestD = d; best = v; }
  }
  return best;
}
// One villager drawn oblique: shadow, coat, head, scarf, basket,
// walking bob. Shared by the world renderer for NPCs and escorts.
export function drawVillager(ctx, v, sx, sy, elapsed, scale = 1) {
  const bob = v.walking ? Math.abs(Math.sin(elapsed * 7 + v.phase)) * 4 : Math.sin(elapsed * 2 + v.phase) * 1.2;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(scale * (v.facing || 1), scale);
  ctx.fillStyle = 'rgba(30,40,30,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 4, 17, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#54453a';
  const legSwing = v.walking ? Math.sin(elapsed * 7 + v.phase) * 8 : 0;
  ctx.fillRect(-8 + legSwing * 0.5, -16 - bob, 6, 16);
  ctx.fillRect(3 - legSwing * 0.5, -16 - bob, 6, 16);
  ctx.fillStyle = v.coat;
  ctx.beginPath();
  ctx.moveTo(-13, -14 - bob); ctx.lineTo(-10, -44 - bob); ctx.lineTo(10, -44 - bob); ctx.lineTo(13, -14 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -54 - bob, 10.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a4030';
  ctx.beginPath(); ctx.arc(0, -58 - bob, 10.5, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#fdf3d8'; ctx.fillRect(-11, -46 - bob, 22, 6); // scarf
  ctx.fillStyle = '#a97c50'; ctx.fillRect(11, -30 - bob, 13, 11); // basket
  ctx.fillStyle = '#d98e32'; ctx.fillRect(12, -33 - bob, 11, 5);
  ctx.restore();
  // Name plate, readable at contact-sheet size.
  ctx.save();
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,30,25,0.75)';
  ctx.strokeText(v.name, sx, sy - 72 * scale);
  ctx.fillStyle = '#fff8e6'; ctx.fillText(v.name, sx, sy - 72 * scale);
  ctx.restore();
}
