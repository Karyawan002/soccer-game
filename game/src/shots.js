// Screenshot staging: ?shot=start|attack|goal|fulltime freezes a real scene
// rendered by the game's own code, so the maker can capture honest stills.
import { PITCH } from './config.js';
import { resetKickoff, say, banner } from './state.js';
import { goalCentreY } from './actions.js';

function place(state, team, slot, fx, fy) {
  const p = state.players.find((q) => q.team === team && q.slot === slot);
  p.x = PITCH.x + fx * PITCH.w;
  p.y = PITCH.y + fy * PITCH.h;
  p.face = team === 0 ? 0 : Math.PI;
  return p;
}

export function stageShot(state, mode) {
  state.phase = 'play';
  state.score = [1, 1];
  state.clock = 64;
  if (mode === 'start') {
    state.score = [0, 0]; state.clock = 120;
    resetKickoff(state, 0);
    say(state, 'Kick-off under the floodlights — the rooftop crowd is loud!');
  } else if (mode === 'attack') {
    // Teal shaping a move: carrier, two passing options, Coral pressing.
    const carrier = place(state, 0, 3, 0.58, 0.46);
    place(state, 0, 4, 0.76, 0.30); place(state, 0, 2, 0.40, 0.72);
    place(state, 0, 1, 0.34, 0.28); place(state, 0, 0, 0.05, 0.50);
    place(state, 1, 3, 0.66, 0.52); place(state, 1, 1, 0.78, 0.62);
    place(state, 1, 2, 0.82, 0.34); place(state, 1, 4, 0.52, 0.24);
    place(state, 1, 0, 0.95, 0.46);
    state.ball.owner = carrier; state.ball.lastTouch = 0;
    state.ball.x = carrier.x + 24; state.ball.y = carrier.y;
    state.controlled = state.players.indexOf(carrier);
    state.aim = { x: place(state, 0, 4, 0.76, 0.30).x, y: PITCH.y + 0.30 * PITCH.h };
    say(state, 'Neat triangle, Teal are shaping the move.');
  } else if (mode === 'goal') {
    state.score = [2, 1]; state.clock = 38;
    const scorer = place(state, 0, 4, 0.84, 0.44);
    place(state, 0, 3, 0.68, 0.60); place(state, 0, 2, 0.45, 0.70);
    place(state, 0, 1, 0.40, 0.30); place(state, 0, 0, 0.05, 0.50);
    place(state, 1, 0, 0.955, 0.58); place(state, 1, 1, 0.80, 0.66);
    place(state, 1, 2, 0.86, 0.26); place(state, 1, 3, 0.70, 0.40);
    place(state, 1, 4, 0.55, 0.55);
    scorer.face = -0.4;
    state.ball.owner = null; state.ball.lastTouch = 0;
    state.ball.x = PITCH.x + PITCH.w - 8; state.ball.y = goalCentreY - 34;
    state.ball.z = 26;
    state.controlled = state.players.indexOf(scorer);
    state.crowdHeat = 1;
    banner(state, 'GOAL — TEAL!', 2.4);
    say(state, 'GOAL! The net ripples and the crowd erupts!');
    const colours = ['#12b5a5', '#ffd166', '#ef476f', '#e8fff9'];
    for (let i = 0; i < 110; i++) {
      state.confetti.push({
        x: PITCH.x + PITCH.w - 40 + (Math.random() - 0.5) * 360,
        y: goalCentreY - 120 + Math.random() * 240,
        vx: 0, vy: 0, life: 9, colour: colours[i % 4], spin: Math.random() * 9,
      });
    }
  } else if (mode === 'fulltime') {
    state.score = [2, 1]; state.clock = 0; state.phase = 'fulltime';
    state.stats = { shots: [7, 5], passes: [31, 24], tackles: [6, 5], saves: [3, 4] };
    resetKickoff(state, 1);
    state.phase = 'fulltime';
    say(state, 'Full time on the rooftop!');
  }
}
