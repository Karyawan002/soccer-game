// Drawing: floodlit rooftop pitch, readable kits, crowd, scoreboard, clock.
import { VIEW, PITCH, GOAL, TEAMS } from './config.js';
import { clockText } from './state.js';
import { goalCentreY } from './actions.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCrowd(ctx, state) {
  // Rooftop crowd behind both goals; bounce grows with crowdHeat.
  const bounce = state.crowdHeat * 5;
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 64; i++) {
      const x = 30 + i * 19.4 + (row % 2) * 9;
      const y = 34 + row * 17 + Math.sin(state.time * 6 + i * 1.7 + row) * bounce * 0.4;
      const hue = ['#f4a261', '#e9c46a', '#8ecae6', '#ef476f', '#12b5a5', '#e8fff9'][(i + row * 3) % 6];
      ctx.fillStyle = hue; ctx.globalAlpha = 0.55 + row * 0.15;
      ctx.beginPath(); ctx.arc(x, y, 5.2, 0, 7); ctx.fill();
      ctx.fillRect(x - 5, y + 4, 10, 8);
    }
  }
  ctx.globalAlpha = 1;
  // Floodlight pylons in the corners.
  for (const x of [52, VIEW.w - 52]) {
    ctx.fillStyle = '#22384a'; ctx.fillRect(x - 3, 60, 6, 66);
    ctx.fillStyle = '#fff7cc';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x - 12 + i * 8, 54, 4.4, 0, 7); ctx.fill(); }
    const glow = ctx.createRadialGradient(x, 54, 4, x, 54, 190);
    glow.addColorStop(0, 'rgba(255,244,180,0.30)'); glow.addColorStop(1, 'rgba(255,244,180,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 190, 0, 380, 300);
  }
}

function drawPitch(ctx) {
  // Mowing stripes, then the marked areas.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? '#1d7a4f' : '#22915e';
    ctx.fillRect(PITCH.x + (PITCH.w / 12) * i, PITCH.y, PITCH.w / 12 + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w / 2, goalCentreY, 74, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w / 2, goalCentreY, 4, 0, 7); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 150), goalCentreY - 150, 150, 300);
    ctx.strokeRect(Math.min(gx, gx + dir * 58), goalCentreY - 82, 58, 164);
    ctx.beginPath();
    ctx.arc(gx + dir * 104, goalCentreY, 4, 0, 7); ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 150, goalCentreY, 58,
      side === 0 ? -0.93 : Math.PI - 0.93, side === 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    // Goal frame and net.
    const nx = side === 0 ? gx - GOAL.depth : gx;
    ctx.fillStyle = 'rgba(240,248,255,0.20)';
    ctx.fillRect(nx, goalCentreY - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(nx + (GOAL.depth / 5) * i, goalCentreY - GOAL.mouth / 2);
      ctx.lineTo(nx + (GOAL.depth / 5) * i, goalCentreY + GOAL.mouth / 2); ctx.stroke();
    }
    for (let i = 1; i < 8; i++) {
      const y = goalCentreY - GOAL.mouth / 2 + (GOAL.mouth / 8) * i;
      ctx.beginPath(); ctx.moveTo(nx, y); ctx.lineTo(nx + GOAL.depth, y); ctx.stroke();
    }
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, goalCentreY - GOAL.mouth / 2);
    ctx.lineTo(gx, goalCentreY + GOAL.mouth / 2); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    for (const py of [goalCentreY - GOAL.mouth / 2, goalCentreY + GOAL.mouth / 2]) {
      ctx.beginPath(); ctx.arc(gx, py, 5, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = 3;
  }
  // Corner flags.
  ctx.fillStyle = '#ffd166';
  for (const [cx, cy] of [[PITCH.x, PITCH.y], [PITCH.x + PITCH.w, PITCH.y],
                          [PITCH.x, PITCH.y + PITCH.h], [PITCH.x + PITCH.w, PITCH.y + PITCH.h]]) {
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 14, cy + 5); ctx.lineTo(cx, cy + 11); ctx.fill();
  }
}

function drawPlayer(ctx, state, p) {
  const kit = TEAMS[p.team];
  const speed = Math.hypot(p.vx, p.vy);
  p.runPhase += speed * 0.045;
  const bob = Math.sin(p.runPhase) * Math.min(3, speed / 90);
  // Shadow, then boots, shorts, shirt, head — a readable top-down kit.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 15, 15, 6, 0, 0, 7); ctx.fill();
  const legSwing = Math.sin(p.runPhase) * Math.min(9, speed / 34);
  ctx.strokeStyle = kit.shorts; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x - 5, p.y + 7); ctx.lineTo(p.x - 5 + legSwing * 0.5, p.y + 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x + 5, p.y + 7); ctx.lineTo(p.x + 5 - legSwing * 0.5, p.y + 16); ctx.stroke();
  ctx.fillStyle = p.role === 'GK' ? kit.keeper : kit.shirt;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob * 0.4, 14.5, 0, 7); ctx.fill();
  ctx.strokeStyle = kit.trim; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob * 0.4, 14.5, p.face - 0.9, p.face + 0.9); ctx.stroke();
  ctx.fillStyle = kit.skin[p.slot];
  ctx.beginPath(); ctx.arc(p.x, p.y - 3 + bob * 0.4, 7.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#20242a';
  ctx.beginPath(); ctx.arc(p.x, p.y - 6 + bob * 0.4, 7.2, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Verdana'; ctx.textAlign = 'center';
  ctx.fillText(String(p.slot + 1), p.x, p.y + 11 + bob * 0.4);
  if (state.players[state.controlled] === p && state.phase === 'play') {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 19, 8, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30 + Math.sin(state.time * 7) * 2.4);
    ctx.lineTo(p.x - 7, p.y - 41 + Math.sin(state.time * 7) * 2.4);
    ctx.lineTo(p.x + 7, p.y - 41 + Math.sin(state.time * 7) * 2.4);
    ctx.fill();
  }
  if (p.stun > 0) {
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 13px Verdana';
    ctx.fillText('✦ ✦', p.x, p.y - 22);
  }
}

function drawBall(ctx, state) {
  const b = state.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x + 3, b.y + 8, 9 - Math.min(4, b.z / 26), 4, 0, 0, 7); ctx.fill();
  const y = b.y - b.z * 0.55, r = 9 + Math.min(6, b.z / 22);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(b.x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#20242a'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#20242a';
  const spin = state.time * 6;
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.2, 0, 7);
    ctx.fill();
  }
}

function drawScoreboard(ctx, state) {
  const x = VIEW.w / 2 - 262, y = 82;
  ctx.fillStyle = 'rgba(5,22,34,0.92)';
  roundRect(ctx, x, y, 524, 46, 10); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAMS[0].shirt; ctx.font = 'bold 19px Verdana';
  ctx.fillText('TEAL', x + 76, y + 30);
  ctx.fillStyle = TEAMS[1].shirt;
  ctx.fillText('CORAL', x + 448, y + 30);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px Verdana';
  ctx.fillText(`${state.score[0]} — ${state.score[1]}`, VIEW.w / 2 - 52, y + 34);
  ctx.fillStyle = state.clock < 15 ? '#ef476f' : '#ffd166';
  ctx.font = 'bold 24px Verdana';
  ctx.fillText(clockText(state), VIEW.w / 2 + 104, y + 33);
  ctx.fillStyle = '#9fd8d2'; ctx.font = '10px Verdana';
  ctx.fillText('MONSOON CUP FINAL', VIEW.w / 2 + 104, y + 13);
}

function drawHud(ctx, state) {
  // Commentary ticker and controls along the bottom boards.
  ctx.fillStyle = 'rgba(5,22,34,0.92)';
  roundRect(ctx, 96, 646, 1088, 58, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 17px Verdana';
  ctx.fillText(`🎙 ${state.ticker}`, 118, 672);
  ctx.fillStyle = '#9fd8d2'; ctx.font = '13px Verdana';
  ctx.fillText('WASD move · SHIFT sprint · J pass · L through ball · hold K shoot · SPACE press/tackle · mouse aim, click pass, right-click shoot', 118, 694);
  // Stamina and shot-power meters for the controlled player.
  const me = state.players[state.controlled];
  ctx.fillStyle = 'rgba(5,22,34,0.85)';
  roundRect(ctx, 96, 600, 196, 38, 8); ctx.fill();
  ctx.fillStyle = '#9fd8d2'; ctx.font = 'bold 10px Verdana';
  ctx.fillText('STAMINA', 108, 614);
  ctx.fillStyle = '#274b5c'; ctx.fillRect(108, 619, 172, 9);
  ctx.fillStyle = me.stamina > 0.3 ? '#12b5a5' : '#ef476f';
  ctx.fillRect(108, 619, 172 * me.stamina, 9);
  if (state.charging) {
    ctx.fillStyle = 'rgba(5,22,34,0.85)';
    roundRect(ctx, 988, 600, 196, 38, 8); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.fillText('SHOT POWER', 1000, 614);
    ctx.fillStyle = '#274b5c'; ctx.fillRect(1000, 619, 172, 9);
    ctx.fillStyle = state.power > 0.85 ? '#ef476f' : '#ffd166';
    ctx.fillRect(1000, 619, 172 * state.power, 9);
  }
  // Mouse aim reticle while Teal has the ball.
  if (state.phase === 'play' && state.ball.owner?.team === 0) {
    ctx.strokeStyle = 'rgba(255,209,102,0.95)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(state.aim.x, state.aim.y, 11, 0, 7); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(state.aim.x - 16, state.aim.y); ctx.lineTo(state.aim.x - 5, state.aim.y);
    ctx.moveTo(state.aim.x + 5, state.aim.y); ctx.lineTo(state.aim.x + 16, state.aim.y);
    ctx.stroke();
  }
}

function drawOverlay(ctx, state) {
  if (state.phase === 'title') {
    ctx.fillStyle = 'rgba(4,18,28,0.72)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 66px Verdana';
    ctx.fillText('MONSOON CUP', VIEW.w / 2, 250);
    ctx.fillStyle = '#e8fff9'; ctx.font = 'bold 27px Verdana';
    ctx.fillText('Rooftop Five-a-Side Final', VIEW.w / 2, 296);
    ctx.font = '19px Verdana'; ctx.fillStyle = '#9fd8d2';
    ctx.fillText('Lead Tidepool Teal past Coral Rovers. Shape moves with passes,', VIEW.w / 2, 348);
    ctx.fillText('press in pairs, mind your stamina — two minutes, winner takes the roof.', VIEW.w / 2, 378);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px Verdana';
    ctx.fillText('Press ENTER to kick off', VIEW.w / 2, 448);
    ctx.font = '16px Verdana'; ctx.fillStyle = '#cfe8e4';
    ctx.fillText('WASD / arrows move · SHIFT sprint · J pass · L through ball · hold K shoot', VIEW.w / 2, 496);
    ctx.fillText('SPACE press & tackle · mouse aims, click passes, right-click shoots · P pause · M mute', VIEW.w / 2, 524);
  }
  if (state.phase === 'fulltime') {
    ctx.fillStyle = 'rgba(4,18,28,0.76)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center';
    const [a, b] = state.score;
    ctx.fillStyle = '#ffd166'; ctx.font = 'bold 58px Verdana';
    ctx.fillText('FULL TIME', VIEW.w / 2, 232);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 44px Verdana';
    ctx.fillText(`TEAL ${a} — ${b} CORAL`, VIEW.w / 2, 304);
    ctx.font = 'bold 25px Verdana';
    ctx.fillStyle = a > b ? TEAMS[0].shirt : b > a ? TEAMS[1].shirt : '#e8fff9';
    ctx.fillText(a > b ? '🏆 Tidepool Teal lift the Monsoon Cup!'
      : b > a ? 'Coral Rovers take the rooftop crown.'
      : 'Honours even on the rooftop.', VIEW.w / 2, 356);
    ctx.fillStyle = '#cfe8e4'; ctx.font = '18px Verdana';
    const s = state.stats;
    ctx.fillText(`Shots ${s.shots[0]}–${s.shots[1]} · Passes ${s.passes[0]}–${s.passes[1]} · Tackles ${s.tackles[0]}–${s.tackles[1]} · Saves ${s.saves[0]}–${s.saves[1]}`, VIEW.w / 2, 408);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px Verdana';
    ctx.fillText('Press R for a rematch', VIEW.w / 2, 472);
  }
  if (state.phase === 'paused') {
    ctx.fillStyle = 'rgba(4,18,28,0.6)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px Verdana'; ctx.fillText('PAUSED', VIEW.w / 2, 360);
    ctx.font = '18px Verdana'; ctx.fillText('Press P to play on', VIEW.w / 2, 400);
  }
  if (state.bannerT > 0) {
    const scale = 1 + Math.max(0, state.bannerT - 2) * 0.6;
    ctx.save();
    ctx.translate(VIEW.w / 2, 330); ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px Verdana';
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(4,18,28,0.85)';
    ctx.strokeText(state.banner, 0, 0);
    ctx.fillStyle = '#ffd166'; ctx.fillText(state.banner, 0, 0);
    ctx.restore();
  }
}

export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, '#0a2438'); sky.addColorStop(0.24, '#0e3a4a'); sky.addColorStop(1, '#14532d');
  ctx.fillStyle = sky; ctx.fillRect(-12, -12, VIEW.w + 24, VIEW.h + 24);
  drawCrowd(ctx, state);
  // Apron around the pitch, then the pitch itself.
  ctx.fillStyle = '#17603e';
  roundRect(ctx, PITCH.x - 34, PITCH.y - 16, PITCH.w + 68, PITCH.h + 32, 14); ctx.fill();
  drawPitch(ctx);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, state, p);
  drawBall(ctx, state);
  for (const c of state.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.spin);
    ctx.fillStyle = c.colour; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
  }
  ctx.restore();
  drawScoreboard(ctx, state);
  drawHud(ctx, state);
  drawOverlay(ctx, state);
}
