import { useId } from 'react';
import type { Color, PieceSymbol } from '../../engine/chessGame';

interface StylePieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

export function RenaissanceMediciPiece({ type, color, className }: StylePieceProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const bodyId = `rm-b-${uid}`;
  const domeId = `rm-d-${uid}`;
  const goldId = `rm-g-${uid}`;

  const isWhite = color === 'w';
  const body = isWhite ? ['#f1ece0', '#ffffff', '#dfd6c4', '#9f947f'] : ['#1f5946', '#3d8f72', '#174033', '#0b221a'];
  const gold = ['#9a721a', '#fef08a', '#d4af37', '#63460b'];
  const stroke = isWhite ? '#4e4637' : '#f3d883';
  const spec = isWhite ? 'rgba(255,255,255,0.9)' : 'rgba(167,243,208,0.45)';
  const medOrb = isWhite ? '#9f1239' : '#d4af37';

  return (
    <svg viewBox="0 0 100 104" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bodyId} x1="0%" y1="0%" x2="100%" y2="0%">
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
          <stop offset="30%" stopColor={gold[1]} />
          <stop offset="65%" stopColor={gold[0]} />
          <stop offset="100%" stopColor={gold[3]} />
        </linearGradient>
      </defs>

      <ellipse cx="52" cy="92" rx="34" ry="8" fill="rgba(0,0,0,0.46)" />
      {/* Ionic pedestal with fluted base */}
      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
        <path d="M18 81 V86 C18 92 32 96 50 96 C68 96 82 92 82 86 V81 Z" fill={`url(#${goldId})`} />
        <ellipse cx="50" cy="81" rx="32" ry="7.8" fill={`url(#${goldId})`} />
        <path d="M25 73 V79 C25 83 36 86 50 86 C64 86 75 83 75 79 V73 Z" fill={`url(#${bodyId})`} />
        <ellipse cx="50" cy="73" rx="25" ry="6" fill={`url(#${domeId})`} />
      </g>

      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        {type === 'p' && (
          <>
            <path d="M33 73 C37 61 40 52 41 44 H59 C60 52 63 61 67 73 Z" fill={`url(#${bodyId})`} />
            <path d="M45 48 V70 M50 48 V71 M55 48 V70" fill="none" stroke={spec} strokeWidth="1.8" opacity="0.7" />
            <ellipse cx="50" cy="44" rx="14" ry="4" fill={`url(#${goldId})`} />
            <circle cx="50" cy="29" r="14" fill={`url(#${domeId})`} />
            <circle cx="50" cy="29" r="3.4" fill={medOrb} stroke={gold[1]} strokeWidth="1.2" />
            <ellipse cx="43" cy="23" rx="4" ry="2.4" fill={spec} stroke="none" transform="rotate(-24 43 23)" />
          </>
        )}

        {type === 'r' && (
          <>
            {/* Palazzo Vecchio tapered tower */}
            <path d="M30 73 L34 38 H66 L70 73 Z" fill={`url(#${bodyId})`} />
            <path d="M40 42 V70 M50 42 V71 M60 42 V70" fill="none" stroke={spec} strokeWidth="1.8" opacity="0.6" />
            {/* Cantilevered Florentine gallery */}
            <path d="M23 25 L29 38 H71 L77 25 Z" fill={`url(#${goldId})`} />
            <path d="M21 15 H31 V24 H39 V15 H46 V24 H54 V15 H61 V24 H69 V15 H79 V27 C79 30 66 32 50 32 C34 32 21 30 21 27 Z" fill={`url(#${bodyId})`} />
            {/* Medici central arch window */}
            <path d="M44 65 V53 C44 49 56 49 56 53 V65 Z" fill={medOrb} stroke={`url(#${goldId})`} strokeWidth="2" />
          </>
        )}

        {type === 'n' && (
          <>
            <path d="M30 73 C31 61 38 52 41 42 C32 45 26 50 22 46 C18 40 26 30 34 23 C40 17 44 10 49 8 L54 17 C68 19 77 32 76 48 C75 60 69 67 72 73 Z" fill={`url(#${domeId})`} />
            {/* Sculpted Romanesque mane */}
            <path d="M51 15 C61 23 68 36 66 57 L58 65 C60 47 57 32 48 22 Z" fill={`url(#${goldId})`} />
            <circle cx="44" cy="27" r="2.8" fill={medOrb} stroke={gold[1]} strokeWidth="1" />
            <circle cx="52" cy="56" r="2.6" fill={medOrb} stroke="none" />
            <ellipse cx="50" cy="72" rx="22" ry="4.5" fill={`url(#${goldId})`} />
            <path d="M36 28 C32 34 30 39 29 44" fill="none" stroke={spec} strokeWidth="2.8" />
          </>
        )}

        {type === 'b' && (
          <>
            <path d="M32 73 C35 61 38 55 39 50 H61 C62 55 65 61 68 73 Z" fill={`url(#${bodyId})`} />
            <path d="M45 54 V70 M55 54 V70" fill="none" stroke={spec} strokeWidth="1.8" opacity="0.65" />
            <ellipse cx="50" cy="50" rx="15" ry="4" fill={`url(#${goldId})`} />
            {/* Medici dome mitre */}
            <path d="M50 15 C36 25 32 40 37 50 C43 54 57 54 63 50 C68 40 64 25 50 15 Z" fill={`url(#${domeId})`} />
            <path d="M42 31 L58 43" stroke={`url(#${goldId})`} strokeWidth="4.2" />
            <circle cx="50" cy="11" r="5" fill={`url(#${goldId})`} />
            <circle cx="50" cy="36" r="2.6" fill={medOrb} stroke="none" />
          </>
        )}

        {type === 'q' && (
          <>
            <path d="M28 73 C32 60 36 52 35 47 H65 C64 52 68 60 72 73 Z" fill={`url(#${bodyId})`} />
            <path d="M40 50 V70 M50 50 V71 M60 50 V70" fill="none" stroke={spec} strokeWidth="1.8" opacity="0.6" />
            <ellipse cx="50" cy="48" rx="18" ry="4.6" fill={`url(#${goldId})`} />
            {/* Florentine ducal crown */}
            <path d="M19 25 L34 46 L42 19 L50 42 L58 19 L66 46 L81 25 L71 49 C64 53 36 53 29 49 Z" fill={`url(#${domeId})`} />
            <circle cx="19" cy="23" r="4.5" fill={medOrb} stroke={`url(#${goldId})`} strokeWidth="1.6" />
            <circle cx="42" cy="16" r="4.5" fill={medOrb} stroke={`url(#${goldId})`} strokeWidth="1.6" />
            <circle cx="50" cy="10" r="5" fill={`url(#${goldId})`} />
            <circle cx="58" cy="16" r="4.5" fill={medOrb} stroke={`url(#${goldId})`} strokeWidth="1.6" />
            <circle cx="81" cy="23" r="4.5" fill={medOrb} stroke={`url(#${goldId})`} strokeWidth="1.6" />
            {/* Medici 6-ball palle crest */}
            <circle cx="50" cy="57" r="2.6" fill={medOrb} stroke="none" />
            <circle cx="44" cy="61" r="2.2" fill={medOrb} stroke="none" />
            <circle cx="56" cy="61" r="2.2" fill={medOrb} stroke="none" />
            <circle cx="50" cy="65" r="2.2" fill={medOrb} stroke="none" />
          </>
        )}

        {type === 'k' && (
          <>
            <path d="M27 73 C31 59 35 51 34 46 H66 C65 51 69 59 73 73 Z" fill={`url(#${bodyId})`} />
            <path d="M40 50 V70 M50 50 V71 M60 50 V70" fill="none" stroke={spec} strokeWidth="1.8" opacity="0.6" />
            <ellipse cx="50" cy="47" rx="19" ry="4.6" fill={`url(#${goldId})`} />
            {/* Brunelleschi ribbed cupola crown */}
            <path d="M50 22 C33 22 22 31 23 42 C24 48 35 51 50 51 C65 51 76 48 77 42 C78 31 67 22 50 22 Z" fill={`url(#${domeId})`} />
            <path d="M50 22 V50 M38 25 C34 33 34 42 37 49 M62 25 C66 33 66 42 63 49" fill="none" stroke={`url(#${goldId})`} strokeWidth="2.8" />
            <path d="M46 5 H54 V12 H60 V18 H54 V24 H46 V18 H40 V12 H46 Z" fill={`url(#${goldId})`} />
            <circle cx="50" cy="15" r="2.4" fill={medOrb} stroke="none" />
          </>
        )}
      </g>
    </svg>
  );
}
