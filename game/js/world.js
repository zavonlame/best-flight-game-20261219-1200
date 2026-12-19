// Kestrel Run world: a seeded volcanic archipelago, one runway, one ring course.
"use strict";
const KR = window.KR = window.KR || {};

KR.makeRng = function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
};

KR.ISLANDS = [
  { x: 0,     z: 900,   r: 1500, h: 245, name: "Krakatau Kecil" },
  { x: -2600, z: 3400,  r: 1900, h: 520, name: "Gunung Layar" },
  { x: 2900,  z: 4200,  r: 1700, h: 430, name: "Pulau Bara" },
  { x: -900,  z: 6800,  r: 2100, h: 610, name: "Gunung Senja" },
  { x: 3400,  z: 8600,  r: 1800, h: 390, name: "Pulau Cermin" },
  { x: -3800, z: 9800,  r: 2000, h: 560, name: "Gunung Arang" },
  { x: 2900,  z: 12400, r: 2100, h: 660, name: "Gunung Puncak" },
  { x: -5200, z: 1500,  r: 1500, h: 300, name: "Pulau Angin" },
  { x: 5600,  z: 1800,  r: 1600, h: 350, name: "Pulau Ombak" },
  { x: 1200,  z: -2600, r: 1900, h: 300, name: "Pulau Pulang" }
];

// The courier course: glowing rings threading the strait, then home to the strip.
KR.RINGS = [
  { x: 0,     y: 300, z: 1500,  r: 95 },
  { x: -900,  y: 380, z: 2900,  r: 90 },
  { x: 700,   y: 460, z: 4300,  r: 88 },
  { x: -500,  y: 540, z: 5800,  r: 86 },
  { x: 1100,  y: 470, z: 7300,  r: 84 },
  { x: -1300, y: 560, z: 8800,  r: 82 },
  { x: 400,   y: 640, z: 10400, r: 80 },
  { x: 0,     y: 320, z: 11800, r: 85 }
];

KR.RUNWAY = { x: 0, z: -600, heading: 0, length: 1500, width: 90, elev: 42 };
KR.HOME_STRIP = { x: 0, z: 14400, heading: Math.PI, length: 1400, width: 90, elev: 46 };

KR.heightAt = function heightAt(x, z) {
  let h = 0;
  for (const isl of KR.ISLANDS) {
    const dx = x - isl.x, dz = z - isl.z;
    const d = Math.sqrt(dx * dx + dz * dz);
    if (d < isl.r) {
      const t = 1 - d / isl.r;
      const cone = isl.h * Math.pow(t, 1.55);
      const ridges = 26 * t * Math.sin(Math.atan2(dz, dx) * 7 + isl.x * 0.001);
      h = Math.max(h, cone + ridges);
    }
  }
  // Flatten the two airfields so a careful pilot can actually land.
  for (const strip of [KR.RUNWAY, KR.HOME_STRIP]) {
    const dx = Math.abs(x - strip.x), dz = Math.abs(z - strip.z);
    if (dx < 420 && dz < 1150) {
      const blend = Math.min(1, Math.max(0, (420 - dx) / 260)) *
                    Math.min(1, Math.max(0, (1150 - dz) / 350));
      h = h * (1 - blend) + strip.elev * blend;
    }
  }
  return h;
};

KR.onRunway = function onRunway(x, z) {
  for (const strip of [KR.RUNWAY, KR.HOME_STRIP]) {
    if (Math.abs(x - strip.x) < strip.width / 2 + 14 &&
        Math.abs(z - strip.z) < strip.length / 2) return strip;
  }
  return null;
};

KR.makeClouds = function makeClouds(seed) {
  const rnd = KR.makeRng(seed);
  const clouds = [];
  for (let i = 0; i < 90; i++) {
    clouds.push({
      x: (rnd() - 0.5) * 16000, y: 620 + rnd() * 420,
      z: -3000 + rnd() * 19000, s: 180 + rnd() * 420, drift: 2 + rnd() * 5
    });
  }
  return clouds;
};

KR.makeBoats = function makeBoats(seed) {
  const rnd = KR.makeRng(seed ^ 0x9e37);
  const boats = [];
  for (let i = 0; i < 26; i++) {
    boats.push({ x: (rnd() - 0.5) * 11000, z: rnd() * 15000, a: rnd() * 6.28, hue: rnd() });
  }
  return boats;
};
