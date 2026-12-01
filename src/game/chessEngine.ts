export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type ChessPromoType = 'q' | 'r' | 'b' | 'n';
export type ChessDifficulty = 'easy' | 'medium' | 'hard';

// Board characters:
// White: P, N, B, R, Q, K
// Black: p, n, b, r, q, k
// Empty: .
export type ChessChar =
  | 'P' | 'N' | 'B' | 'R' | 'Q' | 'K'
  | 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
  | '.';

export const INITIAL_CHESS_BOARD_STR =
  'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR';

export interface ChessMove {
  from: number;
  to: number;
  promo?: ChessPromoType;
  isCastle?: 'K' | 'Q' | 'k' | 'q';
  isEp?: boolean;
  capturedChar?: ChessChar;
}

export interface ChessGameState {
  boardStr: string; // 64 chars
  turn: ChessColor;
  castling: string; // subset of 'KQkq' or '-'
  ep: number; // -1 or 0..63
  halfmove: number;
  fullmove: number;
  lastFrom: number;
  lastTo: number;
  capturedW: string; // black pieces captured by white (lowercase chars)
  capturedB: string; // white pieces captured by black (uppercase chars)
  movesLog: string; // comma-separated algebraic moves
  repCounts: Record<string, number>;
}

export interface ChessEndResult {
  over: boolean;
  reason: 'checkmate' | 'stalemate' | '50_move' | 'insufficient_material' | 'repetition' | null;
  winner: ChessColor | null;
  isDraw: boolean;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function createInitialChessState(): ChessGameState {
  const st: ChessGameState = {
    boardStr: INITIAL_CHESS_BOARD_STR,
    turn: 'w',
    castling: 'KQkq',
    ep: -1,
    halfmove: 0,
    fullmove: 1,
    lastFrom: -1,
    lastTo: -1,
    capturedW: '',
    capturedB: '',
    movesLog: '',
    repCounts: {}
  };
  const key = getPositionKey(st);
  st.repCounts[key] = 1;
  return st;
}

export function getPieceColor(ch: string): ChessColor | null {
  if (!ch || ch === '.') return null;
  return ch >= 'A' && ch <= 'Z' ? 'w' : 'b';
}

export function getPieceType(ch: string): ChessPieceType | null {
  if (!ch || ch === '.') return null;
  return ch.toLowerCase() as ChessPieceType;
}

export function sqToCoord(sq: number): string {
  const r = Math.floor(sq / 8);
  const c = sq % 8;
  return `${FILES[c]}${8 - r}`;
}

export function getPositionKey(st: Pick<ChessGameState, 'boardStr' | 'turn' | 'castling' | 'ep'>): string {
  return `${st.boardStr}|${st.turn}|${st.castling || '-'}|${st.ep}`;
}

export function isSquareAttacked(board: string[], sq: number, byColor: ChessColor): boolean {
  const r = Math.floor(sq / 8);
  const c = sq % 8;

  // Pawns attacking sq
  const pawnChar = byColor === 'w' ? 'P' : 'p';
  const pawnFromRow = byColor === 'w' ? r + 1 : r - 1;
  if (pawnFromRow >= 0 && pawnFromRow < 8) {
    if (c - 1 >= 0 && board[pawnFromRow * 8 + (c - 1)] === pawnChar) return true;
    if (c + 1 < 8 && board[pawnFromRow * 8 + (c + 1)] === pawnChar) return true;
  }

  // Knights
  const knightChar = byColor === 'w' ? 'N' : 'n';
  const knightOffsets = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1]
  ];
  for (let i = 0; i < knightOffsets.length; i++) {
    const nr = r + knightOffsets[i][0];
    const nc = c + knightOffsets[i][1];
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr * 8 + nc] === knightChar) {
      return true;
    }
  }

  // Kings
  const kingChar = byColor === 'w' ? 'K' : 'k';
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr * 8 + nc] === kingChar) {
        return true;
      }
    }
  }

  // Orthogonal (Rook / Queen)
  const rookChar = byColor === 'w' ? 'R' : 'r';
  const queenChar = byColor === 'w' ? 'Q' : 'q';
  const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (let d = 0; d < orthoDirs.length; d++) {
    let nr = r + orthoDirs[d][0];
    let nc = c + orthoDirs[d][1];
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const ch = board[nr * 8 + nc];
      if (ch !== '.') {
        if (ch === rookChar || ch === queenChar) return true;
        break;
      }
      nr += orthoDirs[d][0];
      nc += orthoDirs[d][1];
    }
  }

  // Diagonal (Bishop / Queen)
  const bishopChar = byColor === 'w' ? 'B' : 'b';
  const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (let d = 0; d < diagDirs.length; d++) {
    let nr = r + diagDirs[d][0];
    let nc = c + diagDirs[d][1];
    while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      const ch = board[nr * 8 + nc];
      if (ch !== '.') {
        if (ch === bishopChar || ch === queenChar) return true;
        break;
      }
      nr += diagDirs[d][0];
      nc += diagDirs[d][1];
    }
  }

  return false;
}

export function findKingSquare(board: string[], color: ChessColor): number {
  const k = color === 'w' ? 'K' : 'k';
  for (let i = 0; i < 64; i++) {
    if (board[i] === k) return i;
  }
  return -1;
}

export function isInCheck(board: string[], color: ChessColor): boolean {
  const kSq = findKingSquare(board, color);
  if (kSq === -1) return false;
  return isSquareAttacked(board, kSq, color === 'w' ? 'b' : 'w');
}

function generatePseudoMoves(st: ChessGameState): ChessMove[] {
  const board = st.boardStr.split('');
  const turn = st.turn;
  const enemy: ChessColor = turn === 'w' ? 'b' : 'w';
  const moves: ChessMove[] = [];

  for (let sq = 0; sq < 64; sq++) {
    const ch = board[sq];
    if (ch === '.' || getPieceColor(ch) !== turn) continue;
    const pType = getPieceType(ch)!;
    const r = Math.floor(sq / 8);
    const c = sq % 8;

    if (pType === 'p') {
      const dir = turn === 'w' ? -1 : 1;
      const startRow = turn === 'w' ? 6 : 1;
      const promoRow = turn === 'w' ? 0 : 7;
      const oneR = r + dir;
      if (oneR >= 0 && oneR < 8) {
        const oneSq = oneR * 8 + c;
        if (board[oneSq] === '.') {
          if (oneR === promoRow) {
            moves.push({ from: sq, to: oneSq, promo: 'q' });
            moves.push({ from: sq, to: oneSq, promo: 'r' });
            moves.push({ from: sq, to: oneSq, promo: 'b' });
            moves.push({ from: sq, to: oneSq, promo: 'n' });
          } else {
            moves.push({ from: sq, to: oneSq });
            if (r === startRow) {
              const twoSq = (r + dir * 2) * 8 + c;
              if (board[twoSq] === '.') {
                moves.push({ from: sq, to: twoSq });
              }
            }
          }
        }
        // Captures + En Passant
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (nc < 0 || nc >= 8) continue;
          const capSq = oneR * 8 + nc;
          const target = board[capSq] as ChessChar;
          if (target !== '.' && getPieceColor(target) === enemy) {
            if (oneR === promoRow) {
              moves.push({ from: sq, to: capSq, promo: 'q', capturedChar: target });
              moves.push({ from: sq, to: capSq, promo: 'r', capturedChar: target });
              moves.push({ from: sq, to: capSq, promo: 'b', capturedChar: target });
              moves.push({ from: sq, to: capSq, promo: 'n', capturedChar: target });
            } else {
              moves.push({ from: sq, to: capSq, capturedChar: target });
            }
          } else if (capSq === st.ep) {
            const epPawnChar = (turn === 'w' ? 'p' : 'P') as ChessChar;
            moves.push({ from: sq, to: capSq, isEp: true, capturedChar: epPawnChar });
          }
        }
      }
    } else if (pType === 'n') {
      const offsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1]
      ];
      for (let i = 0; i < offsets.length; i++) {
        const nr = r + offsets[i][0];
        const nc = c + offsets[i][1];
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
        const to = nr * 8 + nc;
        const target = board[to] as ChessChar;
        if (target === '.' || getPieceColor(target) === enemy) {
          moves.push({ from: sq, to, capturedChar: target !== '.' ? target : undefined });
        }
      }
    } else if (pType === 'b' || pType === 'r' || pType === 'q') {
      const dirs =
        pType === 'b'
          ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
          : pType === 'r'
          ? [[-1, 0], [1, 0], [0, -1], [0, 1]]
          : [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];
      for (let d = 0; d < dirs.length; d++) {
        let nr = r + dirs[d][0];
        let nc = c + dirs[d][1];
        while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
          const to = nr * 8 + nc;
          const target = board[to] as ChessChar;
          if (target === '.') {
            moves.push({ from: sq, to });
          } else {
            if (getPieceColor(target) === enemy) {
              moves.push({ from: sq, to, capturedChar: target });
            }
            break;
          }
          nr += dirs[d][0];
          nc += dirs[d][1];
        }
      }
    } else if (pType === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
          const to = nr * 8 + nc;
          const target = board[to] as ChessChar;
          if (target === '.' || getPieceColor(target) === enemy) {
            moves.push({ from: sq, to, capturedChar: target !== '.' ? target : undefined });
          }
        }
      }
      // Castling
      if (turn === 'w' && sq === 60) {
        if (
          st.castling.includes('K') &&
          board[61] === '.' &&
          board[62] === '.' &&
          board[63] === 'R' &&
          !isSquareAttacked(board, 60, 'b') &&
          !isSquareAttacked(board, 61, 'b') &&
          !isSquareAttacked(board, 62, 'b')
        ) {
          moves.push({ from: 60, to: 62, isCastle: 'K' });
        }
        if (
          st.castling.includes('Q') &&
          board[59] === '.' &&
          board[58] === '.' &&
          board[57] === '.' &&
          board[56] === 'R' &&
          !isSquareAttacked(board, 60, 'b') &&
          !isSquareAttacked(board, 59, 'b') &&
          !isSquareAttacked(board, 58, 'b')
        ) {
          moves.push({ from: 60, to: 58, isCastle: 'Q' });
        }
      } else if (turn === 'b' && sq === 4) {
        if (
          st.castling.includes('k') &&
          board[5] === '.' &&
          board[6] === '.' &&
          board[7] === 'r' &&
          !isSquareAttacked(board, 4, 'w') &&
          !isSquareAttacked(board, 5, 'w') &&
          !isSquareAttacked(board, 6, 'w')
        ) {
          moves.push({ from: 4, to: 6, isCastle: 'k' });
        }
        if (
          st.castling.includes('q') &&
          board[3] === '.' &&
          board[2] === '.' &&
          board[1] === '.' &&
          board[0] === 'r' &&
          !isSquareAttacked(board, 4, 'w') &&
          !isSquareAttacked(board, 3, 'w') &&
          !isSquareAttacked(board, 2, 'w')
        ) {
          moves.push({ from: 4, to: 2, isCastle: 'q' });
        }
      }
    }
  }

  return moves;
}

function applyBoardMoveFast(board: string[], m: ChessMove, turn: ChessColor): string[] {
  const next = [...board];
  const piece = next[m.from];
  next[m.from] = '.';
  if (m.promo) {
    next[m.to] = turn === 'w' ? m.promo.toUpperCase() : m.promo.toLowerCase();
  } else {
    next[m.to] = piece;
  }
  if (m.isEp) {
    const capSq = turn === 'w' ? m.to + 8 : m.to - 8;
    next[capSq] = '.';
  }
  if (m.isCastle === 'K') {
    next[63] = '.';
    next[61] = 'R';
  } else if (m.isCastle === 'Q') {
    next[56] = '.';
    next[59] = 'R';
  } else if (m.isCastle === 'k') {
    next[7] = '.';
    next[5] = 'r';
  } else if (m.isCastle === 'q') {
    next[0] = '.';
    next[3] = 'r';
  }
  return next;
}

export function generateLegalMoves(st: ChessGameState): ChessMove[] {
  const pseudo = generatePseudoMoves(st);
  const board = st.boardStr.split('');
  const legal: ChessMove[] = [];
  for (let i = 0; i < pseudo.length; i++) {
    const m = pseudo[i];
    const nextBoard = applyBoardMoveFast(board, m, st.turn);
    if (!isInCheck(nextBoard, st.turn)) {
      legal.push(m);
    }
  }
  return legal;
}

export function getLegalMovesFrom(st: ChessGameState, fromSq: number): ChessMove[] {
  return generateLegalMoves(st).filter((m) => m.from === fromSq);
}

function formatMoveNotation(
  st: ChessGameState,
  m: ChessMove,
  nextBoard: string[],
  legalMovesBefore: ChessMove[]
): string {
  const enemy: ChessColor = st.turn === 'w' ? 'b' : 'w';
  const piece = st.boardStr[m.from];
  const pType = getPieceType(piece)!;
  const enemyChecked = isInCheck(nextBoard, enemy);

  let suffix = '';
  if (enemyChecked) {
    const dummyNext: ChessGameState = {
      ...st,
      boardStr: nextBoard.join(''),
      turn: enemy,
      ep: -1
    };
    const enemyReplies = generateLegalMoves(dummyNext);
    suffix = enemyReplies.length === 0 ? '#' : '+';
  }

  if (m.isCastle === 'K' || m.isCastle === 'k') return `O-O${suffix}`;
  if (m.isCastle === 'Q' || m.isCastle === 'q') return `O-O-O${suffix}`;

  const toCoord = sqToCoord(m.to);
  const isCapture = Boolean(m.capturedChar || m.isEp);

  if (pType === 'p') {
    const prefix = isCapture ? `${FILES[m.from % 8]}x` : '';
    const promoPart = m.promo ? `=${m.promo.toUpperCase()}` : '';
    return `${prefix}${toCoord}${promoPart}${suffix}`;
  }

  const pieceLetter = pType.toUpperCase();
  const sameTargetMoves = legalMovesBefore.filter(
    (other) =>
      other.from !== m.from &&
      other.to === m.to &&
      getPieceType(st.boardStr[other.from]) === pType
  );
  let disambig = '';
  if (sameTargetMoves.length > 0) {
    const sameFile = sameTargetMoves.some((other) => other.from % 8 === m.from % 8);
    const sameRank = sameTargetMoves.some(
      (other) => Math.floor(other.from / 8) === Math.floor(m.from / 8)
    );
    if (!sameFile) disambig = FILES[m.from % 8];
    else if (!sameRank) disambig = String(8 - Math.floor(m.from / 8));
    else disambig = sqToCoord(m.from);
  }
  return `${pieceLetter}${disambig}${isCapture ? 'x' : ''}${toCoord}${suffix}`;
}

export function applyChessMove(
  st: ChessGameState,
  m: ChessMove,
  skipNotation = false
): ChessGameState {
  const board = st.boardStr.split('');
  const movingPiece = board[m.from];
  const pType = getPieceType(movingPiece);
  const targetBefore = board[m.to];
  const nextBoard = applyBoardMoveFast(board, m, st.turn);

  // Update castling rights
  let castling = st.castling === '-' ? '' : st.castling;
  if (pType === 'k') {
    if (st.turn === 'w') castling = castling.replace(/[KQ]/g, '');
    else castling = castling.replace(/[kq]/g, '');
  }
  if (m.from === 63 || m.to === 63) castling = castling.replace('K', '');
  if (m.from === 56 || m.to === 56) castling = castling.replace('Q', '');
  if (m.from === 7 || m.to === 7) castling = castling.replace('k', '');
  if (m.from === 0 || m.to === 0) castling = castling.replace('q', '');
  if (!castling) castling = '-';

  // En passant target
  let ep = -1;
  if (pType === 'p' && Math.abs(m.to - m.from) === 16) {
    ep = (m.from + m.to) >> 1;
  }

  // Halfmove clock
  const isCapture = targetBefore !== '.' || Boolean(m.isEp);
  const halfmove = pType === 'p' || isCapture ? 0 : st.halfmove + 1;
  const fullmove = st.turn === 'b' ? st.fullmove + 1 : st.fullmove;

  // Captured tracking
  let capturedW = st.capturedW;
  let capturedB = st.capturedB;
  if (isCapture) {
    const capChar = m.isEp ? (st.turn === 'w' ? 'p' : 'P') : targetBefore;
    if (capChar !== '.') {
      if (st.turn === 'w') capturedW += capChar;
      else capturedB += capChar;
    }
  }

  let movesLog = st.movesLog;
  if (!skipNotation) {
    const legalBefore = generateLegalMoves(st);
    const san = formatMoveNotation(st, m, nextBoard, legalBefore);
    movesLog = movesLog ? `${movesLog},${san}` : san;
  }

  const nextTurn: ChessColor = st.turn === 'w' ? 'b' : 'w';
  const nextBoardStr = nextBoard.join('');
  const nextRepCounts = skipNotation ? st.repCounts : { ...st.repCounts };
  if (!skipNotation) {
    const pKey = `${nextBoardStr}|${nextTurn}|${castling}|${ep}`;
    nextRepCounts[pKey] = (nextRepCounts[pKey] || 0) + 1;
  }

  return {
    boardStr: nextBoardStr,
    turn: nextTurn,
    castling,
    ep,
    halfmove,
    fullmove,
    lastFrom: m.from,
    lastTo: m.to,
    capturedW,
    capturedB,
    movesLog,
    repCounts: nextRepCounts
  };
}

export function isInsufficientMaterial(boardStr: string): boolean {
  const pieces: Array<{ ch: string; sq: number }> = [];
  for (let i = 0; i < 64; i++) {
    const ch = boardStr[i];
    if (ch !== '.' && ch !== 'K' && ch !== 'k') {
      pieces.push({ ch, sq: i });
    }
  }
  if (pieces.length === 0) return true; // K vs K
  if (pieces.length === 1) {
    const t = pieces[0].ch.toLowerCase();
    return t === 'n' || t === 'b'; // K+N vs K or K+B vs K
  }
  if (pieces.length === 2) {
    const t0 = pieces[0].ch.toLowerCase();
    const t1 = pieces[1].ch.toLowerCase();
    if (t0 === 'b' && t1 === 'b') {
      const c0 = (Math.floor(pieces[0].sq / 8) + (pieces[0].sq % 8)) % 2;
      const c1 = (Math.floor(pieces[1].sq / 8) + (pieces[1].sq % 8)) % 2;
      return c0 === c1;
    }
  }
  return false;
}

export function evaluateChessResult(st: ChessGameState): ChessEndResult {
  const legal = generateLegalMoves(st);
  const board = st.boardStr.split('');
  if (legal.length === 0) {
    if (isInCheck(board, st.turn)) {
      return {
        over: true,
        reason: 'checkmate',
        winner: st.turn === 'w' ? 'b' : 'w',
        isDraw: false
      };
    }
    return {
      over: true,
      reason: 'stalemate',
      winner: null,
      isDraw: true
    };
  }
  if (st.halfmove >= 100) {
    return { over: true, reason: '50_move', winner: null, isDraw: true };
  }
  if (isInsufficientMaterial(st.boardStr)) {
    return { over: true, reason: 'insufficient_material', winner: null, isDraw: true };
  }
  const key = getPositionKey(st);
  if ((st.repCounts[key] || 0) >= 3) {
    return { over: true, reason: 'repetition', winner: null, isDraw: true };
  }
  return { over: false, reason: null, winner: null, isDraw: false };
}

export function getMaterialScore(capturedW: string, capturedB: string): { wScore: number; bScore: number } {
  const valMap: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  let wScore = 0;
  for (let i = 0; i < capturedW.length; i++) {
    wScore += valMap[capturedW[i].toLowerCase()] || 0;
  }
  let bScore = 0;
  for (let i = 0; i < capturedB.length; i++) {
    bScore += valMap[capturedB[i].toLowerCase()] || 0;
  }
  return { wScore, bScore };
}

// =========================================================================
// CHESS AI ENGINE (Alpha-Beta + MVV-LVA + Piece-Square Tables + Quiescence)
// =========================================================================

const PIECE_VALUES: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000
};

// Piece-square tables from White's perspective (index 0 = a8, 63 = h1)
const PST_PAWN = [
   0,  0,  0,  0,  0,  0,  0,  0,
  50, 50, 50, 50, 50, 50, 50, 50,
  10, 10, 20, 30, 30, 20, 10, 10,
   5,  5, 10, 27, 27, 10,  5,  5,
   0,  0,  0, 24, 24,  0,  0,  0,
   5, -5,-10,  0,  0,-10, -5,  5,
   5, 10, 10,-22,-22, 10, 10,  5,
   0,  0,  0,  0,  0,  0,  0,  0
];

const PST_KNIGHT = [
  -50,-40,-30,-30,-30,-30,-40,-50,
  -40,-20,  0,  0,  0,  0,-20,-40,
  -30,  0, 10, 15, 15, 10,  0,-30,
  -30,  5, 15, 20, 20, 15,  5,-30,
  -30,  0, 15, 20, 20, 15,  0,-30,
  -30,  5, 10, 15, 15, 10,  5,-30,
  -40,-20,  0,  5,  5,  0,-20,-40,
  -50,-40,-30,-30,-30,-30,-40,-50
];

const PST_BISHOP = [
  -20,-10,-10,-10,-10,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  8, 12, 12,  8,  0,-10,
  -10,  5,  5, 12, 12,  5,  5,-10,
  -10,  0, 12, 12, 12, 12,  0,-10,
  -10, 10, 10, 10, 10, 10, 10,-10,
  -10,  6,  0,  0,  0,  0,  6,-10,
  -20,-10,-10,-10,-10,-10,-10,-20
];

const PST_ROOK = [
   0,  0,  0,  0,  0,  0,  0,  0,
   5, 12, 12, 12, 12, 12, 12,  5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
  -5,  0,  0,  0,  0,  0,  0, -5,
   0,  0,  0,  6,  6,  0,  0,  0
];

const PST_QUEEN = [
  -20,-10,-10, -5, -5,-10,-10,-20,
  -10,  0,  0,  0,  0,  0,  0,-10,
  -10,  0,  5,  5,  5,  5,  0,-10,
   -5,  0,  5,  5,  5,  5,  0, -5,
    0,  0,  5,  5,  5,  5,  0, -5,
  -10,  5,  5,  5,  5,  5,  0,-10,
  -10,  0,  5,  0,  0,  0,  0,-10,
  -20,-10,-10, -5, -5,-10,-10,-20
];

const PST_KING_MID = [
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -30,-40,-40,-50,-50,-40,-40,-30,
  -20,-30,-30,-40,-40,-30,-30,-20,
  -10,-20,-20,-20,-20,-20,-20,-10,
   20, 20,  0,  0,  0,  0, 20, 20,
   20, 30, 10,  0,  0, 10, 30, 20
];

const PST_KING_END = [
  -50,-40,-30,-20,-20,-30,-40,-50,
  -30,-20,-10,  0,  0,-10,-20,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 30, 40, 40, 30,-10,-30,
  -30,-10, 20, 30, 30, 20,-10,-30,
  -30,-30,  0,  0,  0,  0,-30,-30,
  -50,-30,-30,-30,-30,-30,-30,-50
];

function evaluateBoard(boardStr: string): number {
  let wNonKingMat = 0;
  let bNonKingMat = 0;
  let wScore = 0;
  let bScore = 0;

  for (let i = 0; i < 64; i++) {
    const ch = boardStr[i];
    if (ch === '.') continue;
    const isW = ch >= 'A' && ch <= 'Z';
    const t = ch.toLowerCase() as ChessPieceType;
    const val = PIECE_VALUES[t];
    const pstIdx = isW ? i : (7 - Math.floor(i / 8)) * 8 + (i % 8);
    let pst = 0;
    if (t === 'p') pst = PST_PAWN[pstIdx];
    else if (t === 'n') pst = PST_KNIGHT[pstIdx];
    else if (t === 'b') pst = PST_BISHOP[pstIdx];
    else if (t === 'r') pst = PST_ROOK[pstIdx];
    else if (t === 'q') pst = PST_QUEEN[pstIdx];
    if (t !== 'k') {
      if (isW) wNonKingMat += val;
      else bNonKingMat += val;
    }
    if (isW) wScore += val + pst;
    else bScore += val + pst;
  }

  const isEndgame = wNonKingMat <= 1300 && bNonKingMat <= 1300;
  const wKingSq = boardStr.indexOf('K');
  const bKingSq = boardStr.indexOf('k');
  if (wKingSq >= 0) {
    wScore += isEndgame ? PST_KING_END[wKingSq] : PST_KING_MID[wKingSq];
  }
  if (bKingSq >= 0) {
    const idx = (7 - Math.floor(bKingSq / 8)) * 8 + (bKingSq % 8);
    bScore += isEndgame ? PST_KING_END[idx] : PST_KING_MID[idx];
  }

  // Slight bishop pair bonus
  let wB = 0;
  let bB = 0;
  for (let i = 0; i < 64; i++) {
    if (boardStr[i] === 'B') wB++;
    else if (boardStr[i] === 'b') bB++;
  }
  if (wB >= 2) wScore += 30;
  if (bB >= 2) bScore += 30;

  return wScore - bScore;
}

function scoreMoveOrdering(st: ChessGameState, m: ChessMove): number {
  let s = 0;
  const mover = st.boardStr[m.from];
  const moverType = getPieceType(mover);
  if (m.capturedChar) {
    const capType = getPieceType(m.capturedChar);
    const victimVal = capType ? PIECE_VALUES[capType] : 100;
    const attackerVal = moverType ? PIECE_VALUES[moverType] : 100;
    s += 10000 + victimVal * 10 - attackerVal;
  }
  if (m.promo) {
    s += 8000 + PIECE_VALUES[m.promo];
  }
  if (m.isCastle) {
    s += 500;
  }
  // Center preference
  const r = Math.floor(m.to / 8);
  const c = m.to % 8;
  if (r >= 2 && r <= 5 && c >= 2 && c <= 5) s += 20;
  return s;
}

function orderMoves(st: ChessGameState, moves: ChessMove[]): ChessMove[] {
  return [...moves].sort((a, b) => scoreMoveOrdering(st, b) - scoreMoveOrdering(st, a));
}

function quiescence(
  st: ChessGameState,
  alpha: number,
  beta: number,
  maximizingWhite: boolean,
  qDepth: number,
  deadline: number
): number {
  const standPat = evaluateBoard(st.boardStr);
  if (qDepth <= 0 || Date.now() > deadline) return standPat;

  if (maximizingWhite) {
    if (standPat >= beta) return beta;
    if (standPat > alpha) alpha = standPat;
    const captures = orderMoves(
      st,
      generateLegalMoves(st).filter((m) => Boolean(m.capturedChar || m.promo))
    );
    for (let i = 0; i < captures.length; i++) {
      const next = applyChessMove(st, captures[i], true);
      const score = quiescence(next, alpha, beta, false, qDepth - 1, deadline);
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  } else {
    if (standPat <= alpha) return alpha;
    if (standPat < beta) beta = standPat;
    const captures = orderMoves(
      st,
      generateLegalMoves(st).filter((m) => Boolean(m.capturedChar || m.promo))
    );
    for (let i = 0; i < captures.length; i++) {
      const next = applyChessMove(st, captures[i], true);
      const score = quiescence(next, alpha, beta, true, qDepth - 1, deadline);
      if (score <= alpha) return alpha;
      if (score < beta) beta = score;
    }
    return beta;
  }
}

function alphaBeta(
  st: ChessGameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean,
  qMax: number,
  deadline: number
): number {
  if (st.halfmove >= 100 || isInsufficientMaterial(st.boardStr)) {
    return 0;
  }
  const legal = generateLegalMoves(st);
  if (legal.length === 0) {
    const board = st.boardStr.split('');
    if (isInCheck(board, st.turn)) {
      // Prefer faster checkmate
      return st.turn === 'w' ? -90000 - depth * 100 : 90000 + depth * 100;
    }
    return 0; // Stalemate
  }

  if (depth <= 0 || Date.now() > deadline) {
    if (qMax > 0 && Date.now() <= deadline) {
      return quiescence(st, alpha, beta, maximizingWhite, qMax, deadline);
    }
    return evaluateBoard(st.boardStr);
  }

  const ordered = orderMoves(st, legal);
  if (maximizingWhite) {
    let best = -Infinity;
    for (let i = 0; i < ordered.length; i++) {
      const next = applyChessMove(st, ordered[i], true);
      const val = alphaBeta(next, depth - 1, alpha, beta, false, qMax, deadline);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < ordered.length; i++) {
      const next = applyChessMove(st, ordered[i], true);
      const val = alphaBeta(next, depth - 1, alpha, beta, true, qMax, deadline);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function pickBestChessMove(
  st: ChessGameState,
  difficulty: ChessDifficulty
): ChessMove | null {
  const legal = generateLegalMoves(st);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  const isMaxWhite = st.turn === 'w';
  const ordered = orderMoves(st, legal);
  const deadline = Date.now() + (difficulty === 'hard' ? 420 : difficulty === 'medium' ? 200 : 80);

  if (difficulty === 'easy') {
    // Beginner-friendly: depth 1 greedy + friendly noise, picks randomly among top 3 moves
    const scored = ordered.map((m) => {
      const next = applyChessMove(st, m, true);
      const raw = evaluateBoard(next.boardStr);
      const perspective = isMaxWhite ? raw : -raw;
      const noise = (Math.random() - 0.5) * 140;
      return { m, score: perspective + noise };
    });
    scored.sort((a, b) => b.score - a.score);
    const pool = scored.slice(0, Math.min(3, scored.length));
    return pool[Math.floor(Math.random() * pool.length)].m;
  }

  const depth = difficulty === 'hard' ? 3 : 2;
  const qMax = difficulty === 'hard' ? 3 : 2;
  const jitter = difficulty === 'medium' ? 10 : 3;

  let bestMove = ordered[0];
  let bestPerspectiveScore = -Infinity;

  for (let i = 0; i < ordered.length; i++) {
    const m = ordered[i];
    const next = applyChessMove(st, m, true);
    const val = alphaBeta(
      next,
      depth - 1,
      -Infinity,
      Infinity,
      next.turn === 'w',
      qMax,
      deadline
    );
    const perspective = isMaxWhite ? val : -val;
    const tieBroken = perspective + (Math.random() - 0.5) * jitter;
    if (tieBroken > bestPerspectiveScore) {
      bestPerspectiveScore = tieBroken;
      bestMove = m;
    }
  }

  return bestMove;
}

// =========================================================================
// STAUNTON-STYLE SVG CHESS PIECES (Crisp vector on all devices & OSes)
// =========================================================================

export function getChessPieceSvg(ch: string): string {
  if (!ch || ch === '.') return '';
  const isW = ch >= 'A' && ch <= 'Z';
  const t = ch.toLowerCase() as ChessPieceType;
  const fill = isW ? '#FFFDF7' : '#1E293B';
  const stroke = isW ? '#1E293B' : '#0F172A';
  const accent = isW ? '#1E293B' : '#CBD5E1';

  let inner = '';
  if (t === 'p') {
    inner = `
      <circle cx="22.5" cy="13" r="4.5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      <path d="M16.5 23 C16.5 18.5 28.5 18.5 28.5 23 C28.5 25.5 26 27 25 28.5 L28 33 L17 33 L20 28.5 C19 27 16.5 25.5 16.5 23 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="13" y="33" width="19" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
    `;
  } else if (t === 'r') {
    inner = `
      <path d="M13 10 H17 V13 H20.5 V10 H24.5 V13 H28 V10 H32 V16.5 L29 19 V31 L32 33.5 V37.5 H13 V33.5 L16 31 V19 L13 16.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="16" y1="19" x2="29" y2="19" stroke="${accent}" stroke-width="1.3"/>
      <line x1="16" y1="31" x2="29" y2="31" stroke="${accent}" stroke-width="1.3"/>
    `;
  } else if (t === 'n') {
    inner = `
      <path d="M14 37.5 H32 V33.5 L29.5 31 C31.5 25 31 15 24 10.5 L22 8 L20.5 11.5 C17 12.5 13.5 16.5 13 21.5 C13 22.8 14.2 23.5 15.8 23.5 L19.5 21.5 C19.5 24.5 17 27.5 14.5 31 L14 33.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <circle cx="19" cy="16.5" r="1.3" fill="${accent}"/>
      <path d="M25.5 13.5 C28 17.5 28 24 26.5 29" fill="none" stroke="${accent}" stroke-width="1.3" stroke-linecap="round"/>
    `;
  } else if (t === 'b') {
    inner = `
      <circle cx="22.5" cy="8.5" r="2.3" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>
      <path d="M22.5 11.2 C16.5 14.5 14.5 21.5 17.5 28 L15.5 32.5 H29.5 L27.5 28 C30.5 21.5 28.5 14.5 22.5 11.2 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="19.5" y1="21.5" x2="25.5" y2="17" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="22.5" y1="16.5" x2="22.5" y2="22" stroke="${accent}" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="13" y="33" width="19" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
    `;
  } else if (t === 'q') {
    inner = `
      <circle cx="10.5" cy="13" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
      <circle cx="16.5" cy="9.5" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
      <circle cx="22.5" cy="8" r="2.1" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
      <circle cx="28.5" cy="9.5" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
      <circle cx="34.5" cy="13" r="2" fill="${fill}" stroke="${stroke}" stroke-width="1.4"/>
      <path d="M11 15 L15.5 27 L17 11.5 L21 26 L22.5 10.5 L24 26 L28 11.5 L29.5 27 L34 15 L30 31.5 H15 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.7" stroke-linejoin="round"/>
      <rect x="13.5" y="32.5" width="18" height="4.8" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
    `;
  } else if (t === 'k') {
    inner = `
      <line x1="22.5" y1="6.5" x2="22.5" y2="13.5" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="19" y1="9.5" x2="26" y2="9.5" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M22.5 13.5 C16.5 13.5 11.5 17.5 12.5 23 C13.2 26.8 15.5 29.5 16 32 H29 C29.5 29.5 31.8 26.8 32.5 23 C33.5 17.5 28.5 13.5 22.5 13.5 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M16.5 27.5 Q22.5 25 28.5 27.5" fill="none" stroke="${accent}" stroke-width="1.4"/>
      <rect x="13.5" y="32.5" width="18" height="4.8" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
    `;
  }

  return `<svg viewBox="0 0 45 45" style="width:86%; height:86%; display:block; pointer-events:none; filter:drop-shadow(0 1px 1.5px rgba(0,0,0,0.28));">${inner}</svg>`;
}
