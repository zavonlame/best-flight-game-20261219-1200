// All sound is synthesised: prop hum, ring chime, touchdown thud. No files.
"use strict";
KR.audio = (function makeAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx || typeof AudioContext === "undefined") return ctx;
    ctx = new AudioContext();
    engine = ctx.createOscillator(); engine.type = "sawtooth";
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
    engine.start();
    return ctx;
  }
  function tone(freq, dur, type, vol, when) {
    if (!ensure() || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    const t = ctx.currentTime + (when || 0);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  return {
    unlock() { if (ensure() && ctx.state === "suspended") ctx.resume(); },
    setEngine(throttle, speed) {
      if (!ctx || !engine) return;
      engine.frequency.value = 52 + throttle * 74 + speed * 0.12;
      engineGain.gain.value = muted ? 0 : 0.028 + throttle * 0.05;
    },
    chime(centre) { tone(centre ? 1318 : 880, 0.35, "sine", 0.16); tone(centre ? 1760 : 1174, 0.4, "sine", 0.1, 0.09); },
    thud() { tone(64, 0.6, "triangle", 0.3); tone(41, 0.8, "sine", 0.26, 0.05); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.42, "triangle", 0.15, i * 0.13)); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; }
  };
})();
