import type { Move } from 'chess.js';
import type { PieceSymbol, Square } from './chessGame';

export type LegalMoveKind = 'normal' | 'capture' | 'en-passant' | 'castle' | 'promotion';

export interface LegalTarget {
  to: Square;
  isCapture: boolean;
  moveKind: LegalMoveKind;
}

export interface PieceBeginnerGuideEntry {
  name: string;
  rule: string;
}

export const PIECE_BEGINNER_GUIDE: Record<PieceSymbol, PieceBeginnerGuideEntry> = {
  p: {
    name: 'Tốt',
    rule: 'Tiến thẳng 1 ô (nước đầu có thể 2 ô), ăn chéo 1 ô phía trước.',
  },
  n: {
    name: 'Mã',
    rule: 'Đi hình chữ L (2 ô + 1 ô vuông góc) và nhảy qua quân khác.',
  },
  b: {
    name: 'Tượng',
    rule: 'Di chuyển tự do theo đường chéo, không nhảy qua quân chắn.',
  },
  r: {
    name: 'Xe',
    rule: 'Di chuyển tự do theo hàng ngang hoặc cột dọc.',
  },
  q: {
    name: 'Hậu',
    rule: 'Đi tự do theo cả hàng ngang, cột dọc và đường chéo.',
  },
  k: {
    name: 'Vua',
    rule: 'Đi 1 ô theo mọi hướng; có thể nhập thành cùng Xe khi đủ điều kiện.',
  },
};

export function classifyLegalMove(move: Move): LegalMoveKind {
  if (move.promotion) return 'promotion';
  if (move.flags.includes('e')) return 'en-passant';
  if (move.flags.includes('k') || move.flags.includes('q')) return 'castle';
  if (move.captured) return 'capture';
  return 'normal';
}
