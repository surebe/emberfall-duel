// Procedural sound, made in code the moment it is needed: a swing is filtered noise, a hit
// is a falling sine with a noise crust, a block rings, a special burns or booms, and a low
// taiko pulse keeps the rooftop's heart beating under the fight. No audio files exist —
// the Web Audio graph is the instrument. Sound starts on the first key or click, as the
// browser insists, and the screenshot scenes never start it at all.
import { EVENT_BLOCK, EVENT_FIGHT, EVENT_HIT, EVENT_KO, EVENT_ROUND, EVENT_SPECIAL, EVENT_SWING } from './match.js';

/** Create the sound engine: `unlock()` on the first gesture, `play(events)` per step. */
export function createAudio() {
  let ctx = null;
  let master = null;
  let beatStep = 0;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  }

  function noiseBurst(duration, filterFreq, type, gainPeak, when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(t);
  }

  function tone(freqFrom, freqTo, duration, type, gainPeak, when = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), t + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  /** Translate one engine step's event flags into the sounds they name. */
  function play(events) {
    if (!ctx || !events) return;
    if (events & EVENT_SWING) noiseBurst(0.09, 2400, 'bandpass', 0.12);
    if (events & EVENT_HIT) {
      tone(220, 46, 0.16, 'sine', 0.5);
      noiseBurst(0.07, 900, 'lowpass', 0.3);
    }
    if (events & EVENT_BLOCK) {
      tone(1240, 880, 0.08, 'square', 0.1);
      noiseBurst(0.05, 3600, 'highpass', 0.14);
    }
    if (events & EVENT_SPECIAL) {
      noiseBurst(0.34, 700, 'bandpass', 0.26);
      tone(140, 40, 0.3, 'sine', 0.34);
    }
    if (events & EVENT_ROUND) {
      tone(660, 660, 0.12, 'triangle', 0.2);
      tone(660, 660, 0.12, 'triangle', 0.2, 0.18);
    }
    if (events & EVENT_FIGHT) tone(880, 880, 0.22, 'triangle', 0.24);
    if (events & EVENT_KO) {
      tone(160, 30, 0.6, 'sine', 0.6);
      noiseBurst(0.4, 500, 'lowpass', 0.4);
      tone(523, 523, 0.3, 'triangle', 0.16, 0.25);
    }
  }

  /** The taiko pulse: one low drum every half second of fighting, called once per frame. */
  function heartbeat(fighting) {
    if (!ctx || !fighting) return;
    beatStep += 1;
    if (beatStep % 30 === 0) tone(96, 52, 0.22, 'sine', 0.16);
    if (beatStep % 120 === 60) noiseBurst(0.03, 5000, 'highpass', 0.03);
  }

  return { unlock, play, heartbeat };
}
