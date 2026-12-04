// Starfall Survey — boot and the main loop. Wires the canvas, the input,
// the game state and the renderer together, runs the frame loop, and
// offers two URL modes for testing and screenshots:
//
//   ?shot=start|survey|discovery|complete   jump to a screenshot preset
//   ?selftest=1                             play itself for a few seconds,
//                                           then write PASS/FAIL into the
//                                           page title for headless checks

import { VIEW_H, VIEW_W } from './config.js';
import { createGame, startRun, updateGame } from './game.js';
import { createInput, takeClick, takePressed } from './input.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { sounds } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const input = createInput(canvas);
const game = createGame();
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

// Any first click or key unlocks the synthesized audio.
window.addEventListener('pointerdown', () => sounds.unlock(), { once: true });
window.addEventListener('keydown', () => sounds.unlock(), { once: true });

let lastTime = performance.now();
if (params.get('selftest') === '1') {
  // Drive the game as a player would, synchronously, so a headless run
  // reports a verdict without waiting on the frame clock: launch, thrust
  // for two seconds, set an autopilot course for Haven, fly four more
  // seconds, then check the ship moved, fuel burned and the log filled.
  const startX = game.ship.x;
  const startY = game.ship.y;
  const step = (seconds, keys) => {
    const frames = Math.round(seconds * 60);
    for (let i = 0; i < frames; i += 1) {
      updateGame(game, { keys }, new Set(), null, 1 / 60);
    }
  };
  startRun(game);
  step(2, new Set(['KeyW']));
  const haven = game.world.sites.find((s) => s.id === 'haven');
  game.ship.autopilot = { x: haven.x, y: haven.y };
  step(4, new Set());
  const moved = Math.hypot(game.ship.x - startX, game.ship.y - startY) > 50;
  const fuelBurned = game.ship.fuel < 100;
  const logFilled = game.log.length > 0;
  const autopilotSet = game.ship.autopilot !== null;
  // Then test scanning: park beside Haven, press E, hold still for the
  // full scan channel, and check the survey banks resources and credits.
  game.ship.autopilot = null;
  game.ship.x = haven.x - haven.radius - 60;
  game.ship.y = haven.y;
  game.ship.vx = 0;
  game.ship.vy = 0;
  const scanPressed = new Set(['KeyE']);
  updateGame(game, { keys: new Set() }, scanPressed, null, 1 / 60);
  step(3, new Set());
  const scanned = haven.surveyed === true;
  const banked = game.resources.bio >= 6 && game.credits > 0;
  const passed = game.phase === 'playing' && moved && fuelBurned && logFilled && autopilotSet && scanned && banked;
  document.title = passed
    ? `SELFTEST PASS moved=${moved} fuel=${game.ship.fuel.toFixed(1)} log=${game.log.length} scanned=${scanned} bio=${game.resources.bio} credits=${game.credits} phase=${game.phase}`
    : `SELFTEST FAIL moved=${moved} fuel=${game.ship.fuel.toFixed(1)} log=${game.log.length} scanned=${scanned} bio=${game.resources.bio} credits=${game.credits} phase=${game.phase}`;
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // On the title screen, drift the camera out to show the whole system.
  if (game.phase === 'title') {
    game.camera.x += (0 - game.camera.x) * Math.min(1, dt * 1.2);
    game.camera.y += (0 - game.camera.y) * Math.min(1, dt * 1.2);
    game.camera.zoom += (0.5 - game.camera.zoom) * Math.min(1, dt * 1.2);
  }

  const pressed = takePressed(input);
  const click = takeClick(input);
  if (game.phase === 'playing' || game.phase === 'title' || game.phase === 'paused'
    || game.phase === 'complete' || game.phase === 'stranded' || game.phase === 'timeup') {
    updateGame(game, input, pressed, click, dt);
  }

  render(ctx, game, input.mouse);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

// A global error hook so a headless run can see a failure in the title.
window.addEventListener('error', (event) => {
  document.title = `ERROR: ${event.message}`;
});
