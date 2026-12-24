// windCart.js — the sail-driven cart that crosses the vale faster than
// feet: board with E, steer with WASD, the sail bellies and leans with
// speed and wind, wheel dust and twin track marks trail behind, and a
// tailwind gives a real +22% to top speed and acceleration.
export function createWindCart(x, y) {
  return { x, y, angle: -0.4, speed: 0, sail: 0.25, rider: false, wheelSpin: 0, windBonus: 1 };
}
export const CART_MAX_SPEED = 470;
export const WIND_BONUS = 1.22; // +22% top speed and acceleration in wind
export function boardCart(cart, player) {
  cart.rider = true; player.inCart = true;
  player.x = cart.x; player.y = cart.y;
}
export function leaveCart(cart, player) {
  cart.rider = false; player.inCart = false; cart.speed = 0;
  player.x = cart.x + 44; player.y = cart.y + 30;
}
// Steering: input direction turns the cart, forward input fills the
// sail. Returns the new speed so the HUD can show knots.
export function driveCart(cart, move, dt, weather) {
  const windBonus = weather === 'wind' ? WIND_BONUS : 1;
  cart.windBonus = windBonus;
  if (move.moving) {
    const targetAngle = Math.atan2(move.y, move.x);
    let diff = targetAngle - cart.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    cart.angle += diff * Math.min(1, dt * 3.4);
    // The tailwind bonus is real physics here, not just a label:
    // both the speed cap and the acceleration scale by WIND_BONUS.
    cart.speed = Math.min(CART_MAX_SPEED * windBonus, cart.speed + 340 * windBonus * dt);
  } else {
    cart.speed = Math.max(0, cart.speed - 260 * dt);
  }
  cart.x += Math.cos(cart.angle) * cart.speed * dt;
  cart.y += Math.sin(cart.angle) * cart.speed * dt * 0.82;
  cart.sail += ((cart.speed / CART_MAX_SPEED) - cart.sail) * Math.min(1, dt * 2.4);
  cart.wheelSpin += cart.speed * dt * 0.045;
  return cart.speed;
}
export function cartKnots(cart) { return Math.round(cart.speed / 16); }

export function drawWindCart(ctx, cart, sx, sy, elapsed, withRider, playerCoat = '#1f7a8c', wind = false) {
  const speedFrac = Math.min(1.22, cart.speed / CART_MAX_SPEED);
  ctx.save(); ctx.translate(sx, sy);
  // Twin wheel-track marks and kicked-up dust behind a moving cart,
  // laid along the heading so they read on bridges and dirt alike.
  if (speedFrac > 0.12) {
    const cos = Math.cos(cart.angle), sin = Math.sin(cart.angle);
    for (let i = 1; i <= 15; i++) {
      const back = 34 + i * 21;
      const fade = (1 - i / 16) * Math.min(1, speedFrac + 0.25);
      for (const lane of [-30, 30]) {
        const tx = -cos * back - sin * lane;
        const ty = -sin * back * 0.82 + cos * lane * 0.55 + 12;
        ctx.save(); ctx.translate(tx, ty); ctx.rotate(cart.angle);
        ctx.fillStyle = `rgba(110,80,48,${0.52 * fade})`;
        ctx.beginPath(); ctx.ellipse(0, 0, 15, 5.6, 0, 0, 6.29); ctx.fill();
        ctx.restore();
      }
    }
    for (let i = 0; i < 18; i++) {
      const phase = (elapsed * 1.9 + i / 18) % 1;
      const lane = (i % 2 ? -32 : 32) + Math.sin(i * 7.3) * 9;
      const back = 36 + phase * (150 + speedFrac * 130);
      const dx = -cos * back - sin * lane;
      const dy = -sin * back * 0.82 + cos * lane * 0.55 + 8 - phase * 30;
      ctx.fillStyle = `rgba(238,220,184,${0.72 * (1 - phase) * Math.min(1, speedFrac + 0.2)})`;
      ctx.beginPath(); ctx.arc(dx, dy, 7 + phase * 21, 0, 6.29); ctx.fill();
    }
  }
  // Speed lines behind a fast cart.
  if (speedFrac > 0.35) {
    ctx.strokeStyle = `rgba(255,252,240,${0.25 + speedFrac * 0.5})`;
    ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const back = 70 + ((elapsed * 620 + i * 53) % 130);
      const lane = -34 + i * 11;
      const bx = -Math.cos(cart.angle) * back - Math.sin(cart.angle) * lane;
      const by = -Math.sin(cart.angle) * back * 0.82 + Math.cos(cart.angle) * lane;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - Math.cos(cart.angle) * 52, by - Math.sin(cart.angle) * 42);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(30,40,30,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 10, 58, 15, 0, 0, 6.29); ctx.fill();
  const flip = Math.cos(cart.angle) < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  // Wheels with spokes.
  for (const wx of [-34, 34]) {
    ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.arc(wx, 2, 17, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#c9a06a'; ctx.beginPath(); ctx.arc(wx, 2, 12.5, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 2.4; ctx.beginPath();
    for (let s = 0; s < 4; s++) {
      const a = cart.wheelSpin + s * Math.PI / 2;
      ctx.moveTo(wx, 2); ctx.lineTo(wx + Math.cos(a) * 12, 2 + Math.sin(a) * 12);
    }
    ctx.stroke();
  }
  // Hull, salt sacks, crates.
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath();
  ctx.moveTo(-52, -6); ctx.lineTo(-44, -30); ctx.lineTo(46, -30); ctx.lineTo(56, -6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a97c50'; ctx.fillRect(-46, -34, 94, 8);
  ctx.fillStyle = '#f6e3c5';
  ctx.beginPath(); ctx.ellipse(-26, -38, 17, 11, 0, 0, 6.29); ctx.ellipse(-2, -40, 15, 10, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#c98a5a'; ctx.fillRect(16, -48, 24, 20);
  ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 2; ctx.strokeRect(16, -48, 24, 20);
  // Mast and bellied sail — the heart of the cart. The whole rig leans
  // forward with speed, and leans further when a tailwind fills it.
  const belly = 16 + cart.sail * 46 + Math.sin(elapsed * 3.1) * 3;
  ctx.save();
  ctx.translate(2, -30);
  ctx.rotate(0.05 + speedFrac * 0.1 + (wind ? 0.09 : 0));
  ctx.translate(-2, 30);
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(2, -30); ctx.lineTo(2, -138); ctx.stroke();
  ctx.fillStyle = '#fdf6e0';
  ctx.beginPath();
  ctx.moveTo(4, -136);
  ctx.quadraticCurveTo(4 + belly + 44, -92, 6, -40);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d9b96a'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#b84a39';
  ctx.beginPath();
  ctx.moveTo(4, -136); ctx.quadraticCurveTo(4 + belly * 0.7 + 26, -104, 5, -78);
  ctx.lineTo(5, -96); ctx.quadraticCurveTo(4 + belly * 0.55 + 16, -116, 4, -124);
  ctx.closePath(); ctx.fill();
  // Pennant streaming with the wind.
  ctx.fillStyle = '#e8b04b';
  const wave = Math.sin(elapsed * 9) * 4;
  ctx.beginPath(); ctx.moveTo(2, -138); ctx.lineTo(34 + speedFrac * 22 + (wind ? 16 : 0), -132 + wave); ctx.lineTo(2, -124); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (withRider) {
    // Driver at the tiller.
    ctx.fillStyle = playerCoat;
    ctx.beginPath(); ctx.moveTo(-16, -30); ctx.lineTo(-12, -62); ctx.lineTo(8, -62); ctx.lineTo(12, -30); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(-2, -72, 11, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#e8b04b'; ctx.beginPath(); ctx.ellipse(-2, -79, 15, 5, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#b84a39'; ctx.fillRect(-13, -66, 22, 6);
  }
  ctx.restore();
}
