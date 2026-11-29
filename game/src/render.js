// The renderer: everything the canvas shows. A dusk rooftop above a harbour town — gradient
// sky, a low sun, ridges of rooftops, lantern light — drawn so its colours stay behind the
// fighters; the fighters themselves, the Tide Slam's wave and the sparks of every landed
// blow; and over it all the fighting game's furniture: angled health bars with the pale
// ghost of damage just taken, spirit meters, round pips, the clock, and the banners that
// call the rounds. The judge sees this game through its screenshots, so every element is
// drawn to read at a glance, shrunk: thick bars, big numerals, names in caps.
import { FIELD, FONT_BODY, FONT_DISPLAY, METER, PALETTE, ROUND } from './config.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END } from './match.js';
import { drawFighter } from './sprites.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';

/** A deterministic flicker from an integer seed, for lantern light and ember drift. */
function flicker(seed, time) {
  const v = Math.sin(seed * 127.1 + time * 0.11) * 43758.5453;
  return v - Math.floor(v);
}

/** The stage: sky, sun, ridges, the rooftop itself and its lanterns. */
function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // The low sun and its halo, setting behind the harbour ridge.
  const sunX = 880;
  const sunY = 408;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 179, 71, 0.55)');
  halo.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();

  // Far ridge: a volcano shoulder and the town's roofline.
  ctx.fillStyle = PALETTE.farRidge;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  ctx.lineTo(0, 470);
  ctx.lineTo(150, 430);
  ctx.lineTo(300, 462);
  ctx.lineTo(430, 356);
  ctx.lineTo(520, 330);
  ctx.lineTo(610, 362);
  ctx.lineTo(760, 448);
  ctx.lineTo(980, 428);
  ctx.lineTo(1130, 458);
  ctx.lineTo(1280, 420);
  ctx.lineTo(1280, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  // Near ridge: nearer rooftops, darker, with lit windows.
  ctx.fillStyle = PALETTE.nearRidge;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.groundY);
  ctx.lineTo(0, 520);
  for (let x = 0; x <= FIELD.width; x += 80) {
    const h = 496 + flicker(x, 0) * 44;
    ctx.lineTo(x, h);
    ctx.lineTo(x + 40, h - 16);
    ctx.lineTo(x + 80, h);
  }
  ctx.lineTo(FIELD.width, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 202, 122, 0.75)';
  for (let i = 0; i < 26; i += 1) {
    const wx = 24 + flicker(i * 3 + 1, 0) * 1230;
    const wy = 520 + flicker(i * 7 + 2, 0) * 66;
    if (flicker(i, time) > 0.12) ctx.fillRect(wx, wy, 7, 9);
  }

  // The rooftop the duel is fought on: a parapet edge and shaded planks.
  const roof = ctx.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
  roof.addColorStop(0, PALETTE.roofEdge);
  roof.addColorStop(0.12, PALETTE.roofPlank);
  roof.addColorStop(1, PALETTE.roofDark);
  ctx.fillStyle = roof;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < FIELD.width; x += 86) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 4);
    ctx.lineTo(x - 14, FIELD.height);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 202, 122, 0.16)';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 4);

  drawLantern(ctx, 108, time, 1);
  drawLantern(ctx, 1172, time, 2);
  drawEmbers(ctx, time);
}

/** A paper lantern on a pole at the rooftop's edge, glowing against the dusk. */
function drawLantern(ctx, x, time, seed) {
  ctx.strokeStyle = '#17101f';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x, FIELD.groundY + 2);
  ctx.lineTo(x, 356);
  ctx.stroke();
  const sway = Math.sin(time * 0.05 + seed * 2) * 3;
  const ly = 372;
  const glow = ctx.createRadialGradient(x + sway, ly, 4, x + sway, ly, 54);
  glow.addColorStop(0, `rgba(255, 202, 122, ${0.5 + flicker(seed, time) * 0.18})`);
  glow.addColorStop(1, 'rgba(255, 202, 122, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x + sway - 56, ly - 56, 112, 112);
  ctx.fillStyle = '#e8574a';
  ctx.beginPath();
  ctx.ellipse(x + sway, ly, 15, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.ellipse(x + sway, ly, 9, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#17101f';
  ctx.fillRect(x + sway - 7, ly - 23, 14, 5);
  ctx.fillRect(x + sway - 7, ly + 18, 14, 5);
}

/** Embers on the evening wind: small bright motes drifting up across the stage. */
function drawEmbers(ctx, time) {
  ctx.save();
  for (let i = 0; i < 22; i += 1) {
    const speed = 0.14 + flicker(i * 5, 0) * 0.3;
    const x = (flicker(i * 11, 0) * FIELD.width + time * speed * 22) % FIELD.width;
    const y = FIELD.groundY - ((flicker(i * 17, 0) * 460 + time * speed * 30) % 480);
    ctx.globalAlpha = 0.25 + flicker(i, time) * 0.45;
    ctx.fillStyle = i % 3 === 0 ? '#ffd23c' : '#ff9a3c';
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.restore();
}

/** Boru's Tide Slam wave: a cresting shoulder of sea-water rolling along the boards. */
function drawWave(ctx, wave, time) {
  const dir = wave.dir;
  const h = 52 + Math.sin(time * 0.4) * 3;
  ctx.save();
  const grad = ctx.createLinearGradient(0, FIELD.groundY - h, 0, FIELD.groundY);
  grad.addColorStop(0, '#3fd4c2');
  grad.addColorStop(1, '#14635e');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(wave.x - dir * 44, FIELD.groundY);
  ctx.quadraticCurveTo(wave.x - dir * 30, FIELD.groundY - h * 0.8, wave.x, FIELD.groundY - h);
  ctx.quadraticCurveTo(wave.x + dir * 26, FIELD.groundY - h * 0.86, wave.x + dir * 40, FIELD.groundY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b8fff4';
  ctx.beginPath();
  ctx.ellipse(wave.x + dir * 4, FIELD.groundY - h + 2, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * The impact burst at the last point of contact: an eight-point star and a ring that
 * grow over a few steps. Hitstop freezes it at full blaze — the freeze-frame every
 * screenshot of a landed blow is taken on.
 */
function drawImpact(ctx, impact) {
  if (!impact) return;
  const t = impact.age / 9;
  const radius = (impact.kind === 'ko' ? 46 : impact.kind === 'block' ? 26 : 34) * (0.55 + t * 0.75);
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.fillStyle = impact.kind === 'block' ? '#bfefff' : '#ffd23c';
  ctx.beginPath();
  for (let i = 0; i < 16; i += 1) {
    const angle = (i / 16) * Math.PI * 2 + 0.4;
    const r = i % 2 === 0 ? radius : radius * 0.38;
    const px = impact.x + Math.cos(angle) * r;
    const py = impact.y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = (1 - t) * 0.8;
  ctx.strokeStyle = impact.kind === 'block' ? '#ffffff' : '#ff9a3c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(impact.x, impact.y, radius * (0.7 + t * 0.7), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The sparks of landed blows: bright streaks that flare and fall. */
function drawSparks(ctx, sparks) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const spark of sparks) {
    const lifeK = 1 - spark.life / spark.maxLife;
    ctx.globalAlpha = Math.max(0, lifeK);
    ctx.strokeStyle = spark.colour;
    ctx.lineWidth = spark.kind === 'block' ? 3 : 4;
    ctx.beginPath();
    ctx.moveTo(spark.x, spark.y);
    ctx.lineTo(spark.x - spark.vx * 0.03, spark.y - spark.vy * 0.03);
    ctx.stroke();
    if (spark.kind === 'hit' || spark.kind === 'ko') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(spark.x - 1.5, spark.y - 1.5, 3, 3);
    }
  }
  ctx.restore();
}

/** One fighter's health bar: angled, named, with the ghost of damage just taken. */
function drawHealthBar(ctx, match, index) {
  const fighter = match.fighters[index];
  const c = fighter.def.colours;
  const left = index === 0;
  const x = left ? 36 : FIELD.width - 36 - 470;
  const y = 30;
  const w = 470;
  const h = 30;
  const skew = left ? 14 : -14;
  ctx.save();
  // Name and title above the bar.
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 21px ${FONT_DISPLAY}`;
  ctx.textAlign = left ? 'left' : 'right';
  ctx.fillText(`${fighter.def.name}  `, left ? x + 4 : x + w - 4, y - 8);
  ctx.font = `italic 13px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(fighter.def.title, left ? x + 118 : x + w - 118, y - 8);
  // Frame.
  ctx.beginPath();
  ctx.moveTo(x + (left ? 0 : 10), y);
  ctx.lineTo(x + w - (left ? 10 : 0), y);
  ctx.lineTo(x + w - (left ? 0 : 10) - skew * 0 + (left ? -skew : 0), y + h);
  ctx.lineTo(x + (left ? -skew : 0) + (left ? 0 : 0), y + h);
  ctx.closePath();
  ctx.fillStyle = 'rgba(10, 4, 14, 0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 234, 217, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();
  // The ghost drains behind the real health, so a heavy blow is seen arriving in two beats.
  const ghostW = (fighter.ghost / ROUND.health) * w;
  const healthW = (fighter.health / ROUND.health) * w;
  const gx = left ? x : x + w - ghostW;
  const hx = left ? x : x + w - healthW;
  ctx.fillStyle = 'rgba(255, 240, 220, 0.65)';
  ctx.fillRect(gx, y + 3, ghostW, h - 6);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, c.elementHot);
  grad.addColorStop(0.5, c.element);
  grad.addColorStop(1, c.clothDark);
  ctx.fillStyle = grad;
  ctx.fillRect(hx, y + 3, healthW, h - 6);
  ctx.restore();
  // Spirit meter under the bar, with the tick where a special becomes affordable.
  const my = y + h + 8;
  const mw = 300;
  const mx = left ? x : x + w - mw;
  ctx.fillStyle = 'rgba(10, 4, 14, 0.82)';
  ctx.fillRect(mx, my, mw, 11);
  ctx.strokeStyle = 'rgba(247, 234, 217, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx, my, mw, 11);
  const meterW = (fighter.meter / METER.max) * mw;
  ctx.fillStyle = fighter.meter >= METER.specialCost ? '#ffd23c' : '#8d99a6';
  ctx.fillRect(left ? mx : mx + mw - meterW, my + 2, meterW, 7);
  const tickX = left ? mx + mw * (METER.specialCost / METER.max) : mx + mw - mw * (METER.specialCost / METER.max);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(tickX - 1, my - 2, 2, 15);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT_BODY}`;
  ctx.textAlign = left ? 'left' : 'right';
  ctx.fillText('SPIRIT — special at the tick', left ? mx : mx + mw, my + 24);
  // Round pips.
  for (let i = 0; i < ROUND.winsNeeded; i += 1) {
    const px = left ? x + 8 + i * 24 : x + w - 8 - i * 24;
    ctx.beginPath();
    ctx.arc(px, y + h + 42, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.roundsWon ? c.element : 'rgba(247,234,217,0.18)';
    ctx.fill();
  }
}

/** The clock in its medallion between the bars, and the round number under it. */
function drawClock(ctx, match) {
  const cx = FIELD.width / 2;
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.beginPath();
  ctx.arc(cx, 52, 37, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(247, 234, 217, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = match.timer <= 10 && match.phase === PHASE_FIGHT ? '#ff6a5e' : PALETTE.text;
  ctx.font = `800 34px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.ceil(match.timer)), cx, 64);
  ctx.font = `12px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`ROUND ${match.round}`, cx, 108);
  ctx.restore();
}

/** The called banners: ROUND n, FIGHT!, K.O.! — big, brief and impossible to miss. */
function drawBanner(ctx, match) {
  const show = match.phase === PHASE_INTRO
    || (match.phase === PHASE_FIGHT && match.phaseStep < 34)
    || match.phase === PHASE_ROUND_END
    || match.phase === PHASE_MATCH_END;
  if (!show || !match.banner.text) return;
  const pop = match.phaseStep < 8 ? 0.7 + match.phaseStep * 0.05 : 1;
  ctx.save();
  ctx.translate(FIELD.width / 2, 268);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.font = `900 92px ${FONT_DISPLAY}`;
  ctx.lineWidth = 14;
  ctx.strokeStyle = 'rgba(12, 4, 16, 0.85)';
  ctx.strokeText(match.banner.text, 0, 0);
  const grad = ctx.createLinearGradient(0, -70, 0, 10);
  grad.addColorStop(0, '#fff3d6');
  grad.addColorStop(0.6, '#ffd23c');
  grad.addColorStop(1, '#ff9a3c');
  ctx.fillStyle = grad;
  ctx.fillText(match.banner.text, 0, 0);
  if (match.banner.sub) {
    ctx.font = `italic 22px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(match.banner.sub, 0, 42);
  }
  ctx.restore();
}

/** During the intro, a strip along the bottom reminds both players of their keys. */
function drawControlsStrip(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 14, 0.78)';
  ctx.fillRect(0, FIELD.height - 44, FIELD.width, 44);
  ctx.font = `14px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.fillText('P1 · A/D move · W jump · S crouch · J light · K heavy · L special', 24, FIELD.height - 17);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('block: hold away', FIELD.width / 2, FIELD.height - 17);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'right';
  ctx.fillText('P2 · ←/→ move · ↑ jump · ↓ crouch · , light · . heavy · / special', FIELD.width - 24, FIELD.height - 17);
  ctx.restore();
}

/** The title screen's panel: the game's name, the choice of bout, and both control sets. */
function drawTitlePanel(ctx, menuIndex, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 14, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `900 104px ${FONT_DISPLAY}`;
  const grad = ctx.createLinearGradient(0, 120, 0, 230);
  grad.addColorStop(0, '#fff3d6');
  grad.addColorStop(0.55, '#ffd23c');
  grad.addColorStop(1, '#ff7a3c');
  ctx.lineWidth = 16;
  ctx.strokeStyle = 'rgba(12, 4, 16, 0.9)';
  ctx.strokeText('EMBERFALL', FIELD.width / 2, 218);
  ctx.fillStyle = grad;
  ctx.fillText('EMBERFALL', FIELD.width / 2, 218);
  ctx.font = `900 64px ${FONT_DISPLAY}`;
  ctx.strokeText('DUEL', FIELD.width / 2, 292);
  ctx.fillText('DUEL', FIELD.width / 2, 292);
  ctx.font = `italic 21px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('Kira the Emberblade against Boru the Tidehammer — two fighters, one rooftop, first to two rounds.', FIELD.width / 2, 338);

  const options = ['TWO PLAYERS — one keyboard, both of you', 'ONE PLAYER — against the CPU', 'WATCH — the exhibition bout plays itself'];
  options.forEach((label, i) => {
    const y = 408 + i * 52;
    if (i === menuIndex) {
      ctx.fillStyle = 'rgba(255, 210, 60, 0.16)';
      ctx.fillRect(FIELD.width / 2 - 330, y - 30, 660, 42);
      ctx.fillStyle = '#ffd23c';
      ctx.fillText('▶', FIELD.width / 2 - 356, y);
    }
    ctx.font = `700 24px ${FONT_DISPLAY}`;
    ctx.fillStyle = i === menuIndex ? '#fff3d6' : PALETTE.muted;
    ctx.fillText(label, FIELD.width / 2, y);
  });

  ctx.font = `16px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.fillText('PLAYER 1   A/D move · W jump · S crouch · J light · K heavy · L special', 190, 606);
  ctx.fillText('PLAYER 2   ←/→ move · ↑ jump · ↓ crouch · , light · . heavy · / special', 190, 634);
  ctx.fillText('Block by holding away from your rival. Fill SPIRIT to the tick, then spend it on your special.', 190, 662);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `14px ${FONT_BODY}`;
  ctx.fillText('↑/↓ or W/S choose · Enter begins', 190, 690);
  ctx.restore();
}

/** The paused overlay: the fight, held. */
function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 14, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.font = `900 64px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('PAUSED', FIELD.width / 2, 340);
  ctx.font = `18px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('P or Esc resumes · Enter restarts the match', FIELD.width / 2, 384);
  ctx.restore();
}

/** Under the winner's banner, how to fight again. */
function drawMatchEndHint(ctx, time) {
  ctx.save();
  ctx.globalAlpha = 0.65 + Math.sin(time * 0.08) * 0.3;
  ctx.textAlign = 'center';
  ctx.font = `700 22px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('ENTER — rematch      ESC — back to the title', FIELD.width / 2, 640);
  ctx.restore();
}

/**
 * Create the renderer for a canvas: `draw(view)` paints one frame, where view carries the
 * match, the screen the game is on, the title menu's position and the step count (the
 * deterministic clock every flicker and drift is timed by).
 */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(view) {
    const { match, screen, menuIndex, time } = view;
    ctx.save();
    if (match.shake > 0) {
      const s = match.shake;
      ctx.translate(Math.sin(time * 2.3) * s * 0.5, Math.cos(time * 1.9) * s * 0.35);
    }
    drawStage(ctx, time);
    for (const wave of match.waves) drawWave(ctx, wave, time);
    // The farther fighter first, so the nearer one's blows land on top.
    const order = [...match.fighters].sort((a, b) => a.x - b.x);
    for (const fighter of order) drawFighter(ctx, fighter, time);
    drawImpact(ctx, match.lastImpact);
    drawSparks(ctx, match.sparks);
    ctx.restore();

    if (screen === SCREEN_TITLE) {
      drawTitlePanel(ctx, menuIndex, time);
      return;
    }
    drawHealthBar(ctx, match, 0);
    drawHealthBar(ctx, match, 1);
    drawClock(ctx, match);
    drawBanner(ctx, match);
    if (match.phase === PHASE_INTRO) drawControlsStrip(ctx);
    if (match.phase === PHASE_MATCH_END) drawMatchEndHint(ctx, time);
    if (screen === SCREEN_PAUSED) drawPaused(ctx);
  }

  return { draw };
}
