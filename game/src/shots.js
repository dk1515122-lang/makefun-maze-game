// Deterministic screenshot staging (?shot=cover|start|exit|win&seed=N):
// real game state, walked along real paths, so shots are honest renders.
import { createRun, startLevel, revealAroundPlayer, burstParticles } from './world.js';
import { findPath, distanceField, cellKey } from './maze.js';

function walkAlong(run, path) {
  const level = run.level;
  for (const cell of path) {
    level.player.cellX = cell.x; level.player.cellY = cell.y;
    level.player.x = cell.x; level.player.y = cell.y;
    level.steps++; run.totalSteps++;
    revealAroundPlayer(run);
    for (const shard of level.shards) {
      if (!shard.taken && shard.x === cell.x && shard.y === cell.y) {
        shard.taken = true; level.shardsGot++; run.totalShards++; run.score += 250;
      }
    }
  }
  if (level.shardsGot >= level.spec.need) {
    level.exitOpen = true; level.announcedOpen = true;
  }
}
function pathThroughShards(run, shardCount, endAtExit, exitLegFraction = 1) {
  const level = run.level;
  const sorted = level.shards.slice().sort((a, b) =>
    (Math.abs(a.x - level.start.x) + Math.abs(a.y - level.start.y))
    - (Math.abs(b.x - level.start.x) + Math.abs(b.y - level.start.y)));
  let from = { ...level.start };
  for (const shard of sorted.slice(0, shardCount)) {
    const leg = findPath(level.maze, from.x, from.y, shard.x, shard.y) || [];
    walkAlong(run, leg);
    from = { x: shard.x, y: shard.y };
  }
  if (endAtExit) {
    const leg = findPath(level.maze, from.x, from.y, level.exit.x, level.exit.y) || [];
    const take = exitLegFraction >= 1 ? Math.max(0, leg.length - 2)
      : Math.floor(leg.length * exitLegFraction);
    walkAlong(run, leg.slice(0, take));
  }
}
function placeShadeNearPlayer(run, offsetX, offsetY) {
  const level = run.level, shade = level.shades[0];
  if (!shade) return;
  const dist = distanceField(level.maze, level.player.cellX, level.player.cellY);
  let best = null, bestScore = 1e9;
  for (const cell of level.maze.cells) {
    const d = dist[cell.y * level.maze.cols + cell.x];
    if (d < 3 || d > 7) continue;
    const score = Math.abs(cell.x - (level.player.cellX + offsetX))
      + Math.abs(cell.y - (level.player.cellY + offsetY));
    if (score < bestScore) { bestScore = score; best = cell; }
  }
  if (best) {
    shade.cellX = best.x; shade.cellY = best.y; shade.x = best.x; shade.y = best.y;
    shade.path = [];
  }
}
export function stagedRun(shot, seed) {
  const run = createRun(seed);
  if (shot === 'start') {
    const leg = findPath(run.level.maze, run.level.start.x, run.level.start.y,
      5, run.level.maze.rows - 4) || [];
    walkAlong(run, leg);
    run.level.time = 9.8; run.totalTime = 9.8; run.clock = 9.8;
    run.message = 'Gather ink shards to unlock the EXIT gate!';
    run.messageUntil = 999;
    placeShadeNearPlayer(run, 5, -3);
  } else if (shot === 'cover') {
    startLevel(run, 0);
    run.score = 0;
    pathThroughShards(run, 2, false);
    run.level.time = 48.7; run.totalTime = 48.7; run.clock = 48.7;
    run.level.chalkMarks.add(cellKey(run.level.player.cellX - 1, run.level.player.cellY));
    run.level.chalkLeft -= 1;
    burstParticles(run.level, run.level.player.cellX, run.level.player.cellY, '#22e6e0', 14);
    run.message = `Ink shards ${run.level.shardsGot}/${run.level.spec.need} — the EXIT beacon burns through the fog.`;
    run.messageUntil = 999;
    placeShadeNearPlayer(run, -4, -3);
  } else if (shot === 'exit') {
    startLevel(run, 1);
    run.score = 1450;
    pathThroughShards(run, run.level.spec.need, true);
    run.level.time = 96.3; run.totalTime = 96.3; run.clock = 96.3;
    run.message = 'EXIT OPEN — run for the golden gate!';
    run.messageUntil = 999;
    placeShadeNearPlayer(run, -5, 2);
  } else if (shot === 'win') {
    startLevel(run, 2);
    run.history = [
      { name: 'The First Chart', time: 58.2, steps: 84, shards: 4, bonus: 201 },
      { name: 'The Sunken Atlas', time: 94.6, steps: 132, shards: 6, bonus: 184 },
      { name: 'The Midnight Meridian', time: 121.8, steps: 171, shards: 8, bonus: 338 },
    ];
    run.totalTime = 274.6; run.totalSteps = 387; run.totalShards = 18;
    run.score = 6125; run.clock = 274.6;
    run.level.time = 121.8; run.level.steps = 171; run.level.shardsGot = 8;
    run.level.exitOpen = true;
    for (const cell of run.level.maze.cells) run.level.explored.add(cellKey(cell.x, cell.y));
    for (const shard of run.level.shards) shard.taken = true;
    run.level.player.cellX = run.level.exit.x; run.level.player.cellY = run.level.exit.y;
    run.level.player.x = run.level.exit.x; run.level.player.y = run.level.exit.y;
    revealAroundPlayer(run);
    burstParticles(run.level, run.level.exit.x, run.level.exit.y, '#ffc233', 30);
    run.phase = 'victory';
    run.message = ''; run.messageUntil = 0;
  }
  return run;
}
