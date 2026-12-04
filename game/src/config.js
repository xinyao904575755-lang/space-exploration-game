// Starfall Survey — tuning, palette and the star system's named places.
// Every number that shapes how the game feels lives here, so balancing is
// one file's job and the rest of the code only reads it.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The star system is this wide in world units; the camera shows a window of it.
export const WORLD_R = 4200;

// Mission clock: one survey run lasts this many seconds of play.
export const MISSION_SECONDS = 480;

// Ship tuning.
export const SHIP = {
  radius: 14,
  thrust: 260, // world units per second squared
  maxSpeed: 340,
  drag: 0.35, // per second, gentle space drag so the ship can stop
  turnRate: 5.2, // radians per second when steering by keys
  fuelMax: 100,
  fuelBurn: 2.6, // per second of full thrust
  fuelRefillRate: 22, // per second while docked at the depot
  scanRange: 170, // must be this close to a site to scan it
  scanSeconds: 2.6, // a scan takes this long, channelled
  dockRange: 90,
};

// Autopilot: how eagerly the ship steers toward a clicked waypoint.
export const AUTOPILOT = {
  arriveRadius: 26,
  steerGain: 2.4,
};

// What a scan is worth, in credits, and how much of each resource a site holds.
export const SURVEY_CREDITS = 120;
export const DISCOVERY_BONUS = 60;

// Palette: deep-space blues, warm starlight, one accent per resource.
export const PALETTE = {
  spaceTop: '#070b1d',
  spaceBottom: '#0d1230',
  nebulaA: 'rgba(88, 60, 160, 0.20)',
  nebulaB: 'rgba(24, 120, 140, 0.16)',
  nebulaC: 'rgba(180, 70, 110, 0.12)',
  star: '#ffe9b0',
  hudPanel: 'rgba(8, 14, 34, 0.78)',
  hudBorder: 'rgba(140, 180, 255, 0.35)',
  hudText: '#dfe9ff',
  hudDim: '#8fa3cc',
  hudAccent: '#ffd166',
  fuelGood: '#5ee6a8',
  fuelLow: '#ff5d5d',
  ore: '#e8a34c',
  crystal: '#7fe3ff',
  water: '#4c9dff',
  bio: '#8dff7a',
  logNew: '#ffe9a8',
};

// The sites worth reaching. Each has a place in the system, a colour, a
// resource it yields, and a line the log prints when it is surveyed.
export const SITES = [
  {
    id: 'haven', kind: 'planet', name: 'Haven', x: -1150, y: -820, radius: 92,
    color: '#5fae6e', atmosphere: '#9fe0ae', resource: 'bio', yield: 6,
    blurb: 'Garden world. Spore forests hum under a green sky.',
  },
  {
    id: 'cinder', kind: 'planet', name: 'Cinder', x: 1080, y: -980, radius: 70,
    color: '#c65b33', atmosphere: '#ff9a5c', resource: 'ore', yield: 8,
    blurb: 'Volcanic world. Rivers of molten metal cool into rich ore.',
  },
  {
    id: 'tidepool', kind: 'planet', name: 'Tidepool', x: 1560, y: 640, radius: 84,
    color: '#3f8fd2', atmosphere: '#8fd0ff', resource: 'water', yield: 9,
    blurb: 'Ocean world. Ice shelves hide deep, drinkable seas.',
  },
  {
    id: 'spire', kind: 'planet', name: 'Spire', x: -1680, y: 420, radius: 64,
    color: '#b9c4d6', atmosphere: '#e8eefc', resource: 'crystal', yield: 7,
    blurb: 'Crystal world. Towers of quartz sing in the wind.',
  },
  {
    id: 'ember', kind: 'planet', name: 'Ember', x: 420, y: 1520, radius: 78,
    color: '#d98a2b', atmosphere: '#ffc46b', resource: 'ore', yield: 5,
    blurb: 'Desert world. Dunes of rust-red sand hide old impacts.',
  },
  {
    id: 'veil', kind: 'planet', name: 'Veil', x: -520, y: 1780, radius: 96,
    color: '#8f7fd6', atmosphere: '#c9b8ff', resource: 'bio', yield: 6,
    blurb: 'Cloud world. Floating kelp forests drift in violet mist.',
  },
  {
    id: 'halcyon', kind: 'planet', name: 'Halcyon', x: 1980, y: -320, radius: 110,
    color: '#e0a458', atmosphere: '#ffe1a1', resource: 'crystal', yield: 10,
    blurb: 'Ringed giant. Its rings glitter with harvestable crystal.',
    rings: true,
  },
  {
    id: 'derelict', kind: 'station', name: 'Derelict Kestrel', x: -220, y: -1560, radius: 46,
    color: '#9aa7bd', atmosphere: '#cdd7e8', resource: 'ore', yield: 4,
    blurb: 'A silent survey ship, adrift for decades. Its hold is intact.',
  },
  {
    id: 'comet', kind: 'comet', name: "Comet Asha", x: 2350, y: 1150, radius: 40,
    color: '#aee6ff', atmosphere: '#d8f4ff', resource: 'water', yield: 7,
    blurb: 'A bright comet. Its tail is pure, frozen water.',
  },
  {
    id: 'rift', kind: 'anomaly', name: 'The Rift', x: 60, y: -2150, radius: 58,
    color: '#ff7ad9', atmosphere: '#ffb3e6', resource: 'crystal', yield: 12,
    blurb: 'A shimmering tear in space. Readings make no sense — in a good way.',
  },
];

// The depot: a fuel station in a low orbit near the star, where the run starts.
export const DEPOT = { name: 'Depot Meridian', x: -260, y: 260, radius: 52 };

// The asteroid belt: a ring of rocks between the inner and outer planets.
export const BELT = { radius: 1150, width: 260, count: 190 };

// Fixed starfield seeds so the sky looks the same every run.
export const STAR_SEED = 20261204;
export const BELT_SEED = 99173;
