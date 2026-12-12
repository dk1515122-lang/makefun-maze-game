// Game state and rules: levels, lantern fog, shards, shades, scoring.
import { LEVELS, RULES } from './config.js';
import { generateMaze, placeShards, findPath, distanceField, cellKey, DIRECTIONS }
  from './maze.js';
import { makeRandom } from './random.js';
import { sounds } from './audio.js';

export function createRun(seed) {
  const run = {
    seed, levelIndex: 0, phase: 'playing', totalTime: 0, totalSteps: 0,
    totalShards: 0, score: 0, message: '', messageUntil: 0, clock: 0,
    level: null, history: [],
  };
  startLevel(run, 0);
  return run;
}
export function startLevel(run, levelIndex) {
  const spec = LEVELS[levelIndex];
  const seed = (run.seed + levelIndex * 7919) >>> 0;
  const maze = generateMaze(spec.cols, spec.rows, seed, spec.loops);
  const start = { x: 0, y: spec.rows - 1 };
  const exit = { x: spec.cols - 1, y: 0 };
  const shards = placeShards(maze, start, exit, spec.shards, seed);
  const random = makeRandom(seed ^ 0x5ade);
  const shades = [];
  for (let i = 0; i < spec.shades; i++) {
    shades.push(makeShade(maze, start, exit, random, spec.shadeSpeed));
  }
  run.levelIndex = levelIndex;
  run.phase = 'playing';
  run.level = {
    spec, seed, maze, start, exit, shards, shades,
    player: { cellX: start.x, cellY: start.y, x: start.x, y: start.y,
      facing: 'east', moving: null, queue: [], walkPhase: 0 },
    explored: new Set(), visible: new Set(), chalkMarks: new Set(),
    chalkLeft: spec.chalk, pulsesLeft: spec.pulses, pulseUntil: 0,
    time: 0, steps: 0, shardsGot: 0, exitOpen: false, announcedOpen: false,
    particles: [], penaltyFlash: 0, graceUntil: 0, finishedAt: 0,
  };
  revealAroundPlayer(run);
  setMessage(run, `Chart ${levelIndex + 1}: gather ${spec.need} ink shards, then reach the EXIT gate.`);
  return run.level;
}
function makeShade(maze, start, exit, random, speed) {
  let cell = { x: Math.floor(maze.cols / 2), y: Math.floor(maze.rows / 2) };
  for (let tries = 0; tries < 80; tries++) {
    const candidate = { x: random.nextInt(maze.cols), y: random.nextInt(maze.rows) };
    const far = Math.abs(candidate.x - start.x) + Math.abs(candidate.y - start.y) > 8;
    if (far && !(candidate.x === exit.x && candidate.y === exit.y)) { cell = candidate; break; }
  }
  return { cellX: cell.x, cellY: cell.y, x: cell.x, y: cell.y, speed,
    path: [], phase: random.range(0, 6.28), random };
}
export function setMessage(run, text, seconds = 4.5) {
  run.message = text;
  run.messageUntil = run.clock + seconds;
}
export function shardsStillNeeded(level) {
  return Math.max(0, level.spec.need - level.shardsGot);
}
// Lantern light inks nearby cells onto the map for good; pulse sees further.
export function revealAroundPlayer(run) {
  const level = run.level, player = level.player;
  const pulsing = run.clock < level.pulseUntil;
  const radius = pulsing ? RULES.pulseRadius : RULES.lanternRadius;
  level.visible = new Set();
  const span = Math.ceil(radius);
  for (let y = player.cellY - span; y <= player.cellY + span; y++) {
    for (let x = player.cellX - span; x <= player.cellX + span; x++) {
      if (x < 0 || y < 0 || x >= level.maze.cols || y >= level.maze.rows) continue;
      const dx = x - player.x, dy = y - player.y;
      if (dx * dx + dy * dy <= radius * radius) {
        level.visible.add(cellKey(x, y));
        level.explored.add(cellKey(x, y));
      }
    }
  }
}
export function exploredFraction(level) {
  return level.explored.size / (level.maze.cols * level.maze.rows);
}
export function exitDistance(run) {
  const level = run.level;
  const dist = distanceField(level.maze, level.exit.x, level.exit.y);
  return dist[level.player.cellY * level.maze.cols + level.player.cellX];
}
export function exitBearing(run) {
  const { player, exit } = run.level;
  return Math.atan2(exit.y - player.y, exit.x - player.x);
}
// Queue one step; buffered so fast key taps turn corners without stalling.
export function queueStep(run, directionName) {
  const level = run.level;
  if (run.phase !== 'playing') return;
  const direction = DIRECTIONS.find((d) => d.name === directionName);
  level.player.facing = directionName;
  level.player.queue = [direction];
}
export function queuePathTo(run, targetX, targetY) {
  const level = run.level;
  if (run.phase !== 'playing') return false;
  if (!level.explored.has(cellKey(targetX, targetY))) return false;
  const path = findPath(level.maze, level.player.cellX, level.player.cellY, targetX, targetY);
  if (!path || !path.length) return false;
  level.player.queue = path.map((cell, i) => {
    const from = i === 0 ? level.player : path[i - 1];
    const fromX = i === 0 ? level.player.cellX : from.x;
    const fromY = i === 0 ? level.player.cellY : from.y;
    return DIRECTIONS.find((d) => d.dx === cell.x - fromX && d.dy === cell.y - fromY);
  }).filter(Boolean);
  return true;
}
export function dropChalkMark(run) {
  const level = run.level, key = cellKey(level.player.cellX, level.player.cellY);
  if (run.phase !== 'playing') return;
  if (level.chalkMarks.has(key)) {
    level.chalkMarks.delete(key); setMessage(run, 'Chalk mark rubbed out.'); return;
  }
  if (level.chalkLeft <= 0) { setMessage(run, 'No chalk left — trust your map.'); return; }
  level.chalkLeft--; level.chalkMarks.add(key); sounds.chalk();
  setMessage(run, `Chalk X dropped (${level.chalkLeft} left).`);
}
export function fireRevealPulse(run) {
  const level = run.level;
  if (run.phase !== 'playing') return;
  if (level.pulsesLeft <= 0) { setMessage(run, 'No reveal pulses left.'); return; }
  level.pulsesLeft--;
  level.pulseUntil = run.clock + RULES.pulseSeconds;
  level.time += RULES.pulseCostSeconds; run.totalTime += RULES.pulseCostSeconds;
  sounds.pulse();
  setMessage(run, `Lantern flare! +${RULES.pulseCostSeconds}s, the fog pulls back…`);
  revealAroundPlayer(run);
}
function collectShardIfPresent(run) {
  const level = run.level;
  for (const shard of level.shards) {
    if (shard.taken || shard.x !== level.player.cellX || shard.y !== level.player.cellY) continue;
    shard.taken = true; level.shardsGot++; run.totalShards++;
    run.score += RULES.shardScore; sounds.shard();
    burstParticles(level, shard.x, shard.y, '#22e6e0', 16);
    const needed = shardsStillNeeded(level);
    setMessage(run, needed > 0
      ? `Ink shard ${level.shardsGot}/${level.spec.need} — ${needed} more to open the EXIT.`
      : 'All shards gathered — the EXIT gate swings OPEN!');
    if (needed === 0 && !level.announcedOpen) {
      level.announcedOpen = true; level.exitOpen = true; sounds.unlock();
    }
  }
}
export function burstParticles(level, cellX, cellY, colour, count) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    level.particles.push({ x: cellX, y: cellY, vx: Math.cos(angle) * (1.4 + Math.random()),
      vy: Math.sin(angle) * (1.4 + Math.random()), life: 0.7, maxLife: 0.7, colour });
  }
}
function finishLevel(run) {
  const level = run.level;
  const bonus = Math.max(0, Math.round((level.spec.parSeconds - level.time)
    * RULES.parBonusPerSecond));
  run.score += bonus + 500;
  run.history.push({ name: level.spec.name, time: level.time, steps: level.steps,
    shards: level.shardsGot, bonus });
  burstParticles(level, level.exit.x, level.exit.y, '#ffc233', 42);
  if (run.levelIndex >= LEVELS.length - 1) {
    run.phase = 'victory'; sounds.victory();
    for (const cell of level.maze.cells) level.explored.add(cellKey(cell.x, cell.y));
  } else {
    run.phase = 'levelClear'; sounds.levelClear();
  }
  level.finishedAt = run.clock;
}
export function advanceAfterClear(run) {
  if (run.phase === 'levelClear') startLevel(run, run.levelIndex + 1);
}
function shadeCatchesPlayer(run) {
  const level = run.level;
  level.time += RULES.shadePenaltySeconds;
  run.totalTime += RULES.shadePenaltySeconds;
  level.penaltyFlash = run.clock + 0.8;
  level.graceUntil = run.clock + 2.5;
  level.player.cellX = level.start.x; level.player.cellY = level.start.y;
  level.player.x = level.start.x; level.player.y = level.start.y;
  level.player.moving = null; level.player.queue = [];
  sounds.shadeHit();
  setMessage(run, `The shade caught you! +${RULES.shadePenaltySeconds}s — back to the chart's edge.`, 5);
  revealAroundPlayer(run);
}
function updatePlayer(run, dt) {
  const level = run.level, player = level.player;
  if (!player.moving && player.queue.length) {
    const direction = player.queue.shift();
    const nx = player.cellX + direction.dx, ny = player.cellY + direction.dy;
    const blocked = nx < 0 || ny < 0 || nx >= level.maze.cols || ny >= level.maze.rows
      || level.maze.cells[player.cellY * level.maze.cols + player.cellX].walls[direction.wall];
    if (blocked) { sounds.bump(); player.queue = []; }
    else {
      player.moving = { fromX: player.cellX, fromY: player.cellY, toX: nx, toY: ny, t: 0 };
      player.facing = direction.name;
    }
  }
  if (player.moving) {
    player.moving.t += dt * RULES.playerCellsPerSecond;
    player.walkPhase += dt * 14;
    const t = Math.min(1, player.moving.t);
    player.x = player.moving.fromX + (player.moving.toX - player.moving.fromX) * t;
    player.y = player.moving.fromY + (player.moving.toY - player.moving.fromY) * t;
    if (t >= 1) {
      player.cellX = player.moving.toX; player.cellY = player.moving.toY;
      player.moving = null; level.steps++; run.totalSteps++; sounds.step();
      revealAroundPlayer(run);
      collectShardIfPresent(run);
      if (player.cellX === level.exit.x && player.cellY === level.exit.y) {
        if (level.exitOpen) finishLevel(run);
        else setMessage(run, `EXIT LOCKED — gather ${shardsStillNeeded(level)} more ink shard(s).`);
      }
    }
  }
}
function updateShade(run, shade, dt) {
  const level = run.level;
  if (!shade.path.length) {
    const target = { x: shade.random.nextInt(level.maze.cols),
      y: shade.random.nextInt(level.maze.rows) };
    shade.path = findPath(level.maze, shade.cellX, shade.cellY, target.x, target.y) || [];
  }
  const next = shade.path[0];
  if (!next) return;
  const dx = next.x - shade.x, dy = next.y - shade.y;
  const distance = Math.hypot(dx, dy), step = shade.speed * dt;
  if (distance <= step) {
    shade.x = next.x; shade.y = next.y;
    shade.cellX = next.x; shade.cellY = next.y; shade.path.shift();
  } else { shade.x += (dx / distance) * step; shade.y += (dy / distance) * step; }
  const player = level.player;
  if (run.clock > level.graceUntil
    && Math.hypot(shade.x - player.x, shade.y - player.y) < 0.55) {
    shadeCatchesPlayer(run);
  }
}
export function updateWorld(run, dt) {
  run.clock += dt;
  const level = run.level;
  for (const particle of level.particles) {
    particle.x += particle.vx * dt; particle.y += particle.vy * dt;
    particle.vx *= 0.92; particle.vy *= 0.92; particle.life -= dt;
  }
  level.particles = level.particles.filter((p) => p.life > 0);
  if (run.phase !== 'playing') return;
  level.time += dt; run.totalTime += dt;
  updatePlayer(run, dt);
  if (run.phase === 'playing') {
    for (const shade of level.shades) updateShade(run, shade, dt);
    revealAroundPlayer(run);
  }
}
export function restartLevel(run) {
  const level = run.level;
  run.score -= level.shardsGot * RULES.shardScore;
  run.totalShards -= level.shardsGot;
  run.totalSteps -= level.steps;
  run.totalTime -= level.time;
  startLevel(run, run.levelIndex);
  setMessage(run, 'Chart redrawn. The lantern is lit again.');
}
export function parTotalScore() {
  return LEVELS.reduce((sum, l) => sum + 500 + l.need * RULES.shardScore
    + l.parSeconds * RULES.parBonusPerSecond * 0.4, 0);
}
