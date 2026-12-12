// Right-hand chart panel: title, timed/counted HUD, filling map, legend.
import { PANEL, PALETTE, formatClock, gradeForRun, LEVELS } from './config.js';
import { cellKey } from './maze.js';
import { exploredFraction, shardsStillNeeded, exitDistance, exitBearing, parTotalScore }
  from './world.js';
import { roundRect, drawStar } from './render.js';

function panelBox(ctx, y, height) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, PANEL.x, y, PANEL.width, height, 12);
  ctx.fill(); ctx.stroke();
}
function hudStat(ctx, x, y, label, value, colour) {
  ctx.textAlign = 'left';
  ctx.font = '700 13px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(label, x, y);
  ctx.font = '900 27px Georgia, serif'; ctx.fillStyle = colour;
  ctx.fillText(value, x, y + 30);
}
function drawTitle(ctx, run) {
  panelBox(ctx, PANEL.y, 104);
  ctx.textAlign = 'center';
  ctx.font = '900 25px Georgia, serif'; ctx.fillStyle = PALETTE.gold;
  ctx.fillText("THE CARTOGRAPHER'S", PANEL.x + PANEL.width / 2, PANEL.y + 36);
  ctx.fillText('LANTERN', PANEL.x + PANEL.width / 2, PANEL.y + 66);
  ctx.font = 'italic 15px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Chart ${run.levelIndex + 1} of ${LEVELS.length} — ${run.level.spec.name}`,
    PANEL.x + PANEL.width / 2, PANEL.y + 90);
}
function drawHud(ctx, run) {
  const y = PANEL.y + 116;
  panelBox(ctx, y, 128);
  const level = run.level;
  hudStat(ctx, PANEL.x + 22, y + 26, 'TIME', formatClock(level.time), PALETTE.text);
  hudStat(ctx, PANEL.x + 180, y + 26, 'STEPS', String(level.steps), PALETTE.text);
  hudStat(ctx, PANEL.x + 22, y + 84, 'INK SHARDS',
    `${level.shardsGot} / ${level.spec.need}`, PALETTE.shard);
  hudStat(ctx, PANEL.x + 180, y + 84, 'SCORE', String(run.score), PALETTE.gold);
}
function drawObjective(ctx, run) {
  const y = PANEL.y + 256;
  panelBox(ctx, y, 76);
  const level = run.level, needed = shardsStillNeeded(level);
  ctx.textAlign = 'center';
  ctx.font = '900 19px Georgia, serif';
  ctx.fillStyle = level.exitOpen ? PALETTE.good : PALETTE.danger;
  ctx.fillText(level.exitOpen ? 'EXIT OPEN — RUN FOR THE GATE!'
    : `EXIT LOCKED — ${needed} SHARD${needed === 1 ? '' : 'S'} TO GO`,
    PANEL.x + PANEL.width / 2, y + 32);
  // Compass arrow toward the exit beacon, with walkable distance.
  const cx = PANEL.x + 52, cy = y + 56, angle = exitBearing(run);
  ctx.strokeStyle = PALETTE.gold; ctx.fillStyle = PALETTE.gold; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(angle) * 10, cy + Math.sin(angle) * 10);
  ctx.lineTo(cx + Math.cos(angle + 2.5) * 7, cy + Math.sin(angle + 2.5) * 7);
  ctx.lineTo(cx + Math.cos(angle - 2.5) * 7, cy + Math.sin(angle - 2.5) * 7);
  ctx.closePath(); ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = PALETTE.text;
  ctx.fillText(`Exit beacon: ${exitDistance(run)} steps away`, PANEL.x + 78, y + 62);
}
// The map that fills as you go: inked corridors, player dot, exit star.
function drawFillingMap(ctx, run) {
  const y = PANEL.y + 344, height = 252;
  panelBox(ctx, y, height);
  const level = run.level;
  ctx.textAlign = 'left';
  ctx.font = '900 15px Georgia, serif'; ctx.fillStyle = PALETTE.gold;
  ctx.fillText('YOUR MAP — FILLS IN', PANEL.x + 20, y + 26);
  ctx.textAlign = 'right'; ctx.fillStyle = PALETTE.shard;
  ctx.fillText(`${Math.round(exploredFraction(level) * 100)}% charted`,
    PANEL.x + PANEL.width - 20, y + 26);
  const mapX = PANEL.x + 20, mapY = y + 38;
  const mapW = PANEL.width - 40, mapH = height - 54;
  const cell = Math.min(mapW / level.maze.cols, mapH / level.maze.rows);
  const originX = mapX + (mapW - cell * level.maze.cols) / 2;
  const originY = mapY + (mapH - cell * level.maze.rows) / 2;
  ctx.fillStyle = '#10163a';
  ctx.fillRect(originX - 4, originY - 4, cell * level.maze.cols + 8,
    cell * level.maze.rows + 8);
  for (const mazeCell of level.maze.cells) {
    if (!level.explored.has(cellKey(mazeCell.x, mazeCell.y))) continue;
    ctx.fillStyle = level.visible.has(cellKey(mazeCell.x, mazeCell.y))
      ? PALETTE.parchment : PALETTE.parchmentDim;
    ctx.fillRect(originX + mazeCell.x * cell, originY + mazeCell.y * cell, cell, cell);
    ctx.strokeStyle = 'rgba(43,33,24,0.85)'; ctx.lineWidth = 1.4;
    const px = originX + mazeCell.x * cell, py = originY + mazeCell.y * cell;
    ctx.beginPath();
    if (mazeCell.walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
    if (mazeCell.walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
    if (mazeCell.walls.e) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
    if (mazeCell.walls.s) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
    ctx.stroke();
  }
  for (const shard of level.shards) {
    if (shard.taken || !level.explored.has(cellKey(shard.x, shard.y))) continue;
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.arc(originX + (shard.x + 0.5) * cell, originY + (shard.y + 0.5) * cell,
      Math.max(2.4, cell * 0.2), 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = PALETTE.gold;
  drawStar(ctx, originX + (level.exit.x + 0.5) * cell,
    originY + (level.exit.y + 0.5) * cell, Math.max(5, cell * 0.48), 0);
  ctx.fillStyle = PALETTE.cloak;
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(originX + (level.player.x + 0.5) * cell,
    originY + (level.player.y + 0.5) * cell, Math.max(4, cell * 0.34), 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
}
function drawToolsAndLegend(ctx, run) {
  const y = PANEL.y + 608;
  panelBox(ctx, y, 170);
  const level = run.level;
  ctx.textAlign = 'left';
  ctx.font = '900 16px Georgia, serif'; ctx.fillStyle = PALETTE.gold;
  ctx.fillText('TOOLS & CONTROLS', PANEL.x + 20, y + 28);
  ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = PALETTE.text;
  const lines = [
    `WASD / Arrows — walk · Click — pathfind`,
    `C — chalk X mark  (${level.chalkLeft} left)`,
    `SPACE — lantern flare +3s  (${level.pulsesLeft} left)`,
    `R — redraw · P — pause · M — mute`,
    `Beware the purple shade: caught = +10s!`,
  ];
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#c9a6ff' : PALETTE.text;
    ctx.fillText(line, PANEL.x + 20, y + 56 + i * 25);
  });
}
function drawMessageBanner(ctx, run) {
  if (run.clock > run.messageUntil || !run.message) return;
  ctx.font = '700 19px Georgia, serif';
  const width = Math.min(840, ctx.measureText(run.message).width + 44);
  const x = 456 - width / 2, y = 736;
  ctx.fillStyle = 'rgba(16,20,52,0.92)';
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2;
  roundRect(ctx, x, y, width, 40, 10); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = PALETTE.text;
  ctx.fillText(run.message, 456, y + 27);
}
function overlayPanel(ctx, title, colour) {
  ctx.fillStyle = 'rgba(8,10,32,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
  roundRect(ctx, 300, 150, 680, 500, 18); ctx.fill(); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 44px Georgia, serif'; ctx.fillStyle = colour;
  ctx.fillText(title, 640, 228);
}
function drawLevelClear(ctx, run) {
  const last = run.history[run.history.length - 1];
  overlayPanel(ctx, 'CHART COMPLETE!', PALETTE.gold);
  ctx.font = '700 24px Georgia, serif'; ctx.fillStyle = PALETTE.text;
  ctx.fillText(last.name, 640, 282);
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(`Time ${formatClock(last.time)}    Steps ${last.steps}    Shards ${last.shards}`,
    640, 348);
  ctx.fillText(`Speed bonus +${last.bonus}    Score ${run.score}`, 640, 398);
  ctx.font = 'italic 21px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('The next chart is larger, darker, and the shade is faster…', 640, 470);
  ctx.font = '900 25px Georgia, serif'; ctx.fillStyle = PALETTE.good;
  ctx.fillText('Press ENTER for the next chart', 640, 552);
}
function drawVictory(ctx, run) {
  overlayPanel(ctx, '★ ATLAS COMPLETE ★', PALETTE.gold);
  ctx.font = '700 23px Georgia, serif'; ctx.fillStyle = PALETTE.text;
  run.history.forEach((entry, i) => {
    ctx.fillText(`${entry.name}:  ${formatClock(entry.time)}  ·  ${entry.steps} steps  ·  ${entry.shards} shards`,
      640, 292 + i * 42);
  });
  ctx.font = '900 30px Georgia, serif'; ctx.fillStyle = PALETTE.shard;
  ctx.fillText(`TOTAL  ${formatClock(run.totalTime)}   ·   ${run.totalSteps} steps   ·   ${run.totalShards} shards`,
    640, 448);
  ctx.font = '900 36px Georgia, serif'; ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`SCORE ${run.score}`, 640, 502);
  ctx.font = '900 24px Georgia, serif'; ctx.fillStyle = PALETTE.good;
  ctx.fillText(gradeForRun(run.score, parTotalScore()), 640, 546);
  ctx.font = '700 20px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press ENTER to chart a new atlas', 640, 598);
}
function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,10,32,0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.font = '900 52px Georgia, serif'; ctx.fillStyle = PALETTE.text;
  ctx.fillText('PAUSED', 640, 400);
  ctx.font = '700 22px Georgia, serif'; ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press P to keep charting', 640, 444);
}
export function drawPanelAndOverlays(ctx, run, paused) {
  drawTitle(ctx, run);
  drawHud(ctx, run);
  drawObjective(ctx, run);
  drawFillingMap(ctx, run);
  drawToolsAndLegend(ctx, run);
  drawMessageBanner(ctx, run);
  if (run.phase === 'levelClear') drawLevelClear(ctx, run);
  if (run.phase === 'victory') drawVictory(ctx, run);
  if (paused && run.phase === 'playing') drawPaused(ctx);
}
