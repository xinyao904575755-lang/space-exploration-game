// Keyboard and mouse input, kept as plain state the game loop reads.
// Keys: WASD / arrows to fly, E or Space to scan, M for the map zoom,
// P to pause, R to restart, Esc to clear a waypoint. Mouse: click a planet
// or empty space to set an autopilot waypoint.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: null, down: false },
    pressed: new Set(), // keys pressed since the last frame was read
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    input.mouse.down = true;
    const rect = canvas.getBoundingClientRect();
    input.mouse.clicked = {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
      button: event.button,
    };
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });

  return input;
}

// Take the keys pressed since the last call, then clear the set.
export function takePressed(input) {
  const pressed = new Set(input.pressed);
  input.pressed.clear();
  return pressed;
}

// Take the last mouse click since the last call, then clear it.
export function takeClick(input) {
  const click = input.mouse.clicked;
  input.mouse.clicked = null;
  return click;
}
