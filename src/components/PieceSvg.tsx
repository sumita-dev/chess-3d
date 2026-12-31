import type { Color, PieceSymbol } from '../engine/chessGame';
import type { ChessThemeId } from '../themes/chessThemes';
import { RenaissanceDaVinciPiece } from './pieces/RenaissanceDaVinciPieces';
import { RenaissanceMediciPiece } from './pieces/RenaissanceMediciPieces';
import { RenaissanceVaticanPiece } from './pieces/RenaissanceVaticanPieces';
import { RenaissanceVenicePiece } from './pieces/RenaissanceVenicePieces';
import { RenaissanceVersaillesPiece } from './pieces/RenaissanceVersaillesPieces';
import { Sculpture3DPiece } from './pieces/Sculpture3DPieces';

export interface PieceSvgProps {
  type: PieceSymbol;
  color: Color;
  themeId: ChessThemeId;
  className?: string;
}

export function PieceSvg({ type, color, themeId, className = 'w-full h-full' }: PieceSvgProps) {
  return (
    <span
      className={`inline-flex items-center justify-center select-none ${className}`}
      data-piece={`${color}${type}`}
      data-piece-style={themeId}
    >
      {themeId === 'sculpture-3d' && (
        <Sculpture3DPiece type={type} color={color} className="w-full h-full drop-shadow-[0_5px_6px_rgba(0,0,0,0.48)]" />
      )}
      {themeId === 'renaissance-medici' && (
        <RenaissanceMediciPiece type={type} color={color} className="w-full h-full drop-shadow-[0_5px_6px_rgba(0,0,0,0.48)]" />
      )}
      {themeId === 'renaissance-venice' && (
        <RenaissanceVenicePiece type={type} color={color} className="w-full h-full drop-shadow-[0_5px_6px_rgba(0,0,0,0.48)]" />
      )}
      {themeId === 'renaissance-davinci' && (
        <RenaissanceDaVinciPiece type={type} color={color} className="w-full h-full drop-shadow-[0_5px_6px_rgba(0,0,0,0.50)]" />
      )}
      {themeId === 'renaissance-versailles' && (
        <RenaissanceVersaillesPiece type={type} color={color} className="w-full h-full drop-shadow-[0_5px_6px_rgba(0,0,0,0.48)]" />
      )}
      {themeId === 'renaissance-vatican' && (
        <RenaissanceVaticanPiece type={type} color={color} className="w-full h-full drop-shadow-[0_5px_6px_rgba(0,0,0,0.50)]" />
      )}
    </span>
  );
}
