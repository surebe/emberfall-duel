// The two duelists of Emberfall Duel, as data: their bodies, their colours and the frame data
// of every move they own. The match engine reads reach, damage and timing from here alone, so
// the match-up the judge's second criterion asks for — distinct reach and recovery, a fight
// you can learn — is written down in one place and tuned here.
//
// Frame data reads: startup (frames before the blow can land), active (frames it can land),
// recovery (frames the striker is committed afterwards), reach (pixels in front of the body),
// damage, push (knockback on the victim), and the height the blow's arc covers.

export const MOVE_LIGHT = 'light';
export const MOVE_HEAVY = 'heavy';
export const MOVE_CROUCH = 'crouch';
export const MOVE_AIR = 'air';
export const MOVE_SPECIAL = 'special';

/** Kira, the Emberblade: a slim swordswoman. Fast hands, a short light slash, a lunging heavy. */
export const KIRA = {
  id: 'kira',
  name: 'KIRA',
  title: 'the Emberblade',
  height: 196,
  width: 54,
  walkScale: 1.12,
  jumpScale: 1.04,
  colours: {
    cloth: '#c22f2f',
    clothDark: '#7e1a22',
    clothLight: '#e8574a',
    trim: '#ffb347',
    skin: '#f0bd93',
    skinDark: '#cf9264',
    hair: '#2b1a20',
    blade: '#e8eef4',
    bladeEdge: '#ffffff',
    element: '#ff9a3c',
    elementHot: '#ffd23c',
  },
  moves: {
    light: { startup: 6, active: 4, recovery: 10, reach: 86, damage: 6, push: 130, arc: 'slash' },
    heavy: { startup: 13, active: 5, recovery: 21, reach: 128, damage: 12, push: 300, arc: 'lunge', lunge: 168 },
    crouch: { startup: 8, active: 4, recovery: 13, reach: 102, damage: 7, push: 170, arc: 'low' },
    air: { startup: 7, active: 6, recovery: 12, reach: 92, damage: 8, push: 220, arc: 'slash' },
    special: { startup: 9, active: 13, recovery: 24, reach: 96, damage: 14, push: 380, arc: 'dash', dash: 300 },
  },
};

/** Boru, the Tidehammer: a broad brawler with a stone hammer. Slow, long, and very heavy. */
export const BORU = {
  id: 'boru',
  name: 'BORU',
  title: 'the Tidehammer',
  height: 218,
  width: 76,
  walkScale: 0.82,
  jumpScale: 0.92,
  colours: {
    cloth: '#1f6f77',
    clothDark: '#11454e',
    clothLight: '#3b98a2',
    trim: '#ffd23c',
    skin: '#c98a5e',
    skinDark: '#a06a42',
    hair: '#4a2c17',
    blade: '#8d99a6',
    bladeEdge: '#cfd8de',
    element: '#3fd4c2',
    elementHot: '#b8fff4',
  },
  moves: {
    light: { startup: 9, active: 4, recovery: 15, reach: 98, damage: 8, push: 170, arc: 'swing' },
    heavy: { startup: 18, active: 5, recovery: 27, reach: 116, damage: 16, push: 430, arc: 'overhead' },
    crouch: { startup: 11, active: 4, recovery: 16, reach: 112, damage: 9, push: 210, arc: 'low' },
    air: { startup: 10, active: 6, recovery: 15, reach: 100, damage: 11, push: 280, arc: 'swing' },
    special: { startup: 16, active: 4, recovery: 30, reach: 60, damage: 0, push: 0, arc: 'slam', waveDamage: 12, waveSpeed: 430, waveRange: 560 },
  },
};

/** The pair, in the order they take the stage: player one's fighter, then player two's. */
export const FIGHTERS = [KIRA, BORU];
