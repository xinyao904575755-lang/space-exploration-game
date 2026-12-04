// The survey ship: thrust, drift, fuel and autopilot. The ship has real
// inertia — thrust adds velocity, drag slowly bleeds it — so flying feels
// like space, and every burn spends fuel, so every route is a decision.

import { AUTOPILOT, SHIP } from './config.js';

export function createShip(startX, startY) {
  return {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2, // nose up at launch
    fuel: SHIP.fuelMax,
    thrusting: false,
    autopilot: null, // { x, y } waypoint, or null
    docked: false,
    trail: [], // recent positions, drawn as the engine trail
  };
}

// Steer the ship for one frame. `keys` holds the held keys; `dt` is seconds.
export function updateShip(ship, keys, dt) {
  ship.thrusting = false;

  // Manual thrust: W/up pushes forward, S/down brakes, A/D turn the nose.
  let thrustX = 0;
  let thrustY = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) {
    thrustX += Math.cos(ship.angle);
    thrustY += Math.sin(ship.angle);
  }
  if (keys.has('KeyS') || keys.has('ArrowDown')) {
    thrustX -= Math.cos(ship.angle) * 0.7;
    thrustY -= Math.sin(ship.angle) * 0.7;
  }
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ship.angle -= SHIP.turnRate * dt;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ship.angle += SHIP.turnRate * dt;

  // Autopilot: steer toward the clicked waypoint and burn when aligned.
  if (ship.autopilot && thrustX === 0 && thrustY === 0) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const distance = Math.hypot(dx, dy);
    if (distance < AUTOPILOT.arriveRadius) {
      ship.autopilot = null; // arrived
    } else {
      const want = Math.atan2(dy, dx);
      let turn = want - ship.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      ship.angle += Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, turn * AUTOPILOT.steerGain * dt * 4));
      if (Math.abs(turn) < 0.5) {
        thrustX = Math.cos(ship.angle);
        thrustY = Math.sin(ship.angle);
      }
    }
  }

  // Any key or autopilot press cancels a docked state: the ship leaves.
  if (thrustX !== 0 || thrustY !== 0) ship.docked = false;

  // Burn fuel only while actually thrusting, and only while fuel remains.
  const thrusting = (thrustX !== 0 || thrustY !== 0) && ship.fuel > 0;
  if (thrusting) {
    ship.vx += thrustX * SHIP.thrust * dt;
    ship.vy += thrustY * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
    ship.thrusting = true;
  }

  // Drag and the speed cap keep the ship controllable.
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Remember the trail for the engine glow.
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
}

// Refuel while docked at the depot. Returns true while fuel is flowing.
export function refuelShip(ship, dt) {
  if (ship.fuel >= SHIP.fuelMax) return false;
  ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + SHIP.fuelRefillRate * dt);
  ship.docked = true;
  return true;
}

// Current speed, for the HUD's velocity readout.
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
