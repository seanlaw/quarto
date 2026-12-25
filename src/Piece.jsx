// One wooden block, drawn from its four trait bits: a hexagonal or triangular
// prism seen from slightly above, with light coming from the left. The hole
// goes right through from front to back, so the board shows through it.
const INK = '#2b1308';
const LIGHT = { top: '#ffe3a8', left: '#f8d08c', front: '#e6b266', right: '#bf8440', inside: '#8f5a26', grain: '#b2742f' };
const DARK = { top: '#9a5a36', left: '#87492a', front: '#6b371c', right: '#48210f', inside: '#2f1408', grain: '#3a180a' };

// The top face as [x, y] around y = 0, its middle, and the visible sides from
// left to right as pairs of corners.
const HEXAGON = {
  points: [[31, -19], [69, -19], [88, 0], [69, 19], [31, 19], [12, 0]],
  middle: [50, 0],
  sides: [['left', 5, 4], ['right', 3, 2], ['front', 4, 3]],
};
const TRIANGLE = {
  points: [[9, -6], [65, 22], [87, -16]],
  middle: [53.7, 0],
  sides: [['right', 1, 2], ['front', 0, 1]],
};
const FOOT = 92;
const HOLE = { rx: 13, ry: 11.5 };

const path = (points) => `M${points.map((p) => p.join(' ')).join('L')}Z`;

export default function Piece({ piece }) {
  const wood = piece & 1 ? DARK : LIGHT;
  const height = piece & 2 ? 66 : 32;
  const { points, middle, sides } = piece & 4 ? TRIANGLE : HEXAGON;
  const holed = piece & 8;

  const top = FOOT - height;
  const ring = (size) =>
    path(points.map(([x, y]) => [middle[0] + (x - middle[0]) * size, top + middle[1] + (y - middle[1]) * size]));

  const { rx, ry } = HOLE;
  return (
    <svg className="piece" viewBox="0 0 100 120" aria-hidden="true">
      <path d={path(points.map(([x, y]) => [x + 7, y + FOOT + 2]))} fill={INK} opacity=".28" />
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        {sides.map(([name, from, to]) => {
          // Each side is drawn flat, from its top left corner, then slanted.
          const [ax, ay] = points[from];
          const [bx, by] = points[to];
          const w = bx - ax;
          const cut = holed && name === 'front';
          const start = `M${w / 2 - rx} ${height / 2}a${rx} ${ry} 0 0 0 ${2 * rx} 0`;
          const hole = cut ? `${start}a${rx} ${ry} 0 0 0 ${-2 * rx} 0Z` : '';
          const tunnelFloor = `${start}a${rx} ${ry * 0.5} 0 0 1 ${-2 * rx} 0Z`;
          // Keep the grain clear of the hole.
          const lines = (w > 60 ? [0.1, 0.2, 0.5, 0.8, 0.91] : w > 10 ? [0.14, 0.5, 0.86] : []).filter((t) => !cut || t !== 0.5);
          return (
            <g key={name}>
            <g transform={`matrix(1 ${(by - ay) / w} 0 1 ${ax} ${top + ay})`}>
              <path d={`M0 0H${w}V${height}H0Z${hole}`} fillRule="evenodd" fill={wood[name]} stroke="none" />
              {lines.map((t, i) => (
                <path
                  key={t}
                  d={`M${w * t} ${4 + (i % 2) * 3}q${(i % 3) - 1} ${height / 2} 0 ${height - 11}`}
                  fill="none" stroke={wood.grain} strokeWidth="1.4" strokeLinecap="round" opacity=".7"
                />
              ))}
              {cut && <path d={tunnelFloor} fill={wood.inside} strokeWidth="1.5" />}
              {cut && <path d={hole} fill="none" />}
            </g>
              <path d={path([[ax, top + ay], [bx, top + by], [bx, FOOT + by], [ax, FOOT + ay]])} fill="none" />
            </g>
          );
        })}
        <path d={ring(1)} fill={wood.top} />
        <g fill="none" stroke={wood.grain} strokeWidth="1.4" opacity=".7">
          <path d={ring(0.68)} />
          <path d={ring(0.36)} />
        </g>
      </g>
    </svg>
  );
}
