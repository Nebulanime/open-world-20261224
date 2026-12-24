// minimapHud.js — the always-on minimap in the corner, the compass
// ribbon along the top, and the full-screen parchment map (M) that
// draws all six districts, twelve landmark icons with names, the
// dashed golden route, a legend and the player's position.
import { VALE_WIDTH, VALE_HEIGHT, riverCenterX } from './worldMap.js';

const LANDMARK_GLYPHS = {
  tower: 'T', cathedral: '+', windmill: '*', arch: 'A', lighthouse: 'L',
  kiln: 'K', dome: 'O', pine: 'P', falls: '~', spire: 'D', tent: '^', lanterntree: 'Y',
};
function panel(ctx, x, y, w, h, r = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
export function drawMinimap(ctx, vale, player, target, waypoint, elapsed, night = false) {
  const x = 1024, y = 18, w = 238, h = 162;
  ctx.save();
  ctx.fillStyle = night ? 'rgba(10,16,40,0.92)' : 'rgba(16,34,38,0.88)';
  panel(ctx, x - 5, y - 5, w + 10, h + 34, 16); ctx.fill();
  ctx.strokeStyle = '#e8b04b'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.save(); panel(ctx, x, y, w, h, 10); ctx.clip();
  // The minimap darkens with the vale at night; district tints stay
  // recognisable in their night shades.
  ctx.fillStyle = night ? '#24382e' : '#8fbf6a'; ctx.fillRect(x, y, w, h);
  const mx = (wx) => x + (wx / VALE_WIDTH) * w;
  const my = (wy) => y + (wy / VALE_HEIGHT) * h;
  for (const d of vale.districts) {
    ctx.save(); ctx.globalAlpha = night ? 0.5 : 0.48;
    ctx.fillStyle = night ? d.groundDark : d.ground;
    ctx.beginPath(); ctx.ellipse(mx(d.x), my(d.y), 37, 27, 0, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = night ? '#173f5e' : '#3d9db8'; ctx.fillRect(x, y + h * 0.93, w, h * 0.07);
  if (night) { ctx.fillStyle = 'rgba(10,16,48,0.34)'; ctx.fillRect(x, y, w, h); }
  ctx.strokeStyle = night ? '#2a6b8c' : '#57b6cf'; ctx.lineWidth = 5; ctx.beginPath();
  for (let wy = 0; wy <= VALE_HEIGHT; wy += 120) {
    const px = mx(riverCenterX(wy)), py = my(wy);
    wy === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.strokeStyle = night ? 'rgba(170,140,100,0.8)' : 'rgba(220,189,138,0.95)'; ctx.lineWidth = 2.6; ctx.beginPath();
  for (const road of vale.roads) {
    road.points.forEach(([rx, ry], i) => { i ? ctx.lineTo(mx(rx), my(ry)) : ctx.moveTo(mx(rx), my(ry)); });
  }
  ctx.stroke();
  for (const d of vale.districts) {
    ctx.fillStyle = d.hue; ctx.beginPath(); ctx.arc(mx(d.x), my(d.y), 6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff8e6'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  for (const l of vale.landmarks) {
    ctx.fillStyle = '#5a4030'; ctx.font = '11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(LANDMARK_GLYPHS[l.icon] || '•', mx(l.x), my(l.y) + 4);
  }
  if (waypoint) {
    ctx.fillStyle = '#2a7f9e';
    ctx.beginPath(); ctx.moveTo(mx(waypoint.x), my(waypoint.y) - 9); ctx.lineTo(mx(waypoint.x) + 6, my(waypoint.y)); ctx.lineTo(mx(waypoint.x), my(waypoint.y) + 9); ctx.lineTo(mx(waypoint.x) - 6, my(waypoint.y)); ctx.closePath(); ctx.fill();
  }
  if (target) {
    const pulse = 5 + Math.sin(elapsed * 4) * 1.8;
    ctx.strokeStyle = '#ffd664'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(mx(target.x), my(target.y), pulse + 4, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffd664'; ctx.beginPath(); ctx.arc(mx(target.x), my(target.y), 4.4, 0, 6.29); ctx.fill();
  }
  // Player arrow.
  ctx.save(); ctx.translate(mx(player.x), my(player.y)); ctx.rotate(player.facingAngle || 0);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-7, -6.4); ctx.lineTo(-3.6, 0); ctx.lineTo(-7, 6.4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#16323a'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SALTROAD VALE · M map', x + w / 2, y + h + 22);
  ctx.restore();
}

export function drawCompass(ctx, player, target) {
  const cx = 640, y = 16, w = 430;
  ctx.save();
  ctx.fillStyle = 'rgba(16,34,38,0.82)'; panel(ctx, cx - w / 2, y, w, 40, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(232,176,75,0.8)'; ctx.lineWidth = 1.8; ctx.stroke();
  const heading = ((player.facingAngle || 0) * 180 / Math.PI + 360) % 360;
  const points = [[0, 'E'], [45, 'SE'], [90, 'S'], [135, 'SW'], [180, 'W'], [225, 'NW'], [270, 'N'], [315, 'NE']];
  ctx.textAlign = 'center';
  for (const [deg, label] of points) {
    let rel = ((deg - heading + 540) % 360) - 180;
    if (Math.abs(rel) > 82) continue;
    const px = cx + rel * 2.45;
    ctx.fillStyle = label.length === 1 ? '#ffe9a8' : 'rgba(255,248,230,0.75)';
    ctx.font = `bold ${label.length === 1 ? 20 : 14}px system-ui, sans-serif`;
    ctx.fillText(label, px, y + 27);
  }
  if (target) {
    const bearing = Math.atan2(target.y - player.y, target.x - player.x) * 180 / Math.PI;
    let rel = ((bearing - heading + 540) % 360) - 180;
    rel = Math.max(-82, Math.min(82, rel));
    ctx.fillStyle = '#ffd664';
    ctx.beginPath();
    ctx.moveTo(cx + rel * 2.45, y + 6); ctx.lineTo(cx + rel * 2.45 - 7, y + 17); ctx.lineTo(cx + rel * 2.45 + 7, y + 17);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(cx, y + 33); ctx.lineTo(cx - 6, y + 24); ctx.lineTo(cx + 6, y + 24); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawFullMap(ctx, vale, player, target, routePoints, waypoint, elapsed, doneCount, totalTasks) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,22,28,0.72)'; ctx.fillRect(0, 0, 1280, 720);
  const x = 66, y = 44, w = 1148, h = 632;
  ctx.fillStyle = '#f2e4c4'; panel(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = '#a97c50'; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = 'rgba(169,124,80,0.5)'; ctx.lineWidth = 2;
  panel(ctx, x + 14, y + 14, w - 28, h - 28, 16); ctx.stroke();
  const mx = (wx) => x + 44 + (wx / VALE_WIDTH) * (w - 88);
  const my = (wy) => y + 92 + (wy / VALE_HEIGHT) * (h - 168);
  // District ground blobs.
  for (const d of vale.districts) {
    const grad = ctx.createRadialGradient(mx(d.x), my(d.y), 8, mx(d.x), my(d.y), 128);
    grad.addColorStop(0, d.ground); grad.addColorStop(1, 'rgba(242,228,196,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(mx(d.x), my(d.y), 128, 92, 0, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#57b6cf';
  ctx.beginPath(); ctx.ellipse(mx(1800), my(2330), 330, 30, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#1f6f8c'; ctx.font = 'bold italic 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('~ the Nine-Tide Sea ~', mx(1800), my(2330) + 6);
  // River.
  ctx.strokeStyle = '#3d9db8'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.beginPath();
  for (let wy = 0; wy <= 2280; wy += 70) {
    const px = mx(riverCenterX(wy)), py = my(wy);
    wy === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = '#1f6f8c'; ctx.font = 'bold italic 16px Georgia, serif';
  ctx.save(); ctx.translate(mx(riverCenterX(760)) - 26, my(760)); ctx.rotate(Math.PI / 2.25);
  ctx.fillText('River Brine', 0, 0); ctx.restore();
  // Roads.
  ctx.strokeStyle = '#c9a876'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.beginPath();
  for (const road of vale.roads) road.points.forEach(([rx, ry], i) => { i ? ctx.lineTo(mx(rx), my(ry)) : ctx.moveTo(mx(rx), my(ry)); });
  ctx.stroke();
  ctx.strokeStyle = '#dcbd8a'; ctx.lineWidth = 3.4; ctx.beginPath();
  for (const road of vale.roads) road.points.forEach(([rx, ry], i) => { i ? ctx.lineTo(mx(rx), my(ry)) : ctx.moveTo(mx(rx), my(ry)); });
  ctx.stroke();
  // Bridges.
  for (const b of vale.bridges) {
    ctx.fillStyle = '#8a5a34';
    ctx.fillRect(mx(b.x) - 22, my(b.y) - 6, 44, 12);
    ctx.fillStyle = '#5a4030'; ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(b.name, mx(b.x), my(b.y) - 12);
  }
  // Dashed golden route to the target.
  if (routePoints && routePoints.length > 1) {
    ctx.strokeStyle = '#d98e1e'; ctx.lineWidth = 5; ctx.setLineDash([13, 9]);
    ctx.lineDashOffset = -elapsed * 42; ctx.beginPath();
    routePoints.forEach((p, i) => { i ? ctx.lineTo(mx(p.x), my(p.y)) : ctx.moveTo(mx(p.x), my(p.y)); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  // District labels — big and unmissable, nudged per district so they
  // never collide with landmark names or the player marker:
  // Saltmarsh rises clear of Clocktower/YOU, Tidepool rises clear of
  // the Sunken Arch label.
  const DISTRICT_LABEL_NUDGE = {
    saltmarsh: [0, -80], tidepool: [26, -76], pinewatch: [0, -46],
    ember: [0, -46], glass: [0, -46], lantern: [0, -46],
  };
  for (const d of vale.districts) {
    const [ndx, ndy] = DISTRICT_LABEL_NUDGE[d.id] || [0, -44];
    ctx.font = 'bold 25px Georgia, serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(242,228,196,0.92)';
    const label = d.name.toUpperCase();
    ctx.strokeText(label, mx(d.x) + ndx, my(d.y) + ndy);
    ctx.fillStyle = '#4a3628'; ctx.fillText(label, mx(d.x) + ndx, my(d.y) + ndy);
    ctx.fillStyle = d.hue; ctx.beginPath(); ctx.arc(mx(d.x), my(d.y), 9, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#4a3628'; ctx.lineWidth = 2.2; ctx.stroke();
  }
  // Landmark icons + names. A few names flip to the left of their icon
  // or drop below it where the default right-side label would collide
  // (Sunken Arch vs TIDEPOOL PORT, Clocktower vs SALTMARSH TOWN).
  const LANDMARK_LABEL_SIDE = { arch: 'left', clocktower: 'below', caravan: 'right' };
  ctx.textAlign = 'left';
  for (const l of vale.landmarks) {
    const px = mx(l.x), py = my(l.y);
    ctx.fillStyle = '#fff8e6'; ctx.beginPath(); ctx.arc(px, py, 13, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#a97c50'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#7a4a2b'; ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(LANDMARK_GLYPHS[l.icon] || '•', px, py + 5);
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(242,228,196,0.95)';
    const side = LANDMARK_LABEL_SIDE[l.id] || 'right';
    let lx = px + 16, ly = py + 5;
    ctx.textAlign = 'left';
    if (side === 'left') { ctx.textAlign = 'right'; lx = px - 16; }
    if (side === 'below') { ctx.textAlign = 'center'; lx = px + 58; ly = py + 30; }
    ctx.strokeText(l.name, lx, ly);
    ctx.fillStyle = '#3d2c1e'; ctx.fillText(l.name, lx, ly);
  }
  if (waypoint) {
    ctx.fillStyle = '#2a7f9e'; ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('F', mx(waypoint.x), my(waypoint.y));
  }
  if (target) {
    const pulse = 15 + Math.sin(elapsed * 4) * 3.4;
    ctx.strokeStyle = '#d98e1e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(mx(target.x), my(target.y), pulse, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#d98e1e'; ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('*', mx(target.x), my(target.y) + 8);
  }
  // Player: teal dot with a YOU pill offset down-right, so it never
  // sits under a district or landmark label.
  ctx.save(); ctx.translate(mx(player.x), my(player.y));
  ctx.fillStyle = '#1f7a8c'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.fillStyle = '#1f7a8c';
  ctx.beginPath(); ctx.roundRect(20, 14, 48, 24, 12); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('YOU', 44, 31);
  ctx.restore();
  // Title + legend.
  ctx.fillStyle = '#4a3628'; ctx.textAlign = 'center';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.fillText('SALTROAD VALE', 640, y + 52);
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.fillStyle = '#7a5a3a';
  ctx.fillText(`6 districts · 12 landmarks · ${doneCount}/${totalTasks} tasks done · M or Esc to close`, 640, y + 78);
  ctx.textAlign = 'left'; ctx.font = 'bold 15.5px system-ui, sans-serif'; ctx.fillStyle = '#4a3628';
  const legend = [['#d98e1e', '* active task + route'], ['#1f7a8c', 'o you'], ['#2a7f9e', 'F your waypoint'], ['#8a5a34', '= bridge'], ['#3d9db8', '~ River Brine']];
  legend.forEach(([hue, text], i) => {
    ctx.fillStyle = hue; ctx.fillText(text, x + 36, y + h - 108 + i * 21);
  });
  // Compass rose.
  ctx.save(); ctx.translate(x + w - 78, y + 96);
  ctx.strokeStyle = '#a97c50'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, 6.29); ctx.stroke();
  ctx.fillStyle = '#b84a39';
  ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(8, 0); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a3628'; ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', 0, -46);
  ctx.restore();
  ctx.restore();
}
