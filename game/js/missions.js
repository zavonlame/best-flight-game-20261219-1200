// Three courier sorties: same strait, three different kinds of flying.
"use strict";
KR.MISSIONS = [
  {
    id: "dawn-post", name: "1 · Dawn Post Run",
    brief: "Thread all 8 courier rings, then land on the far strip.",
    fuel: 100, wind: 0, rings: 8, timeBonus: 900, fragile: false
  },
  {
    id: "glass-cargo", name: "2 · Glass Cargo",
    brief: "Fragile lamps aboard: hard banks and rough landings crack the cargo.",
    fuel: 82, wind: 6, rings: 8, timeBonus: 1100, fragile: true
  },
  {
    id: "storm-letter", name: "3 · Storm Letter",
    brief: "Crosswind gusts, thin fuel. Every throttle decision counts.",
    fuel: 64, wind: 14, rings: 8, timeBonus: 1400, fragile: true
  }
];

KR.scoreSortie = function scoreSortie(state) {
  const ringPoints = state.ringsHit * 250;
  const centerBonus = state.centerHits * 90;
  const fuelBonus = Math.round(state.fuel * 6);
  const hullBonus = Math.round(Math.max(0, 100 - state.damage) * 4);
  const timeLeft = Math.max(0, state.mission.timeBonus - Math.floor(state.elapsed));
  const landing = state.landed ? 600 + Math.round(state.landingQuality * 400) : 0;
  return {
    ringPoints, centerBonus, fuelBonus, hullBonus,
    timeBonus: state.landed ? timeLeft : 0, landing,
    total: ringPoints + centerBonus + fuelBonus + hullBonus +
           (state.landed ? timeLeft : 0) + landing
  };
};

KR.gradeFor = function gradeFor(score, landed) {
  if (!landed) return "—";
  if (score >= 4200) return "S · Kestrel Ace";
  if (score >= 3400) return "A · Strait Courier";
  if (score >= 2600) return "B · Steady Wing";
  if (score >= 1800) return "C · Harbour Hopper";
  return "D · Back in one piece";
};
