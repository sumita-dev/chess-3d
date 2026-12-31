import { useId } from 'react';
import type { Color, PieceSymbol } from '../../engine/chessGame';

interface StylePieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

export function RenaissanceVersaillesPiece({ type, color, className }: StylePieceProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const porcId = `rvs-p-${uid}`;
  const domeId = `rvs-d-${uid}`;
  const goldId = `rvs-g-${uid}`;

  const isWhite = color === 'w';
  const body = isWhite ? ['#f0f5fc', '#ffffff', '#cddaf0', '#8fa5c7'] : ['#1e40af', '#3b82f6', '#172554', '#0b1330'];
  const gold = ['#b88f22', '#fef9c3', '#f5d376', '#71530b'];
  const stroke = isWhite ? '#1e3a6d' : '#fef08a';
  const spec = isWhite ? 'rgba(255,255,255,0.95)' : 'rgba(191,219,254,0.52)';

  return (
    <svg viewBox="0 0 100 104" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={porcId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={body[2]} />
          <stop offset="28%" stopColor={body[1]} />
          <stop offset="60%" stopColor={body[0]} />
          <stop offset="100%" stopColor={body[3]} />
        </linearGradient>
        <radialGradient id={domeId} cx="34%" cy="26%" r="68%">
          <stop offset="0%" stopColor={body[1]} />
          <stop offset="45%" stopColor={body[0]} />
          <stop offset="100%" stopColor={body[3]} />
        </radialGradient>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={gold[2]} />
          <stop offset="32%" stopColor={gold[1]} />
          <stop offset="65%" stopColor={gold[0]} />
          <stop offset="100%" stopColor={gold[3]} />
        </linearGradient>
      </defs>

      <ellipse cx="52" cy="92" rx="34" ry="8" fill="rgba(0,0,0,0.46)" />
      {/* Gilded Sèvres porcelain pedestal */}
      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
        <path d="M19 81 V86 C19 92 33 96 50 96 C67 96 81 92 81 86 V81 Z" fill={`url(#${goldId})`} />
        <ellipse cx="50" cy="81" rx="31" ry="7.6" fill={`url(#${goldId})`} />
        <path d="M26 73 V78 C26 83 37 86 50 86 C63 86 74 83 74 78 V73 Z" fill={`url(#${porcId})`} />
        <ellipse cx="50" cy="73" rx="24" ry="5.8" fill={`url(#${domeId})`} />
      </g>

      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        {type === 'p' && (
          <>
            <path d="M33 73 C37 61 41 53 41 44 H59 C59 53 63 61 67 73 Z" fill={`url(#${porcId})`} />
            <ellipse cx="50" cy="44" rx="14" ry="4" fill={`url(#${goldId})`} />
            <circle cx="50" cy="29" r="13.5" fill={`url(#${domeId})`} />
            <path d="M50 20 L53 28 L50 34 L47 28 Z" fill={`url(#${goldId})`} strokeWidth="1" />
            <ellipse cx="43" cy="23" rx="4" ry="2.5" fill={spec} stroke="none" transform="rotate(-24 43 23)" />
          </>
        )}

        {type === 'r' && (
          <>
            {/* Loire Château conical turret rook */}
            <path d="M30 73 L34 38 H66 L70 73 Z" fill={`url(#${porcId})`} />
            <path d="M26 30 H74 V40 H26 Z" fill={`url(#${goldId})`} />
            <path d="M25 30 L50 8 L75 30 Z" fill={`url(#${domeId})`} />
            <circle cx="50" cy="7" r="3.8" fill={`url(#${goldId})`} />
            <path d="M44 65 V51 C44 47 56 47 56 51 V65 Z" fill={`url(#${goldId})`} />
            <line x1="39" y1="45" x2="38" y2="69" stroke={spec} strokeWidth="2.6" />
          </>
        )}

        {type === 'n' && (
          <>
            {/* Royal cavalier horse with gilded plume */}
            <path d="M30 73 C31 61 38 52 41 42 C32 45 26 50 22 46 C18 40 26 30 34 23 C40 17 44 12 49 10 L55 18 C69 20 77 32 76 48 C75 60 69 67 72 73 Z" fill={`url(#${domeId})`} />
            <path d="M48 10 C56 4 68 8 72 19 C64 16 58 18 54 22 Z" fill={`url(#${goldId})`} />
            <path d="M53 20 C62 28 67 42 65 58" fill="none" stroke={`url(#${goldId})`} strokeWidth="4" />
            <circle cx="43" cy="28" r="2.6" fill={gold[1]} stroke="none" />
            <ellipse cx="50" cy="72" rx="22" ry="4.4" fill={`url(#${goldId})`} />
          </>
        )}

        {type === 'b' && (
          <>
            <path d="M32 73 C36 60 39 54 40 48 H60 C61 54 64 60 68 73 Z" fill={`url(#${porcId})`} />
            <ellipse cx="50" cy="49" rx="15" ry="4" fill={`url(#${goldId})`} />
            <path d="M50 15 C36 25 32 39 38 50 H62 C68 39 64 25 50 15 Z" fill={`url(#${domeId})`} />
            {/* Fleur-de-lis crest */}
            <path d="M50 24 C53 29 53 34 50 40 C47 34 47 29 50 24 Z" fill={`url(#${goldId})`} strokeWidth="1" />
            <path d="M42 36 C42 32 47 32 48 36 M58 36 C58 32 53 32 52 36" fill="none" stroke={`url(#${goldId})`} strokeWidth="2.8" />
            <circle cx="50" cy="11" r="4.6" fill={`url(#${goldId})`} />
          </>
        )}

        {type === 'q' && (
          <>
            <path d="M27 73 C32 59 36 52 35 47 H65 C64 52 68 59 73 73 Z" fill={`url(#${porcId})`} />
            <ellipse cx="50" cy="48" rx="18" ry="4.5" fill={`url(#${goldId})`} />
            <path d="M18 27 L34 47 L42 19 L50 41 L58 19 L66 47 L82 27 L72 49 H28 Z" fill={`url(#${domeId})`} />
            <circle cx="18" cy="24" r="4" fill={`url(#${goldId})`} />
            <circle cx="42" cy="16" r="4.2" fill={`url(#${goldId})`} />
            <circle cx="50" cy="10" r="4.8" fill={`url(#${goldId})`} />
            <circle cx="58" cy="16" r="4.2" fill={`url(#${goldId})`} />
            <circle cx="82" cy="24" r="4" fill={`url(#${goldId})`} />
            {/* Gold Fleur-de-lis emblem */}
            <path d="M50 53 L53 60 L50 68 L47 60 Z" fill={`url(#${goldId})`} strokeWidth="1" />
          </>
        )}

        {type === 'k' && (
          <>
            <path d="M27 73 C32 59 35 51 34 46 H66 C65 51 68 59 73 73 Z" fill={`url(#${porcId})`} />
            <ellipse cx="50" cy="47" rx="19" ry="4.6" fill={`url(#${goldId})`} />
            {/* Sun-King Louis XIV arched crown */}
            <path d="M50 22 C33 22 22 31 23 42 C24 48 35 51 50 51 C65 51 76 48 77 42 C78 31 67 22 50 22 Z" fill={`url(#${domeId})`} />
            <path d="M50 22 V50 M37 26 C33 34 34 43 38 50 M63 26 C67 34 66 43 62 50" fill="none" stroke={`url(#${goldId})`} strokeWidth="2.8" />
            {/* Fleur-de-lis finial */}
            <path d="M50 4 C54 11 54 17 50 23 C46 17 46 11 50 4 Z" fill={`url(#${goldId})`} />
            <path d="M40 16 C40 11 46 11 47 18 M60 16 C60 11 54 11 53 18" fill="none" stroke={`url(#${goldId})`} strokeWidth="3.2" />
          </>
        )}
      </g>
    </svg>
  );
}
