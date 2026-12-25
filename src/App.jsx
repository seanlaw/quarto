import { useEffect, useRef, useState } from 'react';
import Piece from './Piece.jsx';
import { DEFAULT_RULES, TRAITS, available, call, caller, describe, explain, give, newGame, pass, pick, place } from './game.js';

const STORE = 'wooden-four-v1';
const load = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));
    // An earlier version waited for players to end their turn.
    if (saved?.game.phase === 'done') Object.assign(saved.game, { phase: 'pick', turn: 1 - saved.game.turn });
    return saved;
  } catch { return null; }
};
const coin = () => (Math.random() < 0.5 ? 0 : 1);
const fresh = (rules, score = [0, 0]) => ({ game: newGame(coin(), rules), past: [], score });
const NAMES = ['Player 1', 'Player 2'];

export default function App() {
  const [app, setApp] = useState(() => load() ?? fresh(DEFAULT_RULES));
  const [note, setNote] = useState('');
  const setupBox = useRef(null);
  const rulesBox = useRef(null);
  const { game, past, score } = app;
  const over = game.phase === 'over';

  const advance = (next) => {
    if (next === game) return;
    setNote('');
    setApp((a) => ({
      ...a,
      game: next,
      past: [...a.past, a.game],
      score: next.winner === null ? a.score : a.score.map((n, i) => n + (i === next.winner ? 1 : 0)),
    }));
  };

  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(app)); } catch { /* play on without saving */ }
  }, [app]);

  const tryCall = () => {
    const next = call(game);
    if (next === game) setNote('No four alike through the last piece placed. Play on.');
    else advance(next);
  };

  // Step back to the previous choice of piece or spot.
  const back = past.findLastIndex((g) => ['pick', 'give', 'place'].includes(g.phase));
  const undo = () => {
    setNote('');
    setApp((a) => ({
      ...a,
      game: a.past[back],
      past: a.past.slice(0, back),
      score: a.game.winner === null ? a.score : a.score.map((n, i) => n - (i === a.game.winner ? 1 : 0)),
    }));
  };

  const restart = (rules) => {
    setNote('');
    setApp(fresh(rules, score));
  };

  const [headline, detail] = message(game);
  const winning = new Set(game.wins.flat());
  const pool = available(game);
  const choosing = game.phase === 'give' || game.phase === 'pick' || (game.phase === 'place' && game.rules.own);

  return (
    <main>
      <header>
        <h1 className="unseen">Wooden four-in-a-row game</h1>
        <nav>
          <button id="rules" onClick={() => { rulesBox.current.showModal(); rulesBox.current.scrollTop = 0; }}>Rules</button>
          <button id="undo" onClick={undo} disabled={back < 0}>Undo</button>
          <button id="new" onClick={() => setupBox.current.showModal()}>New game</button>
        </nav>
      </header>

      <section className="status">
        <div className="hand" aria-label={game.hand === null ? 'No piece in hand' : `In hand: ${describe(game.hand)}`} role="img">
          {game.hand !== null && <Piece key={game.hand} piece={game.hand} />}
        </div>
        <div className="say" aria-live="polite">
          <h2>{headline}</h2>
          <p>{note || detail}</p>
        </div>
        <div className="act">
          {over && <button id="again" className="main" onClick={() => restart(game.rules)}>Play again</button>}
          {!over && !game.rules.autoCall && (
            <button id="call" className="main" disabled={game.last === null} onClick={tryCall}>
              Call four!{game.last !== null && <small>for {NAMES[caller(game)]}</small>}
            </button>
          )}
          {game.phase === 'last' && <button id="pass" onClick={() => advance(pass(game))}>No four here</button>}
        </div>
      </section>

      <div className="table">
        <section className={`board${over && winning.size ? ' won' : ''}`} aria-label="Board">
          {game.board.map((p, i) => (
            <button
              key={i}
              data-cell={i}
              className={`${winning.has(i) ? 'win' : ''} ${i === game.last ? 'last' : ''}`}
              disabled={game.phase !== 'place' || p !== null}
              aria-label={`Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}: ${p === null ? 'empty' : describe(p)}`}
              onClick={() => advance(place(game, i))}
            >
              {p !== null && <Piece piece={p} />}
              {p === null && game.hand !== null && <span className="ghost"><Piece piece={game.hand} /></span>}
            </button>
          ))}
        </section>

        <aside>
          <section className="shelf" aria-label="Pieces left">
            {Array.from({ length: 16 }, (_, p) => (
              <button
                key={p}
                data-piece={p}
                disabled={!choosing || !pool.includes(p)}
                aria-label={pool.includes(p) ? `${game.rules.own ? 'Take' : 'Hand over'}: ${describe(p)}` : 'Already used'}
                onClick={() => advance(game.rules.own ? pick(game, p) : give(game, p))}
              >
                {pool.includes(p) && <Piece piece={p} />}
              </button>
            ))}
          </section>
          <dl className="score">
            {NAMES.map((n, i) => (
              <div key={n} className={!over && game.turn === i ? 'on' : ''}><dt>{n}</dt><dd>{score[i]}</dd></div>
            ))}
          </dl>
        </aside>
      </div>

      <dialog ref={rulesBox} aria-labelledby="rules-title">
        <h2 id="rules-title">How to play</h2>
        <p>A game for two players. Make four in a row that have something in common. Rows run across, down or corner to corner.</p>
        <ul>
          {TRAITS.map((t, i) => (
            <li key={t.name}><Piece piece={0} /><Piece piece={1 << i} /><span><b>{t.name}</b> {t.off} or {t.on}</span></li>
          ))}
        </ul>
        {game.rules.own
          ? <p>On your turn, take any piece and place it on any empty spot.</p>
          : <p>You never choose your own piece. Your opponent hands you one, you place it on any empty spot, then you pick the next one for them.</p>}
        {game.rules.autoCall
          ? <p>The first four alike wins, and the game spots it for you.</p>
          : <p>Spot four alike? Press “Call four!” before {game.rules.own ? 'your opponent takes a piece' : 'you hand over the next piece'}. If you miss it, your opponent can call it and win, until they place that piece. After that the row no longer counts.</p>}
        <p>Under New game you can change who chooses the pieces, count 2×2 squares, or have wins spotted for you.</p>
        <p>If the board fills up and nobody calls, it’s a draw. Each game starts with a random player.</p>
        <form method="dialog"><button className="main">Got it</button></form>
      </dialog>

      <Setup box={setupBox} rules={game.rules} onStart={restart} />
    </main>
  );
}

function message(game) {
  const me = NAMES[game.turn];
  const { own, mask } = game.rules;
  switch (game.phase) {
    case 'over': {
      if (game.winner === null) return ['It’s a draw', 'The board is full and nobody has called four alike.'];
      const why = [...new Set(game.wins.flatMap((g) => explain(game.board, g, mask)))];
      return [`${NAMES[game.winner]} wins!`, `All four ${why.join(' and ')}.`];
    }
    case 'pick': return [`${me}: choose your piece`, game.last === null || game.rules.autoCall
      ? 'Take any piece you like, then place it.'
      : `${NAMES[caller(game)]} can still call four until you take one.`];
    case 'give': return [`${me}: choose for ${NAMES[1 - game.turn]}`, 'Hand over a piece that won’t help them win.'];
    case 'place': return [`${me}: place this piece`, own ? 'Pick an empty spot, or swap it for another piece.' : 'Pick any empty spot on the board.'];
    default: return [`${me}: last chance to call`, 'The board is full. Is there a four through the last piece?'];
  }
}

function Setup({ box, rules, onStart }) {
  const [draft, setDraft] = useState(rules);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const choice = (key, legend, options, look) => (
    <fieldset className={look}>
      <legend>{legend}</legend>
      {options.map(([value, label]) => (
        <label key={label}>
          <input type="radio" id={`${key}-${value}`} name={key} checked={draft[key] === value} onChange={() => set({ [key]: value })} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
  return (
    <dialog ref={box} aria-labelledby="setup-title" onClose={() => setDraft(rules)}>
      <h2 id="setup-title">New game</h2>
      {choice('own', 'Pieces', [[true, 'Choose your own piece'], [false, 'Choose your opponent’s piece']], 'radios')}
      {choice('squares', 'Four alike in', [[false, 'Rows'], [true, 'Rows and 2×2 squares']])}
      {choice('autoCall', 'Winning', [[false, 'You must call it'], [true, 'Spotted for you']])}
      <fieldset>
        <legend>Traits that count</legend>
        {TRAITS.map((t, i) => (
          <label key={t.name}>
            <input
              type="checkbox" id={`trait-${i}`} checked={!!(draft.mask & (1 << i))}
              disabled={draft.mask === 1 << i}
              onChange={() => set({ mask: draft.mask ^ (1 << i) })}
            />
            <span>{t.name}</span>
          </label>
        ))}
      </fieldset>
      <div className="buttons">
        <button id="start" className="main" onClick={() => { onStart(draft); box.current.close(); }}>Start</button>
        <button onClick={() => box.current.close()}>Cancel</button>
      </div>
    </dialog>
  );
}
