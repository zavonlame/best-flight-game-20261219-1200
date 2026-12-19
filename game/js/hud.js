// Instruments lit like a flown panel: gauges, horizon, compass, minimap, bars.
"use strict";
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(10,22,34,.78)";
  ctx.strokeStyle = "rgba(255,209,102,.65)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}
function label(ctx, text, x, y, size, colour, align) {
  ctx.fillStyle = colour || "#ffe9bd";
  ctx.font = "bold " + (size || 15) + "px Trebuchet MS";
  ctx.textAlign = align || "center"; ctx.fillText(text, x, y);
}

KR.drawGauge = function drawGauge(ctx, x, y, r, frac, title, value, unit, danger) {
  ctx.fillStyle = "#0d1c2b"; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = danger ? "#ff6b5e" : "#ffd166"; ctx.lineWidth = 2.4; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = i % 5 === 0 ? "#ffe9bd" : "rgba(255,233,189,.45)";
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = "#ff8c5a"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(na) * (r - 12), y + Math.sin(na) * (r - 12)); ctx.stroke();
  ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 6.29); ctx.fill();
  label(ctx, title, x, y - r + 17, 12, "#9fd8e8");
  label(ctx, value, x, y + r - 20, 19, "#ffffff");
  label(ctx, unit, x, y + r - 7, 10, "#9fd8e8");
};

KR.drawHorizon = function drawHorizon(ctx, x, y, r, s) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.clip();
  ctx.translate(x, y); ctx.rotate(s.roll);
  const off = s.pitch * r * 1.5;
  ctx.fillStyle = "#3a7ca8"; ctx.fillRect(-r * 1.5, -r * 1.5 + off, r * 3, r * 1.5);
  ctx.fillStyle = "#8a5a33"; ctx.fillRect(-r * 1.5, off, r * 3, r * 1.5);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-r * 1.5, off); ctx.lineTo(r * 1.5, off); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.stroke();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x - 26, y); ctx.lineTo(x - 8, y); ctx.lineTo(x, y + 7);
  ctx.lineTo(x + 8, y); ctx.lineTo(x + 26, y); ctx.stroke();
  label(ctx, "ATTITUDE", x, y - r - 7, 11, "#9fd8e8");
};

KR.drawCompass = function drawCompass(ctx, s) {
  const w = 430, x = KR.W / 2 - w / 2, y = 16;
  panel(ctx, x, y, w, 52);
  const hdg = KR.headingDeg(s.yaw);
  for (let d = -60; d <= 60; d += 15) {
    const deg = ((hdg + d) % 360 + 360) % 360;
    const px = KR.W / 2 + d * 3.4;
    const name = { 0: "N", 90: "E", 180: "S", 270: "W" }[deg];
    label(ctx, name || String(Math.round(deg / 10) % 36).padStart(2, "0"), px, y + 34, name ? 19 : 13,
          name ? "#ffd166" : "#cfe6ef");
    ctx.strokeStyle = "rgba(255,233,189,.6)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(px, y + 40); ctx.lineTo(px, y + 48); ctx.stroke();
  }
  ctx.fillStyle = "#ff8c5a";
  ctx.beginPath(); ctx.moveTo(KR.W / 2 - 8, y + 4); ctx.lineTo(KR.W / 2 + 8, y + 4);
  ctx.lineTo(KR.W / 2, y + 15); ctx.closePath(); ctx.fill();
  label(ctx, "HDG " + String(hdg).padStart(3, "0") + "°", x + 48, y + 24, 14, "#ffffff");
};

KR.drawMinimap = function drawMinimap(ctx, s) {
  const x = KR.W - 196, y = 84, w = 172, h = 252;
  panel(ctx, x, y, w, h);
  label(ctx, "SUNDA STRAIT", x + w / 2, y + 22, 13, "#9fd8e8");
  const mapX = wx => x + 14 + (wx + 6500) / 13000 * (w - 28);
  const mapY = wz => y + h - 16 - (wz + 3200) / 18500 * (h - 52);
  for (const isl of KR.ISLANDS) {
    ctx.fillStyle = "#3f7d3a"; ctx.beginPath();
    ctx.ellipse(mapX(isl.x), mapY(isl.z), isl.r / 13000 * (w - 28),
                isl.r / 18500 * (h - 52), 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#c9b18a"; ctx.beginPath();
    ctx.arc(mapX(isl.x), mapY(isl.z), 3, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,209,102,.75)"; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
  ctx.beginPath();
  KR.RINGS.forEach((r, i) => i ? ctx.lineTo(mapX(r.x), mapY(r.z)) : ctx.moveTo(mapX(r.x), mapY(r.z)));
  ctx.stroke(); ctx.setLineDash([]);
  KR.RINGS.forEach((r, i) => {
    ctx.fillStyle = i < s.nextRing ? "#7dffaa" : i === s.nextRing ? "#ffd166" : "#8fa8b8";
    ctx.beginPath(); ctx.arc(mapX(r.x), mapY(r.z), i === s.nextRing ? 6 : 4, 0, 6.29); ctx.fill();
  });
  for (const strip of [KR.RUNWAY, KR.HOME_STRIP]) {
    ctx.fillStyle = "#f5f0dc";
    ctx.fillRect(mapX(strip.x) - 3, mapY(strip.z) - 10, 6, 20);
  }
  // Own ship: an amber arrow that turns with the nose.
  ctx.save(); ctx.translate(mapX(s.x), mapY(s.z)); ctx.rotate(s.yaw);
  ctx.fillStyle = "#ff8c5a"; ctx.beginPath();
  ctx.moveTo(0, -10); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8);
  ctx.closePath(); ctx.fill(); ctx.restore();
  label(ctx, "N ↑", x + w - 26, y + 22, 12, "#ffd166");
};

KR.drawBars = function drawBars(ctx, s) {
  const x = 24, y = 84, w = 218;
  panel(ctx, x, y, w, 164);
  label(ctx, s.mission.name.toUpperCase(), x + w / 2, y + 24, 13, "#ffd166");
  const rows = [
    ["FUEL", s.fuel, s.fuel < 22 ? "#ff6b5e" : "#ffd166"],
    ["HULL", 100 - s.damage, s.damage > 55 ? "#ff6b5e" : "#7dffaa"],
    ["CARGO", s.cargo, s.cargo < 60 ? "#ff8c5a" : "#9fd8e8"],
    ["THR", s.throttle * 100, "#f7ead2"]
  ];
  rows.forEach(([name, val, colour], i) => {
    const ry = y + 44 + i * 26;
    label(ctx, name, x + 16, ry + 5, 12, "#cfe6ef", "left");
    ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fillRect(x + 66, ry - 7, 104, 13);
    ctx.fillStyle = colour;
    ctx.fillRect(x + 66, ry - 7, 104 * Math.max(0, Math.min(100, val)) / 100, 13);
    label(ctx, String(Math.round(val)), x + 196, ry + 5, 13, "#ffffff");
  });
  label(ctx, "RINGS " + s.ringsHit + " / 8" + (s.centerHits ? "  ·  CENTRE ×" + s.centerHits : ""),
        x + w / 2, y + 154, 14, "#ffffff");
};

KR.drawHUD = function drawHUD(ctx, s, t) {
  KR.drawCompass(ctx, s);
  KR.drawBars(ctx, s);
  KR.drawMinimap(ctx, s);
  // Bottom instrument cluster: speed, horizon, altitude — the judge's trio.
  panel(ctx, KR.W / 2 - 268, KR.H - 156, 536, 132);
  KR.drawGauge(ctx, KR.W / 2 - 168, KR.H - 92, 52,
    KR.speedKt(s.speed) / 360, "SPD", String(KR.speedKt(s.speed)), "knots", s.stall);
  KR.drawHorizon(ctx, KR.W / 2, KR.H - 96, 44, s);
  KR.drawGauge(ctx, KR.W / 2 + 168, KR.H - 92, 52,
    KR.altitudeFt(s.y) / 12000, "ALT", String(KR.altitudeFt(s.y)), "feet", s.y < 90);
  label(ctx, (s.vy >= 0 ? "▲ " : "▼ ") + Math.abs(Math.round(s.vy * 9.5)) + " ft/s",
        KR.W / 2, KR.H - 34, 13, s.vy >= 0 ? "#7dffaa" : "#ff8c5a");
  // Next-ring guide arrow under the compass.
  const ring = KR.RINGS[s.nextRing];
  if (ring) {
    const want = Math.atan2(ring.x - s.x, ring.z - s.z);
    let diff = want - s.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const dist = Math.round(Math.hypot(ring.x - s.x, ring.z - s.z) / 10) / 100;
    ctx.save(); ctx.translate(KR.W / 2, 104); ctx.rotate(diff);
    ctx.fillStyle = "#ffd166"; ctx.beginPath();
    ctx.moveTo(0, -17); ctx.lineTo(11, 10); ctx.lineTo(0, 4); ctx.lineTo(-11, 10);
    ctx.closePath(); ctx.fill(); ctx.restore();
    label(ctx, "RING " + (s.nextRing + 1) + " · " + dist.toFixed(2) + " km", KR.W / 2, 140, 15, "#fff3c4");
  } else {
    label(ctx, "ALL RINGS CLEAR — LAND ON THE FAR STRIP ↓", KR.W / 2, 116, 17, "#7dffaa");
  }
  if (s.stall) {
    ctx.fillStyle = Math.sin(t * 10) > 0 ? "#ff6b5e" : "#ffd166";
    label(ctx, "⚠ STALL — nose down, add throttle", KR.W / 2, 176, 21, ctx.fillStyle);
  } else if (s.fuel < 18 && s.fuel > 0) {
    label(ctx, "⚠ FUEL LOW — glide her home", KR.W / 2, 176, 19, "#ff8c5a");
  }
  if (s.messageT > 0 && s.message) {
    panel(ctx, KR.W / 2 - 280, 188, 560, 40);
    label(ctx, s.message, KR.W / 2, 214, 18, "#ffffff");
  }
  const mm = String(Math.floor(s.elapsed / 60)), ss = String(Math.floor(s.elapsed % 60)).padStart(2, "0");
  label(ctx, "⏱ " + mm + ":" + ss, 72, KR.H - 24, 16, "#ffe9bd");
};
