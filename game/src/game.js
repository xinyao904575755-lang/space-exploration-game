// Starfall Survey — the game itself: state, the update loop, scanning,
// resources, the discovery log and the win/lose conditions.
//
// A run: launch from Depot Meridian with a full tank and 8 minutes on the
// mission clock. Fly to the ten named sites, scan each one, and bank its
// resources and credits. Fuel is the real budget — thrust burns it, the
// depot refills it — and the clock is the real pressure. Survey all ten
// sites before the clock runs out and the run is complete.

import { DEPOT, MISSION_SECONDS, PALETTE, SHIP, SURVEY_CREDITS, DISCOVERY_BONUS } from './config.js';
import { createWorld, insideStar, nearDepot, nearestSite, surveyProgress } from './world.js';
import { createShip, refuelShip, shipSpeed, updateShip } from './ship.js';
import { sounds } from './audio.js';

export const PHASES = {
  TITLE: 'title',
  PLAYING: 'playing',
  PAUSED: 'paused',
  COMPLETE: 'complete',
  STRANDED: 'stranded',
  TIMEUP: 'timeup',
};

const RESOURCE_NAMES = {
  ore: 'Ore',
  crystal: 'Crystal',
  water: 'Water',
  bio: 'Bio',
};

const RESOURCE_COLORS = {
  ore: PALETTE.ore,
  crystal: PALETTE.crystal,
  water: PALETTE.water,
  bio: PALETTE.bio,
};

export function resourceName(kind) {
  return RESOURCE_NAMES[kind] ?? kind;
}

export function resourceColor(kind) {
  return RESOURCE_COLORS[kind] ?? PALETTE.hudText;
}

export function createGame() {
  const world = createWorld();
  return {
    phase: PHASES.TITLE,
    world,
    ship: createShip(world.depot.x + 120, world.depot.y + 40),
    camera: { x: world.depot.x + 120, y: world.depot.y + 40, zoom: 1 },
    credits: 0,
    resources: { ore: 0, crystal: 0, water: 0, bio: 0 },
    log: [],
    timeLeft: MISSION_SECONDS,
    scanning: null, // the site currently being scanned, or null
    scanFlash: 0, // seconds left of the discovery flash
    lastDiscovery: null,
    message: null, // one-line hint shown under the HUD
    messageTime: 0,
    warningPlayed: false,
    startedAt: 0,
  };
}

// Add a line to the discovery log, newest first, keeping the last eight.
export function addLog(game, text, kind = 'info') {
  game.log.unshift({ text, kind, at: game.world.time });
  if (game.log.length > 8) game.log.length = 8;
}

function showMessage(game, text, seconds = 3) {
  game.message = text;
  game.messageTime = seconds;
}

// Start a fresh run from the title screen.
export function startRun(game) {
  const fresh = createGame();
  Object.assign(game, fresh, { phase: PHASES.PLAYING, startedAt: performance.now() });
  addLog(game, 'Survey run started. Depot Meridian behind you — ten sites ahead.', 'info');
  showMessage(game, 'Fly with WASD or arrows. Click a planet to autopilot. E to scan.', 6);
  sounds.unlock();
}

// One frame of the game. `pressed` is the set of keys pressed this frame,
// `click` is a mouse click in screen pixels (or null), `dt` is seconds.
export function updateGame(game, input, pressed, click, dt) {
  if (game.phase === PHASES.TITLE) {
    if (pressed.has('Enter') || pressed.has('Space') || click) {
      startRun(game);
      sounds.click();
    }
    return;
  }

  if (game.phase === PHASES.PAUSED) {
    if (pressed.has('KeyP') || pressed.has('Escape')) {
      game.phase = PHASES.PLAYING;
      sounds.click();
    }
    if (pressed.has('KeyR')) startRun(game);
    return;
  }

  if (game.phase === PHASES.COMPLETE || game.phase === PHASES.STRANDED || game.phase === PHASES.TIMEUP) {
    if (pressed.has('KeyR') || pressed.has('Enter')) startRun(game);
    return;
  }

  // ---- playing ----
  const { world, ship } = game;
  world.time += dt;
  game.timeLeft -= dt;
  if (game.messageTime > 0) game.messageTime -= dt;
  if (game.scanFlash > 0) game.scanFlash -= dt;

  if (pressed.has('KeyP')) {
    game.phase = PHASES.PAUSED;
    sounds.click();
    return;
  }
  if (pressed.has('KeyR')) {
    startRun(game);
    return;
  }
  if (pressed.has('KeyM')) {
    game.camera.zoom = game.camera.zoom === 1 ? 0.55 : 1;
    sounds.click();
  }

  // Mouse: click a site to fly to it, click empty space to set a course.
  if (click) {
    const worldPoint = screenToWorld(game, click.x, click.y);
    const site = nearestSite(world, worldPoint.x, worldPoint.y, 400);
    if (site && !site.surveyed) {
      ship.autopilot = { x: site.x, y: site.y };
      showMessage(game, `Autopilot set: ${site.name}. Thrust with W to take over.`);
    } else if (site) {
      ship.autopilot = { x: site.x, y: site.y };
      showMessage(game, `${site.name} is already surveyed.`);
    } else {
      ship.autopilot = worldPoint;
      showMessage(game, 'Course set. The ship steers itself — watch the fuel.');
    }
    sounds.click();
  }
  if (pressed.has('Escape')) {
    ship.autopilot = null;
    game.scanning = null;
  }

  // Docking refuels; flying near the star is dangerous.
  const docked = nearDepot(world, ship.x, ship.y, SHIP.dockRange);
  if (docked && ship.fuel < SHIP.fuelMax) {
    if (refuelShip(ship, dt)) {
      if (!game.dockSoundPlayed) {
        sounds.dock();
        game.dockSoundPlayed = true;
        showMessage(game, 'Docked at Depot Meridian — refuelling…');
      }
    }
  } else {
    game.dockSoundPlayed = false;
  }
  if (insideStar(world, ship.x, ship.y)) {
    ship.fuel = Math.max(0, ship.fuel - 18 * dt);
    if (!game.starWarned) {
      showMessage(game, 'Warning: too close to Solenne! The heat is boiling off fuel.', 4);
      sounds.warning();
      game.starWarned = true;
    }
  } else {
    game.starWarned = false;
  }

  // Scanning: E or Space starts a scan of the nearest site in range.
  const near = nearestSite(world, ship.x, ship.y, SHIP.scanRange);
  if ((pressed.has('KeyE') || pressed.has('Space')) && !game.scanning) {
    if (near && !near.surveyed) {
      game.scanning = near;
      near.scanProgress = 0;
      sounds.scan();
      showMessage(game, `Scanning ${near.name}… hold steady.`);
    } else if (near && near.surveyed) {
      showMessage(game, `${near.name} is already in the log.`);
    } else {
      showMessage(game, 'Nothing in scan range. Fly closer to a planet or site.');
    }
  }

  // A scan channels while the ship stays near the site; drifting away breaks it.
  if (game.scanning) {
    const site = game.scanning;
    const distance = Math.hypot(site.x - ship.x, site.y - ship.y) - site.radius;
    if (distance > SHIP.scanRange + 40) {
      site.scanProgress = 0;
      game.scanning = null;
      showMessage(game, `Scan of ${site.name} broken — you drifted out of range.`);
    } else {
      site.scanProgress += dt / SHIP.scanSeconds;
      if (site.scanProgress >= 1) {
        completeSurvey(game, site);
      }
    }
  }

  updateShip(ship, input.keys, dt);

  // Keep the ship inside the system; the edge pushes back gently.
  const fromCentre = Math.hypot(ship.x, ship.y);
  if (fromCentre > 4000) {
    ship.x *= 4000 / fromCentre;
    ship.y *= 4000 / fromCentre;
    ship.vx *= -0.3;
    ship.vy *= -0.3;
    showMessage(game, 'Edge of the charted system. Turn back — the sites are in here.');
  }

  // Low-fuel warning, once per crossing.
  if (ship.fuel < 20 && !game.warningPlayed) {
    game.warningPlayed = true;
    sounds.warning();
    showMessage(game, 'Fuel low! Head for Depot Meridian before you drift.', 4);
  } else if (ship.fuel > 30) {
    game.warningPlayed = false;
  }

  // Camera follows the ship smoothly.
  game.camera.x += (ship.x - game.camera.x) * Math.min(1, dt * 4);
  game.camera.y += (ship.y - game.camera.y) * Math.min(1, dt * 4);

  // Losing conditions.
  if (ship.fuel <= 0 && shipSpeed(ship) < 12 && !nearDepot(world, ship.x, ship.y, SHIP.dockRange)) {
    game.phase = PHASES.STRANDED;
    sounds.warning();
    addLog(game, 'Fuel exhausted. The ship drifts, silent, among the stars.', 'bad');
    return;
  }
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.phase = PHASES.TIMEUP;
    sounds.warning();
    const { done, total } = surveyProgress(world);
    addLog(game, `Mission clock ran out with ${done} of ${total} sites surveyed.`, 'bad');
  }
}

// A scan finished: bank the find, log it, and check for a complete survey.
function completeSurvey(game, site) {
  site.surveyed = true;
  site.scanProgress = 0;
  game.scanning = null;
  game.credits += SURVEY_CREDITS + site.yield * 10;
  game.resources[site.resource] += site.yield;
  game.scanFlash = 1.4;
  game.lastDiscovery = site;
  addLog(game, `${site.name} surveyed: +${site.yield} ${resourceName(site.resource)}, +${SURVEY_CREDITS + site.yield * 10} credits. ${site.blurb}`, 'good');
  sounds.discovery();
  const { done, total } = surveyProgress(game.world);
  if (done >= total) {
    game.phase = PHASES.COMPLETE;
    game.credits += DISCOVERY_BONUS * total;
    addLog(game, `Survey complete! All ${total} sites charted. Bonus +${DISCOVERY_BONUS * total} credits.`, 'good');
    sounds.win();
  } else {
    showMessage(game, `${site.name} surveyed — ${done} of ${total} sites. ${total - done} to go.`, 4);
  }
}

// Convert a screen pixel into world coordinates through the camera.
export function screenToWorld(game, screenX, screenY) {
  const zoom = game.camera.zoom;
  const cx = game.camera.x;
  const cy = game.camera.y;
  return {
    x: cx + (screenX - 640) / zoom,
    y: cy + (screenY - 360) / zoom,
  };
}

// Total resources banked so far, for the HUD's resource figure.
export function totalResources(game) {
  return game.resources.ore + game.resources.crystal + game.resources.water + game.resources.bio;
}
