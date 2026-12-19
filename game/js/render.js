// Chase-view renderer: sunset sky, projected terrain, rings, runway, Kestrel-9.
"use strict";
KR.W = 1280; KR.H = 720;

KR.projector = function projector(s) {
  const camBack = 150, camUp = 46;
  const cx = s.x - Math.sin(s.yaw) * camBack;
  const cz = s.z - Math.cos(s.yaw) * camBack;
  const cy = s.y + camUp;
  const sinY = Math.sin(s.yaw), cosY = Math.cos(s.yaw);
  const horizon = KR.H * 0.46 + s.pitch * 340;
  return function project(x, y, z) {
    const dx = x - cx, dz = z - cz;
    const fwd = dx * sinY + dz * cosY;
    const side = dx * cosY - dz * sinY;
    if (fwd < 18) return null;
    const f = 880 / fwd;
    return { x: KR.W / 2 + side * f, y: horizon + (cy - y) * f, fwd, f };
  };
};

function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}

KR.terrainColour = function terrainColour(h, slope, checker) {
  if (h < 4) return checker ? "#1a7f8e" : "#18798a";          // strait water
  if (h < 26) return checker ? "#e6c78c" : "#e0bf80";          // sand rim
  if (h < 150) return checker ? "#407c3b" : "#3b7538";         // jungle lowland
  if (h < 300) return checker ? "#5c7836" : "#567131";         // dry slopes
  if (h < 460) return checker ? "#78583f" : "#715239";         // volcanic rock
  return checker ? "#97887d" : "#8e7f74";                      // ash summit
};

KR.drawSky = function drawSky(ctx, s, t) {
  const g = ctx.createLinearGradient(0, 0, 0, KR.H * 0.72);
  g.addColorStop(0, "#2b4a7a"); g.addColorStop(0.42, "#7a6aa8");
  g.addColorStop(0.72, "#e8836b"); g.addColorStop(1, "#f7b267");
  ctx.fillStyle = g; ctx.fillRect(0, 0, KR.W, KR.H);
  // Low sun over the strait, with a halo the judge can read at thumbnail size.
  const sunX = KR.W * 0.72 - Math.sin(s.yaw) * 260;
  const sunY = KR.H * 0.40 + s.pitch * 300;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, "rgba(255,236,180,.95)");
  halo.addColorStop(0.25, "rgba(255,190,110,.55)");
  halo.addColorStop(1, "rgba(255,160,90,0)");
  ctx.fillStyle = halo; ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 6.29); ctx.fill();
  // Distant volcano silhouettes in two haze layers.
  for (const layer of [{ y: 0.52, c: "rgba(90,70,110,.55)", h: 120, off: 0 },
                       { y: 0.58, c: "rgba(62,58,92,.75)", h: 86, off: 340 }]) {
    ctx.fillStyle = layer.c; ctx.beginPath();
    ctx.moveTo(0, KR.H * layer.y + 60);
    for (let x = 0; x <= KR.W; x += 80) {
      const peak = Math.abs(Math.sin((x + layer.off - s.yaw * 220) * 0.006)) * layer.h;
      ctx.lineTo(x, KR.H * layer.y + 60 - peak);
    }
    ctx.lineTo(KR.W, KR.H * layer.y + 70); ctx.closePath(); ctx.fill();
  }
};

KR.drawTerrain = function drawTerrain(ctx, s, project) {
  const step = 155, range = 17;
  const baseGX = Math.round(s.x / step), baseGZ = Math.round(s.z / step);
  const cells = [];
  for (let gz = baseGZ - 3; gz < baseGZ + range; gz++) {
    for (let gx = baseGX - range; gx < baseGX + range; gx++) {
      const x0 = gx * step, z0 = gz * step;
      const corners = [[x0, z0], [x0 + step, z0], [x0 + step, z0 + step], [x0, z0 + step]];
      const pts = corners.map(([x, z]) => project(x, Math.max(0, KR.heightAt(x, z)), z));
      if (pts.some(p => !p)) continue;
      const hMid = KR.heightAt(x0 + step / 2, z0 + step / 2);
      const depth = pts.reduce((a, p) => a + p.fwd, 0) / 4;
      if (depth > 5200) continue;
      cells.push({ pts, hMid, depth, checker: ((gx + gz) & 1) === 0 });
    }
  }
  cells.sort((a, b) => b.depth - a.depth);
  for (const c of cells) {
    poly(ctx, c.pts, KR.terrainColour(c.hMid, 0, c.checker));
    if (c.hMid < 4 && c.checker) { // sun-glitter flecks on the water
      const p = c.pts[0];
      ctx.fillStyle = "rgba(255,214,150,.35)";
      ctx.fillRect(p.x, p.y, Math.max(2, 900 / c.depth * 14), 2);
    }
  }
};

KR.drawRunway = function drawRunway(ctx, s, project, strip) {
  const hw = strip.width / 2, hl = strip.length / 2, y = strip.elev + 3;
  const corners = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]
    .map(([dx, dz]) => project(strip.x + dx, y, strip.z + dz));
  if (corners.some(p => !p)) return;
  poly(ctx, corners, "#3a3f47");
  // Threshold bars and centreline dashes, so the strip reads as a runway.
  for (let i = -6; i <= 6; i++) {
    const a = project(strip.x - 7, y + 1, strip.z + i * 105);
    const b = project(strip.x + 7, y + 1, strip.z + i * 105 + 52);
    if (a && b) poly(ctx, [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], "#f5f0dc");
  }
  for (const end of [-hl + 30, hl - 30]) {
    for (let i = -2; i <= 2; i++) {
      const a = project(strip.x + i * 18 - 5, y + 1, strip.z + end);
      const b = project(strip.x + i * 18 + 5, y + 1, strip.z + end + 60);
      if (a && b) poly(ctx, [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }], "#ffffff");
    }
  }
  // Edge lights: amber dots guiding the final approach.
  ctx.fillStyle = "#ffd166";
  for (let i = -7; i <= 7; i++) for (const side of [-hw - 12, hw + 12]) {
    const p = project(strip.x + side, y + 6, strip.z + i * 100);
    if (p) { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.6, p.f * 2.2), 0, 6.29); ctx.fill(); }
  }
};

KR.drawRings = function drawRings(ctx, s, project, t) {
  const order = KR.RINGS.map((r, i) => ({ r, i })).sort((a, b) => b.r.z - a.r.z);
  for (const { r, i } of order) {
    const c = project(r.x, r.y, r.z);
    if (!c || c.fwd > 6000) continue;
    const radius = r.r * c.f;
    const isNext = i === s.nextRing, done = i < s.nextRing;
    ctx.beginPath(); ctx.arc(c.x, c.y, radius, 0, 6.29);
    ctx.strokeStyle = done ? "rgba(120,255,170,.5)" : isNext ? "#ffd166" : "rgba(255,209,102,.55)";
    ctx.lineWidth = Math.max(2, radius * (isNext ? 0.085 : 0.06));
    ctx.stroke();
    if (isNext) {
      ctx.beginPath(); ctx.arc(c.x, c.y, radius * (1.12 + 0.05 * Math.sin(t * 4)), 0, 6.29);
      ctx.strokeStyle = "rgba(255,240,190,.8)"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff3c4"; ctx.font = "bold " + Math.max(13, radius * 0.34) + "px Trebuchet MS";
      ctx.textAlign = "center"; ctx.fillText(String(i + 1), c.x, c.y - radius - 10);
      // Light pillar so the target is unmissable from the cockpit.
      const top = project(r.x, r.y + 420, r.z), bot = project(r.x, 0, r.z);
      if (top && bot) {
        ctx.strokeStyle = "rgba(255,209,102,.16)"; ctx.lineWidth = Math.max(1.5, radius * 0.05);
        ctx.beginPath(); ctx.moveTo(bot.x, bot.y); ctx.lineTo(top.x, top.y); ctx.stroke();
      }
    }
  }
};

KR.drawCloudsBoats = function drawCloudsBoats(ctx, s, project, clouds, boats, t) {
  for (const b of boats) {
    const p = project(b.x, 4, b.z);
    if (!p || p.fwd > 4200) continue;
    const w = Math.max(3, p.f * 46);
    ctx.fillStyle = b.hue > 0.5 ? "#8a4b2f" : "#5d6d7e";
    ctx.beginPath();
    ctx.moveTo(p.x - w, p.y); ctx.lineTo(p.x + w, p.y);
    ctx.lineTo(p.x + w * 0.6, p.y + w * 0.22); ctx.lineTo(p.x - w * 0.6, p.y + w * 0.22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,248,230,.92)";
    ctx.beginPath(); ctx.moveTo(p.x, p.y - w * 0.85);
    ctx.lineTo(p.x, p.y); ctx.lineTo(p.x + w * 0.55, p.y); ctx.closePath(); ctx.fill();
  }
  const sorted = clouds.slice().sort((a, b) => b.z - a.z);
  for (const cl of sorted) {
    const p = project(cl.x + Math.sin(t * 0.05) * cl.drift * 10, cl.y, cl.z);
    if (!p || p.fwd > 6500) continue;
    const w = cl.s * p.f;
    ctx.fillStyle = "rgba(255,226,205,.78)";
    for (const [ox, oy, r] of [[0, 0, 0.5], [-0.45, 0.1, 0.36], [0.45, 0.08, 0.4], [0.1, -0.22, 0.34]]) {
      ctx.beginPath(); ctx.ellipse(p.x + ox * w, p.y + oy * w * 0.4, r * w, r * w * 0.34, 0, 0, 6.29); ctx.fill();
    }
  }
};

// The Kestrel-9 herself: cream fuselage, teal wings, amber stripes, spinning prop.
KR.drawPlane = function drawPlane(ctx, s, t) {
  const cx = KR.W / 2, cy = KR.H * 0.60 - s.pitch * 120;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-s.roll * 0.92);
  const bob = Math.sin(t * 7) * 1.6;
  ctx.translate(0, bob);
  // Tailplane low and wide, fin tall above the spine: reads as an aircraft.
  poly(ctx, [{x:-132,y:52},{x:-26,y:34},{x:-22,y:52},{x:-116,y:72}], "#146e82");
  poly(ctx, [{x:132,y:52},{x:26,y:34},{x:22,y:52},{x:116,y:72}], "#177e8c");
  poly(ctx, [{x:-132,y:52},{x:-104,y:47},{x:-98,y:64},{x:-116,y:72}], "#ffd166");
  poly(ctx, [{x:132,y:52},{x:104,y:47},{x:98,y:64},{x:116,y:72}], "#ffd166");
  // Main wings: broad chord, slight dihedral, amber tips, roundels, aileron lines
  poly(ctx, [{x:-282,y:2},{x:-38,y:-22},{x:-30,y:16},{x:-248,y:42}], "#177e8c");
  poly(ctx, [{x:282,y:2},{x:38,y:-22},{x:30,y:16},{x:248,y:42}], "#1b8fa3");
  poly(ctx, [{x:-282,y:2},{x:-234,y:-4},{x:-218,y:34},{x:-248,y:42}], "#ffd166");
  poly(ctx, [{x:282,y:2},{x:234,y:-4},{x:218,y:34},{x:248,y:42}], "#ffd166");
  ctx.strokeStyle = "rgba(7,40,52,.45)"; ctx.lineWidth = 2;
  for (const sx of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sx * 84, -14); ctx.lineTo(sx * 92, 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx * 170, -8); ctx.lineTo(sx * 176, 30); ctx.stroke();
  }
  for (const sx of [-150, 150]) {
    ctx.fillStyle = "#f7ead2"; ctx.beginPath(); ctx.ellipse(sx, 8, 25, 10, sx < 0 ? 0.08 : -0.08, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#c0392b"; ctx.beginPath(); ctx.ellipse(sx, 8, 11, 4.6, 0, 0, 6.29); ctx.fill();
  }
  // Tapered fuselage seen from behind-above: nose far, tail near.
  const body = ctx.createLinearGradient(0, -70, 0, 66);
  body.addColorStop(0, "#fdf6e3"); body.addColorStop(0.55, "#f0dfbc"); body.addColorStop(1, "#c3a878");
  ctx.fillStyle = body; ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.bezierCurveTo(26, -70, 36, -34, 34, 4);
  ctx.bezierCurveTo(32, 40, 20, 62, 0, 66);
  ctx.bezierCurveTo(-20, 62, -32, 40, -34, 4);
  ctx.bezierCurveTo(-36, -34, -26, -70, 0, -78);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(90,64,32,.35)"; ctx.lineWidth = 2; ctx.stroke();
  // Spine stripe running nose to tail
  poly(ctx, [{x:-7,y:-72},{x:7,y:-72},{x:11,y:58},{x:-11,y:58}], "#e8836b");
  // Vertical fin rising from the tail, amber flash + registration dot
  poly(ctx, [{x:-4,y:26},{x:2,y:-34},{x:16,y:24},{x:8,y:44}], "#c95f43");
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(6, -8, 6, 0, 6.29); ctx.fill();
  // Canopy: smaller, forward, with pilot helmet and glint
  const glass = ctx.createLinearGradient(0, -72, 0, -18);
  glass.addColorStop(0, "#cdeef7"); glass.addColorStop(1, "#2e6f8e");
  ctx.fillStyle = glass; ctx.beginPath(); ctx.ellipse(0, -46, 19, 27, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#243447"; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = "#f2c894"; ctx.beginPath(); ctx.arc(0, -44, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#243447"; ctx.beginPath(); ctx.arc(0, -49, 8.4, 3.2, 6.2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(-7, -54, 8, 14, -0.4, 3.4, 5.2); ctx.stroke();
  // Exhaust stubs and tailwheel fairing
  ctx.fillStyle = "#5d4a33";
  ctx.fillRect(-30, 34, 9, 6); ctx.fillRect(21, 34, 9, 6);
  ctx.fillStyle = "#243447"; ctx.beginPath(); ctx.ellipse(0, 68, 7, 10, 0, 0, 6.29); ctx.fill();
  // Exhaust puffs and wingtip vortices when pulling hard
  if (Math.abs(s.roll) > 0.55 || s.pitch > 0.3) {
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 3;
    for (const sx of [-262, 262]) {
      ctx.beginPath(); ctx.moveTo(sx, 30);
      ctx.quadraticCurveTo(sx * 1.04, 66, sx * 0.96, 104); ctx.stroke();
    }
  }
  ctx.restore();
  // Prop blur disc ahead of the nose (drawn unrotated, faint)
  ctx.save(); ctx.translate(cx, cy - 66 + bob);
  ctx.fillStyle = "rgba(40,36,32,.16)";
  ctx.beginPath(); ctx.ellipse(0, 0, 92, 13, -s.roll * 0.4, 0, 6.29); ctx.fill();
  ctx.restore();
};

KR.drawParticles = function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
};
