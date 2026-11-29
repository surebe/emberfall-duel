# Self-check — Emberfall Duel vs the judging criteria

Competition: best-two-player-fighting-game-20261129-1200 (blind rounds; the judge sees the
screenshot contact sheet and the source outline). Graded honestly, criterion by criterion,
against what the build actually does — verified 29 Nov 2026 by headless play, not by hope.

## 1. A complete two-player fighting game, visible in the screenshots — KUAT

- Two local players on one keyboard with fully distinct control sets (P1 WASD + J/K/L,
  P2 arrows + ,/./), plus 1P-vs-CPU and exhibition modes from the title menu.
- Health bars with names/titles, ghost damage, spirit meters with the special-cost tick,
  round pips, a 60-second clock, best of three rounds, K.O. and winner banners.
- The screenshots show all of it: round call with both control sets (1-start), a heavy
  blow landing mid-round (2-play), a special breaking on a guard (3-special), the K.O.
  with the loser on the boards and pips at 2–1 (4-end).
- Headless end-state driver (real keyboard events in Chrome): title → CPU bout → match
  end (0–2) → Enter rematch → intro; versus exchange left both fighters damaged
  (68 / 76 health). Zero page errors.

## 2. Fun and depth — distinct reach and recovery, a learnable match-up — KUAT

- Frame data is genuinely different per move and per fighter (fighters.js): Kira's light
  is 6/3/10 with reach 86; Boru's heavy is 18/6/27 with reach 148 plus a lunge; her
  special is a 300 px dash, his is a ground wave that must be jumped.
- Reading the opponent is a real decision: overhead arcs (slash/swing) pass over a
  crouching defender's head, low pokes must be crouch-blocked, holding away blocks
  standing; chip damage is 12%, so a guard is a cost, not a wall.
- Caveat, stated plainly: balance is verified by engine playtests and CPU bouts, not by
  human-versus-human sessions. The systems are all live; the last word on "fun" is a
  player's, and no player has had it yet.

## 3. Feel and polish — hitstop, a block that reads, responsive inputs — KUAT

- Hitstop per move class (light 3, heavy 6, special 8, K.O. 34 steps), screen shake on
  heavy/special/K.O., ghost-health drain, impact star + spark bursts frozen at full blaze
  during hitstop — the 2-play freeze-frame is exactly that moment.
- The block reads: a bright guard crescent that fills and whites out in blockstun
  (visible in 3-special), block sparks, a distinct block sound.
- Inputs are read once per fixed 1/60 s step; presses queue so a tapped strike is never
  eaten by a fast display. Procedural Web Audio SFX and a taiko pulse; no audio files.

## 4. Look and originality — KUAT

- An original pair, not a copy of any commercial game: a slim crimson katana duelist
  with a scarf and ember dash vs a broad teal hammer brawler with a fur mantle and beard.
  Silhouettes and palettes cannot be confused at thumbnail size (checked on the
  judge-size contact sheet: cover 768×480, thumbs legible).
- The stage is a dark dusk rooftop — gradient sky, low sun, ridges, lit windows,
  lanterns, drifting embers — kept dark and warm so the sprites always win the contrast.
- Every surface is shaded in code (cloth/stone/skin gradients, glows, ground shadows);
  no image assets exist. Honest limit: the figures are clean vector-shaded figures, not
  hand-drawn detailed sprites — that is the ceiling of procedural art in this window.

## 5. Structure — source split into single-job files — KUAT

- game/src holds eleven files, one job each, descriptively named: config, random,
  fighters, input, match, ai, sprites, render, audio, shots, main. Repo root: main.ts
  (hand-in), serve.ts (dev server), shots.json (screenshot manifest), vendor/ (the
  make.fun library, unchanged).
- Total game tree: 12 files, 84,077 B. Dossier: 477,609 B of the 1.5 MiB cap.

## Gate numbers

- Screenshots: 90,845 / 66,467 / 67,387 / 67,688 B (cap 262,144), 1280×800 (long side
  1280, short side 800 ≥ 480), real renders staged by the engine, never edited.
- main.ts run twice into two directories: byte-identical trees (diff clean).
- No network references anywhere in game/; every module resolves inside game/.

## What remains below the ceiling

- No human 2P playtest (see criterion 2's caveat) — the one gap more time would close
  first, by tuning stun/push numbers against real hands.
- One special per fighter and no throws/grabs: deliberate scope; the move lists are
  complete for the match-up as designed, but a second special each is the obvious next
  rung if a future window opens.
