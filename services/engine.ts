import { Chess, Move, Square } from 'chess.js';
import { Difficulty, AIConfig, MoveCandidate } from '../types';

export const PIECE_VALUES: Record<string, number> = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

const PST: Record<string, number[]> = {
    p: [
        0, 0, 0, 0, 0, 0, 0, 0,
        50, 50, 50, 50, 50, 50, 50, 50,
        10, 10, 20, 30, 30, 20, 10, 10,
        5, 5, 10, 25, 25, 10, 5, 5,
        0, 0, 0, 20, 20, 0, 0, 0,
        5, -5, -10, 0, 0, -10, -5, 5,
        5, 10, 10, -20, -20, 10, 10, 5,
        0, 0, 0, 0, 0, 0, 0, 0
    ],
    n: [
        -50, -40, -30, -30, -30, -30, -40, -50,
        -40, -20, 0, 0, 0, 0, -20, -40,
        -30, 0, 10, 15, 15, 10, 0, -30,
        -30, 5, 15, 20, 20, 15, 5, -30,
        -30, 0, 15, 20, 20, 15, 0, -30,
        -30, 5, 10, 15, 15, 10, 5, -30,
        -40, -20, 0, 5, 5, 0, -20, -40,
        -50, -40, -30, -30, -30, -30, -40, -50
    ],
    b: [
        -20, -10, -10, -10, -10, -10, -10, -20,
        -10, 0, 0, 0, 0, 0, 0, -10,
        -10, 0, 5, 10, 10, 5, 0, -10,
        -10, 5, 5, 10, 10, 5, 5, -10,
        -10, 0, 10, 10, 10, 10, 0, -10,
        -10, 10, 10, 10, 10, 10, 10, -10,
        -10, 5, 0, 0, 0, 0, 5, -10,
        -20, -10, -10, -10, -10, -10, -10, -20
    ],
    r: [
        0, 0, 0, 5, 5, 0, 0, 0,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        -5, 0, 0, 0, 0, 0, 0, -5,
        5, 10, 10, 10, 10, 10, 10, 5,
        0, 0, 0, 0, 0, 0, 0, 0
    ],
    q: [
        -20, -10, -10, -5, -5, -10, -10, -20,
        -10, 0, 0, 0, 0, 0, 0, -10,
        -10, 0, 5, 5, 5, 5, 0, -10,
        -5, 0, 5, 5, 5, 5, 0, -5,
        0, 0, 5, 5, 5, 5, 0, -5,
        -10, 5, 5, 5, 5, 5, 0, -10,
        -10, 0, 5, 0, 0, 0, 0, -10,
        -20, -10, -10, -5, -5, -10, -10, -20
    ],
    k: [
        -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30,
        -30, -40, -40, -50, -50, -40, -40, -30,
        -20, -30, -30, -40, -40, -30, -30, -20,
        -10, -20, -20, -20, -20, -20, -20, -10,
        20, 20, 0, 0, 0, 0, 20, 20,
        20, 30, 10, 0, 0, 10, 30, 20
    ],
    k_end: [
        -50, -40, -30, -20, -20, -30, -40, -50,
        -30, -20, -10, 0, 0, -10, -20, -30,
        -30, -10, 20, 30, 30, 20, -10, -30,
        -30, -10, 30, 40, 40, 30, -10, -30,
        -30, -10, 30, 40, 40, 30, -10, -30,
        -30, -10, 20, 30, 30, 20, -10, -30,
        -30, -30, 0, 0, 0, 0, -30, -30,
        -50, -30, -30, -30, -30, -30, -30, -50
    ]
};

const DIFFICULTY_SETTINGS: Record<Difficulty, AIConfig> = {
    easy: { depth: 1, randomness: 0.35 },
    medium: { depth: 2, randomness: 0.15 },
    hard: { depth: 3, randomness: 0 }
};

const OPENING_BOOK = [
    { name: "Ruy Lopez", moves: ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6"] },
    { name: "Italian Game", moves: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6"] },
    { name: "Queen's Gambit", moves: ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5"] },
    { name: "English Opening", moves: ["c4", "e5", "Nc3", "Nf6", "g3", "d5"] },
    { name: "Sicilian Defense", moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"] }
];

const VALUE_TOLERANCE = 10;

function isEndgame(game: Chess): boolean {
    const board = game.board();
    let queens = 0;
    let minorMajor = 0;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = board[r][c];
            if (!p) continue;
            if (p.type === 'q') queens++;
            if (['r', 'b', 'n'].includes(p.type)) minorMajor++;
        }
    }
    return queens <= 1 || minorMajor <= 4;
}

export function evaluateBoardState(game: Chess): number {
    const board = game.board();
    const endgame = isEndgame(game);
    let score = 0;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = board[r][c];
            if (!piece) continue;
            let idx = r * 8 + c;
            let val = PIECE_VALUES[piece.type];
            const table = (piece.type === 'k' && endgame) ? PST.k_end : PST[piece.type];
            // If table exists, add positional value
            // Note: In 1D array of 64, index 0 is a8, 63 is h1.
            // But we iterate r 0->7 (rank 8->1).
            // chess.js board[0][0] is a8.
            // For white, we use index as is. For black, mirror.
            const tableIndex = piece.color === 'w' ? idx : 63 - idx;
            
            if (table) {
                val += table[tableIndex];
            }
            score += piece.color === 'w' ? val : -val;
        }
    }
    return score;
}

function minimax(depth: number, game: Chess, alpha: number, beta: number, maximizingPlayer: boolean): number {
    if (depth === 0 || game.isGameOver()) {
        if (game.isCheckmate()) {
            return game.turn() === 'w' ? -999999 : 999999;
        }
        if (game.isDraw()) return 0;
        return evaluateBoardState(game);
    }

    const moves = game.moves();
    if (maximizingPlayer) {
        let maxEval = -Infinity;
        for (const move of moves) {
            game.move(move);
            const evalScore = minimax(depth - 1, game, alpha, beta, false);
            game.undo();
            maxEval = Math.max(maxEval, evalScore);
            alpha = Math.max(alpha, evalScore);
            if (beta <= alpha) break;
        }
        return maxEval;
    } else {
        let minEval = Infinity;
        for (const move of moves) {
            game.move(move);
            const evalScore = minimax(depth - 1, game, alpha, beta, true);
            game.undo();
            minEval = Math.min(minEval, evalScore);
            beta = Math.min(beta, evalScore);
            if (beta <= alpha) break;
        }
        return minEval;
    }
}

function shuffleArray<T>(arr: T[]) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}

export function getOpeningBookMove(game: Chess): Move | null {
    const history = game.history();
    for (const line of OPENING_BOOK) {
        if (history.length < line.moves.length) {
            let match = true;
            for (let i = 0; i < history.length; i++) {
                if (history[i] !== line.moves[i]) { match = false; break; }
            }
            if (match) {
                const san = line.moves[history.length];
                // chess.js 1.0 vs 0.10: .moves({ verbose: true }) is stable in newer,
                // but types might be tricky. Using string matching.
                const legalMoves = game.moves({ verbose: true });
                const found = legalMoves.find(m => m.san === san);
                if (found) return found;
            }
        }
    }
    return null;
}

export function searchBestMove(game: Chess, difficulty: Difficulty): Move | null {
    const { depth, randomness } = DIFFICULTY_SETTINGS[difficulty];
    const clone = new Chess(game.fen());
    const candidates: MoveCandidate[] = [];
    const maximizing = clone.turn() === 'w';
    const moves = clone.moves({ verbose: true });
    
    shuffleArray(moves);
    
    let target = maximizing ? -Infinity : Infinity;

    for (const move of moves) {
        clone.move(move.san);
        const value = minimax(depth - 1, clone, -Infinity, Infinity, !maximizing);
        clone.undo();

        if (maximizing) {
            if (value > target) {
                target = value;
                candidates.length = 0;
                candidates.push({ move, value });
            } else if (Math.abs(value - target) < VALUE_TOLERANCE) {
                candidates.push({ move, value });
            }
        } else {
            if (value < target) {
                target = value;
                candidates.length = 0;
                candidates.push({ move, value });
            } else if (Math.abs(value - target) < VALUE_TOLERANCE) {
                candidates.push({ move, value });
            }
        }
    }

    if (!candidates.length) return null;

    if (Math.random() < randomness && candidates.length > 1) {
        return candidates[Math.floor(Math.random() * candidates.length)].move;
    }
    return candidates[0].move;
}