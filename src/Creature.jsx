// One creature, drawn from its four trait bits. Light comes from the left.
const YELLOW = { base: '#f6b91c', shade: '#d98a08', light: '#ffdf7a' };
const BLUE = { base: '#2f62d9', shade: '#1c3f9e', light: '#86abff' };
const INK = '#2a0d1a';

export default function Creature({ piece }) {
  const c = piece & 1 ? BLUE : YELLOW;
  const tall = piece & 2;
  const oneEye = piece & 4;
  const horned = piece & 8;
  const top = tall ? 26 : 64;
  const w = tall ? 27 : 33;
  const l = 50 - w;
  const r = 50 + w;
  const eye = top + (tall ? 25 : 21);
  const body = `M${l} 108V${top + w}C${l} ${top - 2} ${r} ${top - 2} ${r} ${top + w}V108Q50 114 ${l} 108Z`;

  return (
    <svg className="creature" viewBox="0 0 100 120" aria-hidden="true">
      <ellipse cx="54" cy="111" rx={w + 8} ry="6" fill="#2a0d1a" opacity=".32" />
      {horned && (
        <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round" fill="#fff3dc">
          <path d={`M${l + 5} ${top + 17}Q${l - 9} ${top + 4} ${l - 2} ${top - 16}Q${l + 6} ${top - 1} ${l + 20} ${top + 5}Z`} />
          <path d={`M${r - 5} ${top + 17}Q${r + 9} ${top + 4} ${r + 2} ${top - 16}Q${r - 6} ${top - 1} ${r - 20} ${top + 5}Z`} />
        </g>
      )}
      <path d={body} fill={c.base} />
      <path d={`M${r - 15} ${top + 13}Q${r - 5} 70 ${r - 17} 111Q${r - 6} 110 ${r} 108V${top + w}Q${r} ${top + 18} ${r - 15} ${top + 13}Z`} fill={c.shade} />
      <path d={`M${l + 7} ${top + w + 6}Q${l + 7} ${top + 16} ${l + 17} ${top + 11}`} fill="none" stroke={c.light} strokeWidth="5" strokeLinecap="round" />
      <path d={body} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {(oneEye ? [[50, 14]] : [[37, 9], [63, 9]]).map(([x, size]) => (
        <g key={x}>
          <circle cx={x} cy={eye} r={size} fill="#fff" stroke={INK} strokeWidth="2.5" />
          <circle cx={x + 1} cy={eye + 1} r={size * 0.5} fill={INK} />
          <circle cx={x - 1.5} cy={eye - 2} r={size * 0.18} fill="#fff" />
        </g>
      ))}
      <path d={`M41 ${eye + 18}Q50 ${eye + 26} 59 ${eye + 18}`} fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
