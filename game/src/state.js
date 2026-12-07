// Match state: squads, ball, clock, score and the phase machine.
import { PITCH, FORMATION, MATCH_SECONDS } from './config.js';

export function homeSpot(team, slot) {
  const f = FORMATION[slot];
  const fx = team === 0 ? f.x : 1 - f.x;
  return { x: PITCH.x + fx * PITCH.w, y: PITCH.y + f.y * PITCH.h };
}

export function makePlayer(team, slot) {
  const spot = homeSpot(team, slot);
  return {
    team, slot, role: FORMATION[slot].role, name: FORMATION[slot].name,
    x: spot.x, y: spot.y, vx: 0, vy: 0, face: team === 0 ? 0 : Math.PI,
    stamina: 1, kickCooldown: 0, stun: 0, dive: 0, runPhase: Math.random() * 6,
  };
}

export function createMatch() {
  return {
    phase: 'title',            // title | play | goal | fulltime | paused
    clock: MATCH_SECONDS,
    score: [0, 0],
    players: [0, 1].flatMap((t) => FORMATION.map((_, s) => makePlayer(t, s))),
    ball: { x: 640, y: 374, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0 },
    controlled: 4,             // index into players: the human's current boot
    power: 0, charging: false,
    banner: '', bannerT: 0, ticker: 'Monsoon Cup final — press ENTER to kick off.',
    confetti: [], crowdHeat: 0.25, shake: 0, time: 0,
    stats: { shots: [0, 0], passes: [0, 0], tackles: [0, 0], saves: [0, 0] },
    restartT: 0, scorer: -1,
  };
}

export function resetKickoff(state, concedingTeam) {
  for (const p of state.players) {
    const spot = homeSpot(p.team, p.slot);
    p.x = spot.x; p.y = spot.y; p.vx = 0; p.vy = 0; p.stun = 0; p.dive = 0;
    p.face = p.team === 0 ? 0 : Math.PI;
  }
  const b = state.ball;
  b.x = PITCH.x + PITCH.w / 2; b.y = PITCH.y + PITCH.h / 2;
  b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0; b.owner = null;
  // The side that conceded restarts with the ball at the centre spot.
  const taker = state.players.find((p) => p.team === concedingTeam && p.slot === 4);
  taker.x = b.x - (concedingTeam === 0 ? 26 : -26); taker.y = b.y;
  b.owner = taker; b.lastTouch = concedingTeam;
  if (concedingTeam === 0) state.controlled = state.players.indexOf(taker);
}

export function clockText(state) {
  const left = Math.max(0, Math.ceil(state.clock));
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function say(state, line) { state.ticker = line; }
export function banner(state, text, seconds = 2.2) {
  state.banner = text; state.bannerT = seconds;
}
