// Team shape and decisions: pressing pairs, support runs, keeper positioning.
import { PITCH, PLAYER, COMMENTARY } from './config.js';
import { homeSpot, say } from './state.js';
import { passTo, shootAt, tackle, goalCentreY, goalLineX } from './actions.js';

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function steer(player, tx, ty, speed, dt) {
  const dx = tx - player.x, dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) { player.vx *= 0.8; player.vy *= 0.8; return; }
  const want = Math.min(speed, d * 4);
  player.vx += ((dx / d) * want - player.vx) * Math.min(1, dt * 7);
  player.vy += ((dy / d) * want - player.vy) * Math.min(1, dt * 7);
  if (Math.hypot(player.vx, player.vy) > 24) {
    player.face = Math.atan2(player.vy, player.vx);
  }
}

function keeperTarget(state, keeper) {
  const b = state.ball;
  const lineX = keeper.team === 0 ? PITCH.x + 42 : PITCH.x + PITCH.w - 42;
  const advance = Math.abs(b.x - lineX) < 300 ? (keeper.team === 0 ? 26 : -26) : 0;
  const y = goalCentreY + Math.max(-86, Math.min(86, (b.y - goalCentreY) * 0.62));
  return { x: lineX + advance, y };
}

function shapeTarget(state, player) {
  // Formation slides toward the ball so the team stays compact.
  const home = homeSpot(player.team, player.slot);
  const pull = player.team === (state.ball.owner?.team ?? -1) ? 0.30 : 0.20;
  return {
    x: home.x + (state.ball.x - (PITCH.x + PITCH.w / 2)) * pull,
    y: home.y + (state.ball.y - goalCentreY) * pull * 0.7,
  };
}

function carrierDecision(state, player, dt) {
  const goalX = goalLineX(player.team);
  const toGoal = Math.abs(goalX - player.x);
  const nearestFoe = Math.min(...state.players
    .filter((p) => p.team !== player.team).map((p) => dist(p, player)));
  player.think = (player.think ?? 0) - dt;
  if (player.role === 'GK') {
    if (player.think <= 0) {
      const mates = state.players.filter((p) => p.team === player.team && p.role !== 'GK');
      passTo(state, player, mates[Math.floor(Math.random() * mates.length)]);
    }
    return;
  }
  if (toGoal < 330 && player.think <= 0) {
    const aimY = goalCentreY + (Math.random() - 0.5) * 110;
    shootAt(state, player, goalX, aimY, 0.45 + Math.random() * 0.45);
    return;
  }
  if ((nearestFoe < 92 || Math.random() < dt * 0.35) && player.think <= 0) {
    const mates = state.players.filter((p) => p.team === player.team && p !== player && p.role !== 'GK');
    const forward = mates.filter((m) => (player.team === 0 ? m.x > player.x - 60 : m.x < player.x + 60));
    const pool = forward.length ? forward : mates;
    passTo(state, player, pool[Math.floor(Math.random() * pool.length)], Math.random() < 0.3);
    return;
  }
  // Dribble at goal, veering away from the closest marker.
  const foe = state.players.filter((p) => p.team !== player.team)
    .sort((a, b) => dist(a, player) - dist(b, player))[0];
  const dodge = foe && dist(foe, player) < 120 ? (player.y < foe.y ? -130 : 130) : 0;
  steer(player, goalX, goalCentreY + dodge + (player.y - goalCentreY) * 0.3,
    PLAYER.walk * 0.92, dt);
}

export function updateAI(state, dt) {
  const b = state.ball;
  const ownerTeam = b.owner?.team ?? -1;
  for (const p of state.players) {
    if (p.stun > 0) { p.stun -= dt; p.vx *= 0.85; p.vy *= 0.85; continue; }
    p.kickCooldown = Math.max(0, p.kickCooldown - dt);
    p.dive = Math.max(0, p.dive - dt);
    const isHuman = state.players[state.controlled] === p;
    if (isHuman) continue;

    if (b.owner === p) {
      if (p.think === undefined || p.think < 0) p.think = 0.55 + Math.random() * 0.5;
      carrierDecision(state, p, dt);
      continue;
    }
    if (p.role === 'GK') {
      const t = keeperTarget(state, p);
      steer(p, t.x, t.y, PLAYER.walk * 1.15, dt);
      continue;
    }
    const mates = state.players.filter((m) => m.team === p.team && m.role !== 'GK');
    const ranked = [...mates].sort((a, c) => dist(a, b) - dist(c, b));
    const rank = ranked.indexOf(p);
    if (ownerTeam !== p.team && rank === 0) {
      // First presser hunts the ball; the second cuts the passing lane.
      steer(p, b.x, b.y, PLAYER.sprint * 0.86, dt);
      p.stamina = Math.max(0.25, p.stamina - dt * 0.05);
      if (b.owner && dist(p, b.owner) < 44 && Math.random() < dt * 2.4) tackle(state, p);
      if (p.team === 0 && b.owner?.team === 1 && Math.random() < dt * 0.4) {
        say(state, COMMENTARY.press);
      }
    } else if (ownerTeam !== p.team && rank === 1 && b.owner) {
      steer(p, (b.x + goalLineX(1 - p.team)) / 2, (b.y + goalCentreY) / 2,
        PLAYER.walk, dt);
    } else if (!b.owner && rank === 0) {
      steer(p, b.x, b.y, PLAYER.sprint * 0.9, dt);   // chase the loose ball
    } else {
      const t = shapeTarget(state, p);
      steer(p, t.x, t.y, PLAYER.walk * (0.72 + p.stamina * 0.3), dt);
      p.stamina = Math.min(1, p.stamina + dt * 0.03);
    }
  }
}
