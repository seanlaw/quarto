// The rules, with no interface code. A piece is a number from 0 to 15 whose
// four bits are its traits. Players are 0 and 1.

export const TRAITS = [
  { name: 'Wood', off: 'light', on: 'dark', offAll: 'are light', onAll: 'are dark' },
  { name: 'Height', off: 'short', on: 'tall', offAll: 'are short', onAll: 'are tall' },
  { name: 'Shape', off: 'hexagon', on: 'triangle', offAll: 'are hexagons', onAll: 'are triangles' },
  { name: 'Hole', off: 'no hole', on: 'a hole', offAll: 'have no hole', onAll: 'have a hole' },
];

export const describe = (p) => {
  const word = (i) => (p & (1 << i) ? TRAITS[i].on : TRAITS[i].off);
  return `${word(1)} ${word(0)} ${word(2)} with ${word(3)}`;
};

const four = [0, 1, 2, 3];
const LINES = [
  ...four.map((r) => four.map((c) => r * 4 + c)),
  ...four.map((c) => four.map((r) => r * 4 + c)),
  [0, 5, 10, 15],
  [3, 6, 9, 12],
];
const SQUARES = [0, 1, 2, 4, 5, 6, 8, 9, 10].map((i) => [i, i + 1, i + 4, i + 5]);

const throughCell = (groups) =>
  Array.from({ length: 16 }, (_, cell) => groups.filter((g) => g.includes(cell)));
const BY_CELL = { line: throughCell(LINES), square: throughCell([...LINES, ...SQUARES]) };
export const groupsThrough = (cell, squares) => BY_CELL[squares ? 'square' : 'line'][cell];

// own: players choose the piece they place, instead of their opponent.
export const DEFAULT_RULES = { squares: false, autoCall: false, mask: 15, own: true };

// Bit masks of the traits all four pieces have, and all four lack.
export function shared(board, group, mask = 15) {
  let on = mask;
  let off = mask;
  for (const cell of group) {
    const p = board[cell];
    if (p === null) return { on: 0, off: 0 };
    on &= p;
    off &= ~p;
  }
  return { on, off };
}

// Winning groups that include one cell.
export const winsAt = (board, cell, rules) =>
  cell === null
    ? []
    : groupsThrough(cell, rules.squares).filter((g) => {
        const s = shared(board, g, rules.mask);
        return s.on || s.off;
      });

export function explain(board, group, mask) {
  const { on, off } = shared(board, group, mask);
  return TRAITS.flatMap((t, i) => (on & (1 << i) ? [t.onAll] : off & (1 << i) ? [t.offAll] : []));
}

// phase: give (turn picks a piece for the other player), place (turn places
// hand), last (board full, final chance to call), over. With the own rule, pick
// (turn chooses a piece) replaces give.
export const newGame = (first, rules = DEFAULT_RULES) => ({
  rules, board: Array(16).fill(null), hand: null, turn: first, phase: rules.own ? 'pick' : 'give',
  last: null, passes: 0, winner: null, wins: [],
});

export const available = (s) =>
  Array.from({ length: 16 }, (_, p) => p).filter((p) => p !== s.hand && !s.board.includes(p));

export function give(s, piece) {
  if (s.phase !== 'give' || !available(s).includes(piece)) return s;
  return { ...s, hand: piece, turn: 1 - s.turn, phase: 'place' };
}

// Choose your own piece, or swap it for another before placing it.
export function pick(s, piece) {
  const open = s.phase === 'pick' || (s.phase === 'place' && s.rules.own);
  return open && available(s).includes(piece) ? { ...s, hand: piece, phase: 'place' } : s;
}

export function place(s, cell) {
  if (s.phase !== 'place' || s.board[cell] !== null) return s;
  const board = s.board.slice();
  board[cell] = s.hand;
  const full = !board.includes(null);
  const next = { ...s, board, hand: null, last: cell, phase: full ? 'last' : 'give' };
  // Under the own rule the turn passes straight away.
  if (s.rules.own && !full) Object.assign(next, { phase: 'pick', turn: 1 - s.turn });
  if (!s.rules.autoCall) return next;
  const called = call(next);
  if (called !== next) return called;
  return full ? { ...next, phase: 'over' } : next;
}

// Only the newest piece can make a line, and the line can be called until the
// next piece goes down. So whoever placed it has first chance, then the other.
export const callable = (s) => (s.phase === 'over' ? [] : winsAt(s.board, s.last, s.rules));

// Who a call counts for. Under the own rule that is still the player who just
// placed, until the other player takes a piece.
export const caller = (s) => (s.phase === 'pick' ? 1 - s.turn : s.turn);

export function call(s) {
  const wins = callable(s);
  return wins.length ? { ...s, phase: 'over', winner: caller(s), wins } : s;
}

// With the board full, each player in turn may call or let it go.
export function pass(s) {
  if (s.phase !== 'last') return s;
  return s.passes ? { ...s, phase: 'over' } : { ...s, passes: 1, turn: 1 - s.turn };
}
