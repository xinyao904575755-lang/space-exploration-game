// The star system: the star, the named survey sites, the fuel depot and the
// asteroid belt. This file builds the world once per run and answers the
// questions the game asks about it: what is near this point, what is still
// unsurveyed, and where the ship may safely fly.

import { BELT, BELT_SEED, DEPOT, SITES, STAR_SEED, WORLD_R } from './config.js';
import { makeRng, range } from './random.js';

// The star sits at the centre of the system and warms the inner planets.
export const STAR = { name: 'Solenne', x: 0, y: 0, radius: 150 };

export function createWorld() {
  const starRng = makeRng(STAR_SEED);
  const beltRng = makeRng(BELT_SEED);

  // A fixed field of background stars, three depths for parallax.
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({
      x: range(starRng, -WORLD_R, WORLD_R),
      y: range(starRng, -WORLD_R, WORLD_R),
      depth: 0.25 + starRng() * 0.75,
      size: 0.6 + starRng() * 1.9,
      twinkle: starRng() * Math.PI * 2,
    });
  }

  // Soft nebula blobs, fixed in the sky.
  const nebulae = [];
  for (let i = 0; i < 14; i += 1) {
    nebulae.push({
      x: range(starRng, -WORLD_R, WORLD_R),
      y: range(starRng, -WORLD_R, WORLD_R),
      radius: range(starRng, 320, 780),
      hue: i % 3,
    });
  }

  // The belt: rocks on a ring, each with its own slow orbit.
  const asteroids = [];
  for (let i = 0; i < BELT.count; i += 1) {
    const angle = beltRng() * Math.PI * 2;
    const radius = BELT.radius + range(beltRng, -BELT.width / 2, BELT.width / 2);
    asteroids.push({
      angle,
      radius,
      size: range(beltRng, 3, 11),
      spin: range(beltRng, -0.6, 0.6),
      orbitSpeed: range(beltRng, 0.008, 0.02) * (beltRng() > 0.5 ? 1 : -1),
    });
  }

  // Sites are copied from the config so a run can mark them surveyed.
  const sites = SITES.map((site) => ({ ...site, surveyed: false, scanProgress: 0 }));

  return {
    star: STAR,
    depot: { ...DEPOT, name: DEPOT.name },
    sites,
    stars,
    nebulae,
    asteroids,
    time: 0, // seconds since the run began
  };
}

// Where an asteroid is right now, given the world's clock.
export function asteroidPosition(rock, time) {
  const angle = rock.angle + rock.orbitSpeed * time;
  return {
    x: Math.cos(angle) * rock.radius,
    y: Math.sin(angle) * rock.radius,
    spin: rock.spin * time,
  };
}

// The nearest site within `range` of a point, or null when none is close.
export function nearestSite(world, x, y, maxRange) {
  let best = null;
  let bestDistance = maxRange;
  for (const site of world.sites) {
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestDistance) {
      bestDistance = d;
      best = site;
    }
  }
  return best;
}

// How many sites the survey has finished, and how many there are.
export function surveyProgress(world) {
  const done = world.sites.filter((site) => site.surveyed).length;
  return { done, total: world.sites.length };
}

// True when the ship is close enough to dock and refuel at the depot.
export function nearDepot(world, x, y, extra = 0) {
  return Math.hypot(world.depot.x - x, world.depot.y - y) < world.depot.radius + extra;
}

// The star burns: true when a point is inside the star's danger glow.
export function insideStar(world, x, y) {
  return Math.hypot(world.star.x - x, world.star.y - y) < world.star.radius + 26;
}
