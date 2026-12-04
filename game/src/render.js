// Everything the player sees: the starfield, the planets, the ship, the
// HUD (fuel, credits, resources, clock, survey progress), the discovery
// log, the minimap and the title / pause / end screens. All drawn on one
// canvas, so a screenshot is exactly what the player sees.

import { MISSION_SECONDS, PALETTE, SHIP, VIEW_H, VIEW_W } from './config.js';
import { asteroidPosition, insideStar, surveyProgress } from './world.js';
import { resourceColor, resourceName, totalResources } from './game.js';
import { shipSpeed } from './ship.js';

const FONT = (size, weight = 600) => `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
const FONT_MONO = (size) => `${size}px "SF Mono", Consolas, monospace`;

// Draw one frame. `mouse` is the mouse position in screen pixels, used to
// highlight the site under the cursor.
export function render(ctx, game, mouse) {
  const { world, ship, camera } = game;
  const zoom = camera.zoom;

  drawSpace(ctx, world, camera);

  ctx.save();
  ctx.translate(VIEW_W / 2 - camera.x * zoom, VIEW_H / 2 - camera.y * zoom);
  ctx.scale(zoom, zoom);

  drawStar(ctx, world);
  drawBelt(ctx, world);
  drawDepot(ctx, world);
  drawSites(ctx, world, game);
  drawShip(ctx, ship, world.time);
  drawAutopilot(ctx, ship);

  ctx.restore();

  drawHud(ctx, game, mouse);
  drawLog(ctx, game);
  drawMinimap(ctx, game);

  if (game.phase === 'title') drawTitle(ctx, game);
  if (game.phase === 'paused') drawPaused(ctx);
  if (game.phase === 'complete') drawEnd(ctx, game, 'SURVEY COMPLETE', '#5ee6a8');
  if (game.phase === 'stranded') drawEnd(ctx, game, 'STRANDED', '#ff5d5d');
  if (game.phase === 'timeup') drawEnd(ctx, game, 'MISSION CLOCK EXPIRED', '#ff9a5c');

  if (game.scanFlash > 0) {
    ctx.fillStyle = `rgba(255, 233, 168, ${(game.scanFlash / 1.4) * 0.12})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// ---- the sky ----

function drawSpace(ctx, world, camera) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  gradient.addColorStop(0, PALETTE.spaceTop);
  gradient.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Nebulae drift with the camera at a fraction of its speed (parallax).
  for (const nebula of world.nebulae) {
    const x = ((nebula.x - camera.x * 0.4) % 9000 + 9000) % 9000 - 4500 + VIEW_W / 2;
    const y = ((nebula.y - camera.y * 0.4) % 9000 + 9000) % 9000 - 4500 + VIEW_H / 2;
    const color = nebula.hue === 0 ? PALETTE.nebulaA : nebula.hue === 1 ? PALETTE.nebulaB : PALETTE.nebulaC;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, nebula.radius * 0.5);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - nebula.radius, y - nebula.radius, nebula.radius * 2, nebula.radius * 2);
  }

  // Stars, twinkling gently, also parallaxed.
  for (const star of world.stars) {
    const x = ((star.x - camera.x * star.depth) % 9000 + 9000) % 9000 - 4500 + VIEW_W / 2;
    const y = ((star.y - camera.y * star.depth) % 9000 + 9000) % 9000 - 4500 + VIEW_H / 2;
    if (x < -4 || x > VIEW_W + 4 || y < -4 || y > VIEW_H + 4) continue;
    const alpha = 0.45 + 0.35 * Math.sin(world.time * 1.6 + star.twinkle);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

// ---- the system ----

function drawStar(ctx, world) {
  const { star } = world;
  const glow = ctx.createRadialGradient(star.x, star.y, star.radius * 0.4, star.x, star.y, star.radius * 3.2);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.55)');
  glow.addColorStop(0.35, 'rgba(255, 170, 80, 0.18)');
  glow.addColorStop(1, 'rgba(255, 170, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(star.x - star.radius * 3.2, star.y - star.radius * 3.2, star.radius * 6.4, star.radius * 6.4);

  const body = ctx.createRadialGradient(star.x - 30, star.y - 30, 10, star.x, star.y, star.radius);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.55, '#ffd166');
  body.addColorStop(1, '#ff8c42');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, star.name, star.x, star.y - star.radius - 14, '#ffe9b0');
}

function drawBelt(ctx, world) {
  for (const rock of world.asteroids) {
    const pos = asteroidPosition(rock, world.time);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(pos.spin);
    ctx.fillStyle = '#8b93a7';
    ctx.beginPath();
    ctx.moveTo(-rock.size, -rock.size * 0.6);
    ctx.lineTo(rock.size * 0.7, -rock.size);
    ctx.lineTo(rock.size, rock.size * 0.5);
    ctx.lineTo(-rock.size * 0.4, rock.size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawDepot(ctx, world) {
  const depot = world.depot;
  ctx.strokeStyle = 'rgba(140, 180, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 8]);
  ctx.beginPath();
  ctx.arc(depot.x, depot.y, depot.radius + 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#2c3a5e';
  ctx.strokeStyle = '#8fb4ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(depot.x, depot.y, depot.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Docking arms.
  ctx.strokeStyle = '#8fb4ff';
  ctx.lineWidth = 5;
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + world.time * 0.1;
    ctx.beginPath();
    ctx.moveTo(depot.x + Math.cos(a) * depot.radius, depot.y + Math.sin(a) * depot.radius);
    ctx.lineTo(depot.x + Math.cos(a) * (depot.radius + 18), depot.y + Math.sin(a) * (depot.radius + 18));
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(depot.x, depot.y, 9, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, depot.name + '  ·  FUEL', depot.x, depot.y - depot.radius - 44, '#ffd166');
}

function drawSites(ctx, world, game) {
  for (const site of world.sites) {
    drawSite(ctx, site, game);
  }
}

function drawSite(ctx, site, game) {
  // Surveyed sites get a soft green halo; the current scan target pulses.
  if (site.surveyed) {
    ctx.strokeStyle = 'rgba(94, 230, 168, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 12, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (game.scanning === site) {
    const pulse = 1 + 0.12 * Math.sin(game.world.time * 9);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(site.x, site.y, (site.radius + 22) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    // Scan progress ring.
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 30, -Math.PI / 2, -Math.PI / 2 + site.scanProgress * Math.PI * 2);
    ctx.stroke();
  }

  // Rings for the ringed giant.
  if (site.rings) {
    ctx.strokeStyle = 'rgba(255, 225, 161, 0.65)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, site.radius * 1.7, site.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 225, 161, 0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, site.radius * 1.95, site.radius * 0.5, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  // The body: a shaded disc with a lighter cap and a few surface marks.
  const body = ctx.createRadialGradient(site.x - site.radius * 0.35, site.y - site.radius * 0.4, site.radius * 0.1, site.x, site.y, site.radius);
  body.addColorStop(0, lighten(site.color));
  body.addColorStop(0.6, site.color);
  body.addColorStop(1, darken(site.color));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();

  // Atmosphere rim.
  ctx.strokeStyle = site.atmosphere;
  ctx.globalAlpha = 0.75;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Surface marks: darker patches that make each world read as a place.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  const marks = siteMarks(site);
  for (const mark of marks) {
    ctx.beginPath();
    ctx.ellipse(site.x + mark.dx, site.y + mark.dy, mark.rx, mark.ry, mark.rot, 0, Math.PI * 2);
    ctx.fill();
  }

  // The anomaly shimmers; the comet trails ice.
  if (site.kind === 'anomaly') {
    ctx.strokeStyle = `rgba(255, 122, 217, ${0.4 + 0.3 * Math.sin(game.world.time * 4)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 16 + 6 * Math.sin(game.world.time * 3), 0, Math.PI * 2);
    ctx.stroke();
  }
  if (site.kind === 'comet') {
    const tail = ctx.createLinearGradient(site.x, site.y, site.x + 150, site.y - 90);
    tail.addColorStop(0, 'rgba(174, 230, 255, 0.55)');
    tail.addColorStop(1, 'rgba(174, 230, 255, 0)');
    ctx.strokeStyle = tail;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(site.x, site.y);
    ctx.lineTo(site.x + 150, site.y - 90);
    ctx.stroke();
  }

  const status = site.surveyed ? ' ✓ SURVEYED' : '';
  label(ctx, `${site.name}${status}`, site.x, site.y - site.radius - 14, site.surveyed ? '#5ee6a8' : '#dfe9ff');
  if (!site.surveyed) {
    label(ctx, `+${site.yield} ${resourceName(site.resource)}`, site.x, site.y + site.radius + 22, resourceColor(site.resource), 13);
  }
}

// Three deterministic surface patches per site, from its name.
function siteMarks(site) {
  let seed = 0;
  for (const ch of site.name) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const marks = [];
  for (let i = 0; i < 3; i += 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const angle = (seed / 4294967296) * Math.PI * 2;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const dist = (seed / 4294967296) * site.radius * 0.55;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    marks.push({
      dx: Math.cos(angle) * dist,
      dy: Math.sin(angle) * dist,
      rx: site.radius * (0.18 + (seed / 4294967296) * 0.2),
      ry: site.radius * (0.12 + (seed / 4294967296) * 0.16),
      rot: angle,
    });
  }
  return marks;
}

function drawShip(ctx, ship, time) {
  // Engine trail.
  if (ship.thrusting && ship.trail.length > 1) {
    ctx.strokeStyle = 'rgba(255, 190, 90, 0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ship.trail[0].x, ship.trail[0].y);
    for (const point of ship.trail) ctx.lineTo(point.x, point.y);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  // Flame when thrusting.
  if (ship.thrusting) {
    const flicker = 16 + Math.sin(time * 40) * 5;
    const flame = ctx.createLinearGradient(-SHIP.radius, 0, -SHIP.radius - flicker - 12, 0);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-SHIP.radius + 2, -6);
    ctx.lineTo(-SHIP.radius - flicker - 10, 0);
    ctx.lineTo(-SHIP.radius + 2, 6);
    ctx.closePath();
    ctx.fill();
  }

  // The ship: a dart silhouette with a gold canopy and twin wings.
  ctx.fillStyle = '#e8eefc';
  ctx.strokeStyle = '#7f93b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(SHIP.radius + 6, 0);
  ctx.lineTo(-SHIP.radius * 0.6, -SHIP.radius * 0.62);
  ctx.lineTo(-SHIP.radius * 0.35, 0);
  ctx.lineTo(-SHIP.radius * 0.6, SHIP.radius * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(2, 0, 6, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5d5d';
  ctx.fillRect(-SHIP.radius * 0.6 - 2, -8, 3, 16);
  ctx.restore();

  // A soft glow so the ship reads against dark space.
  const glow = ctx.createRadialGradient(ship.x, ship.y, 2, ship.x, ship.y, 34);
  glow.addColorStop(0, 'rgba(160, 200, 255, 0.18)');
  glow.addColorStop(1, 'rgba(160, 200, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(ship.x - 34, ship.y - 34, 68, 68);
}

function drawAutopilot(ctx, ship) {
  if (!ship.autopilot) return;
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(ship.autopilot.x, ship.autopilot.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(ship.autopilot.x, ship.autopilot.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ship.autopilot.x - 16, ship.autopilot.y);
  ctx.lineTo(ship.autopilot.x + 16, ship.autopilot.y);
  ctx.moveTo(ship.autopilot.x, ship.autopilot.y - 16);
  ctx.lineTo(ship.autopilot.x, ship.autopilot.y + 16);
  ctx.stroke();
}

// ---- HUD ----

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function drawHud(ctx, game, mouse) {
  const { ship } = game;
  const { done, total } = surveyProgress(game.world);

  // Top-left: ship status — fuel, speed, credits.
  panel(ctx, 14, 12, 268, 118);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT(15);
  ctx.textAlign = 'left';
  ctx.fillText('SS STARLING  ·  SURVEY RUN', 26, 34);
  ctx.font = FONT_MONO(13);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText(`VEL ${Math.round(shipSpeed(ship))} u/s`, 26, 56);
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.fillText(`CREDITS  ${game.credits}`, 150, 56);

  // Fuel bar.
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT(12);
  ctx.fillText('FUEL', 26, 80);
  const fuelW = 200;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, 66, 70, fuelW, 12, 6);
  ctx.fill();
  ctx.fillStyle = ship.fuel < 20 ? PALETTE.fuelLow : PALETTE.fuelGood;
  roundRect(ctx, 66, 70, (fuelW * ship.fuel) / 100, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT_MONO(12);
  ctx.fillText(`${Math.round(ship.fuel)}%`, 26, 104);
  if (ship.docked) {
    ctx.fillStyle = PALETTE.fuelGood;
    ctx.fillText('DOCKED — REFUELLING', 66, 104);
  } else if (ship.fuel < 20) {
    ctx.fillStyle = PALETTE.fuelLow;
    ctx.fillText('LOW FUEL — FIND THE DEPOT', 66, 104);
  }

  // Top-right: mission clock and survey progress.
  panel(ctx, VIEW_W - 282, 12, 268, 118);
  const minutes = Math.floor(game.timeLeft / 60);
  const seconds = Math.floor(game.timeLeft % 60);
  ctx.fillStyle = game.timeLeft < 60 ? PALETTE.fuelLow : PALETTE.hudText;
  ctx.font = FONT(15);
  ctx.textAlign = 'right';
  ctx.fillText(`MISSION CLOCK  ${minutes}:${String(seconds).padStart(2, '0')}`, VIEW_W - 26, 34);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT_MONO(13);
  ctx.fillText(`SURVEY  ${done} / ${total} SITES`, VIEW_W - 26, 56);
  const barW = 220;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, VIEW_W - 246, 66, barW, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7fe3ff';
  roundRect(ctx, VIEW_W - 246, 66, (barW * done) / total, 12, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT(12);
  ctx.textAlign = 'left';
  ctx.fillText('M — zoom map   ·   P — pause   ·   R — restart', VIEW_W - 268, 104);

  // Bottom-left: resources banked, two rows of two so nothing crowds.
  panel(ctx, 14, VIEW_H - 92, 268, 78);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT(13);
  ctx.fillText(`RESOURCES  ·  ${totalResources(game)} UNITS`, 26, VIEW_H - 68);
  ctx.font = FONT_MONO(13);
  const resourceRow = (kinds, y) => {
    let rx = 26;
    for (const kind of kinds) {
      ctx.fillStyle = resourceColor(kind);
      const text = `${resourceName(kind)} ${game.resources[kind]}`;
      ctx.fillText(text, rx, y);
      rx += ctx.measureText(text).width + 18;
    }
  };
  resourceRow(['ore', 'crystal'], VIEW_H - 44);
  resourceRow(['water', 'bio'], VIEW_H - 22);

  // Hint line under the top bar.
  if (game.message && game.messageTime > 0) {
    ctx.font = FONT(14);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8, 14, 34, 0.7)';
    const w = ctx.measureText(game.message).width + 28;
    roundRect(ctx, (VIEW_W - w) / 2, 140, w, 30, 15);
    ctx.fill();
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.fillText(game.message, VIEW_W / 2, 160);
    ctx.textAlign = 'left';
  }

  // Scan prompt when a site is in range.
  const near = nearestSiteInRange(game);
  if (near && game.phase === 'playing' && !game.scanning) {
    ctx.font = FONT(15);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.logNew;
    ctx.fillText(`Press E to scan ${near.name}  (+${near.yield} ${resourceName(near.resource)})`, VIEW_W / 2, VIEW_H - 108);
    ctx.textAlign = 'left';
  }
  if (game.scanning) {
    ctx.font = FONT(15);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.logNew;
    ctx.fillText(`Scanning ${game.scanning.name}… ${Math.round(game.scanning.scanProgress * 100)}%`, VIEW_W / 2, VIEW_H - 108);
    ctx.textAlign = 'left';
  }
}

function nearestSiteInRange(game) {
  for (const site of game.world.sites) {
    const d = Math.hypot(site.x - game.ship.x, site.y - game.ship.y) - site.radius;
    if (d < SHIP.scanRange && !site.surveyed) return site;
  }
  return null;
}

// ---- discovery log ----

function drawLog(ctx, game) {
  const x = VIEW_W - 282;
  const y = VIEW_H - 246;
  panel(ctx, x, y, 268, 232);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT(13);
  ctx.fillText('DISCOVERY LOG', x + 12, y + 22);
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.beginPath();
  ctx.moveTo(x + 12, y + 30);
  ctx.lineTo(x + 256, y + 30);
  ctx.stroke();

  ctx.font = FONT(12.5);
  let lineY = y + 50;
  if (game.log.length === 0) {
    ctx.fillStyle = PALETTE.hudDim;
    ctx.fillText('No discoveries yet.', x + 12, lineY);
    ctx.fillText('Fly to a planet and scan it.', x + 12, lineY + 18);
  }
  for (const entry of game.log.slice(0, 7)) {
    ctx.fillStyle = entry.kind === 'good' ? PALETTE.logNew : entry.kind === 'bad' ? PALETTE.fuelLow : PALETTE.hudText;
    const lines = wrapText(ctx, entry.text, 244);
    for (const line of lines.slice(0, 2)) {
      ctx.fillText(line, x + 12, lineY);
      lineY += 16;
    }
    lineY += 4;
    if (lineY > y + 220) break;
  }
}

// ---- minimap ----

function drawMinimap(ctx, game) {
  const size = 150;
  const x = 14;
  const y = VIEW_H - 268;
  const scale = size / 8400;
  panel(ctx, x, y, size, size + 24);
  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fb4ff';
  ctx.beginPath();
  ctx.arc(game.world.depot.x, game.world.depot.y, 60, 0, Math.PI * 2);
  ctx.fill();
  for (const site of game.world.sites) {
    ctx.fillStyle = site.surveyed ? '#5ee6a8' : site.color;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.surveyed ? 34 : 46, 0, Math.PI * 2);
    ctx.fill();
  }
  // The ship, always visible on the map, drawn at fixed screen sizes so the
  // chart reads at a glance.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(game.ship.x, game.ship.y, 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Fixed-size dots on top of the scaled map, so sites read as places.
  const dot = (wx, wy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x + size / 2 + wx * scale, y + size / 2 + wy * scale, r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(0, 0, '#ffd166', 4);
  dot(game.world.depot.x, game.world.depot.y, '#8fb4ff', 3);
  for (const site of game.world.sites) {
    dot(site.x, site.y, site.surveyed ? '#5ee6a8' : site.color, 3);
  }
  dot(game.ship.x, game.ship.y, '#ffffff', 3.5);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x + size / 2 + game.ship.x * scale, y + size / 2 + game.ship.y * scale, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT(11);
  ctx.fillText('STAR CHART — Solenne system', x + 8, y + size + 16);
}

// ---- screens ----

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9b0';
  ctx.font = FONT(58, 800);
  ctx.fillText('STARFALL SURVEY', VIEW_W / 2, 210);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT(19);
  ctx.fillText('Chart ten worlds in one survey run. Fuel is the budget — the clock is the pressure.', VIEW_W / 2, 252);
  ctx.font = FONT(16);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('WASD / arrows — thrust and turn      ·      Click a planet — autopilot', VIEW_W / 2, 320);
  ctx.fillText('E — scan a site in range      ·      Dock at Depot Meridian to refuel', VIEW_W / 2, 348);
  ctx.fillText('M — zoom the chart      ·      P — pause      ·      R — restart', VIEW_W / 2, 376);
  ctx.fillStyle = PALETTE.hudAccent;
  ctx.font = FONT(20, 700);
  ctx.fillText('Press ENTER to launch', VIEW_W / 2, 448);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT(13);
  ctx.fillText('Ten sites · four resources · one ship · eight minutes', VIEW_W / 2, 486);
  ctx.textAlign = 'left';
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.66)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT(40, 800);
  ctx.fillText('PAUSED', VIEW_W / 2, 330);
  ctx.font = FONT(17);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.fillText('P to resume  ·  R to restart the run', VIEW_W / 2, 372);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, game, title, color) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.7)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const { done, total } = surveyProgress(game.world);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = FONT(44, 800);
  ctx.fillText(title, VIEW_W / 2, 250);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT(19);
  ctx.fillText(`Sites surveyed: ${done} of ${total}   ·   Credits earned: ${game.credits}`, VIEW_W / 2, 300);
  ctx.fillText(`Resources banked: ${totalResources(game)} units  (Ore ${game.resources.ore} · Crystal ${game.resources.crystal} · Water ${game.resources.water} · Bio ${game.resources.bio})`, VIEW_W / 2, 332);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT(16);
  ctx.fillText('Press R to fly another survey run', VIEW_W / 2, 396);
  ctx.textAlign = 'left';
}

// ---- helpers ----

function label(ctx, text, x, y, color, size = 13) {
  ctx.font = FONT(size, 700);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(4, 7, 18, 0.6)';
  const w = ctx.measureText(text).width;
  roundRect(ctx, x - w / 2 - 6, y - size - 2, w + 12, size + 8, 4);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 2);
  ctx.textAlign = 'left';
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Lighten / darken a hex colour by a fixed step.
function lighten(hex) {
  return shift(hex, 52);
}
function darken(hex) {
  return shift(hex, -52);
}
function shift(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}
