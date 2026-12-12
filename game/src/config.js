// The Cartographer's Lantern — shared layout, palette and level table.
export const VIEW = { width: 1280, height: 800 };
export const BOARD = { x: 22, y: 22, width: 868, height: 756 };
export const PANEL = { x: 910, y: 22, width: 348, height: 756 };
export const PALETTE = {
  ink: '#2b2118', parchment: '#f6e7c0', parchmentDim: '#e8d09e',
  fog: '#141a38', fogEdge: '#232c5c', gold: '#ffc233', goldDeep: '#c47f00',
  shard: '#22e6e0', shade: '#9b5cff', cloak: '#b83a2e', panel: '#1b2148',
  panelEdge: '#3d4a96', text: '#f7ecd2', muted: '#aab4e8', good: '#5ee38a',
  danger: '#ff6b5e',
};
export const LEVELS = [
  { name: 'The First Chart', cols: 17, rows: 13, shards: 4, need: 3, loops: 12,
    parSeconds: 75, chalk: 8, pulses: 2, shades: 1, shadeSpeed: 1.7 },
  { name: 'The Sunken Atlas', cols: 21, rows: 15, shards: 6, need: 5, loops: 24,
    parSeconds: 110, chalk: 10, pulses: 3, shades: 1, shadeSpeed: 2.1 },
  { name: 'The Midnight Meridian', cols: 25, rows: 17, shards: 8, need: 6, loops: 34,
    parSeconds: 150, chalk: 12, pulses: 3, shades: 2, shadeSpeed: 2.5 },
];
export const RULES = {
  lanternRadius: 2.15, pulseRadius: 5.2, pulseSeconds: 2.4, pulseCostSeconds: 3,
  shadePenaltySeconds: 10, playerCellsPerSecond: 7.2, shardScore: 250,
  chalkScore: 0, parBonusPerSecond: 12,
};
export function formatClock(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = Math.floor(safe % 60);
  const tenths = Math.floor((safe * 10) % 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${tenths}`;
}
export function gradeForRun(score, parTotal) {
  if (score >= parTotal * 0.98) return 'S — Master Cartographer';
  if (score >= parTotal * 0.88) return 'A — Royal Surveyor';
  if (score >= parTotal * 0.75) return 'B — Chart Keeper';
  if (score >= parTotal * 0.6) return 'C — Lantern Bearer';
  return 'D — Fog Walker';
}
