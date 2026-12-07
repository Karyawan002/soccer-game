// Monsoon Cup — pitch geometry, kits and match tuning in one place.
export const VIEW = { w: 1280, h: 720 };
export const PITCH = { x: 96, y: 118, w: 1088, h: 512 };
export const GOAL = { depth: 34, mouth: 158 };          // mouth = goal height px
export const MATCH_SECONDS = 120;                       // two-minute rooftop final
export const BALL = { r: 9, friction: 0.42, maxSpeed: 980 };
export const PLAYER = { r: 15, walk: 238, sprint: 348, accel: 1500 };

// Original rooftop clubs: teal home side the player leads, coral visitors.
export const TEAMS = [
  { id: 'TEA', name: 'Tidepool Teal', short: 'TEAL', shirt: '#12b5a5', trim: '#e8fff9',
    shorts: '#073b4c', skin: ['#8d5524', '#c68642', '#e0ac69', '#f1c27d', '#6b4423'],
    keeper: '#ffd166', dir: 1 },
  { id: 'COR', name: 'Coral Rovers', short: 'CORAL', shirt: '#ef476f', trim: '#fff3f6',
    shorts: '#3d0c2e', skin: ['#f1c27d', '#e0ac69', '#8d5524', '#c68642', '#ffdbac'],
    keeper: '#8ecae6', dir: -1 },
];

// 5-a-side shape per team, as fractions of the pitch (x from own goal).
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.50, name: 'Keeper' },
  { role: 'DF', x: 0.24,  y: 0.30, name: 'Anchor' },
  { role: 'DF', x: 0.24,  y: 0.70, name: 'Anchor' },
  { role: 'MF', x: 0.42,  y: 0.50, name: 'Engine' },
  { role: 'FW', x: 0.475, y: 0.42, name: 'Striker' },
];

export const COMMENTARY = {
  kickoff: 'Kick-off under the floodlights — the rooftop crowd is loud!',
  pass: ['Neat triangle, Teal are shaping the move.', 'Pass travels, boots answer.',
         'One touch, two touch — lovely rhythm.'],
  through: 'Threaded through the gap! The crowd rises…',
  press: 'Pressing in pairs — Coral have nowhere to turn.',
  tackle: 'Won cleanly! The tackle flips the whole picture.',
  save: 'The keeper reads it and palms it away!',
  post: 'Off the post! The rooftop gasps as one.',
  goal: ['GOAL! The net ripples and the crowd erupts!',
         'Buried! Confetti over the rooftop!'],
  corner: 'Corner ball — everyone piles into the box.',
  throwin: 'Throw-in on the touchline.',
  fulltime: 'Full time on the rooftop!',
};
