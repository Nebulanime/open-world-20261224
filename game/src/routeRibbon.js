// routeRibbon.js — the golden ribbon that pours along the roads from
// your feet to the active task, with chevrons flowing toward the goal
// and a beacon pillar of light standing over the target itself.
import { routeBetween, routeLength } from './worldMap.js';

export function createRouteRibbon() {
  return { points: [], targetKey: '', recomputeAt: 0, length: 0 };
}
export function updateRouteRibbon(ribbon, player, target, elapsed) {
  if (!target) { ribbon.points = []; ribbon.length = 0; return ribbon; }
  const key = `${Math.round(target.x)},${Math.round(target.y)}`;
  if (key !== ribbon.targetKey || elapsed > ribbon.recomputeAt) {
    ribbon.points = routeBetween(player.x, player.y, target.x, target.y);
    ribbon.length = routeLength(ribbon.points);
    ribbon.targetKey = key;
    ribbon.recomputeAt = elapsed + 1.6;
  } else if (ribbon.points.length) {
    ribbon.points[0] = { x: player.x, y: player.y };
  }
  return ribbon;
}
export function drawRouteRibbon(ctx, ribbon, toScreen, elapsed, windBonus = false) {
  const pts = ribbon.points;
  if (pts.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Soft golden under-glow, then the bright core.
  for (const [width, style] of [[17, 'rgba(232,176,75,0.30)'], [8, 'rgba(255,205,84,0.92)']]) {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.beginPath();
    pts.forEach((p, i) => { const s = toScreen(p.x, p.y); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); });
    ctx.stroke();
  }
  // Chevrons flowing toward the goal.
  let travelled = (elapsed * 130) % 92;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    const ux = (b.x - a.x) / (seg || 1), uy = (b.y - a.y) / (seg || 1);
    for (let d = travelled; d < seg; d += 92) {
      const s = toScreen(a.x + ux * d, a.y + uy * d);
      const ang = Math.atan2(uy, ux);
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang);
      ctx.fillStyle = '#fff3c9';
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -8); ctx.lineTo(-3, 0); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    travelled = (travelled - seg) % 92; if (travelled < 0) travelled += 92;
  }
  // Beacon pillar over the target.
  const end = pts[pts.length - 1], es = toScreen(end.x, end.y);
  const pulse = 1 + Math.sin(elapsed * 3.4) * 0.14;
  const beam = ctx.createLinearGradient(es.x, es.y - 260, es.x, es.y);
  beam.addColorStop(0, 'rgba(255,214,100,0)');
  beam.addColorStop(1, 'rgba(255,214,100,0.55)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(es.x - 15 * pulse, es.y); ctx.lineTo(es.x - 5, es.y - 260);
  ctx.lineTo(es.x + 5, es.y - 260); ctx.lineTo(es.x + 15 * pulse, es.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd664'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(es.x, es.y, 34 * pulse, 12 * pulse, 0, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#ffd664';
  ctx.beginPath(); ctx.arc(es.x, es.y - 52 - Math.sin(elapsed * 3.4) * 7, 9, 0, 6.29); ctx.fill();
  // Tailwind bonus pill floating over the ribbon near the cart.
  if (windBonus) {
    const start = toScreen(pts[0].x, pts[0].y);
    const bob = Math.sin(elapsed * 3) * 3;
    ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    const label = '~ tailwind +22%';
    const w = ctx.measureText(label).width + 30;
    const pillX = start.x + 128; // east of the cart, clear of arch label
    ctx.fillStyle = 'rgba(16,60,70,0.92)';
    ctx.beginPath(); ctx.roundRect(pillX - w / 2, start.y - 208 + bob, w, 34, 17); ctx.fill();
    ctx.strokeStyle = '#8fd0dd'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#dff6fb';
    ctx.fillText(label, pillX, start.y - 185 + bob);
  }
  ctx.restore();
}
export function drawWaypointFlag(ctx, waypoint, toScreen, elapsed) {
  if (!waypoint) return;
  const s = toScreen(waypoint.x, waypoint.y);
  ctx.save();
  ctx.strokeStyle = '#2a7f9e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - 62); ctx.stroke();
  ctx.fillStyle = '#2a7f9e';
  const wave = Math.sin(elapsed * 6) * 3;
  ctx.beginPath(); ctx.moveTo(s.x, s.y - 62); ctx.lineTo(s.x + 36, s.y - 54 + wave); ctx.lineTo(s.x, s.y - 44); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(42,127,158,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(s.x, s.y, 24, 9, 0, 0, 6.29); ctx.stroke();
  ctx.restore();
}
