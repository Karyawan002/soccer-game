// Monsoon Cup — main loop, human control and match flow.
import { PITCH, PLAYER, COMMENTARY } from './config.js';
import { createMatch, resetKickoff, say, banner } from './state.js';
import { attachInput, moveVector, sprintHeld, passHeld, shootHeld,
         throughHeld, pressHeld, mouse } from './input.js';
import { passTo, shootAt, tackle, settleBall, afterGoal, goalLineX, goalCentreY }
  from './actions.js';
import { updateAI, steer } from './ai.js';
import { render } from './render.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('pitch');
const ctx = canvas.getContext('2d');
const state = createMatch();
state.aim = { x: 980, y: goalCentreY };
resetKickoff(state, 0);
state.phase = 'title';

const shotMode = new URLSearchParams(location.search).get('shot');
if (shotMode) stageShot(state, shotMode);

function startMatch() {
  const fresh = createMatch();
  Object.assign(state, fresh);
  state.lateDrama = false;
  state.aim = { x: 980, y: goalCentreY };
  resetKickoff(state, 0);
  state.phase = 'play';
  say(state, COMMENTARY.kickoff);
  banner(state, 'KICK OFF!', 1.2);
  sfx.whistle(1);
}

attachInput(canvas, (code) => {
  if (code === 'Enter' && state.phase === 'title') startMatch();
  if (code === 'KeyR' && (state.phase === 'fulltime' || state.phase === 'play')) startMatch();
  if (code === 'KeyP') {
    if (state.phase === 'play') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'play';
  }
  if (code === 'KeyM') say(state, sfx.toggleMute() ? 'Sound off.' : 'Sound on.');
});

function bestPassTarget(me, through) {
  const mates = state.players.filter((p) => p.team === 0 && p !== me && p.role !== 'GK');
  const aimAngle = Math.atan2(state.aim.y - me.y, state.aim.x - me.x);
  return mates.sort((a, b) => {
    const score = (m) => {
      const ang = Math.abs(Math.atan2(m.y - me.y, m.x - me.x) - aimAngle);
      const forward = through ? -(m.x - me.x) * 0.004 : 0;
      return ang * 2 + Math.hypot(m.x - me.x, m.y - me.y) / 900 + forward;
    };
    return score(a) - score(b);
  })[0];
}

function switchToNearest() {
  const b = state.ball;
  const candidates = state.players
    .filter((p) => p.team === 0 && p.role !== 'GK')
    .sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y));
  state.controlled = state.players.indexOf(candidates[0]);
}

let passLatch = false, throughLatch = false, pressLatch = false;

function updateHuman(dt) {
  const me = state.players[state.controlled];
  const b = state.ball;
  state.aim.x = mouse.x; state.aim.y = mouse.y;
  if (b.owner?.team !== 0 && !pressHeld()) switchToNearest();
  const active = state.players[state.controlled];

  const move = moveVector();
  const sprinting = sprintHeld() && active.stamina > 0.05 && move.active;
  const top = sprinting ? PLAYER.sprint : PLAYER.walk;
  if (sprinting) active.stamina = Math.max(0, active.stamina - dt * 0.22);
  else active.stamina = Math.min(1, active.stamina + dt * 0.07);
  if (move.active) {
    steer(active, active.x + move.x * 200, active.y + move.y * 200, top, dt);
    active.face = Math.atan2(move.y, move.x);
  } else if (b.owner === active) {
    active.face = Math.atan2(state.aim.y - active.y, state.aim.x - active.x);
    active.vx *= 0.82; active.vy *= 0.82;
  } else { active.vx *= 0.82; active.vy *= 0.82; }

  const mine = b.owner === active;
  // Pass: J/X or a mouse click toward the aim reticle.
  if (mine && ((passHeld() && !passLatch) || mouse.clicked)) {
    passTo(state, active, bestPassTarget(active, false), false);
  }
  if (mine && throughHeld() && !throughLatch) {
    passTo(state, active, bestPassTarget(active, true), true);
  }
  // Shoot: hold K/C to charge, release to let it rise; right-click shoots now.
  if (mine && shootHeld()) {
    state.charging = true;
    state.power = Math.min(1, state.power + dt * 1.5);
  } else if (state.charging) {
    if (mine) shootAt(state, active, state.aim.x, state.aim.y, 0.25 + state.power * 0.75);
    state.charging = false; state.power = 0;
  }
  if (mine && mouse.rightClicked) {
    shootAt(state, active, goalLineX(0), state.aim.y, 0.65);
  }
  // Press and tackle with SPACE when Coral has it.
  if (!mine && pressHeld()) {
    steer(active, b.x, b.y, PLAYER.sprint * 0.94, dt);
    active.stamina = Math.max(0, active.stamina - dt * 0.12);
    if (!pressLatch) tackle(state, active);
  }
  passLatch = passHeld(); throughLatch = throughHeld(); pressLatch = pressHeld();
  mouse.clicked = false; mouse.rightClicked = false;
  void me;
}

function integrate(dt) {
  for (const p of state.players) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.x = Math.max(PITCH.x - 24, Math.min(PITCH.x + PITCH.w + 24, p.x));
    p.y = Math.max(PITCH.y - 10, Math.min(PITCH.y + PITCH.h + 10, p.y));
  }
  // Gentle separation so boots never stack into one blob.
  for (let i = 0; i < state.players.length; i++) {
    for (let j = i + 1; j < state.players.length; j++) {
      const a = state.players[i], c = state.players[j];
      const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < 30) {
        const push = (30 - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        c.x += (dx / d) * push; c.y += (dy / d) * push;
      }
    }
  }
}

function update(dt) {
  state.time += dt;
  state.bannerT = Math.max(0, state.bannerT - dt);
  state.shake = Math.max(0, state.shake - dt * 14);
  state.crowdHeat = Math.max(0.22, state.crowdHeat - dt * 0.12);
  for (const c of state.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 520 * dt;
    c.spin += dt * 7; c.life -= dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 730);

  if (state.phase === 'goal') {
    state.restartT -= dt;
    integrate(dt);
    if (state.restartT <= 0) {
      if (state.clock <= 0) finishMatch(); else afterGoal(state);
    }
    return;
  }
  if (state.phase !== 'play') return;

  state.clock -= dt;
  // Late drama: a level score in the last ten seconds lifts the crowd,
  // and a side chasing the game hears the rooftop urge it forward.
  if (state.clock < 10 && state.score[0] === state.score[1] && !state.lateDrama) {
    state.lateDrama = true;
    state.crowdHeat = 1;
    banner(state, 'LEVEL — NEXT GOAL WINS THE ROOF!', 1.8);
    say(state, 'Ten seconds left and level — one last attack decides it!');
  }
  updateHuman(dt);
  updateAI(state, dt);
  integrate(dt);
  settleBall(state, dt);
  if (state.clock <= 0 && state.phase === 'play') finishMatch();
}

function finishMatch() {
  state.phase = 'fulltime';
  state.clock = 0;
  say(state, COMMENTARY.fulltime);
  sfx.whistle(3);
  if (state.score[0] > state.score[1]) sfx.goal();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shotMode) update(dt);
  else state.time += dt;
  render(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
