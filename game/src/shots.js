// shots.js — deterministic screenshot scenes (?shot=cover|map|cart|
// night&seed=1). Each preset places the player, cart, camera, clock
// and journal so the render shows a dense, readable moment of the
// living vale with no input at all. The same scenes are what a player
// reaches by walking there.
export function parseShotParams(search) {
  const params = new URLSearchParams(search || '');
  const shot = params.get('shot');
  const seed = Number.parseInt(params.get('seed') || '1', 10);
  return {
    shot: ['cover', 'map', 'cart', 'night'].includes(shot) ? shot : null,
    seed: Number.isFinite(seed) ? seed : 1,
  };
}

// Mutates the fresh game state into the requested scene. Called once
// at boot; afterwards the normal loop renders it (frozen clock, so
// the frame is identical on every load).
export function applyShotScene(state, shot) {
  const { player, cart, journal, cycle } = state;
  state.shotMode = shot;
  state.started = true;
  state.frozen = true;
  if (shot === 'cover') {
    // Saltmarsh Town at market hour: player + cart on the main road,
    // golden ribbon running east toward the Clocktower, full HUD.
    // Player stands east of the Salt Cathedral label, fully visible.
    player.x = 786; player.y = 1362; player.facingAngle = -0.5; player.facing = 1;
    cart.x = 918; cart.y = 1372; cart.angle = -0.35; cart.speed = 0; cart.sail = 0.35;
    journal.coins = 25;
    cycle.hour = 10.2; cycle.weather = 'clear';
    state.camera.x = 862; state.camera.y = 1224; state.camera.zoom = 0.92;
    state.banner = 'SALTROAD VALE';
    state.bannerSub = '6 districts · 12 landmarks · 18 tasks — one salt valley to cross';
  } else if (shot === 'map') {
    // South-east of Saltmarsh heart so YOU clears every map label.
    player.x = 1080; player.y = 1380; player.facingAngle = -0.4;
    cart.x = 920; cart.y = 1260;
    journal.coins = 25;
    cycle.hour = 10.2; cycle.weather = 'clear';
    state.showMap = true;
  } else if (shot === 'cart') {
    // Riding the wind-cart over Port Bridge at speed, sail bellied,
    // lighthouse and boats ahead, race task on the card.
    player.x = 1438; player.y = 1984; player.inCart = true; player.facingAngle = 0.08;
    cart.x = 1438; cart.y = 1984; cart.angle = 0.08; cart.speed = 430; cart.sail = 0.96; cart.rider = true;
    cycle.hour = 15.6; cycle.weather = 'wind';
    state.camera.x = 1566; state.camera.y = 1942; state.camera.zoom = 0.9;
    journal.done[0] = true; journal.done[1] = true; journal.done[2] = true; journal.done[3] = true;
    journal.coins = 145; // four tasks banked by the bridge race
    cart.windBonus = 1.22;
    journal.progress[10] = 3; // port race, checkpoint 3 of 5 — shown via override below
    state.taskOverride = 10;
    state.checkpoints = [{ x: 1880, y: 1960 }, { x: 2050, y: 2020 }];
    state.banner = 'PORT BRIDGE RACE';
    state.bannerSub = 'Checkpoint 3 of 5 — sail full, gulls scattering';
  } else if (shot === 'night') {
    // Lantern Hollow festival night: seven lanterns lit, villagers
    // gathered under the Lantern Tree, moon and stars overhead.
    player.x = 2052; player.y = 1268; player.facingAngle = -0.9; player.facing = 1;
    cart.x = 1968; cart.y = 1330; cart.angle = 0.5; cart.sail = 0.2;
    cycle.hour = 21.3; cycle.weather = 'clear';
    state.camera.x = 2146; state.camera.y = 1188; state.camera.zoom = 0.84;
    for (let i = 0; i < 7; i++) state.litLanterns.add(`lantern-${i + 1}`);
    for (let i = 0; i < 8; i++) { journal.done[i] = true; }
    journal.coins = 232; // eight tasks banked by festival night
    journal.progress[8] = 7;
    state.taskOverride = 8;
    state.festivalGlow = true;
    state.banner = 'LANTERN HOLLOW FESTIVAL';
    state.bannerSub = 'Light the 12 lanterns — 7 of 12 glowing';
  }
  return state;
}
