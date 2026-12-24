// worldMap.js — the salt valley itself: six districts, twelve named
// landmarks, dirt roads, one river with two bridges, and every house,
// pine, dune and salt pan placed by a fixed seed. Pure data and pure
// functions (no canvas, no DOM) so headless tests can import this file
// and prove the world is the same on every run.

export const VALE_WIDTH = 3600;
export const VALE_HEIGHT = 2400;
export const VALE_SEED = 20261224;

// mulberry32: tiny deterministic PRNG. The whole valley layout flows
// from this one stream, so seed 1 always builds the identical world.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextValeRandom() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Each district owns a ground tint, a roof/wall palette and a signature
// prop kind, so the six regions read differently at a glance: dark pine
// forest, orange kiln terraces, pale glass sand, wet port sand, purple
// dusk hollow and salt-green marsh.
export const DISTRICTS = [
  { id: 'saltmarsh', name: 'Saltmarsh Town', x: 820, y: 1240, hue: '#e8b04b', ground: '#8fbf6a', groundDark: '#6da352', prop: 'saltpile', blurb: 'Market town of white roofs and bell towers' },
  { id: 'pinewatch', name: 'Pinewatch', x: 640, y: 430, hue: '#2e7d52', ground: '#47784e', groundDark: '#33593c', prop: 'darkpine', blurb: 'Forest watch-posts among tall pines' },
  { id: 'ember', name: 'Ember Terraces', x: 2680, y: 520, hue: '#d95f33', ground: '#cf7a45', groundDark: '#a85a30', prop: 'kiln', blurb: 'Kiln terraces glowing at dusk' },
  { id: 'glass', name: 'Glass Dunes', x: 3050, y: 1480, hue: '#e6d28a', ground: '#ecd38e', groundDark: '#d9ba6e', prop: 'crystal', blurb: 'Wind-polished dunes and buried glass' },
  { id: 'tidepool', name: 'Tidepool Port', x: 1660, y: 1980, hue: '#2a7f9e', ground: '#b7a37e', groundDark: '#97835f', prop: 'dock', blurb: 'Boats, tide charts and gull cries' },
  { id: 'lantern', name: 'Lantern Hollow', x: 2180, y: 1160, hue: '#8e5bb5', ground: '#7a6aa8', groundDark: '#5d4f8a', prop: 'violetorb', blurb: 'A hollow that lights a thousand lanterns' },
];

export const LANDMARKS = [
  { id: 'clocktower', name: 'Clocktower of Bells', district: 'saltmarsh', x: 900, y: 1080, icon: 'tower', tall: 150 },
  { id: 'cathedral', name: 'Salt Cathedral', district: 'saltmarsh', x: 660, y: 1400, icon: 'cathedral', tall: 130 },
  { id: 'windmills', name: 'Windmill Row', district: 'saltmarsh', x: 1180, y: 920, icon: 'windmill', tall: 110 },
  { id: 'arch', name: 'Sunken Arch', district: 'tidepool', x: 1420, y: 1760, icon: 'arch', tall: 80 },
  { id: 'lighthouse', name: 'Lighthouse of Nine Tides', district: 'tidepool', x: 1960, y: 2140, icon: 'lighthouse', tall: 170 },
  { id: 'kiln', name: 'The Great Kiln', district: 'ember', x: 2760, y: 420, icon: 'kiln', tall: 120 },
  { id: 'observatory', name: 'Ember Observatory', district: 'ember', x: 2440, y: 700, icon: 'dome', tall: 100 },
  { id: 'watchpine', name: 'Mother Pine', district: 'pinewatch', x: 560, y: 330, icon: 'pine', tall: 180 },
  { id: 'falls', name: 'Whisper Falls', district: 'pinewatch', x: 980, y: 560, icon: 'falls', tall: 90 },
  { id: 'glassspire', name: 'Glass Spire', district: 'glass', x: 3160, y: 1330, icon: 'spire', tall: 160 },
  { id: 'caravan', name: 'Caravan Rest', district: 'glass', x: 2820, y: 1660, icon: 'tent', tall: 70 },
  { id: 'lanterntree', name: 'Lantern Tree', district: 'lantern', x: 2180, y: 1040, icon: 'lanterntree', tall: 140 },
];

// Dirt roads as polylines between district hearts. The route ribbon
// and the full map both follow these, and every district pair is
// reachable through the graph they form.
export const ROADS = [
  { id: 'salt-pine', points: [[820, 1240], [760, 900], [700, 640], [640, 430]] },
  { id: 'salt-tide', points: [[820, 1240], [1040, 1520], [1320, 1780], [1660, 1980]] },
  { id: 'salt-lantern', points: [[820, 1240], [1240, 1160], [1600, 1180], [1900, 1150], [2180, 1160]] },
  { id: 'pine-ember', points: [[640, 430], [1150, 380], [1700, 420], [2250, 470], [2680, 520]] },
  { id: 'ember-lantern', points: [[2680, 520], [2520, 820], [2340, 1020], [2180, 1160]] },
  { id: 'lantern-glass', points: [[2180, 1160], [2560, 1300], [3050, 1480]] },
  { id: 'tide-lantern', points: [[1660, 1980], [1880, 1620], [2050, 1360], [2180, 1160]] },
  { id: 'tide-glass', points: [[1660, 1980], [2200, 2020], [2700, 1820], [3050, 1480]] },
  { id: 'ember-glass', points: [[2680, 520], [2960, 950], [3050, 1480]] },
];

// The river runs north to south with a lazy S-curve; two bridges carry
// the east-west roads over it. Walking into deep water slows you and
// pushes you back — bridges and the port shallows are the crossings.
export function riverCenterX(y) {
  return 1520 + Math.sin(y / 420) * 190 + Math.sin(y / 151) * 46;
}
export const RIVER_HALF_WIDTH = 74;
export const BRIDGES = [
  { id: 'north-bridge', name: 'North Bridge', x: riverCenterX(430), y: 430, w: 300, h: 92 },
  { id: 'hollow-bridge', name: 'Hollow Bridge', x: riverCenterX(1170), y: 1170, w: 320, h: 96 },
  { id: 'port-bridge', name: 'Port Bridge', x: riverCenterX(1980), y: 1980, w: 300, h: 92 },
];

export function isOnBridge(x, y) {
  return BRIDGES.some((b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(y - b.y) < b.h / 2);
}
export function isInRiver(x, y) {
  if (y > 2260) return false; // the sea shore at Tidepool Port
  return Math.abs(x - riverCenterX(y)) < RIVER_HALF_WIDTH && !isOnBridge(x, y);
}

const HOUSE_WALLS = ['#f6e3c5', '#f2c9a0', '#e8f0e2', '#f7d9d9', '#d9e6f2', '#fdf3d8', '#e5d4f0'];
const HOUSE_ROOFS = ['#b84a39', '#2a7f9e', '#d98e32', '#5b7f4a', '#8e5bb5', '#c25e7a', '#3e6b8e'];
// Roof palettes per district: white/red marsh, dark-green pine, kiln
// orange, pale sand, harbour teal and dusk violet.
const DISTRICT_ROOFS = {
  saltmarsh: ['#b84a39', '#fdf3d8', '#d98e32', '#c25e7a'],
  pinewatch: ['#2e5d3a', '#5a4030', '#3e6b4a', '#7a5636'],
  ember: ['#d95f33', '#b84a39', '#e08a3c', '#8a4026'],
  glass: ['#e6d28a', '#d9ba6e', '#f2e4c4', '#c9a876'],
  tidepool: ['#2a7f9e', '#3e6b8e', '#57b6cf', '#1f6f8c'],
  lantern: ['#8e5bb5', '#6a4a9e', '#b388eb', '#5d4f8a'],
};
const DISTRICT_WALLS = {
  saltmarsh: ['#fdf3d8', '#f6e3c5', '#ffffff'],
  pinewatch: ['#d9c9a8', '#c9b48a', '#e8dcc0'],
  ember: ['#f2c9a0', '#e8a878', '#f6d9b8'],
  glass: ['#fdf6e0', '#f2e4c4', '#e9d79b'],
  tidepool: ['#d9e6f2', '#fdf3d8', '#bfe3ea'],
  lantern: ['#e5d4f0', '#d9c9ec', '#f2e4f4'],
};

function distToSegment(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
  return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
}
// True when a spot sits on a road ribbon or a bridge deck (with margin),
// where scattered houses and props must never land.
export function isOnRoadOrBridge(x, y, margin = 66) {
  for (const b of BRIDGES) {
    if (Math.abs(x - b.x) < b.w / 2 + margin && Math.abs(y - b.y) < b.h / 2 + margin) return true;
  }
  for (const road of ROADS) {
    for (let i = 0; i < road.points.length - 1; i++) {
      const [ax, ay] = road.points[i], [bx, by] = road.points[i + 1];
      if (distToSegment(x, y, ax, ay, bx, by) < margin) return true;
    }
  }
  return false;
}

function scatterHouses(rng, district, count, spread) {
  const houses = [];
  const roofs = DISTRICT_ROOFS[district.id] || HOUSE_ROOFS;
  const walls = DISTRICT_WALLS[district.id] || HOUSE_WALLS;
  for (let i = 0; i < count * 4 && houses.length < count; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = 90 + rng() * spread;
    const x = district.x + Math.cos(angle) * radius;
    const y = district.y + Math.sin(angle) * radius * 0.72;
    if (isInRiver(x, y) || isOnRoadOrBridge(x, y, 72)) continue;
    houses.push({
      x, y, w: 54 + rng() * 44, h: 44 + rng() * 30,
      wall: walls[Math.floor(rng() * walls.length)],
      roof: roofs[Math.floor(rng() * roofs.length)],
      district: district.id, chimney: rng() > 0.45, awning: rng() > 0.6,
    });
  }
  return houses.sort((a, b) => a.y - b.y);
}

// Signature props per district, scattered off-road by the same seed:
// salt piles, dark pines, smoking kilns, glass crystals, harbour docks
// with tide pools, and violet lantern orbs.
function scatterDistrictProps(rng) {
  const props = [];
  for (const d of DISTRICTS) {
    let placed = 0;
    for (let i = 0; i < 90 && placed < 15; i++) {
      const angle = rng() * Math.PI * 2;
      const radius = 120 + rng() * 430;
      let x = d.x + Math.cos(angle) * radius;
      let y = d.y + Math.sin(angle) * radius * 0.74;
      if (d.id === 'tidepool' && placed % 3 === 0) {
        // Docks reach into the sea shallows south of the port.
        x = 1380 + rng() * 640; y = 2215 + rng() * 90;
      }
      if (x < 70 || x > VALE_WIDTH - 70 || y < 70 || y > VALE_HEIGHT - 60) continue;
      if (d.prop !== 'dock' || y < 2180) {
        if (isInRiver(x, y) || isOnRoadOrBridge(x, y, 58)) continue;
      }
      props.push({ kind: d.prop, district: d.id, x, y, s: 0.75 + rng() * 0.7, phase: rng() * 6.28 });
      placed++;
    }
  }
  return props.sort((a, b) => a.y - b.y);
}

function scatterNature(rng) {
  const trees = [], pines = [], rocks = [], flowers = [], saltPans = [], cacti = [];
  for (let i = 0; i < 520; i++) {
    const x = 60 + rng() * (VALE_WIDTH - 120);
    const y = 60 + rng() * (VALE_HEIGHT - 220);
    if (isInRiver(x, y)) continue;
    const nearPine = Math.hypot(x - 640, y - 430) < 620;
    const inDunes = x > 2550 && y > 1050;
    if (inDunes) { if (rng() > 0.55) cacti.push({ x, y, s: 0.7 + rng() * 0.8 }); continue; }
    if (nearPine && rng() > 0.25) pines.push({ x, y, s: 0.8 + rng() * 0.9 });
    else if (rng() > 0.35) trees.push({ x, y, s: 0.7 + rng() * 0.9, hue: rng() });
  }
  for (let i = 0; i < 130; i++) rocks.push({ x: 60 + rng() * 3480, y: 60 + rng() * 2180, s: 0.5 + rng() });
  for (let i = 0; i < 700; i++) flowers.push({ x: 40 + rng() * 3520, y: 40 + rng() * 2220, c: Math.floor(rng() * 5) });
  for (let i = 0; i < 26; i++) {
    saltPans.push({ x: 240 + rng() * 1150, y: 1450 + rng() * 620, w: 90 + rng() * 150, h: 40 + rng() * 60 });
  }
  return { trees, pines, rocks, flowers, saltPans, cacti };
}

// Lantern posts line the hollow and the roads near it; the festival
// task lights twelve of them.
export function lanternPosts() {
  const posts = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    posts.push({
      id: `lantern-${i + 1}`,
      x: 2180 + Math.cos(angle) * (150 + (i % 3) * 70),
      y: 1160 + Math.sin(angle) * (110 + (i % 3) * 52),
    });
  }
  return posts;
}

export function buildVale(seed = VALE_SEED) {
  const rng = mulberry32(seed);
  const houses = [];
  const density = { saltmarsh: 34, pinewatch: 16, ember: 20, glass: 12, tidepool: 24, lantern: 18 };
  for (const d of DISTRICTS) houses.push(...scatterHouses(rng, d, density[d.id], 330));
  const nature = scatterNature(rng);
  const boats = [
    { x: 1560, y: 2220, hue: '#b84a39', name: 'Gullwing' },
    { x: 1760, y: 2260, hue: '#2a7f9e', name: 'Nine Tides' },
    { x: 1960, y: 2210, hue: '#d98e32', name: 'Salt Runner' },
    { x: 1360, y: 2280, hue: '#5b7f4a', name: 'Marsh Hen' },
  ];
  const marketStalls = [];
  for (let i = 0; i < 10; i++) {
    marketStalls.push({
      x: 820 + Math.cos(i * 0.63) * 190, y: 1240 + Math.sin(i * 0.63) * 130,
      roof: HOUSE_ROOFS[i % HOUSE_ROOFS.length],
    });
  }
  const districtProps = scatterDistrictProps(rng);
  return {
    seed, districts: DISTRICTS, landmarks: LANDMARKS, roads: ROADS,
    bridges: BRIDGES, houses, boats, marketStalls, districtProps,
    lanterns: lanternPosts(), ...nature,
  };
}

// --- routing: nearest road node graph, Dijkstra over road vertices ---
export function roadNodes() {
  const nodes = [];
  for (const road of ROADS) for (const [x, y] of road.points) nodes.push({ x, y });
  return nodes;
}
function nearestNodeIndex(nodes, x, y) {
  let best = 0, bestD = Infinity;
  nodes.forEach((n, i) => { const d = (n.x - x) ** 2 + (n.y - y) ** 2; if (d < bestD) { bestD = d; best = i; } });
  return best;
}
export function routeBetween(fromX, fromY, toX, toY) {
  const nodes = roadNodes();
  const adjacency = nodes.map(() => []);
  let cursor = 0;
  for (const road of ROADS) {
    for (let i = 0; i < road.points.length - 1; i++) {
      const a = cursor + i, b = cursor + i + 1;
      const w = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
      adjacency[a].push({ to: b, w }); adjacency[b].push({ to: a, w });
    }
    cursor += road.points.length;
  }
  // Stitch road endpoints that meet at a district heart.
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
    if (d < 60) { adjacency[i].push({ to: j, w: d }); adjacency[j].push({ to: i, w: d }); }
  }
  const start = nearestNodeIndex(nodes, fromX, fromY);
  const goal = nearestNodeIndex(nodes, toX, toY);
  const dist = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = nodes.map(() => false);
  dist[start] = 0;
  for (let step = 0; step < nodes.length; step++) {
    let u = -1, best = Infinity;
    nodes.forEach((_, i) => { if (!done[i] && dist[i] < best) { best = dist[i]; u = i; } });
    if (u < 0) break;
    done[u] = true;
    if (u === goal) break;
    for (const edge of adjacency[u]) {
      if (dist[u] + edge.w < dist[edge.to]) { dist[edge.to] = dist[u] + edge.w; prev[edge.to] = u; }
    }
  }
  if (!Number.isFinite(dist[goal])) return [{ x: fromX, y: fromY }, { x: toX, y: toY }];
  const path = [];
  for (let at = goal; at !== -1; at = prev[at]) path.unshift({ x: nodes[at].x, y: nodes[at].y });
  return [{ x: fromX, y: fromY }, ...path, { x: toX, y: toY }];
}
export function routeLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return total;
}
export function districtAt(x, y) {
  let best = DISTRICTS[0], bestD = Infinity;
  for (const d of DISTRICTS) { const dd = Math.hypot(d.x - x, d.y - y); if (dd < bestD) { bestD = dd; best = d; } }
  return best;
}
export function landmarkById(id) { return LANDMARKS.find((l) => l.id === id) || null; }
