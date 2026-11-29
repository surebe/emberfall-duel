// Emberfall Duel — every tuning number in one place. The arena is a fixed 1280x720 logical
// field; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 618, wallLeft: 46, wallRight: 1234 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Health each fighter starts a round with, and the round clock, in seconds. */
export const ROUND = { health: 100, seconds: 60, winsNeeded: 2, introSteps: 96, endSteps: 150 };

/** Spirit meter: specials cost this much of a 100-point bar, filled by striking and being struck. */
export const METER = { max: 100, specialCost: 50, gainOnHit: 9, gainOnHurt: 6, gainOnBlock: 4 };

/** Gravity and the shared body rules both fighters obey. */
export const BODY = { gravity: 2500, jumpVelocity: 1090, walkSpeed: 342, pushApart: 30 };

/** Frames the action freezes for when a blow lands: the heavier the blow, the longer the stop. */
export const HITSTOP = { light: 3, heavy: 6, special: 8, ko: 34 };

/**
 * The two keyboards. Player one fights from the left hand's home ground (WASD to move,
 * J/K/L to strike); player two from the arrows and the punctuation cluster beside them.
 * Block is holding away from the rival, or holding crouch — both raise the guard.
 */
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS', light: 'KeyJ', heavy: 'KeyK', special: 'KeyL' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown', light: 'Comma', heavy: 'Period', special: 'Slash' },
};

/** The dusk palette of the Emberfall rooftop: warm dark stage, so the fighters' colours carry. */
export const PALETTE = {
  skyTop: '#1d1440',
  skyMid: '#5a2350',
  skyLow: '#c65a2e',
  sun: '#ffb347',
  farRidge: '#2c1a3e',
  nearRidge: '#1c1029',
  roofDark: '#241423',
  roofPlank: '#3a2130',
  roofEdge: '#59324a',
  lantern: '#ffca7a',
  text: '#f7ead9',
  muted: '#c9a98c',
  panel: 'rgba(16, 8, 20, 0.72)',
};

export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';
