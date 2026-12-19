// Flight model: throttle, bank-to-turn, stall, wind, fuel, damage, landings.
"use strict";
KR.newFlight = function newFlight(mission) {
  return {
    mission, x: 0, y: 365, z: -1250, yaw: 0, pitch: 0.04, roll: 0,
    speed: 118, throttle: 0.62, vy: 0, fuel: mission.fuel, damage: 0,
    ringsHit: 0, centerHits: 0, nextRing: 0, elapsed: 0,
    landed: false, crashed: false, landingQuality: 0, message: "",
    messageT: 0, stall: false, gearDown: true, cargo: 100
  };
};

KR.stepFlight = function stepFlight(s, input, dt) {
  if (s.landed || s.crashed) return s;
  s.elapsed += dt;
  s.messageT = Math.max(0, s.messageT - dt);

  // Throttle answers at every speed; an empty tank means a glider.
  if (input.throttleUp) s.throttle = Math.min(1, s.throttle + dt * 0.55);
  if (input.throttleDown) s.throttle = Math.max(0, s.throttle - dt * 0.55);
  if (s.fuel <= 0) s.throttle = 0;
  s.fuel = Math.max(0, s.fuel - dt * (0.12 + s.throttle * 0.42));

  // Bank rolls the plane; bank is what turns it. Mouse and keys agree here.
  const targetRoll = Math.max(-1.05, Math.min(1.05, input.bank));
  s.roll += (targetRoll - s.roll) * Math.min(1, dt * 4.2);
  const turnRate = Math.sin(s.roll) * 0.88 * Math.min(1.3, 145 / Math.max(60, s.speed));
  s.yaw += turnRate * dt;

  const targetPitch = Math.max(-0.5, Math.min(0.46, input.pitch));
  s.pitch += (targetPitch - s.pitch) * Math.min(1, dt * 3.4);

  // Energy: thrust fights drag, climbing bleeds speed, diving buys it back.
  const thrust = s.throttle * 128;
  const drag = 0.0030 * s.speed * s.speed + (input.brake ? 30 : 0);
  const gravityAlong = -Math.sin(s.pitch) * 58;
  s.speed = Math.max(28, Math.min(235, s.speed + (thrust - drag + gravityAlong) * dt));

  // Stall: below flying speed the nose drops and the wing stops listening.
  s.stall = s.speed < 72;
  if (s.stall) s.pitch = Math.max(-0.42, s.pitch - dt * 0.55);

  const wind = s.mission.wind * Math.sin(s.elapsed * 0.35 + s.z * 0.0004);
  const vx = Math.sin(s.yaw) * s.speed + wind;
  const vz = Math.cos(s.yaw) * s.speed;
  s.vy = Math.sin(s.pitch) * s.speed * (s.stall ? 0.35 : 1) - (s.stall ? 26 : 0);
  s.x += vx * dt; s.z += vz * dt; s.y += s.vy * dt;
  s.y = Math.min(1500, s.y);

  // Fragile cargo hates steep banks held too long.
  if (s.mission.fragile && Math.abs(s.roll) > 0.78) {
    s.cargo = Math.max(0, s.cargo - dt * 7);
    if (s.cargo < 60 && s.messageT === 0) { s.message = "Cargo shifting — ease the bank!"; s.messageT = 2; }
  }

  // Ring gate: crossing the ring plane inside its radius scores.
  const ring = KR.RINGS[s.nextRing];
  if (ring) {
    const dz = s.z - ring.z;
    if (Math.abs(dz) < s.speed * dt + 6) {
      const off = Math.hypot(s.x - ring.x, s.y - ring.y);
      if (off < ring.r) {
        s.ringsHit++; s.nextRing++;
        if (off < ring.r * 0.38) { s.centerHits++; s.message = "Dead centre! +90"; }
        else s.message = "Ring " + s.ringsHit + " of 8 — parcel away";
        s.messageT = 2.4;
        if (KR.audio) KR.audio.chime(s.centerHits > 0 && off < ring.r * 0.38);
      } else if (dz > 0 && Math.abs(s.x - ring.x) < 500) {
        s.message = "Missed the ring — loop back, courier"; s.messageT = 2.4;
      }
    }
  }

  // Ground truth: runway, water, or volcanic rock each read differently.
  const ground = Math.max(0, KR.heightAt(s.x, s.z));
  if (s.y <= ground + 7) {
    const strip = KR.onRunway(s.x, s.z);
    const gentle = s.vy > -23 && Math.abs(s.roll) < 0.26 && s.speed < 172;
    if (strip && gentle && s.ringsHit >= s.mission.rings) {
      s.landed = true; s.y = ground + 7;
      s.landingQuality = Math.max(0, 1 - Math.abs(s.vy) / 16 - Math.abs(s.roll));
      s.message = "Touchdown. The strait keeps its courier.";
    } else if (strip && gentle) {
      s.damage = Math.min(100, s.damage + 4);
      s.y = ground + 26; s.vy = 0; s.speed = Math.max(95, s.speed);
      s.message = "Wheels kissed the strip — but rings remain. Climb!";
      s.messageT = 2.6;
    } else {
      s.crashed = true; s.damage = 100; s.y = ground + 4;
      s.message = ground < 3 ? "Ditched in the strait." :
        (strip ? "Came in too hot — the strip rejects you." : "The volcano wins this round.");
      if (KR.audio) KR.audio.thud();
    }
  }
  if (s.damage >= 100) s.crashed = true;
  return s;
};

KR.headingDeg = function headingDeg(yaw) {
  return Math.round(((yaw * 180 / Math.PI) % 360 + 360) % 360);
};
KR.altitudeFt = function altitudeFt(y) { return Math.round(y * 9.5); };
KR.speedKt = function speedKt(speed) { return Math.round(speed * 1.55); };
