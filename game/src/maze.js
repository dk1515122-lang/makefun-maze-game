// Maze generation (recursive backtracker + loops), pathfinding, placement.
import { makeRandom } from './random.js';
export const DIRECTIONS = [
  { name: 'north', dx: 0, dy: -1, wall: 'n', opposite: 's' },
  { name: 'east', dx: 1, dy: 0, wall: 'e', opposite: 'w' },
  { name: 'south', dx: 0, dy: 1, wall: 's', opposite: 'n' },
  { name: 'west', dx: -1, dy: 0, wall: 'w', opposite: 'e' },
];
export function cellKey(x, y) { return `${x},${y}`; }
export function insideMaze(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}
export function cellAt(maze, x, y) { return maze.cells[y * maze.cols + x]; }
function carvePassage(maze, x, y, direction) {
  const nx = x + direction.dx, ny = y + direction.dy;
  cellAt(maze, x, y).walls[direction.wall] = false;
  cellAt(maze, nx, ny).walls[direction.opposite] = false;
}
export function generateMaze(cols, rows, seed, loopCount) {
  const random = makeRandom(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, visited: false });
  }
  const maze = { cols, rows, seed, cells };
  const stack = [{ x: 0, y: rows - 1 }];
  cellAt(maze, 0, rows - 1).visited = true;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = DIRECTIONS.filter((d) => {
      const nx = current.x + d.dx, ny = current.y + d.dy;
      return insideMaze(maze, nx, ny) && !cellAt(maze, nx, ny).visited;
    });
    if (!options.length) { stack.pop(); continue; }
    const direction = random.pick(options);
    carvePassage(maze, current.x, current.y, direction);
    const next = { x: current.x + direction.dx, y: current.y + direction.dy };
    cellAt(maze, next.x, next.y).visited = true;
    stack.push(next);
  }
  // Knock extra walls so a wrong turn can loop back instead of dead-ending.
  let carved = 0, guard = 0;
  while (carved < loopCount && guard++ < loopCount * 60) {
    const x = random.nextInt(cols), y = random.nextInt(rows);
    const direction = random.pick(DIRECTIONS);
    const nx = x + direction.dx, ny = y + direction.dy;
    if (!insideMaze(maze, nx, ny) || !cellAt(maze, x, y).walls[direction.wall]) continue;
    carvePassage(maze, x, y, direction);
    carved++;
  }
  for (const cell of cells) delete cell.visited;
  return maze;
}
export function openNeighbours(maze, x, y) {
  const cell = cellAt(maze, x, y), result = [];
  for (const d of DIRECTIONS) {
    if (cell.walls[d.wall]) continue;
    const nx = x + d.dx, ny = y + d.dy;
    if (insideMaze(maze, nx, ny)) result.push({ x: nx, y: ny, direction: d });
  }
  return result;
}
export function canStep(maze, x, y, direction) {
  return insideMaze(maze, x + direction.dx, y + direction.dy)
    && !cellAt(maze, x, y).walls[direction.wall];
}
// Breadth-first distances from one cell; -1 where unreachable.
export function distanceField(maze, fromX, fromY) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [{ x: fromX, y: fromY }];
  dist[fromY * maze.cols + fromX] = 0;
  for (let head = 0; head < queue.length; head++) {
    const { x, y } = queue[head];
    for (const next of openNeighbours(maze, x, y)) {
      const index = next.y * maze.cols + next.x;
      if (dist[index] !== -1) continue;
      dist[index] = dist[y * maze.cols + x] + 1;
      queue.push(next);
    }
  }
  return dist;
}
// Shortest walkable path as a list of cells, start excluded, goal included.
export function findPath(maze, fromX, fromY, toX, toY) {
  if (fromX === toX && fromY === toY) return [];
  const parent = new Map([[cellKey(fromX, fromY), null]]);
  const queue = [{ x: fromX, y: fromY }];
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    for (const next of openNeighbours(maze, current.x, current.y)) {
      const key = cellKey(next.x, next.y);
      if (parent.has(key)) continue;
      parent.set(key, current);
      if (next.x === toX && next.y === toY) {
        const path = [];
        let node = next;
        while (node && !(node.x === fromX && node.y === fromY)) {
          path.unshift({ x: node.x, y: node.y });
          node = parent.get(cellKey(node.x, node.y));
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}
export function deadEndCells(maze) {
  return maze.cells.filter((c) => openNeighbours(maze, c.x, c.y).length === 1);
}
// Spread shards into far dead ends first: detours worth taking, never on the
// start or exit, each one reachable by construction of the spanning tree.
export function placeShards(maze, start, exit, count, seed) {
  const random = makeRandom(seed ^ 0x5eed);
  const dist = distanceField(maze, start.x, start.y);
  const score = (c) => dist[c.y * maze.cols + c.x]
    + Math.abs(c.x - exit.x) + Math.abs(c.y - exit.y);
  const pool = maze.cells
    .filter((c) => !(c.x === start.x && c.y === start.y)
      && !(c.x === exit.x && c.y === exit.y) && dist[c.y * maze.cols + c.x] >= 6)
    .sort((a, b) => score(b) - score(a));
  const chosen = [];
  for (const cell of pool) {
    if (chosen.length >= count) break;
    if (chosen.some((c) => Math.abs(c.x - cell.x) + Math.abs(c.y - cell.y) < 4)) continue;
    chosen.push({ x: cell.x, y: cell.y, taken: false, phase: random.range(0, 6.28) });
  }
  for (const cell of pool) {
    if (chosen.length >= count) break;
    if (!chosen.some((c) => c.x === cell.x && c.y === cell.y)) {
      chosen.push({ x: cell.x, y: cell.y, taken: false, phase: random.range(0, 6.28) });
    }
  }
  return chosen;
}
export function mazeFingerprint(maze) {
  return maze.cells.map((c) => ['n', 'e', 's', 'w']
    .map((w) => (c.walls[w] ? '1' : '0')).join('')).join('|');
}
