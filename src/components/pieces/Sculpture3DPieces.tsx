import { useId } from 'react';
import type { Color, PieceSymbol } from '../../engine/chessGame';

interface StylePieceProps {
  type: PieceSymbol;
  color: Color;
  className?: string;
}

export function Sculpture3DPiece({ type, color, className }: StylePieceProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const cylId = `s3d-c-${uid}`;
  const domeId = `s3d-d-${uid}`;
  const goldId = `s3d-g-${uid}`;
  const baseId = `s3d-b-${uid}`;
  const shId = `s3d-s-${uid}`;

  const isWhite = color === 'w';
  // Pearl-ivory marble vs bronze-slate obsidian for high 3D contrast on light & dark squares
  const cylStops = isWhite
    ? ['#ffffff', '#e9eef5', '#c8d3e2', '#8a9bb3']
    : ['#64748b', '#334155', '#182130', '#0a0f18'];
  const domeStops = isWhite
    ? ['#ffffff', '#edf2f7', '#b8c4d4', '#7889a1']
    : ['#94a3b8', '#475569', '#1e293b', '#090d16'];
  const goldStops = isWhite
    ? ['#fef9c3', '#f5c542', '#b47c18', '#6b4708']
    : ['#fef08a', '#f59e0b', '#b45309', '#451a03'];
  const rimStroke = isWhite ? '#475569' : '#f8d47c';
  const specColor = isWhite ? 'rgba(255,255,255,0.88)' : 'rgba(226,232,240,0.42)';
  const baseShadow = isWhite ? 'rgba(15,23,42,0.42)' : 'rgba(0,0,0,0.62)';

  return (
    <svg viewBox="0 0 100 104" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={cylId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={cylStops[2]} />
          <stop offset="28%" stopColor={cylStops[0]} />
          <stop offset="56%" stopColor={cylStops[1]} />
          <stop offset="86%" stopColor={cylStops[2]} />
          <stop offset="100%" stopColor={cylStops[3]} />
        </linearGradient>

        <radialGradient id={domeId} cx="35%" cy="28%" r="68%">
          <stop offset="0%" stopColor={domeStops[0]} />
          <stop offset="40%" stopColor={domeStops[1]} />
          <stop offset="78%" stopColor={domeStops[2]} />
          <stop offset="100%" stopColor={domeStops[3]} />
        </radialGradient>

        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={goldStops[2]} />
          <stop offset="30%" stopColor={goldStops[0]} />
          <stop offset="55%" stopColor={goldStops[1]} />
          <stop offset="85%" stopColor={goldStops[2]} />
          <stop offset="100%" stopColor={goldStops[3]} />
        </linearGradient>

        <linearGradient id={baseId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={goldStops[0]} />
          <stop offset="45%" stopColor={goldStops[1]} />
          <stop offset="100%" stopColor={goldStops[3]} />
        </linearGradient>

        <radialGradient id={shId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={baseShadow} />
          <stop offset="68%" stopColor={baseShadow} stopOpacity="0.45" />
          <stop offset="100%" stopColor={baseShadow} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 3/4 view grounded contact shadow */}
      <ellipse cx="52" cy="91" rx="34" ry="8.5" fill={`url(#${shId})`} />

      {/* Multi-tier 3D elliptical pedestal */}
      <g stroke={rimStroke} strokeWidth="1.6" strokeLinejoin="round">
        <path
          d="M19 80 V85 C19 91 33 95 50 95 C67 95 81 91 81 85 V80 Z"
          fill={`url(#${baseId})`}
        />
        <ellipse cx="50" cy="80" rx="31" ry="8" fill={`url(#${goldId})`} />
        <path
          d="M25 73 V78 C25 83 36 86 50 86 C64 86 75 83 75 78 V73 Z"
          fill={`url(#${cylId})`}
        />
        <ellipse cx="50" cy="73" rx="25" ry="6.2" fill={`url(#${domeId})`} />
      </g>

      {/* 3D sculpted piece body */}
      <g stroke={rimStroke} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
        {type === 'p' && (
          <>
            {/* Column neck */}
            <path
              d="M32 73 C36 62 40 53 41 44 H59 C60 53 64 62 68 73 Z"
              fill={`url(#${cylId})`}
            />
            {/* Gold collar ring */}
            <ellipse cx="50" cy="44" rx="14" ry="4" fill={`url(#${goldId})`} />
            {/* 3D sphere head */}
            <circle cx="50" cy="30" r="14" fill={`url(#${domeId})`} />
            {/* Specular sheen */}
            <ellipse cx="44" cy="24" rx="4.5" ry="3" fill={specColor} stroke="none" transform="rotate(-24 44 24)" />
            <path d="M44 49 C43 56 41 63 39 69" fill="none" stroke={specColor} strokeWidth="2.8" />
          </>
        )}

        {type === 'r' && (
          <>
            {/* Tapered fortress shaft */}
            <path
              d="M29 73 L33 41 H67 L71 73 Z"
              fill={`url(#${cylId})`}
            />
            {/* Embrasure shadow band */}
            <path d="M33 45 H67" stroke={`url(#${goldId})`} strokeWidth="4" />
            {/* Cylindrical battlement base */}
            <path
              d="M24 22 V38 C24 42 36 45 50 45 C64 45 76 42 76 38 V22 Z"
              fill={`url(#${cylId})`}
            />
            {/* 3D top deck + merlons */}
            <ellipse cx="50" cy="22" rx="26" ry="5.5" fill={`url(#${domeId})`} />
            <path
              d="M24 14 H35 V24 H43 V14 H57 V24 H65 V14 H76 V25 C76 28 64 31 50 31 C36 31 24 28 24 25 Z"
              fill={`url(#${goldId})`}
            />
            {/* Recessed vertical window */}
            <rect x="46" y="51" width="8" height="14" rx="3.5" fill={isWhite ? '#334155' : '#f59e0b'} strokeWidth="1" />
            <path d="M38 47 L36 69" fill="none" stroke={specColor} strokeWidth="3" />
          </>
        )}

        {type === 'n' && (
          <>
            {/* Sculpted horse bust */}
            <path
              d="M30 73 C31 62 37 54 40 44 C33 46 27 51 23 47 C19 42 26 32 34 25 C40 19 42 13 46 9 L53 16 C67 18 76 30 76 46 C76 58 69 66 72 73 Z"
              fill={`url(#${domeId})`}
            />
            {/* 3D gold armored mane ridge */}
            <path
              d="M51 15 C61 23 68 36 66 56 L58 64 C59 46 56 32 47 22 Z"
              fill={`url(#${goldId})`}
            />
            {/* Cheek bevel highlight */}
            <path d="M37 28 C33 34 30 39 29 44" fill="none" stroke={specColor} strokeWidth="3" />
            {/* Eye jewel & nostril */}
            <circle cx="44" cy="28" r="2.6" fill={isWhite ? '#1e293b' : '#fef08a'} stroke="none" />
            <ellipse cx="27" cy="43" rx="2.2" ry="1.3" fill={rimStroke} stroke="none" transform="rotate(-20 27 43)" />
            {/* Gold collar */}
            <ellipse cx="50" cy="72" rx="21" ry="4.2" fill={`url(#${goldId})`} />
          </>
        )}

        {type === 'b' && (
          <>
            {/* Lower sculpted robe */}
            <path
              d="M31 73 C35 61 38 55 39 50 H61 C62 55 65 61 69 73 Z"
              fill={`url(#${cylId})`}
            />
            <ellipse cx="50" cy="51" rx="15" ry="4" fill={`url(#${goldId})`} />
            {/* 3D mitre dome */}
            <path
              d="M50 17 C36 27 32 41 38 51 C44 54 56 54 62 51 C68 41 64 27 50 17 Z"
              fill={`url(#${domeId})`}
            />
            {/* Diagonal sculpted notch */}
            <path d="M43 32 L57 44" stroke={`url(#${goldId})`} strokeWidth="4.2" />
            {/* Golden finial orb */}
            <circle cx="50" cy="13" r="5" fill={`url(#${goldId})`} />
            <path d="M44 27 C40 33 40 41 42 46" fill="none" stroke={specColor} strokeWidth="2.8" />
          </>
        )}

        {type === 'q' && (
          <>
            {/* Tall royal gown */}
            <path
              d="M28 73 C33 60 36 53 35 48 H65 C64 53 67 60 72 73 Z"
              fill={`url(#${cylId})`}
            />
            <ellipse cx="50" cy="49" rx="18" ry="4.6" fill={`url(#${goldId})`} />
            {/* Sculpted flared crown */}
            <path
              d="M20 26 L34 48 L41 20 L50 43 L59 20 L66 48 L80 26 L70 50 C63 54 37 54 30 50 Z"
              fill={`url(#${domeId})`}
            />
            {/* Golden pearl tips */}
            <circle cx="19" cy="24" r="4.5" fill={`url(#${goldId})`} />
            <circle cx="41" cy="17" r="4.5" fill={`url(#${goldId})`} />
            <circle cx="50" cy="11" r="4.8" fill={`url(#${goldId})`} />
            <circle cx="59" cy="17" r="4.5" fill={`url(#${goldId})`} />
            <circle cx="81" cy="24" r="4.5" fill={`url(#${goldId})`} />
            {/* Center gemstone */}
            <polygon points="50,55 55,62 50,69 45,62" fill={`url(#${goldId})`} strokeWidth="1.2" />
            <path d="M39 54 L36 69" fill="none" stroke={specColor} strokeWidth="2.8" />
          </>
        )}

        {type === 'k' && (
          <>
            {/* Imperial robe */}
            <path
              d="M27 73 C32 59 35 52 34 47 H66 C65 52 68 59 73 73 Z"
              fill={`url(#${cylId})`}
            />
            <ellipse cx="50" cy="48" rx="19" ry="4.6" fill={`url(#${goldId})`} />
            {/* 3D arched imperial crown */}
            <path
              d="M50 23 C33 23 22 32 23 43 C24 49 35 52 50 52 C65 52 76 49 77 43 C78 32 67 23 50 23 Z"
              fill={`url(#${domeId})`}
            />
            {/* Golden vertical ribs */}
            <path d="M50 23 V51 M39 26 C35 34 35 43 38 50 M61 26 C65 34 65 43 62 50" fill="none" stroke={`url(#${goldId})`} strokeWidth="2.8" />
            {/* 3D golden cross */}
            <path d="M47 5 H53 V11 H59 V17 H53 V24 H47 V17 H41 V11 H47 Z" fill={`url(#${goldId})`} />
            <path d="M33 34 C30 39 30 43 33 46" fill="none" stroke={specColor} strokeWidth="2.6" />
          </>
        )}
      </g>
    </svg>
  );
}
