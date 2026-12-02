const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseList, generateLadder, traceLadder, ladderGame, pickRandom, fitSize, formatBytes } = require('../../src/logic/tools');

// Small seeded generator so results repeat in tests.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('목록은 줄바꿈이나 쉼표로 나누고 빈 칸을 버린다', () => {
  assert.deepEqual(parseList('철수\n 영희 ,민수\n\n,'), ['철수', '영희', '민수']);
  assert.deepEqual(parseList(''), []);
});

test('사다리는 같은 줄에서 가로대가 붙어 있지 않고 모든 칸 사이에 가로대가 있다', () => {
  for (let seed = 1; seed <= 50; seed += 1) {
    const rungs = generateLadder(6, 10, seeded(seed));
    assert.equal(rungs.length, 10);
    for (const row of rungs) {
      assert.equal(row.length, 5);
      for (let c = 1; c < row.length; c += 1) assert.ok(!(row[c] && row[c - 1]), `seed ${seed}`);
    }
    for (let c = 0; c < 5; c += 1) assert.ok(rungs.some((row) => row[c]), `seed ${seed} gap ${c}`);
  }
});

test('사다리를 따라가면 시작 칸마다 도착 칸이 하나씩 겹치지 않게 정해진다', () => {
  for (let seed = 1; seed <= 50; seed += 1) {
    const rungs = generateLadder(5, 10, seeded(seed));
    const ends = [0, 1, 2, 3, 4].map((start) => traceLadder(rungs, start));
    assert.deepEqual([...ends].sort(), [0, 1, 2, 3, 4]);
  }
});

test('가로대를 따라 옆 칸으로 옮겨 간다', () => {
  const rungs = [[true, false], [false, true]];
  assert.equal(traceLadder(rungs, 0), 2);
  assert.equal(traceLadder(rungs, 1), 0);
  assert.equal(traceLadder(rungs, 2), 1);
});

test('사다리 게임은 참가자와 결과를 짝지어 준다', () => {
  const game = ladderGame(['A', 'B', 'C'], ['1', '2', '3'], seeded(7));
  assert.equal(game.pairs.length, 3);
  assert.deepEqual(game.pairs.map((pair) => pair.name), ['A', 'B', 'C']);
  assert.deepEqual(game.pairs.map((pair) => pair.result).sort(), ['1', '2', '3']);
  assert.deepEqual([...game.slots].sort(), ['1', '2', '3']);
  game.pairs.forEach((pair, i) => assert.equal(pair.result, game.slots[traceLadder(game.rungs, i)]));
});

test('사다리 게임은 누구나 각 결과를 같은 확률로 받는다', () => {
  for (const players of [4, 12]) {
    const names = Array.from({ length: players }, (_, i) => `P${i}`);
    const results = Array.from({ length: players }, (_, i) => `R${i}`);
    const games = 60000;
    const counts = names.map(() => results.map(() => 0));
    const random = seeded(players);
    for (let g = 0; g < games; g += 1) {
      ladderGame(names, results, random).pairs.forEach((pair, i) => { counts[i][results.indexOf(pair.result)] += 1; });
    }
    const fair = games / players;
    for (const row of counts) {
      for (const count of row) assert.ok(Math.abs(count - fair) / fair < 0.06, `${players}명: ${count} vs ${fair}`);
    }
  }
});

test('사다리 게임은 2~12명이고 결과 수가 참가자 수와 같아야 한다', () => {
  assert.throws(() => ladderGame(['A'], ['1']), { message: 'invalid_players' });
  assert.throws(() => ladderGame(Array(13).fill('A'), Array(13).fill('1')), { message: 'invalid_players' });
  assert.throws(() => ladderGame(['A', 'B'], ['1']), { message: 'count_mismatch' });
});

test('랜덤 뽑기는 겹치지 않게 원하는 개수를 뽑는다', () => {
  const items = ['a', 'b', 'c', 'd', 'e'];
  for (let seed = 1; seed <= 30; seed += 1) {
    const picks = pickRandom(items, 3, seeded(seed));
    assert.equal(picks.length, 3);
    assert.equal(new Set(picks).size, 3);
    for (const pick of picks) assert.ok(items.includes(pick));
  }
  assert.deepEqual(items, ['a', 'b', 'c', 'd', 'e']);
});

test('뽑는 개수는 1개 이상, 항목 수 이하', () => {
  assert.throws(() => pickRandom(['a', 'b'], 0), { message: 'invalid_count' });
  assert.throws(() => pickRandom(['a', 'b'], 3), { message: 'invalid_count' });
  assert.throws(() => pickRandom(['a'], 1), { message: 'invalid_items' });
});

test('이미지 크기는 긴 변을 기준으로 비율을 지켜 줄인다', () => {
  assert.deepEqual(fitSize(4000, 3000, 1920), { width: 1920, height: 1440 });
  assert.deepEqual(fitSize(3000, 4000, 1280), { width: 960, height: 1280 });
  assert.deepEqual(fitSize(800, 600, 1920), { width: 800, height: 600 });
  assert.deepEqual(fitSize(800, 600, 0), { width: 800, height: 600 });
});

test('파일 크기를 B, KB, MB로 읽기 쉽게 쓴다', () => {
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(2.5 * 1024 * 1024), '2.50 MB');
});
