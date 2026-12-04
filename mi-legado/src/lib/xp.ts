const THRESHOLDS = [0, 500, 1200, 2500, 4500, 7000, 10000, 14000, 19000, 25000];

export function getLevelFromXP(xp: number): number {
  let level = 1;
  for (let i = 0; i < THRESHOLDS.length; i++) {
    if (xp >= THRESHOLDS[i]) level = i + 1;
  }
  return level;
}

export function getPctToNextLevel(xp: number): number {
  const level = getLevelFromXP(xp);
  const curr = THRESHOLDS[level - 1] || 0;
  const next = THRESHOLDS[level] || THRESHOLDS[THRESHOLDS.length - 1];
  return Math.round(((xp - curr) / (next - curr)) * 100);
}
