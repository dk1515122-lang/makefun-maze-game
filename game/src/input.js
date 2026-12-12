// Keyboard and mouse input: held keys keep walking, clicks pathfind.
import { queueStep, queuePathTo, dropChalkMark, fireRevealPulse, restartLevel,
  advanceAfterClear, createRun } from './world.js';
import { cellFromPixel } from './render.js';
import { unlockAudio, toggleMute, isMuted } from './audio.js';
import { setMessage } from './world.js';

const KEY_DIRECTIONS = {
  ArrowUp: 'north', KeyW: 'north', ArrowRight: 'east', KeyD: 'east',
  ArrowDown: 'south', KeyS: 'south', ArrowLeft: 'west', KeyA: 'west',
};
export function attachInput(canvas, state) {
  const held = new Set();
  state.heldDirection = () => {
    for (const code of held) if (KEY_DIRECTIONS[code]) return KEY_DIRECTIONS[code];
    return null;
  };
  window.addEventListener('keydown', (event) => {
    unlockAudio();
    if (KEY_DIRECTIONS[event.code]) {
      event.preventDefault();
      held.add(event.code);
      if (!state.paused) queueStep(state.run, KEY_DIRECTIONS[event.code]);
      return;
    }
    if (event.repeat) return;
    if (event.code === 'Space') { event.preventDefault(); if (!state.paused) fireRevealPulse(state.run); }
    else if (event.code === 'KeyC') { if (!state.paused) dropChalkMark(state.run); }
    else if (event.code === 'KeyR') { if (!state.paused) restartLevel(state.run); }
    else if (event.code === 'KeyP') state.paused = !state.paused;
    else if (event.code === 'KeyM') {
      toggleMute();
      setMessage(state.run, isMuted() ? 'Sound off.' : 'Sound on.');
    } else if (event.code === 'Enter') {
      if (state.run.phase === 'levelClear') advanceAfterClear(state.run);
      else if (state.run.phase === 'victory') {
        state.run = createRun((Math.random() * 1e9) >>> 0);
      }
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    if (state.paused) return;
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    const cell = cellFromPixel(state.run.level, px, py);
    if (cell && !queuePathTo(state.run, cell.x, cell.y)) {
      setMessage(state.run, 'That corner is still fog — walk there to chart it first.');
    }
  });
}
