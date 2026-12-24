// dayCycle.js — time of day over the vale: a four-minute full cycle
// from dawn gold through noon to lantern-lit night, plus light weather
// (sea mist, drizzle, dune wind) that drifts in on a seeded schedule.
import { mulberry32 } from './worldMap.js';

export const DAY_LENGTH_SECONDS = 240;
export function createDayCycle(startHour = 9.5) {
  return { hour: startHour, weather: 'clear', weatherTimer: 26, rng: mulberry32(777) };
}
export function advanceDayCycle(cycle, dt) {
  cycle.hour = (cycle.hour + (dt / DAY_LENGTH_SECONDS) * 24) % 24;
  cycle.weatherTimer -= dt;
  if (cycle.weatherTimer <= 0) {
    const roll = cycle.rng();
    cycle.weather = roll < 0.55 ? 'clear' : roll < 0.72 ? 'mist' : roll < 0.88 ? 'drizzle' : 'wind';
    cycle.weatherTimer = 24 + cycle.rng() * 30;
  }
  return cycle;
}
export function isNight(cycle) { return cycle.hour < 5.6 || cycle.hour > 19.4; }
export function darkness(cycle) {
  const h = cycle.hour;
  if (h > 7 && h < 17.5) return 0;
  if (h >= 17.5 && h <= 19.8) return (h - 17.5) / 2.3 * 0.56;
  if (h >= 4.8 && h <= 7) return (7 - h) / 2.2 * 0.56;
  return 0.56;
}
export function skyTint(cycle) {
  const h = cycle.hour;
  if (h > 6.4 && h < 8) return 'rgba(255,166,88,0.20)';
  if (h > 17.2 && h < 19.6) return 'rgba(255,110,64,0.24)';
  return null;
}
export function clockLabel(cycle) {
  const hh = Math.floor(cycle.hour), mm = Math.floor((cycle.hour - hh) * 60);
  const names = [[4.8, 'Night'], [7, 'Dawn'], [11.5, 'Morning'], [14, 'Midday'], [17.5, 'Afternoon'], [19.6, 'Dusk'], [24, 'Night']];
  const name = (names.find(([until]) => cycle.hour < until) || [0, 'Night'])[1];
  return `${name} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
// Stars are placed once from a seed so the night sky is stable.
export function starField(count = 170) {
  const rng = mulberry32(4242);
  return Array.from({ length: count }, () => ({ x: rng(), y: rng() * 0.62, r: 0.6 + rng() * 1.7, tw: rng() * 6.28 }));
}
export function drawNightSky(ctx, cycle, width, height, elapsed, stars) {
  const dark = darkness(cycle);
  if (dark <= 0.02) return;
  ctx.fillStyle = `rgba(10,16,48,${dark})`;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  for (const star of stars) {
    const alpha = Math.min(1, dark * 1.5) * (0.55 + 0.45 * Math.sin(elapsed * 2 + star.tw));
    ctx.fillStyle = `rgba(255,246,200,${alpha.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(star.x * width, star.y * height, star.r, 0, 6.29); ctx.fill();
  }
  // Moon with a soft halo, upper right.
  const mx = width - 150, my = 86;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 90);
  halo.addColorStop(0, 'rgba(255,244,190,0.55)'); halo.addColorStop(1, 'rgba(255,244,190,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 90, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fdf3c9'; ctx.beginPath(); ctx.arc(mx, my, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(210,190,140,0.6)';
  ctx.beginPath(); ctx.arc(mx - 9, my - 6, 6, 0, 6.29); ctx.arc(mx + 11, my + 9, 4.5, 0, 6.29); ctx.fill();
  ctx.restore();
}
export function drawWeather(ctx, cycle, width, height, elapsed) {
  if (cycle.weather === 'mist') {
    ctx.fillStyle = 'rgba(235,242,240,0.20)'; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(255,255,255,0.13)';
    for (let i = 0; i < 5; i++) {
      const y = ((elapsed * 14 + i * 170) % (height + 160)) - 80;
      ctx.beginPath(); ctx.ellipse(width / 2, y, width * 0.62, 44, 0, 0, 6.29); ctx.fill();
    }
  } else if (cycle.weather === 'drizzle') {
    ctx.strokeStyle = 'rgba(190,220,240,0.55)'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = ((i * 173 + elapsed * 260) % (width + 60)) - 30;
      const y = ((i * 97 + elapsed * 430) % (height + 40)) - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15);
    }
    ctx.stroke();
  } else if (cycle.weather === 'wind') {
    ctx.strokeStyle = 'rgba(255,250,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 26; i++) {
      const x = ((i * 211 + elapsed * 520) % (width + 240)) - 120;
      const y = 40 + ((i * 67) % (height - 80));
      ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 60, y - 9, x + 130, y);
    }
    ctx.stroke();
  }
}
