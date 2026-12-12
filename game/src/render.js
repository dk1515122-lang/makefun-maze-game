// Canvas rendering of the maze board: parchment, ink walls, fog, beacon.
import { BOARD, PALETTE } from './config.js';
import { cellKey } from './maze.js';
import { cellJitter } from './random.js';

export function boardGeometry(level) {
  // Reserve headroom above the top row so the EXIT beacon and label
  // always sit inside the board, even when the gate is in a corner.
  const headroom = 58;
  const cell = Math.floor(Math.min(BOARD.width / level.maze.cols,
    (BOARD.height - headroom) / level.maze.rows));
  return { cell,
    originX: BOARD.x + Math.floor((BOARD.width - cell * level.maze.cols) / 2),
    originY: BOARD.y + headroom
      + Math.floor((BOARD.height - headroom - cell * level.maze.rows) / 2) };
}
export function cellCentre(geometry, x, y) {
  return { px: geometry.originX + (x + 0.5) * geometry.cell,
    py: geometry.originY + (y + 0.5) * geometry.cell };
}
export function cellFromPixel(level, px, py) {
  const geometry = boardGeometry(level);
  const x = Math.floor((px - geometry.originX) / geometry.cell);
  const y = Math.floor((py - geometry.originY) / geometry.cell);
  if (x < 0 || y < 0 || x >= level.maze.cols || y >= level.maze.rows) return null;
  return { x, y };
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };
function drawBackdrop(ctx, run) {
  const gradient = ctx.createRadialGradient(456, 400, 120, 456, 400, 760);
  gradient.addColorStop(0, '#232c5c'); gradient.addColorStop(1, '#0b0f2a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 800);
  // Faint chart stars in the fog sea around the board.
  ctx.fillStyle = 'rgba(247,236,210,0.5)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % 1280, y = (i * 271) % 800;
    ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.3, i % 5 === 0 ? 2.4 : 1.3);
  }
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, BOARD.x - 8, BOARD.y - 8, BOARD.width + 16, BOARD.height + 16, 14);
  ctx.stroke();
  if (run.clock < run.level.penaltyFlash) {
    ctx.fillStyle = 'rgba(255,60,80,0.16)';
    ctx.fillRect(BOARD.x, BOARD.y, BOARD.width, BOARD.height);
  }
}
function drawCellFloors(ctx, run, geometry) {
  const level = run.level, { cell } = geometry;
  for (const mazeCell of level.maze.cells) {
    const key = cellKey(mazeCell.x, mazeCell.y);
    const explored = level.explored.has(key);
    const visible = level.visible.has(key);
    const px = geometry.originX + mazeCell.x * cell;
    const py = geometry.originY + mazeCell.y * cell;
    if (!explored) {
      ctx.fillStyle = (mazeCell.x + mazeCell.y) % 2 ? PALETTE.fog : '#171f45';
      ctx.fillRect(px, py, cell, cell);
      continue;
    }
    ctx.fillStyle = visible ? PALETTE.parchment : PALETTE.parchmentDim;
    ctx.fillRect(px, py, cell, cell);
    // Procedural parchment grain, stable per cell.
    ctx.fillStyle = 'rgba(120,84,40,0.20)';
    for (let dot = 0; dot < 3; dot++) {
      const jx = cellJitter(level.seed, mazeCell.x, mazeCell.y, dot) + 0.5;
      const jy = cellJitter(level.seed, mazeCell.y, mazeCell.x, dot + 7) + 0.5;
      ctx.fillRect(px + jx * cell, py + jy * cell, 2, 2);
    }
  }
}
function inkLine(ctx, x1, y1, x2, y2, jitterSeed, salt) {
  const j = cellJitter(jitterSeed, Math.round(x1), Math.round(y1), salt) * 2.2;
  const mx = (x1 + x2) / 2 + (y2 - y1 ? j : 0);
  const my = (y1 + y2) / 2 + (x2 - x1 ? j : 0);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2); ctx.stroke();
}
function drawInkWalls(ctx, run, geometry) {
  const level = run.level, { cell } = geometry;
  ctx.strokeStyle = PALETTE.ink; ctx.lineCap = 'round';
  for (const mazeCell of level.maze.cells) {
    if (!level.explored.has(cellKey(mazeCell.x, mazeCell.y))) continue;
    const px = geometry.originX + mazeCell.x * cell;
    const py = geometry.originY + mazeCell.y * cell;
    ctx.lineWidth = Math.max(3, cell * 0.11);
    if (mazeCell.walls.n) inkLine(ctx, px, py, px + cell, py, level.seed, 1);
    if (mazeCell.walls.w) inkLine(ctx, px, py, px, py + cell, level.seed, 2);
    if (mazeCell.x === level.maze.cols - 1 && mazeCell.walls.e) {
      inkLine(ctx, px + cell, py, px + cell, py + cell, level.seed, 3);
    }
    if (mazeCell.y === level.maze.rows - 1 && mazeCell.walls.s) {
      inkLine(ctx, px, py + cell, px + cell, py + cell, level.seed, 4);
    }
  }
}
function drawFogVeil(ctx, run, geometry) {
  const level = run.level, { cell } = geometry;
  // Soft dark veil over charted-but-unlit cells; lantern glow lifts it.
  for (const mazeCell of level.maze.cells) {
    const key = cellKey(mazeCell.x, mazeCell.y);
    if (!level.explored.has(key) || level.visible.has(key)) continue;
    ctx.fillStyle = 'rgba(20,26,56,0.27)';
    ctx.fillRect(geometry.originX + mazeCell.x * cell,
      geometry.originY + mazeCell.y * cell, cell, cell);
  }
  const player = cellCentre(geometry, level.player.x, level.player.y);
  const pulsing = run.clock < level.pulseUntil;
  const glowRadius = cell * (pulsing ? 5.4 : 3.1);
  const glow = ctx.createRadialGradient(player.px, player.py, cell * 0.3,
    player.px, player.py, glowRadius);
  glow.addColorStop(0, 'rgba(255,190,80,0.34)');
  glow.addColorStop(0.6, 'rgba(255,160,60,0.12)');
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(player.px, player.py, glowRadius, 0, Math.PI * 2); ctx.fill();
}
function drawExitGate(ctx, run, geometry) {
  const level = run.level, { cell } = geometry;
  const { px, py } = cellCentre(geometry, level.exit.x, level.exit.y);
  const open = level.exitOpen;
  const pulse = 0.75 + 0.25 * Math.sin(run.clock * 3.2);
  // Beacon shaft: visible through fog from anywhere on the chart.
  const beam = ctx.createLinearGradient(px, py - cell * 4.4, px, py);
  beam.addColorStop(0, 'rgba(255,194,51,0)');
  beam.addColorStop(1, `rgba(255,194,51,${0.5 * pulse})`);
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(px - cell * 0.16, py);
  ctx.lineTo(px - cell * 0.5, py - cell * 4.4);
  ctx.lineTo(px + cell * 0.5, py - cell * 4.4);
  ctx.lineTo(px + cell * 0.16, py);
  ctx.closePath(); ctx.fill();
  const halo = ctx.createRadialGradient(px, py, 2, px, py, cell * 1.5);
  halo.addColorStop(0, `rgba(255,210,80,${0.75 * pulse})`);
  halo.addColorStop(1, 'rgba(255,210,80,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(px, py, cell * 1.5, 0, Math.PI * 2); ctx.fill();
  // Golden arch gate.
  ctx.fillStyle = open ? PALETTE.gold : '#8a6a20';
  ctx.strokeStyle = PALETTE.goldDeep; ctx.lineWidth = 2.5;
  roundRect(ctx, px - cell * 0.34, py - cell * 0.42, cell * 0.68, cell * 0.84, cell * 0.3);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = open ? '#fff3c4' : '#4a3a12';
  roundRect(ctx, px - cell * 0.2, py - cell * 0.28, cell * 0.4, cell * 0.7, cell * 0.18);
  ctx.fill();
  if (!open) { // padlock bars while shards are missing
    ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 3;
    for (const offset of [-0.11, 0, 0.11]) {
      ctx.beginPath();
      ctx.moveTo(px + cell * offset, py - cell * 0.26);
      ctx.lineTo(px + cell * offset, py + cell * 0.4); ctx.stroke();
    }
  }
  ctx.font = `900 ${Math.max(13, cell * 0.34)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,14,4,0.9)';
  ctx.strokeText('EXIT', px, py - cell * 0.62);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText('EXIT', px, py - cell * 0.62);
  // Five-point star above the gate.
  ctx.fillStyle = '#ffe27a';
  drawStar(ctx, px, py - cell * 1.05, cell * 0.2, run.clock * 0.8);
}
export function drawStar(ctx, cx, cy, radius, rotation) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? radius * 0.45 : radius;
    const angle = rotation + (i * Math.PI) / 5 - Math.PI / 2;
    const x = cx + Math.cos(angle) * r, y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
}
function drawShards(ctx, run, geometry) {
  const level = run.level, { cell } = geometry;
  for (const shard of level.shards) {
    if (shard.taken || !level.explored.has(cellKey(shard.x, shard.y))) continue;
    const { px, py } = cellCentre(geometry, shard.x, shard.y);
    const bob = Math.sin(run.clock * 3 + shard.phase) * cell * 0.07;
    const glow = ctx.createRadialGradient(px, py + bob, 1, px, py + bob, cell * 0.55);
    glow.addColorStop(0, 'rgba(34,230,224,0.55)');
    glow.addColorStop(1, 'rgba(34,230,224,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(px, py + bob, cell * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.shard;
    ctx.strokeStyle = '#0b6b68'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py + bob - cell * 0.3);
    ctx.lineTo(px + cell * 0.2, py + bob);
    ctx.lineTo(px, py + bob + cell * 0.3);
    ctx.lineTo(px - cell * 0.2, py + bob);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#eafffd';
    ctx.beginPath(); ctx.arc(px, py + bob, cell * 0.07, 0, Math.PI * 2); ctx.fill();
  }
}
function drawChalkMarks(ctx, run, geometry) {
  const level = run.level, { cell } = geometry;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(3, cell * 0.09);
  ctx.lineCap = 'round';
  for (const key of level.chalkMarks) {
    const [x, y] = key.split(',').map(Number);
    const { px, py } = cellCentre(geometry, x, y);
    const r = cell * 0.26;
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 3;
    ctx.beginPath();
    ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r);
    ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
}
function drawShade(ctx, run, geometry, shade) {
  const { cell } = geometry;
  const { px, py } = cellCentre(geometry, shade.x, shade.y);
  const wobble = Math.sin(run.clock * 5 + shade.phase) * cell * 0.05;
  const glow = ctx.createRadialGradient(px, py, 2, px, py, cell * 0.8);
  glow.addColorStop(0, 'rgba(155,92,255,0.6)');
  glow.addColorStop(1, 'rgba(155,92,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(px, py, cell * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4b2386';
  ctx.beginPath();
  ctx.arc(px, py + wobble - cell * 0.08, cell * 0.3, Math.PI, 0);
  ctx.lineTo(px + cell * 0.3, py + cell * 0.3);
  for (let i = 0; i < 4; i++) {
    ctx.lineTo(px + cell * (0.15 - i * 0.15), py + cell * (i % 2 ? 0.18 : 0.34));
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e9d5ff';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(px + side * cell * 0.12, py + wobble - cell * 0.1, cell * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawPlayer(ctx, run, geometry) {
  const level = run.level, { cell } = geometry;
  const { px, py } = cellCentre(geometry, level.player.x, level.player.y);
  const bob = level.player.moving ? Math.abs(Math.sin(level.player.walkPhase)) * cell * 0.06 : 0;
  ctx.fillStyle = 'rgba(43,33,24,0.35)';
  ctx.beginPath(); ctx.ellipse(px, py + cell * 0.34, cell * 0.26, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // Red cloak body, hood, face.
  ctx.fillStyle = PALETTE.cloak;
  ctx.beginPath();
  ctx.moveTo(px, py - cell * 0.42 - bob);
  ctx.quadraticCurveTo(px + cell * 0.34, py - cell * 0.1, px + cell * 0.3, py + cell * 0.36);
  ctx.lineTo(px - cell * 0.3, py + cell * 0.36);
  ctx.quadraticCurveTo(px - cell * 0.34, py - cell * 0.1, px, py - cell * 0.42 - bob);
  ctx.fill();
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(px, py - cell * 0.2 - bob, cell * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7e241b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(px, py - cell * 0.2 - bob, cell * 0.21, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  // Lantern on a swinging arm, toward facing.
  const swing = Math.sin(level.player.walkPhase * 0.7) * cell * 0.05;
  const lx = px + cell * 0.36, ly = py + cell * 0.02 + swing - bob;
  ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(px + cell * 0.14, py); ctx.lineTo(lx, ly - cell * 0.16); ctx.stroke();
  ctx.fillStyle = '#3a2a12';
  roundRect(ctx, lx - cell * 0.11, ly - cell * 0.16, cell * 0.22, cell * 0.3, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd76a';
  roundRect(ctx, lx - cell * 0.07, ly - cell * 0.11, cell * 0.14, cell * 0.2, 2);
  ctx.fill();
}
function drawParticles(ctx, run, geometry) {
  const { cell } = geometry;
  for (const particle of run.level.particles) {
    const { px, py } = cellCentre(geometry, particle.x, particle.y);
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = particle.colour;
    ctx.beginPath(); ctx.arc(px, py, cell * 0.07, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawStartMarker(ctx, run, geometry) {
  const level = run.level, { cell } = geometry;
  const { px, py } = cellCentre(geometry, level.start.x, level.start.y);
  ctx.font = `700 ${Math.max(11, cell * 0.26)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(43,33,24,0.75)';
  ctx.fillText('START', px + cell * 0.1, py + cell * 0.38);
}
export function drawBoard(ctx, run) {
  const geometry = boardGeometry(run.level);
  drawBackdrop(ctx, run);
  drawCellFloors(ctx, run, geometry);
  drawExitGate(ctx, run, geometry);
  drawShards(ctx, run, geometry);
  drawChalkMarks(ctx, run, geometry);
  drawInkWalls(ctx, run, geometry);
  drawStartMarker(ctx, run, geometry);
  drawFogVeil(ctx, run, geometry);
  for (const shade of run.level.shades) drawShade(ctx, run, geometry, shade);
  drawPlayer(ctx, run, geometry);
  drawParticles(ctx, run, geometry);
  return geometry;
}
