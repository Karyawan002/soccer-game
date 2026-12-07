// Ball actions: dribble, pass, through ball, shot, tackle, goals, restarts.
import { PITCH, GOAL, BALL, COMMENTARY } from './config.js';
import { say, banner, resetKickoff } from './state.js';
import { sfx } from './audio.js';

export const goalCentreY = PITCH.y + PITCH.h / 2;
export const goalLineX = (team) => (team === 0 ? PITCH.x + PITCH.w : PITCH.x);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

export function kickBall(state, player, tx, ty, speed, lift = 0) {
  const b = state.ball;
  const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
  b.vx = (dx / d) * speed; b.vy = (dy / d) * speed;
  b.vz = lift; b.owner = null; b.lastTouch = player.team;
  player.kickCooldown = 0.35;
}

export function passTo(state, player, mate, through = false) {
  const lead = through ? 0.55 : 0.22;
  const tx = mate.x + mate.vx * lead + (through ? (player.team === 0 ? 90 : -90) : 0);
  const ty = mate.y + mate.vy * lead;
  const dist = Math.hypot(tx - state.ball.x, ty - state.ball.y);
  kickBall(state, player, tx, ty, Math.min(760, 300 + dist * 1.55));
  state.stats.passes[player.team]++;
  sfx.pass();
  if (player.team === 0) say(state, through ? COMMENTARY.through : pick(COMMENTARY.pass));
}

export function shootAt(state, player, tx, ty, power) {
  const speed = 560 + power * 560;
  kickBall(state, player, tx, ty, speed, 130 + power * 260); // the shot rises
  state.stats.shots[player.team]++;
  state.crowdHeat = Math.min(1, state.crowdHeat + 0.25);
  sfx.kick();
}

export function tackle(state, player) {
  const b = state.ball;
  if (!b.owner || b.owner.team === player.team) return false;
  const d = Math.hypot(b.owner.x - player.x, b.owner.y - player.y);
  if (d > 46) return false;
  b.owner.stun = 0.8;
  b.owner = player; b.lastTouch = player.team;
  player.kickCooldown = 0.15;
  state.stats.tackles[player.team]++;
  sfx.tackle();
  if (player.team === 0) say(state, COMMENTARY.tackle);
  return true;
}

function spawnConfetti(state, x, y) {
  const colours = ['#12b5a5', '#ffd166', '#ef476f', '#e8fff9', '#8ecae6'];
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x, y, vx: (Math.random() - 0.5) * 520, vy: -Math.random() * 420 - 80,
      life: 1.6 + Math.random(), colour: pick(colours), spin: Math.random() * 9,
    });
  }
}

export function awardGoal(state, scoringTeam) {
  state.score[scoringTeam]++;
  state.scorer = scoringTeam;
  state.phase = 'goal';
  state.restartT = 2.6;
  state.crowdHeat = 1;
  state.shake = 7;
  banner(state, scoringTeam === 0 ? 'GOAL — TEAL!' : 'GOAL — CORAL!', 2.4);
  say(state, pick(COMMENTARY.goal));
  spawnConfetti(state, goalLineX(scoringTeam), goalCentreY);
  sfx.goal(); sfx.whistle(1);
}

// Returns true when play must pause for a restart.
export function settleBall(state, dt) {
  const b = state.ball;
  if (b.owner) {
    // Dribble: the ball sits a boot-length ahead of its owner.
    const o = b.owner;
    b.x = o.x + Math.cos(o.face) * 24;
    b.y = o.y + Math.sin(o.face) * 24;
    b.vx = o.vx; b.vy = o.vy; b.z = 0; b.vz = 0;
    return false;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  const drag = Math.exp(-BALL.friction * dt);
  b.vx *= drag; b.vy *= drag;
  if (b.z > 0 || b.vz > 0) { b.z += b.vz * dt; b.vz -= 900 * dt; if (b.z < 0) { b.z = 0; b.vz = 0; } }

  const inMouth = Math.abs(b.y - goalCentreY) < GOAL.mouth / 2;
  // Posts: bounce with a clang when the ball kisses the woodwork.
  for (const gx of [PITCH.x, PITCH.x + PITCH.w]) {
    for (const gy of [goalCentreY - GOAL.mouth / 2, goalCentreY + GOAL.mouth / 2]) {
      if (Math.hypot(b.x - gx, b.y - gy) < BALL.r + 5 && b.z < 46) {
        b.vx = -b.vx * 0.62; b.vy = (b.y - gy) * 9;
        b.x += b.vx * 0.02;
        sfx.post(); sfx.crowdOoh(); say(state, COMMENTARY.post);
        state.crowdHeat = Math.min(1, state.crowdHeat + 0.3);
      }
    }
  }
  // Crossing a goal line: goal, corner or goal kick.
  if (b.x < PITCH.x - 6 || b.x > PITCH.x + PITCH.w + 6) {
    const attacking = b.x > PITCH.x + PITCH.w ? 0 : 1; // team shooting that way
    if (inMouth && b.z < 52) { awardGoal(state, attacking); return true; }
    const corner = b.lastTouch !== attacking;
    restartAt(state, corner ? attacking : 1 - attacking,
      corner ? (attacking === 0 ? PITCH.x + PITCH.w - 14 : PITCH.x + 14)
             : (attacking === 0 ? PITCH.x + PITCH.w - 90 : PITCH.x + 90),
      corner ? (b.y < goalCentreY ? PITCH.y + 14 : PITCH.y + PITCH.h - 14) : goalCentreY);
    say(state, corner ? COMMENTARY.corner : 'Goal kick — the keeper restarts play.');
    return false;
  }
  // Touchlines: throw-in to the other side.
  if (b.y < PITCH.y - 4 || b.y > PITCH.y + PITCH.h + 4) {
    restartAt(state, 1 - b.lastTouch,
      Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.w - 30, b.x)),
      b.y < PITCH.y ? PITCH.y + 16 : PITCH.y + PITCH.h - 16);
    say(state, COMMENTARY.throwin);
    return false;
  }
  // First touch: a nearby player collects a slow or friendly ball.
  const speed = Math.hypot(b.vx, b.vy);
  for (const p of state.players) {
    if (p.kickCooldown > 0 || p.stun > 0) continue;
    const reach = p.role === 'GK' ? 40 : 27;
    if (Math.hypot(p.x - b.x, p.y - b.y) < reach && b.z < 34) {
      if (p.role === 'GK' && speed > 430) {
        // A rising shot is parried away, not caught.
        b.vx = (p.team === 0 ? 1 : -1) * 380;
        b.vy = (b.y - goalCentreY) * 4.4; b.vz = 160; b.lastTouch = p.team;
        p.dive = 0.55; state.stats.saves[p.team]++;
        sfx.save(); say(state, COMMENTARY.save);
        state.crowdHeat = Math.min(1, state.crowdHeat + 0.35);
        return false;
      }
      if (speed < 720 || p.team === b.lastTouch) {
        b.owner = p; b.lastTouch = p.team;
        if (p.team === 0) state.controlled = state.players.indexOf(p);
        return false;
      }
    }
  }
  return false;
}

function restartAt(state, team, x, y) {
  const b = state.ball;
  b.x = x; b.y = y; b.vx = 0; b.vy = 0; b.z = 0; b.vz = 0;
  const taker = state.players
    .filter((p) => p.team === team && p.role !== 'GK')
    .sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0];
  taker.x = x + (team === 0 ? -22 : 22); taker.y = y;
  taker.face = team === 0 ? 0 : Math.PI;
  b.owner = taker; b.lastTouch = team;
  if (team === 0) state.controlled = state.players.indexOf(taker);
  sfx.whistle(1);
}

export function afterGoal(state) {
  resetKickoff(state, 1 - state.scorer);
  state.phase = 'play';
  say(state, COMMENTARY.kickoff);
}
