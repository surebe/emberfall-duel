// The two duelists, drawn. Each fighter is built from shaded shapes — gradient cloth, a rim
// of dusk light on the sun side, a soft shadow pooled at the feet — posed by a small rig:
// the engine's state and move timing decide the lean of the body, the swing of the weapon
// arm and the stance of the legs, and this file turns those numbers into Kira's katana
// arcs and Boru's hammer falls. Nothing here is flat colour: every surface carries a
// gradient from its lit edge to its shaded one, because a fighting game is read at a
// glance and flat fighters disappear into the stage.
import { FIELD } from './config.js';

/** A thick round-capped limb from (x1, y1) to (x2, y2); the basic bone of both fighters. */
function limb(ctx, x1, y1, x2, y2, width, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** A vertical gradient fill for a body part: lit at the top, shaded at the hem. */
function clothGradient(ctx, yTop, yBottom, colours) {
  const grad = ctx.createLinearGradient(0, yTop, 0, yBottom);
  grad.addColorStop(0, colours.clothLight);
  grad.addColorStop(0.55, colours.cloth);
  grad.addColorStop(1, colours.clothDark);
  return grad;
}

/** The soft ellipse of shadow a fighter casts on the rooftop boards. */
function drawGroundShadow(ctx, fighter) {
  const lift = Math.min(1, fighter.y / 260);
  const width = fighter.def.width * (1.5 - lift * 0.5);
  ctx.save();
  ctx.fillStyle = `rgba(8, 2, 10, ${0.42 - lift * 0.2})`;
  ctx.beginPath();
  ctx.ellipse(fighter.x, FIELD.groundY + 12, width, 11 - lift * 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Where a move's weapon arm is, as an angle in radians (0 = straight ahead, negative =
 * raised): it winds from a half-raised ready pose up to `raised` through the startup,
 * strikes through to `struck` across the active frames, then settles back in recovery.
 */
function weaponAngle(fighter, raised, struck) {
  if (fighter.state !== 'attack' || !fighter.move) return null;
  const move = fighter.def.moves[fighter.move];
  const t = fighter.moveStep;
  const ready = raised * 0.45;
  if (t < move.startup) {
    const k = move.startup === 0 ? 1 : t / move.startup;
    return ready + (raised - ready) * k;
  }
  if (t < move.startup + move.active) {
    const k = (t - move.startup) / Math.max(1, move.active);
    return raised + (struck - raised) * (k * k * (3 - 2 * k));
  }
  const k = Math.min(1, (t - move.startup - move.active) / Math.max(1, move.recovery));
  return struck + (ready - struck) * k;
}

/** The swoosh a blade or hammer head cuts through the air on its active frames. */
function drawWeaponArc(ctx, fighter, cx, cy, radius, from, to, colour) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, from, to);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, from, to);
  ctx.stroke();
  ctx.restore();
}

/** A fighter lying beaten: body along the boards, weapon dropped beside, after the fall. */
function drawFallen(ctx, fighter) {
  const c = fighter.def.colours;
  const dir = fighter.facing;
  const baseY = FIELD.groundY - 6;
  const settle = Math.min(1, fighter.koStep / 16);
  const size = fighter.def.height / 200;
  ctx.save();
  ctx.translate(fighter.x, baseY);
  ctx.scale(dir * size, size);
  ctx.globalAlpha = 1;
  // Legs sprawled, torso along the ground, head resting at the far end.
  limb(ctx, -30, -8, -74, -4 + (1 - settle) * -8, 17, c.clothDark);
  limb(ctx, -24, -12, -60, -20, 17, c.cloth);
  const torsoGrad = clothGradient(ctx, -44, -6, c);
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.ellipse(-2, -18, 46, 17, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(52, -14, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(54, -19, 15, Math.PI, Math.PI * 1.95);
  ctx.fill();
  // The dropped weapon, a short way from the hand.
  limb(ctx, 30, -4, 78, -2, 5, '#6b4a2f');
  ctx.restore();
}

/** Kira, the Emberblade: slim scarlet duelist, katana and a scarf that never sits still. */
function drawKira(ctx, fighter, time) {
  const c = fighter.def.colours;
  const H = fighter.def.height;
  const dir = fighter.facing;
  const feetY = FIELD.groundY - fighter.y;
  const crouchAmt = fighter.state === 'crouch' || (fighter.state === 'attack' && fighter.move === 'crouch') ? 0.22 : 0;
  const hipY = feetY - H * (0.52 - crouchAmt * 0.5);
  const shoulderY = feetY - H * (0.86 - crouchAmt);
  const bob = fighter.state === 'idle' ? Math.sin(time * 0.09) * 2.2 : 0;
  const lean = fighter.state === 'hitstun' ? -0.16 : fighter.state === 'attack' && fighter.move === 'heavy' ? 0.22 : fighter.state === 'attack' && fighter.move === 'special' ? 0.3 : 0.05;
  const shoulderX = fighter.x + dir * lean * 40;
  const hipX = fighter.x;

  ctx.save();
  // Scarf: three ember segments streaming behind her, waved by the step count.
  ctx.strokeStyle = c.trim;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i += 1) {
    ctx.lineWidth = 9 - i * 2;
    ctx.globalAlpha = 0.85 - i * 0.2;
    const sx = shoulderX - dir * (8 + i * 15);
    const sy = shoulderY + 8 + Math.sin(time * 0.16 - i * 0.9) * (3 + i * 2.4);
    ctx.beginPath();
    ctx.moveTo(sx + dir * 12, sy - 4);
    ctx.lineTo(sx, sy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Legs: a fencer's stance, front foot toward the rival, widening as she crouches.
  const walkPhase = fighter.state === 'walk' ? Math.sin(time * 0.55) * 16 : 0;
  const frontFoot = fighter.x + dir * (30 + walkPhase) * (1 + crouchAmt);
  const backFoot = fighter.x - dir * (30 - walkPhase) * (1 + crouchAmt * 0.8);
  const legY = feetY;
  limb(ctx, hipX, hipY, (hipX + backFoot) / 2 + dir * 4, (hipY + legY) / 2 + 8, 15, c.clothDark);
  limb(ctx, (hipX + backFoot) / 2 + dir * 4, (hipY + legY) / 2 + 8, backFoot, legY, 13, c.clothDark);
  limb(ctx, hipX, hipY, (hipX + frontFoot) / 2 + dir * 10, (hipY + legY) / 2 + 6, 15, c.cloth);
  limb(ctx, (hipX + frontFoot) / 2 + dir * 10, (hipY + legY) / 2 + 6, frontFoot, legY, 13, c.clothLight);
  // Feet.
  ctx.fillStyle = '#3a2226';
  ctx.fillRect(Math.min(frontFoot, frontFoot + dir * 16), legY - 5, 17, 6);
  ctx.fillRect(Math.min(backFoot, backFoot + dir * 16) - 4, legY - 5, 17, 6);

  // Torso: a wrapped gi, lit from the dusk side.
  const torsoGrad = clothGradient(ctx, shoulderY, hipY, c);
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(hipX - 15, hipY + 6);
  ctx.lineTo(shoulderX - 17, shoulderY + bob);
  ctx.quadraticCurveTo(shoulderX, shoulderY - 8 + bob, shoulderX + 17, shoulderY + bob);
  ctx.lineTo(hipX + 15, hipY + 6);
  ctx.quadraticCurveTo(hipX, hipY + 12, hipX - 15, hipY + 6);
  ctx.fill();
  // Sash and the gi's crossed collar.
  ctx.strokeStyle = c.trim;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hipX - 15, hipY - 2);
  ctx.lineTo(hipX + 15, hipY - 2);
  ctx.stroke();
  ctx.strokeStyle = c.clothDark;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 2 + bob);
  ctx.lineTo(shoulderX + 10, shoulderY + 26 + bob);
  ctx.stroke();

  // Head: skin lit warm, hair tied back with an ember band.
  const headX = shoulderX + dir * 3;
  const headY = shoulderY - 17 + bob;
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 14.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.skinDark;
  ctx.beginPath();
  ctx.arc(headX - dir * 5, headY + 5, 10, 0.2, Math.PI * 0.9);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(headX, headY - 3, 14.5, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  limb(ctx, headX - dir * 10, headY - 8, headX - dir * 24, headY - 2 + Math.sin(time * 0.13) * 2, 6, c.hair);
  ctx.fillStyle = c.trim;
  ctx.fillRect(headX - 13, headY - 9, 26, 4);

  // Arms and the katana. Her rear arm balances; the front arm carries the blade.
  const guard = fighter.blocking && fighter.state !== 'attack';
  let angle;
  if (fighter.state === 'win') angle = -2.5;
  else if (guard) angle = -0.5;
  else if (fighter.state === 'attack') {
    if (fighter.move === 'heavy' || fighter.move === 'special') angle = weaponAngle(fighter, -0.5, 0.12);
    else if (fighter.move === 'crouch') angle = weaponAngle(fighter, -0.3, 0.55);
    else angle = weaponAngle(fighter, -2.2, -0.25);
  } else angle = -0.85 + Math.sin(time * 0.09) * 0.05;
  const handX = shoulderX + dir * Math.cos(angle) * 34;
  const handY = shoulderY + 14 + bob + Math.sin(angle) * 34 * 0.6;
  limb(ctx, shoulderX - dir * 8, shoulderY + 8 + bob, shoulderX - dir * 22, shoulderY + 34 + bob, 11, c.clothDark);
  limb(ctx, shoulderX + dir * 6, shoulderY + 8 + bob, handX, handY, 11, c.cloth);
  // The blade: bright steel with a white edge, longer through a lunge's reach.
  const bladeLen = fighter.state === 'attack' && (fighter.move === 'heavy' || fighter.move === 'special') ? 96 : 78;
  const tipX = handX + dir * Math.cos(angle) * bladeLen;
  const tipY = handY + Math.sin(angle) * bladeLen * 0.62;
  if (fighter.state === 'attack' && fighter.moveStep >= fighter.def.moves[fighter.move].startup
    && fighter.moveStep < fighter.def.moves[fighter.move].startup + fighter.def.moves[fighter.move].active) {
    drawWeaponArc(ctx, fighter, shoulderX, shoulderY + 10, bladeLen * 0.92,
      dir > 0 ? -0.5 : Math.PI - 2.2, dir > 0 ? -2.2 + Math.PI * 0 + 1.7 : Math.PI + 0.5, c.element);
  }
  const bladeGrad = ctx.createLinearGradient(handX, handY, tipX, tipY);
  bladeGrad.addColorStop(0, c.blade);
  bladeGrad.addColorStop(1, c.bladeEdge);
  ctx.strokeStyle = bladeGrad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#402a1c';
  ctx.fillRect(handX - dir * 8 - 2, handY - 3, 10, 6);
  // Ember trail while the special dash burns: a chain of flame blobs behind her,
  // additive so they glow, shrinking as the dash spends itself.
  if (fighter.state === 'attack' && fighter.move === 'special') {
    const move = fighter.def.moves[fighter.move];
    const spent = Math.min(1, fighter.moveStep / Math.max(1, move.startup + move.active));
    const baseX = fighter.x - dir * 16;
    const midY = feetY - 84;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i += 1) {
      const bx = baseX - dir * i * 21 * (1 - spent * 0.3);
      const by = midY + Math.sin(fighter.moveStep * 0.6 + i * 1.3) * 7;
      const r = 19 - i * 1.9;
      const blob = ctx.createRadialGradient(bx, by, 0, bx, by, r);
      blob.addColorStop(0, i < 2 ? 'rgba(255, 220, 90, 0.55)' : 'rgba(255, 160, 50, 0.4)');
      blob.addColorStop(1, 'rgba(255, 110, 30, 0)');
      ctx.fillStyle = blob;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

/** Boru, the Tidehammer: a broad teal brawler whose stone hammer writes his reach large. */
function drawBoru(ctx, fighter, time) {
  const c = fighter.def.colours;
  const H = fighter.def.height;
  const dir = fighter.facing;
  const feetY = FIELD.groundY - fighter.y;
  const crouchAmt = fighter.state === 'crouch' || (fighter.state === 'attack' && fighter.move === 'crouch') ? 0.2 : 0;
  const hipY = feetY - H * (0.5 - crouchAmt * 0.45);
  const shoulderY = feetY - H * (0.84 - crouchAmt);
  const bob = fighter.state === 'idle' ? Math.sin(time * 0.07 + 2) * 2.6 : 0;
  const lean = fighter.state === 'hitstun' ? -0.13 : fighter.state === 'attack' && fighter.move === 'heavy' ? 0.16 : 0.03;
  const shoulderX = fighter.x + dir * lean * 44;
  const hipX = fighter.x;

  ctx.save();
  // Legs like tree trunks, planted wide.
  const walkPhase = fighter.state === 'walk' ? Math.sin(time * 0.42) * 13 : 0;
  const frontFoot = fighter.x + dir * (38 + walkPhase);
  const backFoot = fighter.x - dir * (40 - walkPhase);
  limb(ctx, hipX, hipY, (hipX + backFoot) / 2, (hipY + feetY) / 2 + 10, 21, c.clothDark);
  limb(ctx, (hipX + backFoot) / 2, (hipY + feetY) / 2 + 10, backFoot, feetY, 19, c.clothDark);
  limb(ctx, hipX, hipY, (hipX + frontFoot) / 2 + dir * 8, (hipY + feetY) / 2 + 8, 21, c.cloth);
  limb(ctx, (hipX + frontFoot) / 2 + dir * 8, (hipY + feetY) / 2 + 8, frontFoot, feetY, 19, c.clothLight);
  ctx.fillStyle = '#2c1e14';
  ctx.fillRect(Math.min(frontFoot, frontFoot + dir * 20), feetY - 6, 21, 7);
  ctx.fillRect(Math.min(backFoot, backFoot + dir * 20) - 5, feetY - 6, 21, 7);

  // Torso: a barrel chest under a fur mantle, the teal lit by the sunset behind him.
  const torsoGrad = clothGradient(ctx, shoulderY, hipY, c);
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(hipX - 24, hipY + 8);
  ctx.lineTo(shoulderX - 30, shoulderY + bob);
  ctx.quadraticCurveTo(shoulderX, shoulderY - 12 + bob, shoulderX + 30, shoulderY + bob);
  ctx.lineTo(hipX + 24, hipY + 8);
  ctx.quadraticCurveTo(hipX, hipY + 16, hipX - 24, hipY + 8);
  ctx.fill();
  // Fur mantle: a jagged dark collar across the shoulders.
  ctx.fillStyle = '#5a4030';
  ctx.beginPath();
  ctx.moveTo(shoulderX - 30, shoulderY + 4 + bob);
  for (let i = 0; i <= 6; i += 1) {
    const px = shoulderX - 30 + i * 10;
    ctx.lineTo(px, shoulderY + (i % 2 === 0 ? 20 : 10) + bob);
  }
  ctx.lineTo(shoulderX + 30, shoulderY + 2 + bob);
  ctx.quadraticCurveTo(shoulderX, shoulderY - 10 + bob, shoulderX - 30, shoulderY + 4 + bob);
  ctx.fill();
  // Rope belt with the gold tide-knot.
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hipX - 23, hipY - 2);
  ctx.lineTo(hipX + 23, hipY - 2);
  ctx.stroke();
  ctx.fillStyle = c.trim;
  ctx.beginPath();
  ctx.arc(hipX + dir * 6, hipY - 2, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // Head: broad jaw, braided beard, a brow that shadows the eyes.
  const headX = shoulderX + dir * 4;
  const headY = shoulderY - 15 + bob;
  ctx.fillStyle = c.skin;
  ctx.beginPath();
  ctx.arc(headX, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath();
  ctx.arc(headX, headY - 4, 17, Math.PI * 1.02, Math.PI * 2.02);
  ctx.fill();
  ctx.fillRect(headX - 16, headY - 8, 32, 5);
  // Beard: layered strokes down the chin.
  ctx.strokeStyle = c.hair;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i += 1) {
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(headX + i * 5, headY + 8);
    ctx.lineTo(headX + i * 5 + dir * 2, headY + 24 - Math.abs(i) * 3);
    ctx.stroke();
  }

  // Arms and the hammer: two hands on a long haft, the stone head doing the talking.
  const guard = fighter.blocking && fighter.state !== 'attack';
  let angle;
  if (fighter.state === 'win') angle = -2.2;
  else if (guard) angle = -0.35;
  else if (fighter.state === 'attack') {
    if (fighter.move === 'heavy') angle = weaponAngle(fighter, -2.6, 0.9);
    else if (fighter.move === 'special') angle = weaponAngle(fighter, -2.4, 1.1);
    else if (fighter.move === 'crouch') angle = weaponAngle(fighter, -0.2, 0.6);
    else angle = weaponAngle(fighter, -1.5, 0.15);
  } else angle = -0.55 + Math.sin(time * 0.07 + 2) * 0.05;
  const handX = shoulderX + dir * Math.cos(angle) * 40;
  const handY = shoulderY + 16 + bob + Math.sin(angle) * 40 * 0.6;
  limb(ctx, shoulderX - dir * 14, shoulderY + 10 + bob, shoulderX - dir * 26, shoulderY + 40 + bob, 15, c.clothDark);
  limb(ctx, shoulderX + dir * 10, shoulderY + 10 + bob, handX, handY, 15, c.cloth);
  limb(ctx, shoulderX + dir * 2, shoulderY + 14 + bob, handX - dir * 16, handY + 8, 14, c.clothLight);
  // Haft and stone head, the head leading the swing.
  const haftLen = 92;
  const headCenX = handX + dir * Math.cos(angle) * haftLen;
  const headCenY = handY + Math.sin(angle) * haftLen * 0.66;
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(handX - dir * 20, handY + 12);
  ctx.lineTo(headCenX, headCenY);
  ctx.stroke();
  if (fighter.state === 'attack' && fighter.moveStep >= fighter.def.moves[fighter.move].startup
    && fighter.moveStep < fighter.def.moves[fighter.move].startup + fighter.def.moves[fighter.move].active) {
    drawWeaponArc(ctx, fighter, shoulderX, shoulderY + 12, haftLen * 0.95,
      dir > 0 ? -0.4 : Math.PI - 2.4, dir > 0 ? -2.4 + 1.9 : Math.PI + 0.4, c.element);
  }
  const stoneGrad = ctx.createLinearGradient(headCenX - 22, headCenY - 18, headCenX + 22, headCenY + 18);
  stoneGrad.addColorStop(0, '#aeb9c2');
  stoneGrad.addColorStop(0.5, c.blade);
  stoneGrad.addColorStop(1, '#5d6871');
  ctx.fillStyle = stoneGrad;
  ctx.save();
  ctx.translate(headCenX, headCenY);
  ctx.rotate(angle * 0.4 * dir);
  ctx.fillRect(-24, -17, 48, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-24, -17, 48, 8);
  // A binding band and a shadowed base, so the head reads as bound stone, not a sign.
  ctx.fillStyle = '#3f4a52';
  ctx.fillRect(-6, -17, 12, 34);
  ctx.fillStyle = 'rgba(20, 24, 30, 0.35)';
  ctx.fillRect(-24, 9, 48, 8);
  ctx.restore();
  ctx.restore();
}

/**
 * Draw one fighter, in whatever state the engine left him: fallen when beaten, guarded
 * when blocking, flashing white on the steps a blow lands.
 */
export function drawFighter(ctx, fighter, time) {
  drawGroundShadow(ctx, fighter);
  if (fighter.state === 'ko' && fighter.y === 0) {
    drawFallen(ctx, fighter);
    return;
  }
  if (fighter.def.id === 'kira') drawKira(ctx, fighter, time);
  else drawBoru(ctx, fighter, time);
  if (fighter.flash > 0) {
    // A brief white bloom over the chest on the steps a blow lands — the impact star
    // at the contact point carries the rest of the read.
    ctx.save();
    ctx.globalAlpha = Math.min(0.26, fighter.flash * 0.06);
    ctx.fillStyle = '#ffffff';
    const chestY = FIELD.groundY - fighter.y - fighter.def.height * 0.62;
    ctx.beginPath();
    ctx.ellipse(fighter.x, chestY, fighter.def.width * 0.45, fighter.def.height * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // The guard, when it is up: a curved shell of light in front of the body that any
  // reader can see — this is what a block looks like in Emberfall Duel. It stays up
  // through blockstun: the shell is never more visible than on the blow it just ate.
  if ((fighter.blocking || fighter.state === 'blockstun') && fighter.state !== 'attack' && fighter.state !== 'ko') {
    const c = fighter.def.colours;
    const cx = fighter.x + fighter.facing * (fighter.def.width / 2 + 22);
    const cy = FIELD.groundY - fighter.y - fighter.def.height * 0.52;
    ctx.save();
    const arcFrom = fighter.facing > 0 ? -1.2 : Math.PI - 1.2;
    const arcTo = fighter.facing > 0 ? 1.2 : Math.PI + 1.2;
    if (fighter.state === 'blockstun') {
      ctx.fillStyle = c.elementHot;
      ctx.globalAlpha = 0.16;
      ctx.beginPath();
      ctx.arc(cx, cy, 66, arcFrom, arcTo);
      ctx.lineTo(cx, cy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = fighter.state === 'blockstun' ? '#ffffff' : c.elementHot;
    ctx.globalAlpha = fighter.state === 'blockstun' ? 0.98 : 0.6;
    ctx.lineWidth = fighter.state === 'blockstun' ? 7 : 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 64, arcFrom, arcTo);
    ctx.stroke();
    ctx.restore();
  }
}
