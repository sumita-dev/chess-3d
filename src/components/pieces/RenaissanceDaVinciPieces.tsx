import { useId } from 'react';
import type { Color, PieceSymbol } from '../../engine/chessGame';

interface StylePieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

export function RenaissanceDaVinciPiece({ type, color, className }: StylePieceProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const brassId = `rd-b-${uid}`;
  const domeId = `rd-d-${uid}`;
  const ironId = `rd-i-${uid}`;

  const isWhite = color === 'w';
  const body = isWhite ? ['#f5d79b', '#fff5dc', '#d9a44b', '#875b1c'] : ['#5e493a', '#8c6d53', '#3b2c22', '#1b130d'];
  const trim = isWhite ? ['#784c14', '#fde68a', '#c9892b', '#452a08'] : ['#a16207', '#fde68a', '#f59e0b', '#451a03'];
  const stroke = isWhite ? '#4a3110' : '#fcd34d';
  const spec = isWhite ? 'rgba(255,255,255,0.88)' : 'rgba(253,230,138,0.45)';

  return (
    <svg viewBox="0 0 100 104" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={brassId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={body[2]} />
          <stop offset="30%" stopColor={body[1]} />
          <stop offset="60%" stopColor={body[0]} />
          <stop offset="100%" stopColor={body[3]} />
        </linearGradient>
        <radialGradient id={domeId} cx="35%" cy="28%" r="68%">
          <stop offset="0%" stopColor={body[1]} />
          <stop offset="45%" stopColor={body[0]} />
          <stop offset="100%" stopColor={body[3]} />
        </radialGradient>
        <linearGradient id={ironId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={trim[2]} />
          <stop offset="30%" stopColor={trim[1]} />
          <stop offset="68%" stopColor={trim[0]} />
          <stop offset="100%" stopColor={trim[3]} />
        </linearGradient>
      </defs>

      <ellipse cx="52" cy="92" rx="34" ry="8" fill="rgba(0,0,0,0.52)" />
      {/* Gear-notched mechanical base */}
      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
        <path d="M18 81 V86 C18 92 32 96 50 96 C68 96 82 92 82 86 V81 Z" fill={`url(#${ironId})`} />
        <ellipse cx="50" cy="81" rx="32" ry="7.8" fill={`url(#${ironId})`} />
        <path d="M26 73 V79 C26 83 37 86 50 86 C63 86 74 83 74 79 V73 Z" fill={`url(#${brassId})`} />
        {/* Rivets on base */}
        <circle cx="34" cy="80" r="2" fill={trim[1]} stroke="none" />
        <circle cx="50" cy="83" r="2" fill={trim[1]} stroke="none" />
        <circle cx="66" cy="80" r="2" fill={trim[1]} stroke="none" />
      </g>

      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        {type === 'p' && (
          <>
            <path d="M33 73 L41 44 H59 L67 73 Z" fill={`url(#${brassId})`} />
            <ellipse cx="50" cy="44" rx="14" ry="4" fill={`url(#${ironId})`} />
            {/* Armillary sphere head */}
            <circle cx="50" cy="29" r="14" fill={`url(#${domeId})`} />
            <ellipse cx="50" cy="29" rx="15" ry="5.5" fill="none" stroke={`url(#${ironId})`} strokeWidth="2.8" transform="rotate(-28 50 29)" />
            <circle cx="50" cy="29" r="3.4" fill={trim[1]} stroke="none" />
          </>
        )}

        {type === 'r' && (
          <>
            {/* Da Vinci armored siege tower */}
            <path d="M28 73 L34 39 H66 L72 73 Z" fill={`url(#${brassId})`} />
            <path d="M24 23 H76 V38 H24 Z" fill={`url(#${ironId})`} />
            <path d="M22 14 H35 V23 H44 V14 H56 V23 H65 V14 H78 V25 H22 Z" fill={`url(#${brassId})`} />
            {/* Rotating gear core */}
            <circle cx="50" cy="56" r="8" fill={`url(#${ironId})`} />
            <circle cx="50" cy="56" r="3" fill={spec} stroke="none" />
            <circle cx="32" cy="31" r="2" fill={trim[1]} stroke="none" />
            <circle cx="68" cy="31" r="2" fill={trim[1]} stroke="none" />
          </>
        )}

        {type === 'n' && (
          <>
            {/* Mechanical bronze warhorse automaton */}
            <path d="M28 73 L38 46 L22 46 L30 28 L44 12 L52 17 L68 24 L76 42 L68 62 L73 73 Z" fill={`url(#${domeId})`} />
            <path d="M46 18 L66 28 L72 48 L60 58 L54 40 L44 26 Z" fill={`url(#${ironId})`} />
            {/* Hinge gears */}
            <circle cx="48" cy="54" r="5" fill={`url(#${ironId})`} />
            <circle cx="48" cy="54" r="2" fill={trim[1]} stroke="none" />
            <circle cx="42" cy="28" r="3" fill={trim[1]} stroke={stroke} strokeWidth="1.2" />
            <ellipse cx="50" cy="72" rx="22" ry="4.4" fill={`url(#${ironId})`} />
          </>
        )}

        {type === 'b' && (
          <>
            <path d="M32 73 L39 48 H61 L68 73 Z" fill={`url(#${brassId})`} />
            <ellipse cx="50" cy="49" rx="15" ry="4" fill={`url(#${ironId})`} />
            {/* Astrolabe compass mitre */}
            <path d="M50 12 L68 38 L50 51 L32 38 Z" fill={`url(#${domeId})`} />
            <circle cx="50" cy="35" r="9.5" fill="none" stroke={`url(#${ironId})`} strokeWidth="2.8" />
            <line x1="50" y1="22" x2="50" y2="48" stroke={trim[1]} strokeWidth="2.4" />
            <circle cx="50" cy="12" r="4.2" fill={`url(#${ironId})`} />
          </>
        )}

        {type === 'q' && (
          <>
            <path d="M27 73 L35 47 H65 L73 73 Z" fill={`url(#${brassId})`} />
            <ellipse cx="50" cy="48" rx="18" ry="4.5" fill={`url(#${ironId})`} />
            {/* Mechanical sun-ray crown */}
            <path d="M18 26 L34 46 L41 18 L50 42 L59 18 L66 46 L82 26 L72 49 H28 Z" fill={`url(#${domeId})`} />
            <ellipse cx="50" cy="33" rx="24" ry="6.5" fill="none" stroke={`url(#${ironId})`} strokeWidth="2.6" />
            <circle cx="50" cy="11" r="4.8" fill={`url(#${ironId})`} />
            <circle cx="50" cy="60" r="6" fill={`url(#${ironId})`} />
            <circle cx="50" cy="60" r="2.2" fill={spec} stroke="none" />
          </>
        )}

        {type === 'k' && (
          <>
            <path d="M27 73 L34 46 H66 L73 73 Z" fill={`url(#${brassId})`} />
            <ellipse cx="50" cy="47" rx="19" ry="4.6" fill={`url(#${ironId})`} />
            {/* Armillary celestial sphere crown */}
            <circle cx="50" cy="33" r="16" fill={`url(#${domeId})`} />
            <ellipse cx="50" cy="33" rx="22" ry="7" fill="none" stroke={`url(#${ironId})`} strokeWidth="3.2" transform="rotate(-22 50 33)" />
            <ellipse cx="50" cy="33" rx="22" ry="7" fill="none" stroke={`url(#${ironId})`} strokeWidth="2.8" transform="rotate(22 50 33)" />
            <path d="M46 4 H54 V11 H60 V17 H54 V23 H46 V17 H40 V11 H46 Z" fill={`url(#${ironId})`} />
          </>
        )}
      </g>
    </svg>
  );
}
