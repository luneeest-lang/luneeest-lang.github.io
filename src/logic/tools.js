// Everyday tools: ladder game, random picker, image size helpers.

function parseList(text) {
  return String(text)
    .split(/\r\n|\r|\n|,/)
    .map((item) => item.trim())
    .filter((item) => item !== '');
}

// rungs[row][gap] is true when a rung joins column gap and gap + 1.
// Rungs in one row never touch, and every gap gets at least one rung.
function generateLadder(columns, rows, random = Math.random) {
  const gaps = columns - 1;
  const rungs = [];
  for (let r = 0; r < rows; r += 1) {
    const row = [];
    for (let c = 0; c < gaps; c += 1) {
      row.push(!(c > 0 && row[c - 1]) && random() < 0.5);
    }
    rungs.push(row);
  }
  for (let c = 0; c < gaps; c += 1) {
    if (rungs.some((row) => row[c])) continue;
    const free = [];
    for (let r = 0; r < rows; r += 1) {
      if (!(c > 0 && rungs[r][c - 1])) free.push(r);
    }
    const r = free.length ? free[Math.floor(random() * free.length)] : Math.floor(random() * rows);
    if (c > 0) rungs[r][c - 1] = false;
    rungs[r][c] = true;
    if (c + 1 < gaps) rungs[r][c + 1] = false;
  }
  return rungs;
}

function traceLadder(rungs, start) {
  let col = start;
  for (const row of rungs) {
    if (row[col]) col += 1;
    else if (col > 0 && row[col - 1]) col -= 1;
  }
  return col;
}

const LADDER_ROWS = 10;

function ladderGame(names, results, random = Math.random) {
  if (names.length < 2 || names.length > 12) throw new RangeError('invalid_players');
  if (results.length !== names.length) throw new RangeError('count_mismatch');
  const rungs = generateLadder(names.length, LADDER_ROWS, random);
  // A short ladder tends to drop people near where they started, so the results
  // are also shuffled along the bottom. That makes every outcome equally likely.
  const slots = pickRandom(results, results.length, random);
  const pairs = names.map((name, i) => {
    const end = traceLadder(rungs, i);
    return { name, result: slots[end], end };
  });
  return { rungs, slots, pairs };
}

function pickRandom(items, count, random = Math.random) {
  if (items.length < 2) throw new RangeError('invalid_items');
  if (!Number.isInteger(count) || count < 1 || count > items.length) throw new RangeError('invalid_count');
  const pool = items.slice();
  for (let i = 0; i < count; i += 1) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

function fitSize(width, height, maxSide) {
  const longest = Math.max(width, height);
  if (!maxSide || longest <= maxSide) return { width, height };
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const api = { parseList, generateLadder, traceLadder, ladderGame, pickRandom, fitSize, formatBytes };
if (typeof module !== 'undefined') module.exports = api;
if (typeof window !== 'undefined') window.ToolLogic = Object.assign(window.ToolLogic || {}, api);
