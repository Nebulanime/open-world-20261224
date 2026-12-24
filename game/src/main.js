// main.js — SALTROAD VALE: an open world in one coastal salt valley.
// Six districts, twelve landmarks and eighteen tasks crossed on foot
// or by wind-cart, with a golden route ribbon, minimap, full map,
// task journal, villagers, day/night and weather. Canvas 1280x720,
// ES modules, no network and no library. Title screen shows the
// living valley behind it; finishing all 18 tasks lights the Lantern
// Festival, after which free-roam continues.
import { buildVale, districtAt, isInRiver, isOnBridge, mulberry32, VALE_WIDTH, VALE_HEIGHT, LANDMARKS } from './worldMap.js';
import { TASKS, createJournal, activeTask, advanceTask, doneCount, allTasksDone } from './taskJournal.js';
import { paintGround, paintRiverAndRoads, paintDistrictProps, paintNature, paintSettlement, paintLandmark, paintLanternPosts } from './terrainPainter.js';
import { createVillagers, advanceVillagers, nearestVillager, drawVillager } from './npcVillagers.js';
import { createWindCart, boardCart, leaveCart, driveCart, cartKnots, drawWindCart } from './windCart.js';
import { createDayCycle, advanceDayCycle, isNight, skyTint, clockLabel, starField, drawNightSky, drawWeather } from './dayCycle.js';
import { createRouteRibbon, updateRouteRibbon, drawRouteRibbon, drawWaypointFlag } from './routeRibbon.js';
import { drawMinimap, drawCompass, drawFullMap } from './minimapHud.js';
import { createInput, moveVector, wasPressed, endInputFrame } from './input.js';
import { createSoundScape, wakeSound, playStep, playPickup, playCoin, playBell, playSail, playGull, playLantern, toggleMute, advanceMelody } from './soundScape.js';
import { loreFor, DISTRICT_GREETINGS } from './landmarkLore.js';
import { parseShotParams, applyShotScene } from './shots.js';

const VIEW_W = 1280, VIEW_H = 720;
const canvas = document.getElementById('vale');
const ctx = canvas.getContext('2d');
const { shot, seed } = parseShotParams(window.location.search);
const vale = buildVale(seed === 1 ? 20261224 : seed * 7919);
const input = createInput(canvas);
const sound = createSoundScape();
const stars = starField();

const state = {
  started: false, paused: false, frozen: false, shotMode: null,
  showMap: false, showJournal: false, festival: false, festivalGlow: false,
  elapsed: 8, banner: '', bannerSub: '', bannerUntil: 0,
  toast: '', toastUntil: 0, dialog: null, dialogUntil: 0,
  waypoint: null, litLanterns: new Set(), checkpoints: [], pickups: [],
  taskOverride: null, routeTargetOverride: null, districtId: 'saltmarsh',
  camera: { x: 850, y: 1210, zoom: 0.92, peekX: 0, peekY: 0 },
  player: {
    x: 820, y: 1300, facing: 1, facingAngle: -0.5, walking: false,
    running: false, inCart: false, stamina: 100, hop: 0, hopV: 0, stepTimer: 0,
  },
  cart: createWindCart(892, 1340),
  journal: createJournal(),
  cycle: createDayCycle(9.5),
  villagers: createVillagers(),
  ribbon: createRouteRibbon(),
};
if (shot) {
  applyShotScene(state, shot);
  if (shot === 'cover') state.routeTargetOverride = { x: 900, y: 1080 };
  if (shot === 'night') {
    state.villagers.slice(0, 7).forEach((v, i) => {
      v.x = 2180 + Math.cos(i * 0.9) * 150; v.y = 1170 + Math.sin(i * 0.9) * 96;
      v.homeX = v.x; v.homeY = v.y; v.tx = v.x; v.ty = v.y;
    });
  }
  if (shot === 'cover') {
    state.villagers.slice(0, 6).forEach((v, i) => {
      v.x = 730 + i * 58; v.y = 1210 + (i % 3) * 74;
      v.homeX = v.x; v.homeY = v.y; v.tx = v.x; v.ty = v.y;
    });
  }
}
spawnTaskProps();
if (shot === 'cart') state.checkpoints = [{ x: 1745, y: 1988 }, { x: 1985, y: 2045 }];

function currentTask() {
  if (state.taskOverride !== null && !state.journal.done[state.taskOverride]) {
    const t = TASKS[state.taskOverride];
    return { ...t, index: state.taskOverride, progress: state.journal.progress[state.taskOverride] };
  }
  return activeTask(state.journal);
}
function taskTarget(task) {
  if (!task) return state.waypoint;
  if (task.kind === 'race' && state.checkpoints.length) return state.checkpoints[0];
  if ((task.kind === 'collect' || task.kind === 'lanterns') && state.pickups.length) {
    let best = state.pickups[0], bestD = Infinity;
    for (const p of state.pickups) {
      if (p.taken) continue;
      const d = Math.hypot(p.x - state.player.x, p.y - state.player.y);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }
  return { x: task.x, y: task.y };
}
// Pickups and checkpoints for the active task, seeded so they sit in
// the same places every visit.
function spawnTaskProps() {
  const task = currentTask();
  state.pickups = []; state.checkpoints = [];
  if (!task) return;
  const rng = mulberry32(1000 + task.index * 131);
  if (task.kind === 'collect') {
    for (let i = 0; i < task.need; i++) {
      const a = rng() * Math.PI * 2, r = 130 + rng() * 330;
      state.pickups.push({
        x: clamp(task.x + Math.cos(a) * r, 70, VALE_WIDTH - 70),
        y: clamp(task.y + Math.sin(a) * r * 0.72, 70, VALE_HEIGHT - 160),
        taken: i < task.progress, kind: task.id,
      });
    }
  } else if (task.kind === 'race') {
    for (let i = 0; i < task.need; i++) {
      const a = (i / task.need) * Math.PI * 2 + 0.5;
      state.checkpoints.push({
        x: clamp(task.x + Math.cos(a) * (300 + i * 90), 90, VALE_WIDTH - 90),
        y: clamp(task.y + Math.sin(a) * (210 + i * 60), 90, VALE_HEIGHT - 180),
      });
    }
    state.checkpoints = state.checkpoints.slice(task.progress);
  } else if (task.kind === 'lanterns') {
    state.pickups = vale.lanterns.map((l) => ({ x: l.x, y: l.y, taken: state.litLanterns.has(l.id), lanternId: l.id }));
  }
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function toScreen(wx, wy) {
  const c = state.camera;
  return {
    x: (wx - c.x) * c.zoom + VIEW_W / 2 + c.peekX,
    y: (wy - c.y) * c.zoom + VIEW_H / 2 + c.peekY,
    zoom: c.zoom,
  };
}
function screenToWorld(sx, sy) {
  const c = state.camera;
  return { x: (sx - VIEW_W / 2 - c.peekX) / c.zoom + c.x, y: (sy - VIEW_H / 2 - c.peekY) / c.zoom + c.y };
}
function showBanner(title, sub, seconds = 4) {
  state.banner = title; state.bannerSub = sub; state.bannerUntil = state.elapsed + seconds;
}
function showToast(text, seconds = 3.4) { state.toast = text; state.toastUntil = state.elapsed + seconds; }

function completeActiveTask(event) {
  playBell(sound); playCoin(sound);
  showBanner('TASK COMPLETE', `${event.task.title} · +${event.coins} coins`, 4.2);
  state.taskOverride = null;
  if (event.festival || allTasksDone(state.journal)) {
    state.festival = true; state.festivalGlow = true;
    state.cycle.hour = 21.0;
    for (const l of vale.lanterns) state.litLanterns.add(l.id);
    state.player.x = 2118; state.player.y = 1230;
    showBanner('THE LANTERN FESTIVAL', 'All 18 tasks done — the whole vale glows. Free-roam continues!', 9);
  }
  spawnTaskProps();
}
function progressEvent(event) {
  if (event.type === 'complete') completeActiveTask(event);
  else if (event.type === 'progress') {
    playPickup(sound);
    showToast(`${event.task.title.split(' ').slice(0, 3).join(' ')}… ${event.progress}/${event.task.need}`);
  }
}

function interact() {
  const p = state.player, task = currentTask();
  if (p.inCart) { leaveCart(state.cart, p); showToast('You step down from the wind-cart.'); return; }
  // Lantern lighting first when close to an unlit post.
  for (const post of vale.lanterns) {
    if (!state.litLanterns.has(post.id) && Math.hypot(post.x - p.x, post.y - p.y) < 78) {
      state.litLanterns.add(post.id); playLantern(sound);
      if (task && task.kind === 'lanterns') { progressEvent(advanceTask(state.journal)); spawnTaskProps(); }
      else showToast('A lantern blooms with warm light.');
      return;
    }
  }
  const villager = nearestVillager(state.villagers, p.x, p.y);
  if (villager) {
    state.dialog = { name: villager.name, text: villager.line };
    state.dialogUntil = state.elapsed + 4.6;
    playPickup(sound);
    return;
  }
  for (const landmark of LANDMARKS) {
    if (Math.hypot(landmark.x - p.x, landmark.y - p.y) < 96) {
      state.dialog = { name: landmark.name, text: loreFor(landmark.id) };
      state.dialogUntil = state.elapsed + 5.2;
      return;
    }
  }
  if (Math.hypot(state.cart.x - p.x, state.cart.y - p.y) < 96) {
    boardCart(state.cart, p); playSail(sound);
    showToast('Aboard the wind-cart — WASD to sail the roads, E to step down.');
    return;
  }
  showToast('Nothing here — follow the golden ribbon.');
}

function update(dt) {
  if (state.frozen) return;
  state.elapsed += dt;
  const p = state.player;
  // Global keys.
  if (wasPressed(input, 'Enter') && !state.started) { state.started = true; wakeSound(sound); showBanner('SALTROAD VALE', 'Follow the golden ribbon — M map · J journal · E talk / cart', 4.5); }
  if (wasPressed(input, 'm')) { state.showMap = !state.showMap; state.showJournal = false; }
  if (wasPressed(input, 'j')) { state.showJournal = !state.showJournal; state.showMap = false; }
  if (wasPressed(input, 'n')) showToast(toggleMute(sound) ? 'Sound off (N)' : 'Sound on (N)');
  if (wasPressed(input, 'p') || wasPressed(input, 'Escape')) {
    if (state.showMap || state.showJournal) { state.showMap = false; state.showJournal = false; }
    else state.paused = !state.paused;
  }
  if (input.wheel) state.camera.zoom = clamp(state.camera.zoom - input.wheel * 0.09, 0.55, 1.5);
  if (input.click && state.started && !state.showMap) {
    const w = screenToWorld(input.click.x, input.click.y);
    state.waypoint = { x: clamp(w.x, 40, VALE_WIDTH - 40), y: clamp(w.y, 40, VALE_HEIGHT - 40) };
    showToast('Waypoint set — blue flag on map and minimap.');
    wakeSound(sound);
  }
  if (!state.started || state.paused || state.showMap || state.showJournal) {
    advanceVillagers(state.villagers, dt * 0.6, p, state.elapsed);
    return;
  }
  wakeSoundOnAnyKey();
  if (wasPressed(input, 'e')) interact();
  if (wasPressed(input, ' ') && p.hop === 0 && !p.inCart) { p.hopV = 330; playStep(sound, true); }
  if (p.hopV !== 0 || p.hop > 0) {
    p.hop += p.hopV * dt; p.hopV -= 1150 * dt;
    if (p.hop <= 0) { p.hop = 0; p.hopV = 0; }
  }
  const move = moveVector(input);
  p.running = input.keys.has('Shift') && p.stamina > 2 && !p.inCart;
  if (p.inCart) {
    driveCart(state.cart, move, dt, state.cycle.weather);
    p.x = state.cart.x; p.y = state.cart.y;
    p.facingAngle = state.cart.angle; p.facing = Math.cos(state.cart.angle) < 0 ? -1 : 1;
    p.walking = state.cart.speed > 24;
    if (state.cart.speed > 300 && Math.random() < dt * 0.5) playSail(sound);
  } else if (move.moving) {
    const inWater = isInRiver(p.x, p.y);
    const speed = (p.running ? 345 : 205) * (inWater ? 0.42 : 1);
    p.x += move.x * speed * dt; p.y += move.y * speed * dt * 0.9;
    p.facingAngle = Math.atan2(move.y, move.x);
    p.facing = move.x < -0.1 ? -1 : move.x > 0.1 ? 1 : p.facing;
    p.walking = true;
    p.stamina = clamp(p.stamina + (p.running ? -26 : 15) * dt, 0, 100);
    p.stepTimer -= dt * (p.running ? 1.7 : 1);
    if (p.stepTimer <= 0) { playStep(sound, p.running); p.stepTimer = 0.34; }
    if (inWater && !isOnBridge(p.x, p.y)) showToast('The River Brine is deep — use a bridge!', 1.2);
  } else {
    p.walking = false;
    p.stamina = clamp(p.stamina + 20 * dt, 0, 100);
  }
  p.x = clamp(p.x, 46, VALE_WIDTH - 46);
  p.y = clamp(p.y, 46, VALE_HEIGHT - 60);
  state.cart.x = clamp(state.cart.x, 46, VALE_WIDTH - 46);
  state.cart.y = clamp(state.cart.y, 46, VALE_HEIGHT - 60);
  // Soft house collision.
  if (!p.inCart) for (const house of vale.houses) {
    const dx = p.x - house.x, dy = p.y - house.y;
    if (Math.abs(dx) < house.w / 2 + 12 && Math.abs(dy) < house.h / 2 + 8) {
      if (Math.abs(dx) > Math.abs(dy)) p.x = house.x + Math.sign(dx || 1) * (house.w / 2 + 12);
      else p.y = house.y + Math.sign(dy || 1) * (house.h / 2 + 8);
    }
  }
  // Escort: the named villager follows while their task is active.
  const task = currentTask();
  for (const v of state.villagers) v.escort = null;
  if (task && task.kind === 'escort') {
    const who = task.id === 'escort-astronomer' ? 'Ilya' : 'Mara';
    const v = state.villagers.find((x) => x.name === who);
    if (v && Math.hypot(v.x - p.x, v.y - p.y) < 340) v.escort = true;
    else if (v) { v.x += (p.x - v.x) * dt * 0.04; v.y += (p.y - v.y) * dt * 0.04; }
  }
  advanceVillagers(state.villagers, dt, p, state.elapsed);
  advanceDayCycle(state.cycle, dt);
  advanceMelody(sound, dt, state.festival);
  if (districtAt(p.x, p.y).id === 'tidepool' && Math.random() < dt * 0.14) playGull(sound);
  // District greeting toast on entering a new district.
  const district = districtAt(p.x, p.y);
  if (district.id !== state.districtId && Math.hypot(district.x - p.x, district.y - p.y) < 430) {
    state.districtId = district.id;
    showToast(DISTRICT_GREETINGS[district.id], 3.8);
  }
  checkTaskProgress(task);
  // Camera follows with a gentle lead; drag peeks, then eases back.
  const lead = p.inCart ? 90 : 34;
  const tx = p.x + Math.cos(p.facingAngle) * lead, ty = p.y + Math.sin(p.facingAngle) * lead * 0.7 - 24;
  state.camera.x += (tx - state.camera.x) * Math.min(1, dt * 3.2);
  state.camera.y += (ty - state.camera.y) * Math.min(1, dt * 3.2);
  state.camera.peekX = clamp(state.camera.peekX + input.dragX, -190, 190);
  state.camera.peekY = clamp(state.camera.peekY + input.dragY, -130, 130);
  if (!input.mouseDown) { state.camera.peekX *= 0.94; state.camera.peekY *= 0.94; }
}
function wakeSoundOnAnyKey() { if (input.keys.size) wakeSound(sound); }

function checkTaskProgress(task) {
  if (!task) return;
  const p = state.player;
  if (task.kind === 'collect' || task.kind === 'lanterns') {
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      if (Math.hypot(pickup.x - p.x, pickup.y - p.y) < (task.kind === 'lanterns' ? 62 : 52)) {
        pickup.taken = true;
        if (pickup.lanternId) { state.litLanterns.add(pickup.lanternId); playLantern(sound); }
        progressEvent(advanceTask(state.journal));
        if (state.journal.done[task.index]) return;
      }
    }
  } else if (task.kind === 'race') {
    const gate = state.checkpoints[0];
    if (gate && Math.hypot(gate.x - p.x, gate.y - p.y) < 86) {
      state.checkpoints.shift();
      progressEvent(advanceTask(state.journal));
    }
  } else if (Math.hypot(task.x - p.x, task.y - p.y) < 92) {
    progressEvent(advanceTask(state.journal));
  }
  if (state.waypoint && Math.hypot(state.waypoint.x - p.x, state.waypoint.y - p.y) < 54) {
    state.waypoint = null; playCoin(sound); showToast('Waypoint reached.');
  }
}

// --- drawing ---
function drawPlayer() {
  const p = state.player;
  if (p.inCart) return; // drawn as the cart driver
  const s = toScreen(p.x, p.y);
  const bob = p.walking ? Math.abs(Math.sin(state.elapsed * (p.running ? 11 : 8))) * 5 : Math.sin(state.elapsed * 2.2) * 1.4;
  const hopLift = p.hop;
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(30,40,30,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 5, 19 - hopLift * 0.05, 7, 0, 0, 6.29); ctx.fill();
  ctx.scale(p.facing, 1);
  ctx.translate(0, -hopLift);
  const legSwing = p.walking ? Math.sin(state.elapsed * (p.running ? 11 : 8)) * 10 : 0;
  ctx.fillStyle = '#3d4a5a';
  ctx.fillRect(-9 + legSwing * 0.55, -18 - bob, 7, 18);
  ctx.fillRect(3 - legSwing * 0.55, -18 - bob, 7, 18);
  ctx.fillStyle = '#5a4030';
  ctx.fillRect(-10 + legSwing * 0.55, -4 - bob, 10, 5);
  ctx.fillRect(2 - legSwing * 0.55, -4 - bob, 10, 5);
  // Teal traveller coat with gold trim and a satchel.
  ctx.fillStyle = '#1f7a8c';
  ctx.beginPath();
  ctx.moveTo(-15, -16 - bob); ctx.lineTo(-12, -50 - bob); ctx.lineTo(12, -50 - bob); ctx.lineTo(15, -16 - bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b04b'; ctx.fillRect(-12, -34 - bob, 24, 5);
  ctx.fillStyle = '#a97c50'; ctx.fillRect(-22, -40 - bob, 13, 16);
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -61 - bob, 12, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4a3226';
  ctx.beginPath(); ctx.arc(0, -65 - bob, 12, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#e8b04b';
  ctx.beginPath(); ctx.ellipse(0, -70 - bob, 17, 5.5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#b84a39'; ctx.fillRect(-13, -54 - bob, 26, 7); // scarf
  ctx.restore();
  ctx.save();
  ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,30,25,0.78)';
  ctx.strokeText('YOU', s.x, s.y - 88 - hopLift);
  ctx.fillStyle = '#ffe9a8'; ctx.fillText('YOU', s.x, s.y - 88 - hopLift);
  ctx.restore();
}
function drawPickupsAndGates() {
  const task = currentTask();
  if (!task) return;
  if (task.kind === 'collect') {
    for (const pickup of state.pickups) {
      if (pickup.taken) continue;
      const s = toScreen(pickup.x, pickup.y);
      const bob = Math.sin(state.elapsed * 3.4 + pickup.x) * 5;
      ctx.save(); ctx.translate(s.x, s.y + bob);
      const glow = ctx.createRadialGradient(0, -16, 2, 0, -16, 34);
      glow.addColorStop(0, 'rgba(255,214,100,0.8)'); glow.addColorStop(1, 'rgba(255,214,100,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -16, 34, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#ffd664';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 8 : 17, a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        i ? ctx.lineTo(Math.cos(a) * r, -16 + Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, -16 + Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b8860b'; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
  }
  if (task.kind === 'race') {
    state.checkpoints.forEach((gate, i) => {
      const s = toScreen(gate.x, gate.y);
      ctx.save(); ctx.translate(s.x, s.y);
      ctx.strokeStyle = i === 0 ? '#ffd664' : 'rgba(255,248,230,0.75)';
      ctx.lineWidth = i === 0 ? 7 : 4;
      ctx.beginPath(); ctx.arc(0, -54, 46, 0, 6.29); ctx.stroke();
      ctx.fillStyle = i === 0 ? '#b84a39' : '#7a8a8e';
      ctx.beginPath(); ctx.moveTo(-46, -96); ctx.lineTo(-46, -12); ctx.lineTo(-34, -12); ctx.lineTo(-34, -96); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(34, -96); ctx.lineTo(34, -12); ctx.lineTo(46, -12); ctx.lineTo(46, -96); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#16323a'; ctx.font = 'bold 21px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(task.progress + i + 1), 0, -47);
      ctx.restore();
    });
  }
}
function drawFestivalFireworks() {
  if (!state.festivalGlow) return;
  const rng = mulberry32(Math.floor(state.elapsed * 0.8) + 5);
  for (let burst = 0; burst < 3; burst++) {
    const cx = 180 + rng() * 920, cy = 70 + rng() * 190;
    const phase = (state.elapsed * 0.8 + burst * 0.37) % 1;
    const hues = ['#ffd664', '#e86a92', '#8fd0dd', '#b388eb'];
    ctx.fillStyle = hues[burst % hues.length];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const r = phase * 88;
      ctx.globalAlpha = Math.max(0.25, 1 - phase);
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r + phase * phase * 34, 4.2, 0, 6.29); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
function wrapText(text, maxWidth) {
  const words = text.split(' '), lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > maxWidth && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}
function drawHud() {
  const task = currentTask();
  const target = taskTarget(task);
  // Task card, top-left — big type for small contact sheets.
  ctx.save();
  ctx.fillStyle = 'rgba(16,34,38,0.88)';
  ctx.beginPath(); ctx.roundRect(18, 18, 452, 128, 16); ctx.fill();
  ctx.strokeStyle = '#e8b04b'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = '#ffd664'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(task ? `» TASK ${task.index + 1} OF 18 · ${task.kind.toUpperCase()}` : '» ALL 18 TASKS COMPLETE', 38, 46);
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 21px system-ui, sans-serif';
  const title = task ? task.title : 'The Lantern Festival — free-roam the vale!';
  wrapText(title, 412).slice(0, 2).forEach((line, i) => ctx.fillText(line, 38, 76 + i * 25));
  ctx.font = 'bold 16.5px system-ui, sans-serif'; ctx.fillStyle = '#bfe3ea';
  if (task) {
    const dist = target ? Math.round(Math.hypot(target.x - state.player.x, target.y - state.player.y) / 10) : 0;
    const prog = task.need > 1 ? ` · ${task.progress}/${task.need}` : '';
    // A tailwind while carting is named on the card, compactly.
    const wind = state.player.inCart && state.cycle.weather === 'wind';
    ctx.fillText(wind
      ? `→ ${task.targetName}${prog} · ${dist} m · ${task.coins}c · ~ wind +22%`
      : `→ ${task.targetName}${prog} · ${dist} m · reward ${task.coins} coins`, 38, 132);
  } else ctx.fillText('Every lantern lit. The vale is yours.', 38, 132);
  ctx.restore();
  // Coins, stamina, clock — bottom-left. The panel is wide enough for
  // three-digit coins plus clock and weather, clock right-aligned so
  // nothing ever clips at the panel edge.
  ctx.save();
  ctx.fillStyle = 'rgba(16,34,38,0.88)';
  ctx.beginPath(); ctx.roundRect(18, 612, 376, 90, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(232,176,75,0.85)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd664'; ctx.beginPath(); ctx.arc(48, 642, 13, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8a5a00'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.beginPath(); ctx.arc(48, 642, 6, 0, 6.29); ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 21px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`${state.journal.coins} coins`, 70, 650);
  ctx.font = 'bold 14.5px system-ui, sans-serif'; ctx.fillStyle = '#bfe3ea'; ctx.textAlign = 'right';
  ctx.fillText(`${clockLabel(state.cycle)}${state.cycle.weather !== 'clear' ? ` · ${state.cycle.weather}` : ''}${sound.muted ? ' · muted' : ''}`, 374, 650);
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(38, 664, 336, 15, 7); ctx.fill();
  ctx.fillStyle = state.player.stamina > 26 ? '#7fb069' : '#e86a5a';
  ctx.beginPath(); ctx.roundRect(38, 664, 336 * state.player.stamina / 100, 15, 7); ctx.fill();
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(state.player.inCart
    ? `WIND-CART · ${cartKnots(state.cart)} knots${state.cycle.weather === 'wind' ? ' · ~ wind +22%' : ''} — E to step down`
    : 'STAMINA · Shift to run', 38, 696);
  ctx.restore();
  drawCompass(ctx, state.player, target);
  drawMinimap(ctx, vale, state.player, target, state.waypoint, state.elapsed, isNight(state.cycle));
  // Controls strip, bottom-right.
  ctx.save();
  ctx.fillStyle = 'rgba(16,34,38,0.78)';
  ctx.beginPath(); ctx.roundRect(806, 664, 456, 40, 12); ctx.fill();
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 15.5px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('WASD · E talk/cart · M map · J journal · click = waypoint', 1034, 690);
  ctx.restore();
  // Interact prompt.
  const prompt = interactPrompt();
  if (prompt && state.started && !state.showMap && !state.showJournal) {
    ctx.save();
    ctx.font = 'bold 19px system-ui, sans-serif';
    const w = ctx.measureText(prompt).width + 44;
    ctx.fillStyle = 'rgba(16,34,38,0.92)';
    ctx.beginPath(); ctx.roundRect(640 - w / 2, 556, w, 42, 21); ctx.fill();
    ctx.strokeStyle = '#ffd664'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#fff8e6'; ctx.textAlign = 'center';
    ctx.fillText(prompt, 640, 584);
    ctx.restore();
  }
  if (state.toast && state.elapsed < state.toastUntil) {
    ctx.save();
    ctx.font = 'bold 19px system-ui, sans-serif';
    const w = ctx.measureText(state.toast).width + 48;
    ctx.fillStyle = 'rgba(22,50,58,0.92)';
    ctx.beginPath(); ctx.roundRect(640 - w / 2, 606, w, 42, 21); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
    ctx.fillText(state.toast, 640, 634);
    ctx.restore();
  }
  if (state.dialog && state.elapsed < state.dialogUntil) {
    ctx.save();
    ctx.fillStyle = 'rgba(253,246,224,0.97)';
    ctx.beginPath(); ctx.roundRect(300, 486, 680, 104, 18); ctx.fill();
    ctx.strokeStyle = '#a97c50'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#b84a39'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(state.dialog.name, 330, 520);
    ctx.fillStyle = '#3d2c1e'; ctx.font = '19px Georgia, serif';
    wrapText(`“${state.dialog.text}”`, 620).slice(0, 2).forEach((line, i) => ctx.fillText(line, 330, 550 + i * 25));
    ctx.restore();
  }
  if (state.banner && (state.frozen || state.elapsed < state.bannerUntil)) {
    // Location banner lives in a narrow strip directly below the
    // compass (x 484–1004, y 62–118): it can never cover the compass,
    // the task card (ends x 470) or the minimap (starts x 1019).
    // Title and subtitle auto-fit inside the strip.
    ctx.save(); ctx.textAlign = 'center';
    const stripX = 484, stripW = 520, stripCx = stripX + stripW / 2;
    ctx.fillStyle = 'rgba(16,34,38,0.86)';
    ctx.beginPath(); ctx.roundRect(stripX, 62, stripW, 56, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(232,176,75,0.85)'; ctx.lineWidth = 2.2; ctx.stroke();
    let titleSize = 30;
    ctx.font = `bold ${titleSize}px Georgia, serif`;
    while (ctx.measureText(state.banner).width > stripW - 36 && titleSize > 17) {
      titleSize -= 1; ctx.font = `bold ${titleSize}px Georgia, serif`;
    }
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.banner, stripCx, state.bannerSub ? 93 : 100);
    if (state.bannerSub) {
      let subSize = 15;
      ctx.font = `bold ${subSize}px system-ui, sans-serif`;
      while (ctx.measureText(state.bannerSub).width > stripW - 30 && subSize > 10.5) {
        subSize -= 0.5; ctx.font = `bold ${subSize}px system-ui, sans-serif`;
      }
      ctx.fillStyle = '#fff8e6';
      ctx.fillText(state.bannerSub, stripCx, 112);
    }
    ctx.restore();
  }
}
function interactPrompt() {
  const p = state.player;
  if (p.inCart) return 'E — step down from the wind-cart';
  for (const post of vale.lanterns) {
    if (!state.litLanterns.has(post.id) && Math.hypot(post.x - p.x, post.y - p.y) < 78) return 'E — light this lantern';
  }
  const v = nearestVillager(state.villagers, p.x, p.y);
  if (v) return `E — talk to ${v.name}`;
  if (Math.hypot(state.cart.x - p.x, state.cart.y - p.y) < 96) return 'E — board the wind-cart';
  for (const l of LANDMARKS) if (Math.hypot(l.x - p.x, l.y - p.y) < 96) return `E — read about ${l.name}`;
  return null;
}
function drawJournal() {
  ctx.save();
  ctx.fillStyle = 'rgba(10,22,28,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#f2e4c4';
  ctx.beginPath(); ctx.roundRect(190, 36, 900, 648, 22); ctx.fill();
  ctx.strokeStyle = '#a97c50'; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#4a3628'; ctx.textAlign = 'center';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('TASK JOURNAL', 640, 90);
  ctx.font = 'bold 17px system-ui, sans-serif'; ctx.fillStyle = '#7a5a3a';
  ctx.fillText(`${doneCount(state.journal)} of 18 tasks done · ${state.journal.coins} coins · J or Esc to close`, 640, 118);
  ctx.textAlign = 'left';
  TASKS.forEach((task, i) => {
    const col = i < 9 ? 0 : 1, row = i % 9;
    const x = 238 + col * 448, y = 158 + row * 57;
    const done = state.journal.done[i];
    const active = currentTask() && currentTask().index === i;
    if (active) {
      ctx.fillStyle = 'rgba(255,214,100,0.5)';
      ctx.beginPath(); ctx.roundRect(x - 14, y - 26, 428, 50, 10); ctx.fill();
    }
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = done ? '#5b7f4a' : active ? '#b84a39' : '#8a7a66';
    ctx.fillText(done ? 'x' : active ? '*' : 'o', x, y);
    ctx.font = 'bold 15.5px system-ui, sans-serif';
    ctx.fillStyle = done ? 'rgba(74,54,40,0.55)' : '#3d2c1e';
    wrapText(task.title, 372).slice(0, 2).forEach((line, li) => ctx.fillText(line, x + 30, y + li * 19));
    ctx.font = 'bold 13px system-ui, sans-serif'; ctx.fillStyle = '#8a6a45';
    ctx.fillText(`${task.kind} · ${task.coins} coins${task.need > 1 ? ` · ${state.journal.progress[i]}/${task.need}` : ''}`, x + 30, y + 40);
  });
  ctx.restore();
}
function drawTitle() {
  ctx.save();
  const shade = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  shade.addColorStop(0, 'rgba(10,26,34,0.42)');
  shade.addColorStop(0.55, 'rgba(10,26,34,0.10)');
  shade.addColorStop(1, 'rgba(10,26,34,0.55)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.lineWidth = 13; ctx.strokeStyle = 'rgba(16,34,38,0.88)';
  ctx.strokeText('SALTROAD VALE', 640, 168);
  ctx.fillStyle = '#ffe9a8'; ctx.fillText('SALTROAD VALE', 640, 168);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.lineWidth = 7; ctx.strokeText('An open world in one salt valley', 640, 212);
  ctx.fillStyle = '#fff8e6'; ctx.fillText('An open world in one salt valley', 640, 212);
  ctx.font = 'bold 21px system-ui, sans-serif';
  const lines = [
    '6 districts · 12 landmarks · 18 tasks — on foot or by wind-cart',
    'Deliveries, rescues, checkpoint races, escorts and lantern-lighting',
    'WASD move · Shift run · E talk / board cart · M map · J journal',
  ];
  lines.forEach((line, i) => {
    ctx.lineWidth = 6; ctx.strokeText(line, 640, 500 + i * 34);
    ctx.fillText(line, 640, 500 + i * 34);
  });
  const pulse = 1 + Math.sin(state.elapsed * 3.2) * 0.035;
  ctx.save(); ctx.translate(640, 642); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#b84a39';
  ctx.beginPath(); ctx.roundRect(-210, -30, 420, 60, 30); ctx.fill();
  ctx.strokeStyle = '#ffd664'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 27px system-ui, sans-serif';
  ctx.fillText('Press ENTER to explore', 0, 10);
  ctx.restore();
  ctx.restore();
}
function drawPaused() {
  ctx.save();
  ctx.fillStyle = 'rgba(10,22,28,0.62)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('PAUSED', 640, 320);
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 21px system-ui, sans-serif';
  ctx.fillText('P or Esc to keep exploring the vale', 640, 368);
  ctx.fillText('WASD move · Shift run · Space hop · E talk/cart · M map · J journal · N sound', 640, 406);
  ctx.restore();
}

function render() {
  const task = currentTask();
  const target = state.routeTargetOverride || taskTarget(task);
  paintGround(ctx, vale, toScreen, VIEW_W, VIEW_H, state.elapsed);
  paintRiverAndRoads(ctx, vale, toScreen, VIEW_W, VIEW_H, state.elapsed);
  paintDistrictProps(ctx, vale, toScreen, VIEW_W, VIEW_H, state.elapsed);
  updateRouteRibbon(state.ribbon, state.player, target, state.elapsed);
  paintNature(ctx, vale, toScreen, VIEW_W, VIEW_H);
  paintSettlement(ctx, vale, toScreen, VIEW_W, VIEW_H, state.elapsed);
  // Ribbon over roofs and roads so the route always reads at a glance.
  if (state.started) {
    drawRouteRibbon(ctx, state.ribbon, toScreen, state.elapsed,
      state.player.inCart && state.cycle.weather === 'wind');
  }
  drawWaypointFlag(ctx, state.waypoint, toScreen, state.elapsed);
  drawPickupsAndGates();
  // Depth-sorted actors and landmarks so roofs overlap correctly.
  const actors = [
    ...LANDMARKS.map((l) => ({ y: l.y, draw: () => paintLandmark(ctx, l, toScreen(l.x, l.y), state.elapsed, isNight(state.cycle) || state.festivalGlow) })),
    ...state.villagers.map((v) => ({ y: v.y, draw: () => { const s = toScreen(v.x, v.y); if (s.x > -80 && s.x < VIEW_W + 80 && s.y > -80 && s.y < VIEW_H + 80) drawVillager(ctx, v, s.x, s.y, state.elapsed, s.zoom); } })),
    { y: state.cart.y, draw: () => { const s = toScreen(state.cart.x, state.cart.y); drawWindCart(ctx, state.cart, s.x, s.y, state.elapsed, state.player.inCart, '#1f7a8c', state.cycle.weather === 'wind'); } },
    { y: state.player.y + 1, draw: drawPlayer },
  ].sort((a, b) => a.y - b.y);
  paintLanternPosts(ctx, vale, toScreen, state.litLanterns, state.elapsed, isNight(state.cycle));
  for (const actor of actors) actor.draw();
  const tint = skyTint(state.cycle);
  if (tint) { ctx.fillStyle = tint; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  drawNightSky(ctx, state.cycle, VIEW_W, VIEW_H, state.elapsed, stars);
  if (isNight(state.cycle) || state.festivalGlow) {
    // Warm pools of lantern light over the hollow at night.
    for (const post of vale.lanterns) {
      if (!state.litLanterns.has(post.id) && !state.festivalGlow) continue;
      const s = toScreen(post.x, post.y);
      if (s.x < -90 || s.x > VIEW_W + 90) continue;
      const glow = ctx.createRadialGradient(s.x, s.y - 44, 4, s.x, s.y - 44, 96);
      glow.addColorStop(0, 'rgba(255,196,96,0.34)'); glow.addColorStop(1, 'rgba(255,196,96,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(s.x, s.y - 44, 96, 0, 6.29); ctx.fill();
    }
  }
  drawWeather(ctx, state.cycle, VIEW_W, VIEW_H, state.elapsed);
  drawFestivalFireworks();
  if (!state.started) { drawTitle(); return; }
  // Full map / journal replace the HUD instead of layering over it,
  // so no compass or card edges peek out around the parchment.
  if (!state.showMap && !state.showJournal) drawHud();
  if (state.showMap) {
    drawFullMap(ctx, vale, state.player, target, state.ribbon.points, state.waypoint, state.elapsed, doneCount(state.journal), TASKS.length);
  }
  if (state.showJournal) drawJournal();
  if (state.paused) drawPaused();
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  render();
  endInputFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
