import React from 'react';
import { Chess, Square } from 'chess.js';
import { PlayerColor } from '../types';

interface ChessBoardProps {
  game: Chess;
  boardOrientation: PlayerColor;
  onSquareClick: (square: Square) => void;
  selectedSquare: Square | null;
  lastMove: { from: string; to: string } | null;
  hintSquares: string[];
}

const PIECE_UNICODE: Record<string, string> = {
  'p': '♟', 'r': '♜', 'n': '♞', 'b': '♝', 'q': '♛', 'k': '♚',
  'P': '♙', 'R': '♖', 'N': '♘', 'B': '♗', 'Q': '♕', 'K': '♔'
};

const ChessBoard: React.FC<ChessBoardProps> = ({ 
  game, 
  boardOrientation, 
  onSquareClick, 
  selectedSquare, 
  lastMove,
  hintSquares 
}) => {
  const board = game.board();

  // Create an array of 64 squares based on orientation
  const squares = [];
  for (let i = 0; i < 64; i++) {
    const idx = boardOrientation === 'w' ? i : 63 - i;
    const rankIndex = Math.floor(idx / 8); // 0 to 7
    const fileIndex = idx % 8; // 0 to 7
    
    // chess.js board is board[rank][file], rank 0 is 8th rank
    const piece = board[rankIndex][fileIndex];
    
    // Rank number (8 to 1) and File letter (a to h)
    const rankNum = 8 - rankIndex;
    const fileChar = String.fromCharCode(97 + fileIndex);
    const squareName = `${fileChar}${rankNum}` as Square;
    
    const isLight = (rankIndex + fileIndex) % 2 === 0;

    const isSelected = selectedSquare === squareName;
    const isLastMove = lastMove && (lastMove.from === squareName || lastMove.to === squareName);
    const isHint = hintSquares.includes(squareName);

    squares.push(
      <div
        key={squareName}
        onClick={() => onSquareClick(squareName)}
        className={`
          w-full h-full relative flex justify-center items-center cursor-pointer transition-colors duration-150
          ${isLight ? 'bg-[#111]' : 'bg-black'}
          ${isSelected ? 'bg-[#053305] selected-glow' : ''}
          ${isLastMove ? 'bg-[rgba(255,255,0,0.15)] border border-dashed border-yellow-500' : ''}
          ${isHint ? 'hint-glow border border-[rgba(0,255,255,0.4)]' : ''}
          square-glow
        `}
      >
        {piece && (
          <span 
            className={`
              relative z-10 font-bold select-none leading-none text-4xl sm:text-5xl pb-1
              ${piece.color === 'w' ? 'text-white' : 'text-[#0f0] drop-shadow-[0_0_5px_#0f0]'}
            `}
          >
             {piece.color === 'w' 
               ? PIECE_UNICODE[piece.type.toUpperCase()] 
               : PIECE_UNICODE[piece.type]
             }
          </span>
        )}
        
        {/* Coordinate Labels - Only on edges */}
        {fileIndex === 0 && (
          <span className="absolute left-0.5 top-0.5 text-[10px] text-gray-500 pointer-events-none font-sans">
            {rankNum}
          </span>
        )}
        {rankIndex === 7 && (
          <span className="absolute right-0.5 bottom-0 text-[10px] text-gray-500 pointer-events-none font-sans">
            {fileChar}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-8 grid-rows-8 border-2 border-[#0f0] w-[80vw] h-[80vw] max-w-[480px] max-h-[480px]">
      {squares}
    </div>
  );
};

export default ChessBoard;