import { available, callable, call, give, pass, place, winsAt } from './game.js';

const shuffle = (list) => {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const empties = (board) => board.flatMap((p, i) => (p === null ? [i] : []));

const winsWith = (board, cell, piece, rules) => {
  board[cell] = piece;
  const won = winsAt(board, cell, rules).length > 0;
  board[cell] = null;
  return won;
};
const winningCell = (board, piece, rules) =>
  empties(board).find((c) => winsWith(board, c, piece, rules));

const WIN = 100;
class OutOfTime extends Error {}

// Negamax with alpha-beta pruning: the value for the player who must place `hand`.
function value(board, hand, pool, rules, depth, alpha, beta, deadline) {
  if (performance.now() > deadline) throw new OutOfTime();
  if (winningCell(board, hand, rules) !== undefined) return WIN + depth;
  if (depth <= 1 || !pool.length) return 0;
  let best = -Infinity;
  for (const cell of empties(board)) {
    board[cell] = hand;
    try {
      best = Math.max(best, giftValue(board, pool, rules, depth, Math.max(alpha, best), beta, deadline).value);
    } finally {
      board[cell] = null;
    }
    if (best >= beta) break;
  }
  return best;
}

// The best piece in `pool` to hand over, and its value for the giver.
function giftValue(board, pool, rules, depth, alpha, beta, deadline) {
  let best = { value: -Infinity, piece: pool[0] };
  for (const piece of pool) {
    const rest = pool.filter((p) => p !== piece);
    const v = -value(board, piece, rest, rules, depth - 1, -beta, -Math.max(alpha, best.value), deadline);
    if (v > best.value) best = { value: v, piece };
    if (v >= beta) break;
  }
  return best;
}

// Look one placement deeper each round until time runs out or the game is solved.
function deepen(board, budget, search) {
  const deadline = performance.now() + budget;
  let best = null;
  try {
    for (let depth = 2; depth <= empties(board).length + 1; depth++) {
      best = search(depth, best ? deadline : Infinity);
      if (Math.abs(best.value) >= WIN) break;
    }
  } catch (e) {
    if (!(e instanceof OutOfTime)) throw e;
  }
  return best;
}

export function chooseCell(s, level, budget = 600) {
  const board = s.board.slice();
  const free = shuffle(empties(board));
  const win = winningCell(board, s.hand, s.rules);
  if (win !== undefined && (level !== 'easy' || Math.random() < 0.6)) return win;
  const pool = shuffle(available(s));
  if (level === 'easy' || !pool.length || free.length > 13) return free[0];
  if (level === 'medium') {
    // Prefer a spot that leaves something safe to hand over.
    return free.find((c) => {
      board[c] = s.hand;
      const safe = pool.some((p) => winningCell(board, p, s.rules) === undefined);
      board[c] = null;
      return safe;
    }) ?? free[0];
  }
  return deepen(board, budget, (depth, deadline) => {
    let best = { value: -Infinity, cell: free[0] };
    for (const cell of free) {
      board[cell] = s.hand;
      const v = giftValue(board, pool, s.rules, depth, best.value, Infinity, deadline).value;
      board[cell] = null;
      if (v > best.value) best = { value: v, cell };
    }
    return best;
  }).cell;
}

export function chooseGift(s, level, budget = 600) {
  const board = s.board.slice();
  const pool = shuffle(available(s));
  if (level === 'easy' || pool.length > 13) return pool[0];
  if (level === 'medium') return pool.find((p) => winningCell(board, p, s.rules) === undefined) ?? pool[0];
  return deepen(board, budget, (depth, deadline) =>
    giftValue(board, pool, s.rules, depth, -Infinity, Infinity, deadline)).piece;
}

// One step for the computer: call, place, hand over or let the last chance go.
export function computerStep(s, level) {
  if (callable(s).length) {
    const ownLine = s.phase === 'give' || (s.phase === 'last' && !s.passes);
    if (ownLine || level !== 'easy' || Math.random() < 0.5) return call(s);
  }
  if (s.phase === 'place') return place(s, chooseCell(s, level));
  if (s.phase === 'give') return give(s, chooseGift(s, level));
  return pass(s);
}
