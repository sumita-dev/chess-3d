import { useId } from 'react';
import type { Color, PieceSymbol } from '../../engine/chessGame';

interface StylePieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

export function RenaissanceVenicePiece({ type, color, className }: StylePieceProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const glassId = `rv-g-${uid}`;
  const domeId = `rv-d-${uid}`;
  const goldId = `rv-au-${uid}`;

  const isWhite = color === 'w';
  const body = isWhite ? ['#fceef2', '#ffffff', '#e8d0d8', '#b08f9b'] : ['#9f1239', '#e11d48', '#6b0f26', '#330512'];
  const gold = ['#b88918', '#fef08a', '#f5c542', '#704d09'];
  const stroke = isWhite ? '#7c2d45' : '#fde68a';
  const spec = isWhite ? 'rgba(255,255,255,0.95)' : 'rgba(255,228,230,0.52)';

  return (
    <svg viewBox="0 0 100 104" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={glassId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={body[2]} />
          <stop offset="25%" stopColor={body[1]} />
          <stop offset="55%" stopColor={body[0]} />
          <stop offset="100%" stopColor={body[3]} />
        </linearGradient>
        <radialGradient id={domeId} cx="32%" cy="24%" r="72%">
          <stop offset="0%" stopColor={body[1]} />
          <stop offset="44%" stopColor={body[0]} />
          <stop offset="100%" stopColor={body[3]} />
        </radialGradient>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={gold[2]} />
          <stop offset="32%" stopColor={gold[1]} />
          <stop offset="68%" stopColor={gold[0]} />
          <stop offset="100%" stopColor={gold[3]} />
        </linearGradient>
      </defs>

      <ellipse cx="52" cy="92" rx="34" ry="8" fill="rgba(0,0,0,0.48)" />
      {/* Scalloped baroque gold pedestal */}
      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
        <path d="M18 82 Q26 78 34 82 Q50 86 66 82 Q74 78 82 82 V87 C82 93 67 96 50 96 C33 96 18 93 18 87 Z" fill={`url(#${goldId})`} />
        <ellipse cx="50" cy="80" rx="31" ry="7.6" fill={`url(#${goldId})`} />
        <path d="M26 73 V78 C26 83 37 86 50 86 C63 86 74 83 74 78 V73 Z" fill={`url(#${glassId})`} />
        <ellipse cx="50" cy="73" rx="24" ry="5.8" fill={`url(#${domeId})`} />
      </g>

      <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        {type === 'p' && (
          <>
            <path d="M35 73 C40 60 36 52 42 44 H58 C64 52 60 60 65 73 Z" fill={`url(#${glassId})`} />
            <ellipse cx="50" cy="44" rx="13" ry="3.8" fill={`url(#${goldId})`} />
            {/* Teardrop Murano glass finial */}
            <path d="M50 13 C62 24 64 36 50 43 C36 36 38 24 50 13 Z" fill={`url(#${domeId})`} />
            <ellipse cx="45" cy="28" rx="3.2" ry="6" fill={spec} stroke="none" transform="rotate(14 45 28)" />
          </>
        )}

        {type === 'r' && (
          <>
            {/* Venetian Gothic belltower */}
            <path d="M30 73 C33 56 33 44 31 35 H69 C67 44 67 56 70 73 Z" fill={`url(#${glassId})`} />
            <path d="M25 22 H75 V36 H25 Z" fill={`url(#${goldId})`} />
            {/* Gothic quatrefoil battlements */}
            <path d="M24 14 L31 20 L38 14 L44 20 L50 12 L56 20 L62 14 L69 20 L76 14 V24 H24 Z" fill={`url(#${domeId})`} />
            <path d="M43 65 V50 C43 44 50 39 50 39 C50 39 57 44 57 50 V65 Z" fill={`url(#${goldId})`} />
            <line x1="39" y1="45" x2="38" y2="69" stroke={spec} strokeWidth="2.6" />
          </>
        )}

        {type === 'n' && (
          <>
            {/* Baroque winged Venetian sea-horse knight */}
            <path d="M29 73 C31 61 38 52 41 42 C32 45 26 50 22 46 C18 40 26 30 35 23 C41 17 44 10 49 9 L55 16 C69 17 78 30 77 46 C76 58 68 66 72 73 Z" fill={`url(#${domeId})`} />
            <path d="M51 15 C64 20 73 34 69 55 C66 47 60 40 53 38 C59 31 58 22 51 15 Z" fill={`url(#${goldId})`} />
            <circle cx="43" cy="28" r="2.6" fill={gold[1]} stroke="none" />
            <path d="M36 27 C32 33 30 39 29 43" fill="none" stroke={spec} strokeWidth="2.6" />
            <ellipse cx="50" cy="72" rx="22" ry="4.4" fill={`url(#${goldId})`} />
          </>
        )}

        {type === 'b' && (
          <>
            <path d="M32 73 C37 59 35 53 40 48 H60 C65 53 63 59 68 73 Z" fill={`url(#${glassId})`} />
            <ellipse cx="50" cy="49" rx="14.5" ry="4" fill={`url(#${goldId})`} />
            <path d="M50 12 C67 24 67 42 50 49 C33 42 33 24 50 12 Z" fill={`url(#${domeId})`} />
            <path d="M50 23 V40 M42 31 H58" stroke={`url(#${goldId})`} strokeWidth="3.5" />
            <circle cx="50" cy="11" r="4" fill={`url(#${goldId})`} />
            <ellipse cx="44" cy="28" rx="3.2" ry="5.5" fill={spec} stroke="none" transform="rotate(16 44 28)" />
          </>
        )}

        {type === 'q' && (
          <>
            <path d="M27 73 C34 58 31 51 35 46 H65 C69 51 66 58 73 73 Z" fill={`url(#${glassId})`} />
            <ellipse cx="50" cy="47" rx="18" ry="4.5" fill={`url(#${goldId})`} />
            {/* Venetian masquerade lotus crown */}
            <path d="M16 28 C25 32 30 40 34 45 L41 19 L50 38 L59 19 L66 45 C70 40 75 32 84 28 L72 48 C63 52 37 52 28 48 Z" fill={`url(#${domeId})`} />
            <circle cx="16" cy="26" r="4" fill={`url(#${goldId})`} />
            <circle cx="41" cy="16" r="4.5" fill={`url(#${goldId})`} />
            <circle cx="50" cy="10" r="5" fill={`url(#${goldId})`} />
            <circle cx="59" cy="16" r="4.5" fill={`url(#${goldId})`} />
            <circle cx="84" cy="26" r="4" fill={`url(#${goldId})`} />
            <polygon points="50,53 56,61 50,69 44,61" fill={`url(#${goldId})`} />
          </>
        )}

        {type === 'k' && (
          <>
            <path d="M27 73 C33 58 31 51 35 46 H65 C69 51 67 58 73 73 Z" fill={`url(#${glassId})`} />
            <ellipse cx="50" cy="47" rx="19" ry="4.6" fill={`url(#${goldId})`} />
            {/* Iconic Doge's Horned Corno Ducale Crown */}
            <path d="M24 44 C26 28 38 22 50 10 C60 22 72 28 76 44 C69 50 31 50 24 44 Z" fill={`url(#${domeId})`} />
            <path d="M24 43 Q50 35 76 43" fill="none" stroke={`url(#${goldId})`} strokeWidth="5" />
            <path d="M50 10 V38" fill="none" stroke={`url(#${goldId})`} strokeWidth="3.2" />
            <circle cx="50" cy="8" r="4.2" fill={`url(#${goldId})`} />
            <ellipse cx="41" cy="29" rx="3.4" ry="6" fill={spec} stroke="none" transform="rotate(20 41 29)" />
          </>
        )}
      </g>
    </svg>
  );
}
