// Screenshot presets: deterministic game states for the entry's screenshots.
// A `?shot=<name>` query in the page URL jumps the game straight into a
// rich, mid-run moment, so each screenshot shows the game at its best
// without playing it by hand. The game itself is unchanged — these are
// only starting states for the camera.

import { addLog, startRun } from './game.js';
import { surveyProgress } from './world.js';

// Apply a preset to a fresh game and return it. Unknown names leave the
// title screen alone.
export function applyShot(game, name) {
  if (name === 'start') {
    // Early flight: launched from the depot, heading for Haven, log open.
    startRun(game);
    game.ship.x = game.world.depot.x + 520;
    game.ship.y = game.world.depot.y - 320;
    game.ship.vx = -130;
    game.ship.vy = -70;
    game.ship.angle = -2.64;
    game.ship.thrusting = true;
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    game.ship.autopilot = { x: -1150, y: -820 };
    addLog(game, 'Autopilot set: Haven. First stop, the garden world.', 'info');
    return game;
  }

  if (name === 'survey') {
    // Mid-scan: parked beside the ringed giant Halcyon, scan ring at 62%.
    startRun(game);
    const site = game.world.sites.find((s) => s.id === 'halcyon');
    game.ship.x = site.x - site.radius - 130;
    game.ship.y = site.y + 60;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ship.angle = 0.1;
    game.camera.x = (game.ship.x + site.x) / 2;
    game.camera.y = (game.ship.y + site.y) / 2;
    game.camera.zoom = 0.85;
    game.scanning = site;
    site.scanProgress = 0.62;
    game.credits = 340;
    game.resources.ore = 8;
    game.resources.water = 9;
    game.resources.bio = 6;
    game.ship.fuel = 71;
    game.timeLeft = 342;
    markSurveyed(game, 'haven');
    markSurveyed(game, 'cinder');
    addLog(game, 'Cinder surveyed: +8 Ore, +200 credits. Volcanic world. Rivers of molten metal cool into rich ore.', 'good');
    addLog(game, 'Haven surveyed: +6 Bio, +180 credits. Garden world. Spore forests hum under a green sky.', 'good');
    return game;
  }

  if (name === 'discovery') {
    // A fresh discovery: the derelict station just surveyed, log glowing.
    startRun(game);
    const site = game.world.sites.find((s) => s.id === 'derelict');
    game.ship.x = site.x + site.radius + 110;
    game.ship.y = site.y - 40;
    game.ship.vx = 20;
    game.ship.vy = -10;
    game.ship.angle = Math.PI;
    game.camera.x = (game.ship.x + site.x) / 2;
    game.camera.y = (game.ship.y + site.y) / 2;
    game.camera.zoom = 0.9;
    game.credits = 860;
    game.resources.ore = 13;
    game.resources.crystal = 7;
    game.resources.water = 16;
    game.resources.bio = 12;
    game.ship.fuel = 48;
    game.timeLeft = 208;
    game.scanFlash = 1.2;
    markSurveyed(game, 'haven');
    markSurveyed(game, 'cinder');
    markSurveyed(game, 'tidepool');
    markSurveyed(game, 'spire');
    markSurveyed(game, 'derelict');
    addLog(game, 'Derelict Kestrel surveyed: +4 Ore, +160 credits. A silent survey ship, adrift for decades. Its hold is intact.', 'good');
    addLog(game, 'Spire surveyed: +7 Crystal, +190 credits. Crystal world. Towers of quartz sing in the wind.', 'good');
    addLog(game, 'Tidepool surveyed: +9 Water, +210 credits. Ocean world. Ice shelves hide deep, drinkable seas.', 'good');
    return game;
  }

  if (name === 'complete') {
    // The end screen: every site charted, final tally on display.
    startRun(game);
    for (const site of game.world.sites) {
      site.surveyed = true;
    }
    game.credits = 2140;
    game.resources.ore = 17;
    game.resources.crystal = 29;
    game.resources.water = 16;
    game.resources.bio = 12;
    game.ship.fuel = 34;
    game.timeLeft = 96;
    game.phase = 'complete';
    const { done, total } = surveyProgress(game.world);
    addLog(game, `Survey complete! All ${total} sites charted. Bonus +600 credits.`, 'good');
    addLog(game, 'The Rift surveyed: +12 Crystal, +240 credits. A shimmering tear in space. Readings make no sense — in a good way.', 'good');
    return game;
  }

  return game;
}

// Mark a site surveyed and credit its yield, as a finished scan would.
function markSurveyed(game, id) {
  const site = game.world.sites.find((s) => s.id === id);
  if (!site || site.surveyed) return;
  site.surveyed = true;
  game.resources[site.resource] += site.yield;
  game.credits += 120 + site.yield * 10;
}
