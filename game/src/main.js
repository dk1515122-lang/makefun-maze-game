// Boot: canvas, fixed-step game loop, screenshot staging hook.
import { VIEW } from './config.js';
import { createRun, updateWorld, queueStep } from './world.js';
import { drawBoard } from './render.js';
import { drawPanelAndOverlays } from './panel.js';
import { attachInput } from './input.js';
import { stagedRun } from './shots.js';

function seedFromQuery(params) {
  const raw = params.get('seed');
  const parsed = raw === null ? NaN : Number(raw);
  return Number.isFinite(parsed) ? parsed >>> 0 : 20261212;
}
function bootGame() {
  const canvas = document.getElementById('game');
  canvas.width = VIEW.width; canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const state = {
    run: shot ? stagedRun(shot, seedFromQuery(params))
      : createRun(seedFromQuery(params)),
    paused: false, heldDirection: () => null,
  };
  attachInput(canvas, state);
  let lastTimestamp = performance.now();
  let accumulator = 0;
  function frame(now) {
    const elapsed = Math.min(0.1, (now - lastTimestamp) / 1000);
    lastTimestamp = now;
    if (!state.paused && !shot) {
      accumulator += elapsed;
      const stepSeconds = 1 / 120;
      while (accumulator >= stepSeconds) {
        const held = state.heldDirection();
        if (held && !state.run.level.player.moving
          && !state.run.level.player.queue.length) {
          queueStep(state.run, held);
        }
        updateWorld(state.run, stepSeconds);
        accumulator -= stepSeconds;
      }
    }
    drawBoard(ctx, state.run);
    drawPanelAndOverlays(ctx, state.run, state.paused);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__lanternReady = true;
}
bootGame();
