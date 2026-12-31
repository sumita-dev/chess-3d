import { useId } from 'react';
import type { Color, PieceSymbol } from '../../engine/chessGame';

interface StylePieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

export function RenaissanceVaticanPiece({ type, color, className }: StylePieceProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const stoneId = `rvt-s-${uid}`;
  const domeId = `rvt-d-${uid}`;
  const bronzeId = `rvt-b-${uid}`;

  const isWhite = color === 'w';
  const body = isWhite ? ['#ebe0c9', '#fffaf0', '#d4c3a3', '#8c7a5c'] : ['#7a334e', '#a85171', '#4d1e30', '#240b15'];
  const bronze = ['#a17a36', '#fef3c7', '#d9b36c', '#5c4215'];
  const stroke = isWhite ? '#544530' : '#f3d9a4';
  const spec = isWhite ? 'rgba(255,255,255,0.88)' : 'rgba(245,208,254,0.42)';

  return (
    <svg viewBox="0 0 100 104" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={stoneId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={body[2]} />
          <stop offset="30%" stopColor={body[1]} />
          <stop offset="60%" stopColor={body[0]} />
          <stop offset="100%" stopColor={body[3]} />
        </linearGradient>
        <radialGradient id={domeId} cx="34%" cy="26%" r="68%">
          <stop offset="0%" stopColor={body[1]} />
          <stop offset="46%" stopColor={body[0]} />
          <stop offset="100%" stopColor={body[3]} />
        </radialGradient>
        <linearGradient id={bronzeId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={bronze[2]} />
          <stop offset="32%" stopColor={bronze[1]} />
          <stop offset="66%" stopColor={bronze[0]} />
          <stop offset="100%" stopColor={bronze[3]} />
        </linearGradient>
      </defs>

      <ellipse cx="52" cy="92" rx="34" ry="8" fill="rgba(0,0,0,0.50)" />
      {/* Roman stepped colonnade pedestal */}
      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
        <path d="M17 83 V87 C17 92 32 96 50 96 C68 96 83 92 83 87 V83 Z" fill={`url(#${bronzeId})`} />
        <ellipse cx="50" cy="83" rx="33" ry="7.4" fill={`url(#${bronzeId})`} />
        <path d="M23 76 V81 C23 85 35 88 50 88 C65 88 77 85 77 81 V76 Z" fill={`url(#${stoneId})`} />
        <ellipse cx="50" cy="76" rx="27" ry="6" fill={`url(#${domeId})`} />
      </g>

      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        {type === 'p' && (
          <>
            <path d="M32 76 L40 46 H60 L68 76 Z" fill={`url(#${stoneId})`} />
            <ellipse cx="50" cy="46" rx="14.5" ry="4" fill={`url(#${bronzeId})`} />
            <path d="M37 42 C37 26 42 18 50 18 C58 18 63 26 63 42 Z" fill={`url(#${domeId})`} />
            <circle cx="50" cy="14" r="4.2" fill={`url(#${bronzeId})`} />
            <path d="M44 26 C42 32 42 37 43 41" fill="none" stroke={spec} strokeWidth="2.4" />
          </>
        )}

        {type === 'r' && (
          <>
            {/* Castel Sant'Angelo cylindrical drum rook */}
            <path d="M28 76 V34 C28 29 38 26 50 26 C62 26 72 29 72 34 V76 Z" fill={`url(#${stoneId})`} />
            <ellipse cx="50" cy="34" rx="22" ry="5.5" fill={`url(#${bronzeId})`} />
            <path d="M24 20 H34 V29 H42 V20 H58 V29 H66 V20 H76 V32 H24 Z" fill={`url(#${bronzeId})`} />
            {/* Colonnade arches */}
            <path d="M36 68 V55 C36 52 42 52 42 55 V68 Z M47 68 V55 C47 52 53 52 53 55 V68 Z M58 68 V55 C58 52 64 52 64 55 V68 Z" fill={`url(#${bronzeId})`} />
          </>
        )}

        {type === 'n' && (
          <>
            <path d="M29 76 C31 63 38 54 41 44 C32 47 26 52 22 48 C18 42 26 31 35 24 C41 18 44 12 49 10 L55 18 C69 20 77 32 76 48 C75 61 69 69 72 76 Z" fill={`url(#${domeId})`} />
            <path d="M51 16 C61 24 68 37 66 58 L58 66 C60 48 57 33 48 23 Z" fill={`url(#${bronzeId})`} />
            <circle cx="44" cy="29" r="2.6" fill={bronze[1]} stroke="none" />
            <ellipse cx="50" cy="75" rx="23" ry="4.6" fill={`url(#${bronzeId})`} />
          </>
        )}

        {type === 'b' && (
          <>
            <path d="M31 76 L39 50 H61 L69 76 Z" fill={`url(#${stoneId})`} />
            <ellipse cx="50" cy="50" rx="15" ry="4" fill={`url(#${bronzeId})`} />
            <path d="M50 15 C36 26 32 40 38 50 H62 C68 40 64 26 50 15 Z" fill={`url(#${domeId})`} />
            <path d="M50 23 V44 M42 33 H58" stroke={`url(#${bronzeId})`} strokeWidth="3.8" />
            <circle cx="50" cy="11" r="4.5" fill={`url(#${bronzeId})`} />
          </>
        )}

        {type === 'q' && (
          <>
            <path d="M27 76 L35 48 H65 L73 76 Z" fill={`url(#${stoneId})`} />
            <ellipse cx="50" cy="48" rx="18" ry="4.6" fill={`url(#${bronzeId})`} />
            <path d="M19 28 L34 48 L42 20 L50 42 L58 20 L66 48 L81 28 L71 50 H29 Z" fill={`url(#${domeId})`} />
            <circle cx="19" cy="25" r="4" fill={`url(#${bronzeId})`} />
            <circle cx="42" cy="17" r="4.5" fill={`url(#${bronzeId})`} />
            <circle cx="50" cy="11" r="5" fill={`url(#${bronzeId})`} />
            <circle cx="58" cy="17" r="4.5" fill={`url(#${bronzeId})`} />
            <circle cx="81" cy="25" r="4" fill={`url(#${bronzeId})`} />
            <circle cx="50" cy="61" r="5.2" fill={`url(#${bronzeId})`} />
          </>
        )}

        {type === 'k' && (
          <>
            {/* St. Peter's Basilica colonnade drum + ribbed cupola */}
            <path d="M26 76 L32 49 H68 L74 76 Z" fill={`url(#${stoneId})`} />
            <path d="M38 52 V73 M46 52 V74 M54 52 V74 M62 52 V73" fill="none" stroke={spec} strokeWidth="2" opacity="0.65" />
            <ellipse cx="50" cy="49" rx="20" ry="4.6" fill={`url(#${bronzeId})`} />
            <path d="M26 48 C26 27 36 18 50 18 C64 18 74 27 74 48 Z" fill={`url(#${domeId})`} />
            <path d="M50 18 V48 M37 22 C33 31 33 40 35 48 M63 22 C67 31 67 40 65 48" fill="none" stroke={`url(#${bronzeId})`} strokeWidth="2.8" />
            {/* Lantern + papal cross */}
            <rect x="45" y="12" width="10" height="7" fill={`url(#${bronzeId})`} />
            <path d="M50 2 V13 M44 6 H56" stroke={`url(#${bronzeId})`} strokeWidth="3.6" />
          </>
        )}
      </g>
    </svg>
  );
}
