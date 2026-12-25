import { useEffect, useRef, useState } from 'react';
import Creature from './Creature.jsx';
import { DEFAULT_RULES, TRAITS, available, call, describe, explain, give, newGame, pass, place } from './game.js';
import { computerStep } from './ai.js';

const STORE = 'oddkin-v1';
const load = () => {
  try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; }
};
const coin = () => (Math.random() < 0.5 ? 0 : 1);
const SETUP = { solo: true, level: 'medium', ...DEFAULT_RULES };
const rulesOf = ({ squares, autoCall, mask }) => ({ squares, autoCall, mask });
const fresh = (setup) => ({ setup, game: newGame(coin(), rulesOf(setup)), past: [], score: [0, 0] });

export default function App() {
  const [app, setApp] = useState(() => load() ?? fresh(SETUP));
  const [note, setNote] = useState('');
  const setupBox = useRef(null);
  const rulesBox = useRef(null);
  const { setup, game, past, score } = app;
  const names = setup.solo ? ['You', 'Computer'] : ['Player 1', 'Player 2'];
  const over = game.phase === 'over';
  const computerTurn = setup.solo && game.turn === 1 && !over;
  const mine = !over && !computerTurn;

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

  useEffect(() => {
    if (!computerTurn) return;
    const timer = setTimeout(() => advance(computerStep(game, setup.level)), 800);
    return () => clearTimeout(timer);
  }, [game]);

  const tryCall = () => {
    const next = call(game);
    if (next === game) setNote('No four alike through the last creature placed. Play on.');
    else advance(next);
  };

  // Against the computer, step back to your own previous decision.
  const back = past.findLastIndex((g) => !setup.solo || g.turn === 0);
  const undo = () => {
    setNote('');
    setApp((a) => ({
      ...a,
      game: a.past[back],
      past: a.past.slice(0, back),
      score: a.game.winner === null ? a.score : a.score.map((n, i) => n - (i === a.game.winner ? 1 : 0)),
    }));
  };

  const restart = (nextSetup) => {
    setNote('');
    const sameSides = nextSetup.solo === setup.solo;
    setApp({ ...fresh(nextSetup), score: sameSides ? score : [0, 0] });
  };

  const [headline, detail] = message(game, names, setup, computerTurn);
  const winning = new Set(game.wins.flat());
  const pool = available(game);

  return (
    <main>
      <header>
        <h1>Oddkin</h1>
        <nav>
          <button id="rules" onClick={() => rulesBox.current.showModal()}>Rules</button>
          <button id="undo" onClick={undo} disabled={back < 0}>Undo</button>
          <button id="new" onClick={() => setupBox.current.showModal()}>New game</button>
        </nav>
      </header>

      <section className="status">
        <div className="hand" aria-label={game.hand === null ? 'No creature in hand' : `In hand: ${describe(game.hand)}`} role="img">
          {game.hand !== null && <Creature key={game.hand} piece={game.hand} />}
        </div>
        <div className="say" aria-live="polite">
          <h2>{headline}</h2>
          <p>{note || detail}</p>
        </div>
        <div className="act">
          {over && <button id="again" className="main" onClick={() => restart(setup)}>Play again</button>}
          {!over && !game.rules.autoCall && (
            <button id="call" className="main" disabled={!mine || game.last === null} onClick={tryCall}>Call “Kin!”</button>
          )}
          {mine && game.phase === 'last' && <button id="pass" onClick={() => advance(pass(game))}>No four here</button>}
        </div>
      </section>

      <div className="table">
        <section className={`board${over && winning.size ? ' won' : ''}`} aria-label="Board">
          {game.board.map((p, i) => (
            <button
              key={i}
              data-cell={i}
              className={`${winning.has(i) ? 'win' : ''} ${i === game.last ? 'last' : ''}`}
              disabled={!mine || game.phase !== 'place' || p !== null}
              aria-label={`Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}: ${p === null ? 'empty' : describe(p)}`}
              onClick={() => advance(place(game, i))}
            >
              {p !== null && <Creature piece={p} />}
              {p === null && game.hand !== null && mine && <span className="ghost"><Creature piece={game.hand} /></span>}
            </button>
          ))}
        </section>

        <aside>
          <section className="shelf" aria-label="Creatures left">
            {Array.from({ length: 16 }, (_, p) => (
              <button
                key={p}
                data-piece={p}
                disabled={!mine || game.phase !== 'give' || !pool.includes(p)}
                aria-label={pool.includes(p) ? `Hand over: ${describe(p)}` : 'Already used'}
                onClick={() => advance(give(game, p))}
              >
                {pool.includes(p) && <Creature piece={p} />}
              </button>
            ))}
          </section>
          <dl className="score">
            {names.map((n, i) => (
              <div key={n} className={!over && game.turn === i ? 'on' : ''}><dt>{n}</dt><dd>{score[i]}</dd></div>
            ))}
          </dl>
        </aside>
      </div>

      <dialog ref={rulesBox} aria-labelledby="rules-title">
        <h2 id="rules-title">How to play</h2>
        <p>Make four in a row that have something in common. Rows run across, down or corner to corner.</p>
        <ul>
          {TRAITS.map((t) => <li key={t.name}><b>{t.name}</b> {t.off} or {t.on}</li>)}
        </ul>
        <p>You never choose your own creature. Your opponent hands you one, you place it on any empty spot, then you pick the next one for them.</p>
        <p>Spot four alike? Call “Kin!” to win, before you hand over the next creature. If you miss it, your opponent can call it instead, until they place their creature. After that the row no longer counts.</p>
        <p>For a harder game, turn on 2×2 squares under New game.</p>
        <p>If the board fills up and nobody calls, it’s a draw. Each game starts with a random player.</p>
        <form method="dialog"><button className="main">Got it</button></form>
      </dialog>

      <Setup box={setupBox} setup={setup} onStart={restart} />
    </main>
  );
}

function message(game, names, setup, computerTurn) {
  const me = names[game.turn];
  const other = names[1 - game.turn];
  if (game.phase === 'over') {
    if (game.winner === null) return ['It’s a draw', 'The board is full and nobody has called four alike.'];
    const why = [...new Set(game.wins.flatMap((g) => explain(game.board, g, game.rules.mask)))];
    return [`${names[game.winner]} ${names[game.winner] === 'You' ? 'win' : 'wins'}!`, `All four ${why.join(' and ')}.`];
  }
  if (computerTurn) {
    return game.phase === 'place'
      ? ['Computer is placing', `You handed over the ${describe(game.hand)} one.`]
      : ['Computer is choosing', 'It’s picking a creature for you.'];
  }
  const you = setup.solo ? '' : `${me}: `;
  if (game.phase === 'place') return [`${you}${setup.solo ? 'Place' : 'place'} this creature`, 'Pick any empty spot on the board.'];
  if (game.phase === 'last') return [`${you}${setup.solo ? 'Last' : 'last'} chance to call`, 'The board is full. Is there a four through the last creature?'];
  return [`${you}${setup.solo ? 'Choose' : 'choose'} for ${setup.solo ? 'the computer' : other}`, `Hand over a creature that won’t help ${setup.solo ? 'it' : 'them'} win.`];
}

function Setup({ box, setup, onStart }) {
  const [draft, setDraft] = useState(setup);
  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const choice = (key, legend, options) => (
    <fieldset>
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
    <dialog ref={box} aria-labelledby="setup-title" onClose={() => setDraft(setup)}>
      <h2 id="setup-title">New game</h2>
      {choice('solo', 'Players', [[true, 'Against the computer'], [false, 'Two on this screen']])}
      {draft.solo && choice('level', 'Computer', [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']])}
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
