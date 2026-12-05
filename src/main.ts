import './style.css';
import { generateLevel, startGoal } from './core/generate';
import { createGame, move, step } from './core/rules';
import { findPath } from './core/path';
import { computeScore } from './core/score';
import { saveToStorage, loadFromStorage } from './core/save';
import type { GameState } from './core/types';
import { drawGame } from './ui/renderer';
import { attachInput } from './ui/input';

const SEED = 42;
const WIDTH = 21;
const HEIGHT = 15;

function newGame(): GameState {
  const grid = generateLevel({ width: WIDTH, height: HEIGHT, seed: SEED });
  const { start, goal } = startGoal(grid);
  return createGame(grid, start, goal);
}

const SAVE_KEY = 'frostmaze-save';
let state = loadFromStorage(localStorage, SAVE_KEY) ?? newGame();

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = `
  <main class="wrap">
    <header>
      <h1>FrostMaze</h1>
      <p class="tagline">Warm tiles open paths. Frost blocks them.</p>
    </header>
    <div class="hud" role="status" aria-live="polite" aria-atomic="true">
      <span id="hud-heat"></span>
      <span id="hud-tick"></span>
      <span id="hud-status"></span>
      <span id="hud-score"></span>
    </div>
    <canvas id="board" tabindex="0" role="img" aria-label="FrostMaze board. Use arrow keys or WASD to move."></canvas>
    <div class="controls">
      <button id="btn-restart" type="button">Restart</button>
      <button id="btn-path" type="button">Toggle path</button>
      <button id="btn-wait" type="button">Wait</button>
      <button id="btn-save" type="button">Save</button>
      <button id="btn-load" type="button">Load</button>
    </div>
    <p class="hint">Arrow keys / WASD to move · swipe on touch · Space to wait</p>
    <p class="sr-only" id="sr-status" aria-live="polite"></p>
  </main>
`;

const canvas = document.querySelector<HTMLCanvasElement>('#board')!;
const hudHeat = document.querySelector<HTMLSpanElement>('#hud-heat')!;
const hudTick = document.querySelector<HTMLSpanElement>('#hud-tick')!;
const hudStatus = document.querySelector<HTMLSpanElement>('#hud-status')!;
const hudScore = document.querySelector<HTMLSpanElement>('#hud-score')!;
const srStatus = document.querySelector<HTMLParagraphElement>('#sr-status')!;

let showPath = false;

function render(): void {
  const path = showPath ? findPath(state.grid, state.player, state.goal).path : undefined;
  drawGame(canvas, state, { showPath, path });
  hudHeat.textContent = `Heat: ${Math.round(state.player.heat)}`;
  hudTick.textContent = `Tick: ${state.tick}`;
  hudStatus.textContent = state.status.toUpperCase();
  hudScore.textContent = `Score: ${computeScore(state).total}`;
  srStatus.textContent = `Heat ${Math.round(state.player.heat)}, tick ${state.tick}, ${state.status}`;
}

function restart(): void {
  state = newGame();
  saveToStorage(state, localStorage, SAVE_KEY);
  render();
}

function persist(): void {
  saveToStorage(state, localStorage, SAVE_KEY);
}

document.querySelector<HTMLButtonElement>('#btn-restart')!.addEventListener('click', restart);
document.querySelector<HTMLButtonElement>('#btn-path')!.addEventListener('click', () => {
  showPath = !showPath;
  render();
});
document.querySelector<HTMLButtonElement>('#btn-wait')!.addEventListener('click', () => {
  step(state);
  persist();
  render();
});
document.querySelector<HTMLButtonElement>('#btn-save')!.addEventListener('click', () => {
  persist();
  render();
});
document.querySelector<HTMLButtonElement>('#btn-load')!.addEventListener('click', () => {
  const loaded = loadFromStorage(localStorage, SAVE_KEY);
  if (loaded) { state = loaded; render(); }
});

attachInput(canvas, {
  onMove: (dir) => { move(state, dir); persist(); render(); },
  onWait: () => { step(state); persist(); render(); },
});

render();
