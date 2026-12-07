// Keyboard and mouse: WASD/arrows move, mouse aims, clicks pass and shoot.
export const keys = new Set();
export const mouse = { x: 900, y: 374, down: false, clicked: false, rightClicked: false };

export function attachInput(canvas, onKey) {
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) onKey(e.code);
    keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  const toView = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  };
  canvas.addEventListener('mousemove', toView);
  canvas.addEventListener('mousedown', (e) => {
    toView(e);
    if (e.button === 0) { mouse.down = true; mouse.clicked = true; }
    if (e.button === 2) mouse.rightClicked = true;
  });
  addEventListener('mouseup', () => { mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function moveVector() {
  let x = 0, y = 0;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
}

export const sprintHeld = () => keys.has('ShiftLeft') || keys.has('ShiftRight');
export const passHeld = () => keys.has('KeyJ') || keys.has('KeyX');
export const shootHeld = () => keys.has('KeyK') || keys.has('KeyC');
export const throughHeld = () => keys.has('KeyL') || keys.has('KeyV');
export const pressHeld = () => keys.has('Space');
