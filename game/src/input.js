// input.js — keyboard and mouse for the vale: WASD/arrows to walk,
// Shift to run, E to talk or board the wind-cart, Space to hop,
// M for the full map, J for the journal, N to mute, P/Esc to pause,
// click to drop a waypoint, wheel to zoom, drag to peek the camera.
export function createInput(canvas) {
  const input = {
    keys: new Set(), pressed: new Set(),
    mouseX: 640, mouseY: 360, mouseDown: false,
    click: null, wheel: 0, dragX: 0, dragY: 0,
  };
  const norm = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  window.addEventListener('keydown', (e) => {
    const k = norm(e);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
    if (!input.keys.has(k)) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(norm(e)));
  window.addEventListener('blur', () => input.keys.clear());
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    if (input.mouseDown) { input.dragX += p.x - input.mouseX; input.dragY += p.y - input.mouseY; }
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => { input.mouseDown = true; input.downAt = toCanvas(e); });
  canvas.addEventListener('mouseup', (e) => {
    input.mouseDown = false;
    const p = toCanvas(e);
    if (input.downAt && Math.hypot(p.x - input.downAt.x, p.y - input.downAt.y) < 6) input.click = p;
    input.downAt = null;
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); input.wheel += Math.sign(e.deltaY); }, { passive: false });
  return input;
}
export function moveVector(input) {
  let x = 0, y = 0;
  if (input.keys.has('a') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('w') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('s') || input.keys.has('ArrowDown')) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, moving: x !== 0 || y !== 0 };
}
export function wasPressed(input, key) { return input.pressed.has(key); }
export function endInputFrame(input) {
  input.pressed.clear(); input.click = null; input.wheel = 0; input.dragX = 0; input.dragY = 0;
}
