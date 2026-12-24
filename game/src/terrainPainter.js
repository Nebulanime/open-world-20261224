// terrainPainter.js — paints the oblique valley: patchwork ground per
// district, the S-curve river and its bridges, dirt roads, salt pans,
// market stalls, boats, houses with offset roofs, pines and dunes, and
// the twelve landmarks, each with its own silhouette and name label.
import { VALE_WIDTH, VALE_HEIGHT, riverCenterX, RIVER_HALF_WIDTH } from './worldMap.js';

const FLOWER_COLORS = ['#e86a92', '#ffd664', '#ffffff', '#b388eb', '#ff9f68'];
function inView(sx, sy, w, h, pad = 190) { return sx > -pad && sy > -pad && sx < w + pad && sy < h + pad; }

export function paintGround(ctx, vale, toScreen, viewW, viewH, elapsed) {
  // Base meadow, then a strong tint wash per district so each region
  // keeps its own colour: dark pine green, kiln orange, glass sand,
  // wet port sand, dusk violet and salt-marsh green.
  ctx.fillStyle = '#79b264'; ctx.fillRect(0, 0, viewW, viewH);
  for (const d of vale.districts) {
    const s = toScreen(d.x, d.y);
    const r = 700 * s.zoom;
    const grad = ctx.createRadialGradient(s.x, s.y, 40, s.x, s.y, r);
    grad.addColorStop(0, d.ground); grad.addColorStop(0.62, d.ground);
    grad.addColorStop(1, 'rgba(121,178,100,0)');
    ctx.save(); ctx.globalAlpha = 0.88; ctx.fillStyle = grad;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, r, r * 0.74, 0, 0, 6.29); ctx.fill();
    // Mottled darker patches in the district's own shade.
    ctx.globalAlpha = 0.35; ctx.fillStyle = d.groundDark || d.ground;
    for (let i = 0; i < 22; i++) {
      const a = i * 2.399, rr = (90 + (i * 137) % 480) * s.zoom;
      const px = s.x + Math.cos(a) * rr, py = s.y + Math.sin(a) * rr * 0.72;
      ctx.beginPath();
      ctx.ellipse(px, py, (46 + (i * 53) % 70) * s.zoom, (20 + (i * 29) % 30) * s.zoom, a, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
  }
  // Dune field shading in the east, sea in the south.
  const seaTop = toScreen(0, 2270).y;
  if (seaTop < viewH) {
    const sea = ctx.createLinearGradient(0, seaTop, 0, viewH);
    sea.addColorStop(0, '#3d9db8'); sea.addColorStop(1, '#1f6f8c');
    ctx.fillStyle = sea; ctx.fillRect(0, seaTop, viewW, viewH - seaTop);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3; ctx.beginPath();
    for (let x = 0; x < viewW; x += 46) {
      const y = seaTop + 12 + Math.sin(elapsed * 1.7 + x * 0.03) * 4;
      ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 6, x + 30, y);
    }
    ctx.stroke();
  }
  // Salt pans: white glittering rectangles south-west.
  for (const pan of vale.saltPans) {
    const s = toScreen(pan.x, pan.y);
    if (!inView(s.x, s.y, viewW, viewH, 260)) continue;
    ctx.fillStyle = '#f4ecd8';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, pan.w * s.zoom / 2, pan.h * s.zoom / 2, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(190,170,130,0.7)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.ellipse(s.x - pan.w * s.zoom * 0.16, s.y - 4, pan.w * s.zoom * 0.2, 5, 0, 0, 6.29); ctx.fill();
  }
  // Flowers sprinkled over meadows.
  for (const f of vale.flowers) {
    const s = toScreen(f.x, f.y);
    if (!inView(s.x, s.y, viewW, viewH, 10)) continue;
    ctx.fillStyle = FLOWER_COLORS[f.c];
    ctx.beginPath(); ctx.arc(s.x, s.y, 2.6 * s.zoom + 0.8, 0, 6.29); ctx.fill();
  }
}

export function paintRiverAndRoads(ctx, vale, toScreen, viewW, viewH, elapsed) {
  // River ribbon following the S-curve.
  ctx.save(); ctx.lineCap = 'round';
  for (const [w, style] of [[RIVER_HALF_WIDTH * 2 + 26, '#5d9e7a'], [RIVER_HALF_WIDTH * 2, '#3d9db8'], [RIVER_HALF_WIDTH * 1.15, '#57b6cf']]) {
    ctx.strokeStyle = style; ctx.lineWidth = w * toScreen(0, 0).zoom; ctx.beginPath();
    for (let y = -80; y <= 2320; y += 60) {
      const s = toScreen(riverCenterX(y), y);
      y === -80 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.x, s.y);
    }
    ctx.stroke();
  }
  // Sparkle dashes drifting downstream.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.beginPath();
  for (let i = 0; i < 26; i++) {
    const y = ((i * 197 + elapsed * 66) % 2300);
    const s = toScreen(riverCenterX(y) + Math.sin(i * 7) * 30, y);
    if (!inView(s.x, s.y, viewW, viewH, 30)) continue;
    ctx.moveTo(s.x - 13, s.y); ctx.lineTo(s.x + 13, s.y);
  }
  ctx.stroke();
  ctx.restore();
  // Dirt roads with wheel ruts.
  for (const road of vale.roads) {
    for (const [w, style] of [[44, '#c9a876'], [34, '#dcbd8a']]) {
      ctx.strokeStyle = style; ctx.lineWidth = w * toScreen(0, 0).zoom;
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      road.points.forEach(([x, y], i) => { const s = toScreen(x, y); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); });
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(160,125,80,0.55)'; ctx.lineWidth = 2.4;
    ctx.setLineDash([16, 20]); ctx.beginPath();
    road.points.forEach(([x, y], i) => { const s = toScreen(x, y); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  // Bridges: plank decks, rails and posts over the river.
  for (const b of vale.bridges) {
    const s = toScreen(b.x, b.y), z = s.zoom;
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(30,50,50,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 16 * z, b.w * z / 2, 26 * z, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#a97c50'; ctx.fillRect(-b.w * z / 2, -b.h * z / 2, b.w * z, b.h * z);
    ctx.fillStyle = '#c49a68';
    for (let x = -b.w / 2 + 8; x < b.w / 2; x += 26) ctx.fillRect(x * z, -b.h * z / 2, 17 * z, b.h * z);
    ctx.fillStyle = '#7a5636';
    ctx.fillRect(-b.w * z / 2, -b.h * z / 2 - 9 * z, b.w * z, 9 * z);
    ctx.fillRect(-b.w * z / 2, b.h * z / 2, b.w * z, 9 * z);
    ctx.fillStyle = '#5a4030';
    for (let x = -b.w / 2; x <= b.w / 2; x += 42) {
      ctx.fillRect(x * z - 4, -b.h * z / 2 - 22 * z, 8, 24 * z);
      ctx.fillRect(x * z - 4, b.h * z / 2 - 2, 8, 24 * z);
    }
    ctx.restore();
  }
}

// Signature props that make each district unmistakable: white salt
// piles, extra dark pines, smoking orange kilns, glass crystals in the
// sand, harbour docks and tide pools, violet dusk orbs.
export function paintDistrictProps(ctx, vale, toScreen, viewW, viewH, elapsed) {
  for (const prop of vale.districtProps || []) {
    const s = toScreen(prop.x, prop.y), z = s.zoom * prop.s;
    if (!inView(s.x, s.y, viewW, viewH, 150)) continue;
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(30,45,30,0.22)';
    ctx.beginPath(); ctx.ellipse(4 * z, 3, 30 * z, 8 * z, 0, 0, 6.29); ctx.fill();
    if (prop.kind === 'saltpile') {
      ctx.fillStyle = '#fdf8ea';
      ctx.beginPath(); ctx.moveTo(-30 * z, 0); ctx.lineTo(0, -34 * z); ctx.lineTo(30 * z, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(190,200,180,0.8)';
      ctx.beginPath(); ctx.moveTo(0, -34 * z); ctx.lineTo(30 * z, 0); ctx.lineTo(4 * z, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#5b8a4a'; ctx.lineWidth = 3 * z; ctx.lineCap = 'round'; ctx.beginPath();
      for (let i = -2; i <= 2; i++) { ctx.moveTo(i * 16 * z, 2); ctx.lineTo(i * 16 * z + 4 * z, -20 * z); }
      ctx.stroke();
    } else if (prop.kind === 'darkpine') {
      ctx.fillStyle = '#4a3628'; ctx.fillRect(-4 * z, -24 * z, 8 * z, 24 * z);
      const tiers = ['#122e1f', '#173d29', '#1f4d33'];
      for (let tier = 0; tier < 3; tier++) {
        ctx.fillStyle = tiers[tier];
        const w = (38 - tier * 10) * z, y = -20 * z - tier * 27 * z;
        ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(0, y - 40 * z); ctx.lineTo(w, y); ctx.closePath(); ctx.fill();
      }
    } else if (prop.kind === 'kiln') {
      ctx.fillStyle = '#c65a2e';
      ctx.beginPath(); ctx.moveTo(-34 * z, 0); ctx.quadraticCurveTo(-30 * z, -52 * z, 0, -62 * z);
      ctx.quadraticCurveTo(30 * z, -52 * z, 34 * z, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a4026'; ctx.fillRect(-7 * z, -82 * z, 14 * z, 26 * z);
      ctx.fillStyle = 'rgba(110,100,96,0.55)';
      for (let i = 0; i < 3; i++) {
        const puff = (elapsed * 0.35 + prop.phase + i / 3) % 1;
        ctx.beginPath();
        ctx.arc(Math.sin(puff * 5 + prop.phase) * 8 * z, (-88 - puff * 46) * z, (6 + puff * 13) * z, 0, 6.29);
        ctx.fill();
      }
      const glow = 0.7 + Math.sin(elapsed * 5 + prop.phase) * 0.25;
      ctx.fillStyle = `rgba(255,${130 + Math.floor(glow * 70)},36,0.95)`;
      ctx.beginPath(); ctx.moveTo(-12 * z, 0); ctx.quadraticCurveTo(0, -30 * z, 12 * z, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e08a3c';
      ctx.beginPath(); ctx.ellipse(38 * z, -4 * z, 13 * z, 7 * z, 0, 0, 6.29); ctx.fill();
    } else if (prop.kind === 'crystal') {
      // Dune ridge with a cluster of glass crystals catching the light.
      ctx.strokeStyle = 'rgba(190,155,90,0.75)'; ctx.lineWidth = 5 * z; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-52 * z, 4 * z); ctx.quadraticCurveTo(0, -14 * z, 54 * z, 2 * z); ctx.stroke();
      const shards = [[-16, 34, '#bfe3ea'], [0, 52, '#eaf7f2'], [17, 30, '#8fd0dd'], [7, 22, '#d9f2e8']];
      for (const [ox, tall, hue] of shards) {
        ctx.fillStyle = hue;
        ctx.beginPath();
        ctx.moveTo((ox - 9) * z, 0); ctx.lineTo(ox * z, -tall * z); ctx.lineTo((ox + 9) * z, 0);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(90,160,175,0.85)'; ctx.lineWidth = 1.8 * z; ctx.stroke();
      }
      const twinkle = 0.5 + 0.5 * Math.sin(elapsed * 3 + prop.phase);
      ctx.fillStyle = `rgba(255,255,255,${0.45 + twinkle * 0.5})`;
      ctx.beginPath(); ctx.arc(0, -50 * z, (2.4 + twinkle * 3) * z, 0, 6.29); ctx.fill();
    } else if (prop.kind === 'dock') {
      if (prop.y > 2180) {
        // Plank pier reaching into the sea, posts and a moored crate.
        ctx.fillStyle = '#a97c50'; ctx.fillRect(-13 * z, -6 * z, 26 * z, 86 * z);
        ctx.fillStyle = '#c49a68';
        for (let y = 0; y < 80; y += 16) ctx.fillRect(-13 * z, (-4 + y) * z, 26 * z, 9 * z);
        ctx.fillStyle = '#5a4030';
        for (const py of [6, 42, 76]) { ctx.fillRect(-19 * z, py * z, 7 * z, 18 * z); ctx.fillRect(12 * z, py * z, 7 * z, 18 * z); }
        ctx.fillStyle = '#c98a5a'; ctx.fillRect(-24 * z, -22 * z, 22 * z, 18 * z);
        ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 2 * z; ctx.strokeRect(-24 * z, -22 * z, 22 * z, 18 * z);
      } else {
        // Wet-sand tide pool with a rim of dark sand and barrels.
        ctx.fillStyle = 'rgba(120,100,70,0.65)';
        ctx.beginPath(); ctx.ellipse(0, 0, 46 * z, 17 * z, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = '#57b6cf';
        ctx.beginPath(); ctx.ellipse(0, -2 * z, 38 * z, 13 * z, 0, 0, 6.29); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.4 * z; ctx.beginPath();
        ctx.moveTo(-22 * z, -4 * z); ctx.quadraticCurveTo(0, -10 * z, 24 * z, -4 * z); ctx.stroke();
        ctx.fillStyle = '#8a5a34';
        ctx.beginPath(); ctx.ellipse(44 * z, -8 * z, 10 * z, 13 * z, 0, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.ellipse(60 * z, -5 * z, 9 * z, 11 * z, 0, 0, 6.29); ctx.fill();
      }
    } else if (prop.kind === 'violetorb') {
      // Dusk-violet shrub with a hanging lantern orb.
      ctx.fillStyle = '#4a3a72';
      ctx.beginPath(); ctx.arc(0, -16 * z, 26 * z, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(-20 * z, -8 * z, 17 * z, 0, 6.29); ctx.arc(20 * z, -9 * z, 18 * z, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#6a549e';
      ctx.beginPath(); ctx.arc(-8 * z, -26 * z, 13 * z, 0, 6.29); ctx.fill();
      const bob = Math.sin(elapsed * 2.2 + prop.phase) * 3 * z;
      const glow = ctx.createRadialGradient(14 * z, -38 * z + bob, 2, 14 * z, -38 * z + bob, 34 * z);
      glow.addColorStop(0, 'rgba(255,196,96,0.8)'); glow.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(14 * z, -38 * z + bob, 34 * z, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath(); ctx.ellipse(14 * z, -38 * z + bob, 8 * z, 10.5 * z, 0, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }
}

function paintHouse(ctx, house, s, elapsed) {
  const z = s.zoom, w = house.w * z, h = house.h * z, lift = 30 * z;
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(30,45,30,0.26)';
  ctx.beginPath(); ctx.ellipse(8 * z, 4, w * 0.62, 11 * z, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = house.wall; ctx.fillRect(-w / 2, -h, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(w / 2 - 9 * z, -h, 9 * z, h);
  // Oblique roof, offset up-left so the house reads three-dimensional.
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(-w / 2 - 7 * z, -h); ctx.lineTo(-w / 4 - 7 * z, -h - lift);
  ctx.lineTo(w / 4 + 4 * z, -h - lift); ctx.lineTo(w / 2 + 7 * z, -h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.moveTo(-w / 4 - 7 * z, -h - lift); ctx.lineTo(w / 4 + 4 * z, -h - lift);
  ctx.lineTo(w / 4 - 4 * z, -h - lift + 8 * z); ctx.lineTo(-w / 4 - 12 * z, -h - lift + 8 * z);
  ctx.closePath(); ctx.fill();
  if (house.chimney) {
    ctx.fillStyle = '#9a8a7a'; ctx.fillRect(w * 0.22, -h - lift - 12 * z, 11 * z, 18 * z);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    const puff = (elapsed * 0.5 + house.x * 0.01) % 1;
    ctx.beginPath(); ctx.arc(w * 0.22 + 6 * z + puff * 10, -h - lift - 18 * z - puff * 22, (4 + puff * 7) * z, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#6b4a30'; ctx.fillRect(-7 * z, -24 * z, 14 * z, 24 * z); // door
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(-w / 2 + 8 * z, -h + 12 * z, 13 * z, 13 * z);
  ctx.fillRect(w / 2 - 21 * z, -h + 12 * z, 13 * z, 13 * z);
  if (house.awning) {
    ctx.fillStyle = house.roof;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -26 * z); ctx.lineTo(w / 2, -26 * z); ctx.lineTo(w / 2 - 6 * z, -16 * z); ctx.lineTo(-w / 2 + 6 * z, -16 * z);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function paintTree(ctx, tree, s, pine) {
  const z = s.zoom * tree.s;
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(30,45,30,0.25)';
  ctx.beginPath(); ctx.ellipse(6 * z, 3, 24 * z, 7 * z, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6b4a30'; ctx.fillRect(-4 * z, -26 * z, 8 * z, 26 * z);
  if (pine) {
    // Pinewatch pines are near-black green, much darker than meadow trees.
    const tiers = ['#173d29', '#1f4d33', '#27633f'];
    for (let tier = 0; tier < 3; tier++) {
      ctx.fillStyle = tiers[tier];
      const w = (40 - tier * 10) * z, y = -22 * z - tier * 26 * z;
      ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(0, y - 38 * z); ctx.lineTo(w, y); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.moveTo(0, -22 * z - 52 * z - 38 * z); ctx.lineTo(14 * z, -74 * z); ctx.lineTo(0, -74 * z); ctx.closePath(); ctx.fill();
  } else {
    const greens = ['#4e9a4e', '#5da653', '#6fb35a', '#8fbf6a'];
    ctx.fillStyle = greens[Math.floor(tree.hue * 4) % 4];
    ctx.beginPath(); ctx.arc(0, -46 * z, 30 * z, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(-20 * z, -34 * z, 20 * z, 0, 6.29); ctx.arc(20 * z, -34 * z, 21 * z, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(-10 * z, -56 * z, 13 * z, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e86a92';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(Math.sin(i * 2.4 + tree.hue * 9) * 20 * z, -44 * z + Math.cos(i * 1.9) * 13 * z, 3 * z, 0, 6.29); ctx.fill(); }
  }
  ctx.restore();
}

export function paintNature(ctx, vale, toScreen, viewW, viewH) {
  for (const rock of vale.rocks) {
    const s = toScreen(rock.x, rock.y);
    if (!inView(s.x, s.y, viewW, viewH, 60)) continue;
    ctx.fillStyle = '#9a958c';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 15 * rock.s * s.zoom, 10 * rock.s * s.zoom, 0.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.ellipse(s.x - 4, s.y - 4, 7 * rock.s * s.zoom, 4 * rock.s * s.zoom, 0.4, 0, 6.29); ctx.fill();
  }
  for (const cactus of vale.cacti) {
    const s = toScreen(cactus.x, cactus.y), z = s.zoom * cactus.s;
    if (!inView(s.x, s.y, viewW, viewH, 60)) continue;
    ctx.strokeStyle = '#4e8a5a'; ctx.lineWidth = 11 * z; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y - 44 * z);
    ctx.moveTo(s.x, s.y - 26 * z); ctx.lineTo(s.x - 15 * z, s.y - 26 * z); ctx.lineTo(s.x - 15 * z, s.y - 38 * z);
    ctx.moveTo(s.x, s.y - 20 * z); ctx.lineTo(s.x + 15 * z, s.y - 20 * z); ctx.lineTo(s.x + 15 * z, s.y - 34 * z);
    ctx.stroke();
    ctx.fillStyle = '#e86a92'; ctx.beginPath(); ctx.arc(s.x, s.y - 48 * z, 5 * z, 0, 6.29); ctx.fill();
  }
  const sorted = [
    ...vale.trees.map((t) => ({ ...t, pine: false })),
    ...vale.pines.map((t) => ({ ...t, pine: true })),
  ].sort((a, b) => a.y - b.y);
  for (const tree of sorted) {
    const s = toScreen(tree.x, tree.y);
    if (inView(s.x, s.y, viewW, viewH)) paintTree(ctx, tree, s, tree.pine);
  }
}

export function paintSettlement(ctx, vale, toScreen, viewW, viewH, elapsed) {
  for (const stall of vale.marketStalls) {
    const s = toScreen(stall.x, stall.y), z = s.zoom;
    if (!inView(s.x, s.y, viewW, viewH, 120)) continue;
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.fillStyle = 'rgba(30,45,30,0.25)'; ctx.beginPath(); ctx.ellipse(0, 3, 34 * z, 9 * z, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#a97c50'; ctx.fillRect(-28 * z, -22 * z, 56 * z, 22 * z);
    ctx.fillStyle = '#e86a92'; ctx.fillRect(-24 * z, -30 * z, 12 * z, 9 * z);
    ctx.fillStyle = '#ffd664'; ctx.fillRect(-8 * z, -30 * z, 12 * z, 9 * z);
    ctx.fillStyle = '#7fb069'; ctx.fillRect(8 * z, -30 * z, 12 * z, 9 * z);
    ctx.fillStyle = stall.roof;
    ctx.beginPath(); ctx.moveTo(-36 * z, -34 * z); ctx.lineTo(0, -56 * z); ctx.lineTo(36 * z, -34 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(-12 * z, -45 * z); ctx.lineTo(0, -56 * z); ctx.lineTo(12 * z, -45 * z); ctx.lineTo(6 * z, -39 * z); ctx.lineTo(-6 * z, -39 * z); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  const houses = [...vale.houses].sort((a, b) => a.y - b.y);
  for (const house of houses) {
    const s = toScreen(house.x, house.y);
    if (inView(s.x, s.y, viewW, viewH)) paintHouse(ctx, house, s, elapsed);
  }
  for (const boat of vale.boats) {
    const s = toScreen(boat.x, boat.y), z = s.zoom;
    if (!inView(s.x, s.y, viewW, viewH, 160)) continue;
    const bob = Math.sin(elapsed * 1.6 + boat.x) * 3;
    ctx.save(); ctx.translate(s.x, s.y + bob);
    ctx.fillStyle = boat.hue;
    ctx.beginPath(); ctx.moveTo(-52 * z, 0); ctx.lineTo(-38 * z, 20 * z); ctx.lineTo(38 * z, 20 * z); ctx.lineTo(56 * z, -4 * z); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 4 * z;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -78 * z); ctx.stroke();
    ctx.fillStyle = '#fdf6e0';
    ctx.beginPath(); ctx.moveTo(3 * z, -76 * z); ctx.quadraticCurveTo(38 * z, -44 * z, 4 * z, -8 * z); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8b04b';
    ctx.beginPath(); ctx.moveTo(0, -78 * z); ctx.lineTo(26 * z, -72 * z); ctx.lineTo(0, -65 * z); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

// --- the twelve landmarks, each its own silhouette ---
export function paintLandmark(ctx, landmark, s, elapsed, lit) {
  const z = s.zoom;
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(30,45,30,0.28)';
  ctx.beginPath(); ctx.ellipse(10 * z, 5, 52 * z, 13 * z, 0, 0, 6.29); ctx.fill();
  const stone = '#d8cdb4', stoneDark = '#b3a586';
  switch (landmark.icon) {
    case 'tower': { // Clocktower of Bells
      ctx.fillStyle = stone; ctx.fillRect(-26 * z, -150 * z, 52 * z, 150 * z);
      ctx.fillStyle = stoneDark; ctx.fillRect(12 * z, -150 * z, 14 * z, 150 * z);
      ctx.fillStyle = '#b84a39';
      ctx.beginPath(); ctx.moveTo(-36 * z, -150 * z); ctx.lineTo(0, -196 * z); ctx.lineTo(36 * z, -150 * z); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fdf6e0'; ctx.beginPath(); ctx.arc(0, -126 * z, 19 * z, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 3 * z; ctx.stroke();
      const swing = Math.sin(elapsed * 1.4) * 0.5;
      ctx.beginPath(); ctx.moveTo(0, -126 * z); ctx.lineTo(Math.sin(swing) * 13 * z, -126 * z - Math.cos(swing) * 13 * z); ctx.stroke();
      ctx.fillStyle = '#e8b04b'; ctx.beginPath(); ctx.arc(0, -92 * z, 11 * z, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#6b4a30'; ctx.fillRect(-10 * z, -34 * z, 20 * z, 34 * z);
      break;
    }
    case 'cathedral': {
      ctx.fillStyle = '#f2ead6'; ctx.fillRect(-58 * z, -86 * z, 116 * z, 86 * z);
      ctx.fillStyle = '#e3d5b8'; ctx.fillRect(-58 * z, -86 * z, 24 * z, 86 * z); ctx.fillRect(34 * z, -86 * z, 24 * z, 86 * z);
      ctx.fillStyle = '#2a7f9e';
      ctx.beginPath(); ctx.moveTo(-66 * z, -86 * z); ctx.lineTo(0, -138 * z); ctx.lineTo(66 * z, -86 * z); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8b04b'; ctx.lineWidth = 4 * z;
      ctx.beginPath(); ctx.moveTo(0, -162 * z); ctx.lineTo(0, -134 * z); ctx.moveTo(-10 * z, -152 * z); ctx.lineTo(10 * z, -152 * z); ctx.stroke();
      ctx.fillStyle = '#57b6cf'; ctx.beginPath(); ctx.arc(0, -70 * z, 17 * z, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#e86a92'; ctx.beginPath(); ctx.arc(0, -70 * z, 9 * z, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#6b4a30';
      ctx.beginPath(); ctx.moveTo(-14 * z, 0); ctx.lineTo(-14 * z, -36 * z); ctx.quadraticCurveTo(0, -50 * z, 14 * z, -36 * z); ctx.lineTo(14 * z, 0); ctx.closePath(); ctx.fill();
      break;
    }
    case 'windmill': {
      for (let m = -1; m <= 1; m++) {
        ctx.save(); ctx.translate(m * 86 * z, Math.abs(m) * 16 * z); ctx.scale(1 - Math.abs(m) * 0.18, 1 - Math.abs(m) * 0.18);
        ctx.fillStyle = '#f2ead6';
        ctx.beginPath(); ctx.moveTo(-24 * z, 0); ctx.lineTo(-15 * z, -104 * z); ctx.lineTo(15 * z, -104 * z); ctx.lineTo(24 * z, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#b84a39';
        ctx.beginPath(); ctx.moveTo(-20 * z, -104 * z); ctx.lineTo(0, -128 * z); ctx.lineTo(20 * z, -104 * z); ctx.closePath(); ctx.fill();
        ctx.save(); ctx.translate(0, -112 * z); ctx.rotate(elapsed * 0.55 + m);
        ctx.fillStyle = '#fdf6e0';
        for (let b = 0; b < 4; b++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-4 * z, -56 * z, 13 * z, 52 * z); }
        ctx.restore();
        ctx.fillStyle = '#6b4a30'; ctx.fillRect(-8 * z, -28 * z, 16 * z, 28 * z);
        ctx.restore();
      }
      break;
    }
    case 'arch': {
      ctx.strokeStyle = '#8a9a9e'; ctx.lineWidth = 26 * z;
      ctx.beginPath(); ctx.arc(0, 6 * z, 62 * z, Math.PI, 6.29); ctx.stroke();
      ctx.strokeStyle = '#aebec2'; ctx.lineWidth = 10 * z;
      ctx.beginPath(); ctx.arc(0, 6 * z, 62 * z, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-44 * z + i * 22 * z, 8 * z + Math.sin(elapsed * 2 + i) * 2, 4 * z, 0, 6.29); ctx.fill(); }
      break;
    }
    case 'lighthouse': {
      for (let band = 0; band < 5; band++) {
        ctx.fillStyle = band % 2 ? '#f6f0e0' : '#b84a39';
        const y0 = -band * 32 * z, w0 = (30 - band * 2.4) * z;
        ctx.beginPath();
        ctx.moveTo(-w0, y0); ctx.lineTo(-w0 + 2.4 * z, y0 - 32 * z); ctx.lineTo(w0 - 2.4 * z, y0 - 32 * z); ctx.lineTo(w0, y0);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#33424e'; ctx.fillRect(-17 * z, -178 * z, 34 * z, 20 * z);
      ctx.fillStyle = lit ? '#ffe98a' : '#fdf3c9';
      ctx.beginPath(); ctx.arc(0, -168 * z, 10 * z, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#33424e';
      ctx.beginPath(); ctx.moveTo(-20 * z, -178 * z); ctx.lineTo(0, -202 * z); ctx.lineTo(20 * z, -178 * z); ctx.closePath(); ctx.fill();
      if (lit) {
        const sweep = Math.sin(elapsed * 0.7);
        const beam = ctx.createLinearGradient(0, -168 * z, sweep * 320 * z, -120 * z);
        beam.addColorStop(0, 'rgba(255,233,138,0.5)'); beam.addColorStop(1, 'rgba(255,233,138,0)');
        ctx.fillStyle = beam;
        ctx.beginPath(); ctx.moveTo(0, -168 * z); ctx.lineTo(sweep * 330 * z, -196 * z); ctx.lineTo(sweep * 330 * z, -96 * z); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#6b4a30'; ctx.fillRect(-8 * z, -30 * z, 16 * z, 30 * z);
      break;
    }
    case 'kiln': {
      ctx.fillStyle = '#b85c38';
      ctx.beginPath(); ctx.moveTo(-58 * z, 0); ctx.quadraticCurveTo(-52 * z, -96 * z, 0, -112 * z);
      ctx.quadraticCurveTo(52 * z, -96 * z, 58 * z, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a4026'; ctx.fillRect(-11 * z, -146 * z, 22 * z, 44 * z);
      ctx.fillStyle = 'rgba(120,110,105,0.55)';
      for (let i = 0; i < 3; i++) {
        const puff = (elapsed * 0.4 + i / 3) % 1;
        ctx.beginPath(); ctx.arc(Math.sin(puff * 5) * 9 * z, (-152 - puff * 56) * z, (8 + puff * 15) * z, 0, 6.29); ctx.fill();
      }
      const glow = 0.65 + Math.sin(elapsed * 5) * 0.2;
      ctx.fillStyle = `rgba(255,${140 + Math.floor(glow * 60)},40,0.95)`;
      ctx.beginPath(); ctx.moveTo(-20 * z, 0); ctx.quadraticCurveTo(0, -52 * z, 20 * z, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe98a';
      ctx.beginPath(); ctx.moveTo(-9 * z, 0); ctx.quadraticCurveTo(0, -30 * z, 9 * z, 0); ctx.closePath(); ctx.fill();
      break;
    }
    case 'dome': {
      ctx.fillStyle = stone; ctx.fillRect(-46 * z, -58 * z, 92 * z, 58 * z);
      ctx.fillStyle = '#3e6b8e';
      ctx.beginPath(); ctx.arc(0, -58 * z, 48 * z, Math.PI, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(-16 * z, -82 * z, 15 * z, 0, 6.29); ctx.fill();
      ctx.save(); ctx.translate(16 * z, -96 * z); ctx.rotate(-0.62);
      ctx.fillStyle = '#c9a06a'; ctx.fillRect(0, -7 * z, 66 * z, 14 * z);
      ctx.fillStyle = '#8a5a34'; ctx.fillRect(56 * z, -9 * z, 12 * z, 18 * z);
      ctx.restore();
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(-32 * z, -40 * z, 14 * z, 16 * z); ctx.fillRect(18 * z, -40 * z, 14 * z, 16 * z);
      ctx.fillStyle = '#6b4a30'; ctx.fillRect(-9 * z, -30 * z, 18 * z, 30 * z);
      break;
    }
    case 'pine': {
      ctx.fillStyle = '#5a4030'; ctx.fillRect(-10 * z, -60 * z, 20 * z, 60 * z);
      ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 9 * z; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -52 * z); ctx.lineTo(-44 * z, -86 * z); ctx.moveTo(0, -64 * z); ctx.lineTo(42 * z, -100 * z); ctx.stroke();
      ctx.fillStyle = '#27633f';
      for (let tier = 0; tier < 4; tier++) {
        const w = (84 - tier * 17) * z, y = -58 * z - tier * 40 * z;
        ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(0, y - 62 * z); ctx.lineTo(w, y); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#e8b04b';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(Math.sin(i * 2.7) * 44 * z, (-96 - (i % 4) * 34) * z, 4.4 * z, 0, 6.29); ctx.fill();
      }
      break;
    }
    case 'falls': {
      ctx.fillStyle = '#8a958c';
      ctx.beginPath(); ctx.moveTo(-66 * z, 0); ctx.lineTo(-40 * z, -104 * z); ctx.lineTo(38 * z, -104 * z); ctx.lineTo(66 * z, 0); ctx.closePath(); ctx.fill();
      const flow = ctx.createLinearGradient(0, -104 * z, 0, 0);
      flow.addColorStop(0, '#bfe8f4'); flow.addColorStop(1, '#57b6cf');
      ctx.fillStyle = flow; ctx.fillRect(-17 * z, -104 * z, 34 * z, 104 * z);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3 * z; ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const x = (-12 + i * 8) * z, off = (elapsed * 130 + i * 31) % 96;
        ctx.moveTo(x, (-100 + off) * z); ctx.lineTo(x, (-78 + off) * z);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.ellipse(0, 4 * z, 42 * z, 10 * z, 0, 0, 6.29); ctx.fill();
      break;
    }
    case 'spire': {
      const glass = ctx.createLinearGradient(-30 * z, 0, 30 * z, -190 * z);
      glass.addColorStop(0, '#bfe3ea'); glass.addColorStop(0.5, '#eaf7f2'); glass.addColorStop(1, '#8fd0dd');
      ctx.fillStyle = glass;
      ctx.beginPath(); ctx.moveTo(-32 * z, 0); ctx.lineTo(-7 * z, -196 * z); ctx.lineTo(12 * z, -150 * z); ctx.lineTo(30 * z, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(90,160,175,0.8)'; ctx.lineWidth = 2.4 * z; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      const twinkle = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
      ctx.beginPath(); ctx.arc(-2 * z, -168 * z, (3 + twinkle * 4) * z, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(10 * z, -96 * z, (2 + twinkle * 3) * z, 0, 6.29); ctx.fill();
      break;
    }
    case 'tent': {
      for (const [tx, hue] of [[-58, '#d98e32'], [0, '#b84a39'], [58, '#2a7f9e']]) {
        ctx.fillStyle = hue;
        ctx.beginPath(); ctx.moveTo((tx - 42) * z, 0); ctx.lineTo(tx * z, -62 * z); ctx.lineTo((tx + 42) * z, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath(); ctx.moveTo((tx - 12) * z, 0); ctx.lineTo(tx * z, -34 * z); ctx.lineTo((tx + 12) * z, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fdf3d8';
        ctx.beginPath(); ctx.moveTo(tx * z, -62 * z); ctx.lineTo((tx + 20) * z, -56 * z); ctx.lineTo(tx * z, -49 * z); ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'lanterntree': {
      ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 13 * z; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6 * z, -70 * z, -4 * z, -116 * z);
      ctx.moveTo(-4 * z, -92 * z); ctx.quadraticCurveTo(-52 * z, -116 * z, -76 * z, -142 * z);
      ctx.moveTo(-4 * z, -104 * z); ctx.quadraticCurveTo(44 * z, -128 * z, 72 * z, -150 * z);
      ctx.stroke();
      ctx.fillStyle = '#3f7d4a';
      ctx.beginPath(); ctx.arc(0, -152 * z, 62 * z, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.arc(-58 * z, -128 * z, 40 * z, 0, 6.29); ctx.arc(58 * z, -132 * z, 42 * z, 0, 6.29); ctx.fill();
      const lanternHues = ['#ffb84d', '#e86a92', '#ffd664', '#8fd0dd', '#b388eb'];
      for (let i = 0; i < 16; i++) {
        const lx = Math.sin(i * 2.39) * 74 * z, ly = (-116 - (i % 5) * 19 - Math.abs(Math.sin(i)) * 22) * z;
        if (lit) {
          const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 26 * z);
          glow.addColorStop(0, 'rgba(255,190,90,0.75)'); glow.addColorStop(1, 'rgba(255,190,90,0)');
          ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 26 * z, 0, 6.29); ctx.fill();
        }
        ctx.fillStyle = lanternHues[i % lanternHues.length];
        ctx.beginPath(); ctx.ellipse(lx, ly, 8 * z, 10.5 * z, 0, 0, 6.29); ctx.fill();
        ctx.fillStyle = 'rgba(90,60,20,0.8)'; ctx.fillRect(lx - 4 * z, ly - 13 * z, 8 * z, 3.4 * z);
      }
      break;
    }
    default: break;
  }
  ctx.restore();
  // Name label above every landmark, bold enough for a contact sheet.
  // Labels never clip at the canvas edge, never hide under the top HUD
  // (compass / task card / banner strip) and never cover the player:
  // off-view landmarks get no label, top-edge labels drop below the
  // landmark base, and the cathedral label shifts left of the road.
  if (s.x < -30 || s.x > 1310 || s.y < -60 || s.y > 742) return;
  ctx.save();
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(landmark.name).width + 20;
  const dx = landmark.id === 'cathedral' ? -54 : landmark.id === 'lanterntree' ? -78 : 0;
  let labelX = Math.max(w / 2 + 8, Math.min(1280 - w / 2 - 8, s.x + dx));
  let labelY = s.y - (landmark.tall + 34) * z;
  if (labelY < 134) {
    // Top-edge landmark: if its base is barely on screen, skip the
    // label entirely (no peeking behind compass/minimap); otherwise
    // park the label beside the tower, below the banner strip.
    if (s.y < 175) { ctx.restore(); return; }
    labelX = Math.max(w / 2 + 8, Math.min(1280 - w / 2 - 8, s.x + w / 2 + 34));
    labelY = Math.max(152, s.y - 72);
  }
  labelY = Math.max(30, Math.min(648, labelY));
  ctx.fillStyle = 'rgba(18,34,36,0.78)';
  ctx.beginPath(); ctx.roundRect(labelX - w / 2, labelY - 19, w, 27, 8); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.fillText(landmark.name, labelX, labelY);
  ctx.restore();
}

export function paintLanternPosts(ctx, vale, toScreen, litSet, elapsed, night) {
  for (const post of vale.lanterns) {
    const s = toScreen(post.x, post.y), z = s.zoom;
    const lit = litSet.has(post.id) || night;
    ctx.save(); ctx.translate(s.x, s.y);
    ctx.strokeStyle = '#4a3628'; ctx.lineWidth = 5 * z;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -62 * z); ctx.lineTo(18 * z, -62 * z); ctx.stroke();
    if (lit) {
      const glow = ctx.createRadialGradient(20 * z, -48 * z, 2, 20 * z, -48 * z, 58 * z);
      glow.addColorStop(0, 'rgba(255,196,96,0.85)'); glow.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(20 * z, -48 * z, 58 * z, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = lit ? '#ffb84d' : '#cbbfa5';
    ctx.beginPath(); ctx.ellipse(20 * z, -48 * z, 10 * z, 13 * z, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#7a5636'; ctx.lineWidth = 2 * z; ctx.stroke();
    if (lit) {
      ctx.fillStyle = '#fff3c9';
      ctx.beginPath(); ctx.ellipse(20 * z, -48 * z + Math.sin(elapsed * 7 + post.x) * 1.6, 4.4 * z, 6.4 * z, 0, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }
}
export { VALE_WIDTH, VALE_HEIGHT };
