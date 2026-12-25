import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RULES, available, call, callable, endTurn, explain, give, newGame, pass, pick, place } from '../src/game.js';

// Most tests use the rule where your opponent chooses your piece.
const rules = (r) => ({ ...DEFAULT_RULES, own: false, ...r });
const at = (cells, extra = {}, r = {}) => {
  const board = Array(16).fill(null);
  for (const [c, p] of Object.entries(cells)) board[c] = p;
  return { ...newGame(0, rules(r)), board, ...extra };
};
// Three pieces sharing only "dark"; piece 1 finishes the row.
const threeDark = { 0: 3, 1: 5, 2: 9 };

test('the giver does not place: turns pass on the hand-over', () => {
  let s = give(newGame(0, rules()), 7);
  assert.deepEqual([s.turn, s.phase, s.hand], [1, 'place', 7]);
  s = place(s, 4);
  assert.deepEqual([s.turn, s.phase, s.board[4]], [1, 'give', 7]);
  assert.equal(available(s).length, 15);
  assert.equal(give(s, 7), s, 'a used piece cannot be given');
  assert.equal(place(give(s, 8), 4).phase, 'place', 'a taken spot is refused');
});

test('all ten lines win, squares only with the variant', () => {
  const lines = [[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[0,4,8,12],[1,5,9,13],[2,6,10,14],[3,7,11,15],[0,5,10,15],[3,6,9,12]];
  const build = (g, r) => place(at({ [g[0]]: 3, [g[1]]: 5, [g[2]]: 9 }, { hand: 1, phase: 'place' }, r), g[3]);
  for (const g of lines) assert.equal(callable(build(g)).length, 1, g.join());
  let squares = 0;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const i = r * 4 + c, g = [i, i + 1, i + 4, i + 5];
    assert.equal(callable(build(g)).length, 0);
    squares += callable(build(g, { squares: true })).length;
  }
  assert.equal(squares, 9);
});

test('lacking a trait counts as sharing it, and mixed rows do not win', () => {
  const light = place(at({ 0: 2, 1: 4, 2: 8 }, { hand: 14, phase: 'place' }), 3);
  assert.deepEqual(explain(light.board, callable(light)[0], 15), ['are light']);
  assert.equal(callable(place(at({ 0: 0, 1: 15, 2: 3 }, { hand: 12, phase: 'place' }), 3)).length, 0);
});

test('a line must be called, then can be stolen, then lapses', () => {
  const made = place(at(threeDark, { hand: 1, phase: 'place', turn: 1 }), 3);
  assert.equal(made.winner, null);
  assert.equal(call(made).winner, 1);
  const missed = give(made, 0);
  assert.equal(call(missed).winner, 0, 'the other player may call it');
  const lapsed = place(missed, 15);
  assert.equal(call(lapsed), lapsed, 'too late after the next piece');
});

test('automatic calling ends the game at once', () => {
  const s = place(at(threeDark, { hand: 1, phase: 'place', turn: 1 }, { autoCall: true }), 3);
  assert.deepEqual([s.phase, s.winner], ['over', 1]);
});

test('traits that are switched off do not count', () => {
  assert.equal(callable(place(at(threeDark, { hand: 1, phase: 'place' }, { mask: 14 }), 3)).length, 0);
});

test('a full board with nobody calling is a draw', () => {
  const s = { ...newGame(0, rules()), phase: 'last', turn: 1 };
  assert.equal(pass(s).turn, 0);
  const end = pass(pass(s));
  assert.deepEqual([end.phase, end.winner], ['over', null]);
});

test('random games stay legal and finish under every rule set', () => {
  const any = (list) => list[Math.floor(Math.random() * list.length)];
  for (const own of [false, true]) for (const squares of [false, true]) for (const autoCall of [false, true])
    for (let n = 0; n < 50; n++) {
      let s = newGame(n % 2, rules({ squares, autoCall, own }));
      let steps = 0;
      while (s.phase !== 'over') {
        const spots = s.board.flatMap((p, i) => (p === null ? [i] : []));
        const next = {
          pick: () => pick(s, any(available(s))),
          give: () => give(s, any(available(s))),
          place: () => place(s, any(spots)),
          done: () => (Math.random() < 0.5 ? call(s) : s) === s ? endTurn(s) : call(s),
          last: () => pass(s),
        }[s.phase]();
        assert.notEqual(next, s);
        s = next;
        assert.ok(++steps < 70);
      }
      const used = s.board.filter((p) => p !== null);
      assert.equal(new Set(used).size, used.length);
      if (autoCall && s.winner === null) assert.equal(used.length, 16);
    }
});

test('choosing your own piece: pick, swap, place, then end the turn', () => {
  let s = pick(newGame(0, rules({ own: true })), 7);
  assert.deepEqual([s.turn, s.phase, s.hand], [0, 'place', 7]);
  s = pick(s, 8);
  assert.deepEqual([s.hand, available(s).includes(7)], [8, true]);
  s = place(s, 4);
  assert.deepEqual([s.turn, s.phase], [0, 'done']);
  s = endTurn(s);
  assert.deepEqual([s.turn, s.phase], [1, 'pick']);
  assert.equal(pick(newGame(0, rules()), 3).hand, null, 'not allowed under the usual rule');
});

test('choosing your own piece: a missed line can still be stolen', () => {
  const own = { own: true };
  const made = place(at(threeDark, { hand: 1, phase: 'place', turn: 1 }, own), 3);
  assert.equal(call(made).winner, 1);
  const missed = pick(endTurn(made), 0);
  assert.equal(call(missed).winner, 0);
  assert.equal(callable(place(missed, 15)).length, 0);
  const auto = place(at({}, { hand: 1, phase: 'place', turn: 1 }, { ...own, autoCall: true }), 3);
  assert.deepEqual([auto.turn, auto.phase], [0, 'pick'], 'no end-turn step when wins are spotted');
});
