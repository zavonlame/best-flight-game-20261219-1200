// Kestrel Run — Sunda Strait Courier. Screens, input, fixed-step loop, shots.
"use strict";
(function boot() {
  const canvas = document.getElementById("sky");
  const ctx = canvas.getContext("2d");
  const params = new URLSearchParams(location.search);
  const shot = params.get("shot");
  const seed = Number(params.get("seed") || 20261219);
  const clouds = KR.makeClouds(seed);
  const boats = KR.makeBoats(seed);

  let screen = "title";           // title | flying | paused | debrief
  let missionIndex = 0;
  let state = KR.newFlight(KR.MISSIONS[0]);
  let particles = [];
  let t = 0;
  const keys = {};
  const mouse = { x: 0.5, y: 0.5, active: false };
  const best = { score: 0 };

  function startSortie(index) {
    missionIndex = index;
    state = KR.newFlight(KR.MISSIONS[index]);
    particles = [];
    screen = "flying";
    KR.audio.unlock();
  }

  function readInput() {
    let bank = 0, pitch = 0.02;
    if (keys["a"] || keys["arrowleft"]) bank -= 0.92;
    if (keys["d"] || keys["arrowright"]) bank += 0.92;
    if (keys["w"] || keys["arrowup"]) pitch += 0.34;
    if (keys["s"] || keys["arrowdown"]) pitch -= 0.36;
    if (mouse.active) {
      bank += (mouse.x - 0.5) * 1.9;
      pitch += (0.5 - mouse.y) * 0.75;
    }
    return {
      bank, pitch,
      throttleUp: !!(keys["shift"] || keys["e"]),
      throttleDown: !!(keys["control"] || keys["q"]),
      brake: !!keys[" "]
    };
  }

  function burst(x, y, colour, n) {
    for (let i = 0; i < n; i++) {
      particles.push({
        x, y, r: 2 + Math.random() * 4, life: 1,
        vx: (Math.random() - 0.5) * 190, vy: (Math.random() - 0.5) * 190,
        colour
      });
    }
  }

  function drawWorld() {
    const project = KR.projector(state);
    KR.drawSky(ctx, state, t);
    KR.drawTerrain(ctx, state, project);
    KR.drawRunway(ctx, state, project, KR.RUNWAY);
    KR.drawRunway(ctx, state, project, KR.HOME_STRIP);
    KR.drawCloudsBoats(ctx, state, project, clouds, boats, t);
    KR.drawRings(ctx, state, project, t);
    KR.drawPlane(ctx, state, t);
    KR.drawParticles(ctx, particles);
  }

  function bigTitle(text, y, size, colour) {
    ctx.fillStyle = colour || "#fff3c4";
    ctx.font = "900 " + size + "px Trebuchet MS";
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(20,10,0,.65)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    ctx.fillText(text, KR.W / 2, y);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  }
  function centre(text, y, size, colour) {
    ctx.fillStyle = colour || "#ffffff";
    ctx.font = "bold " + size + "px Trebuchet MS";
    ctx.textAlign = "center"; ctx.fillText(text, KR.W / 2, y);
  }
  function shade(alpha) { ctx.fillStyle = "rgba(7,19,31," + alpha + ")"; ctx.fillRect(0, 0, KR.W, KR.H); }

  function drawTitle() {
    drawWorld(); shade(0.34);
    bigTitle("KESTREL RUN", 128, 84);
    centre("S U N D A   S T R A I T   C O U R I E R", 168, 24, "#ffd166");
    centre("Thread the amber rings between volcanoes. Mind fuel, cargo and the crosswind.", 206, 19);
    centre("Then grease her onto the far strip — gentle, slow, wings level.", 234, 19, "#cfe6ef");
    KR.MISSIONS.forEach((m, i) => {
      const y = 292 + i * 86, x = KR.W / 2 - 330;
      ctx.fillStyle = i === missionIndex ? "rgba(255,209,102,.92)" : "rgba(10,22,34,.82)";
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(x, y, 660, 72, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = i === missionIndex ? "#243447" : "#ffd166";
      ctx.font = "900 25px Trebuchet MS"; ctx.textAlign = "left";
      ctx.fillText(m.name, x + 26, y + 32);
      ctx.font = "bold 16px Trebuchet MS";
      ctx.fillStyle = i === missionIndex ? "#4a3a20" : "#cfe6ef";
      ctx.fillText(m.brief, x + 26, y + 57);
      ctx.textAlign = "right";
      ctx.fillText("FUEL " + m.fuel + (m.wind ? " · WIND " + m.wind : " · CALM"), x + 634, y + 32);
    });
    centre("Press 1 / 2 / 3 or click a sortie · W/S pitch · A/D bank · Shift throttle · mouse steers", 596, 18, "#ffe9bd");
    centre("A complete flight game: stall, wind, fuel, damage, fragile cargo, graded landings.", 628, 16, "#9fd8e8");
    if (best.score) centre("Best sortie so far: " + best.score, 662, 16, "#7dffaa");
  }

  function drawDebrief() {
    drawWorld(); KR.drawHUD(ctx, state, t); shade(0.42);
    const score = KR.scoreSortie(state);
    bigTitle(state.landed ? "DELIVERED!" : "SORTIE OVER", 150, 64, state.landed ? "#7dffaa" : "#ff8c5a");
    centre(state.message, 192, 20);
    const rows = [
      ["Rings threaded", state.ringsHit + " / 8", score.ringPoints],
      ["Dead-centre bonuses", "× " + state.centerHits, score.centerBonus],
      ["Landing", state.landed ? Math.round(state.landingQuality * 100) + "% greased" : "—", score.landing],
      ["Fuel remaining", Math.round(state.fuel) + "%", score.fuelBonus],
      ["Hull intact", Math.round(100 - state.damage) + "%", score.hullBonus],
      ["Time bonus", "", score.timeBonus]
    ];
    rows.forEach(([name, detail, pts], i) => {
      const y = 252 + i * 42;
      ctx.fillStyle = "rgba(10,22,34,.85)";
      ctx.beginPath(); ctx.roundRect(KR.W / 2 - 300, y - 28, 600, 36, 9); ctx.fill();
      ctx.fillStyle = "#ffe9bd"; ctx.font = "bold 19px Trebuchet MS"; ctx.textAlign = "left";
      ctx.fillText(name + (detail ? "  ·  " + detail : ""), KR.W / 2 - 272, y);
      ctx.fillStyle = "#ffd166"; ctx.textAlign = "right";
      ctx.fillText("+" + pts, KR.W / 2 + 272, y);
    });
    bigTitle("SCORE " + score.total + "   ·   " + KR.gradeFor(score.total, state.landed), 552, 36, "#ffd166");
    centre("Enter — fly again · 1/2/3 — choose sortie · Esc — title", 600, 18);
  }

  function frame() {
    if (screen === "title") drawTitle();
    else if (screen === "debrief") drawDebrief();
    else {
      drawWorld(); KR.drawHUD(ctx, state, t);
      if (screen === "paused") {
        shade(0.45); bigTitle("PAUSED", 330, 56);
        centre("P — resume · R — restart sortie · Esc — title", 382, 19);
      }
    }
  }

  let last = performance.now(), acc = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (screen === "flying") {
      acc += dt;
      const step = 1 / 120;
      while (acc >= step) {
        const before = state.ringsHit;
        KR.stepFlight(state, readInput(), step);
        if (state.ringsHit > before) burst(KR.W / 2, KR.H * 0.42, "#ffd166", 26);
        acc -= step;
      }
      t += dt;
      KR.audio.setEngine(state.throttle, state.speed);
      if (state.landed || state.crashed) {
        screen = "debrief";
        const total = KR.scoreSortie(state).total;
        if (total > best.score) best.score = total;
        if (state.landed) { KR.audio.fanfare(); burst(KR.W / 2, 300, "#7dffaa", 60); }
      }
    } else if (screen === "title") {
      t += dt;
      state.yaw = Math.sin(t * 0.12) * 0.22;
      state.roll = Math.sin(t * 0.12 + 0.6) * 0.3;
      state.y = 330 + Math.sin(t * 0.4) * 22;
      state.z = 500; state.x = Math.sin(t * 0.12) * 500;
    }
    particles = particles.filter(p => (p.life -= dt * 0.9) > 0);
    particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; });
    frame();
  }

  addEventListener("keydown", e => {
    const k = e.key.toLowerCase();
    keys[k] = true; keys[e.key] = true;
    if ([" ", "arrowup", "arrowdown"].includes(k)) e.preventDefault();
    KR.audio.unlock();
    if (screen === "title" && ["1", "2", "3"].includes(k)) startSortie(Number(k) - 1);
    else if (screen === "flying" && k === "p") screen = "paused";
    else if (screen === "paused" && k === "p") screen = "flying";
    else if (k === "r" && screen !== "title") startSortie(missionIndex);
    else if (k === "m") KR.audio.toggleMute();
    else if (k === "escape") { screen = "title"; state = KR.newFlight(KR.MISSIONS[missionIndex]); }
    else if (screen === "debrief" && k === "enter") startSortie(missionIndex);
    else if (screen === "debrief" && ["1", "2", "3"].includes(k)) startSortie(Number(k) - 1);
  });
  addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; keys[e.key] = false; });
  canvas.addEventListener("mousemove", e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width;
    mouse.y = (e.clientY - r.top) / r.height;
    mouse.active = true;
  });
  canvas.addEventListener("mouseleave", () => { mouse.active = false; });
  canvas.addEventListener("click", e => {
    KR.audio.unlock();
    if (screen !== "title") return;
    const r = canvas.getBoundingClientRect();
    const y = (e.clientY - r.top) / r.height * KR.H;
    KR.MISSIONS.forEach((m, i) => { if (y > 292 + i * 86 && y < 364 + i * 86) startSortie(i); });
  });

  // Deterministic screenshot staging: real game state, posed for the camera.
  if (shot) {
    const poses = {
      "1": () => { // cover: ring ahead, volcanoes, full lit panel
        startSortie(0);
        Object.assign(state, { x: -120, y: 330, z: 760, yaw: 0.06, pitch: 0.05, roll: -0.24,
          speed: 142, throttle: 0.72, fuel: 88, ringsHit: 0, nextRing: 0, elapsed: 74 });
        state.message = "Ring 1 ahead — line her up, courier"; state.messageT = 9;
      },
      "2": () => { screen = "title"; t = 2.2; state.yaw = 0.18; state.roll = 0.3; state.y = 345; state.z = 500; state.x = 240; },
      "3": () => { // final approach: runway, edge lights, all rings clear
        startSortie(1);
        Object.assign(state, { x: 24, y: 128, z: 13050, yaw: 0.02, pitch: -0.06, roll: 0.05,
          speed: 104, throttle: 0.34, fuel: 31, damage: 8, cargo: 92,
          ringsHit: 8, centerHits: 3, nextRing: 8, elapsed: 402 });
        state.message = "Far strip in sight — gentle, slow, wings level"; state.messageT = 9;
      },
      "4": () => { // banked turn through ring 5 at dusk, crosswind sortie
        startSortie(2);
        Object.assign(state, { x: 520, y: 520, z: 6550, yaw: 0.42, pitch: 0.1, roll: 0.62,
          speed: 168, throttle: 0.86, fuel: 44, damage: 12, cargo: 78,
          ringsHit: 4, centerHits: 2, nextRing: 4, elapsed: 238 });
        state.message = "Dead centre! +90"; state.messageT = 9;
      }
    };
    if (poses[shot]) { poses[shot](); frame(); }
  }
  requestAnimationFrame(loop);
  window.__kestrel = { get state() { return state; }, get screen() { return screen; }, startSortie };
})();
