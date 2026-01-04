import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Chess, Square } from 'chess.js';
import MatrixBackground from './components/MatrixBackground';
import ChessBoard from './components/ChessBoard';
import GameHUD from './components/GameHUD';
import { Difficulty, GameMode, TimeState, LogEntry, PlayerColor } from './types';
import { evaluateBoardState, searchBestMove, getOpeningBookMove } from './services/engine';
import { playSound } from './services/audio';

const INITIAL_TIME = 5 * 60;

const App: React.FC = () => {
  // Game State
  // We use a ref for the chess instance to mutate it, but a state for FEN to trigger re-renders
  const chessRef = useRef(new Chess());
  const [fen, setFen] = useState(chessRef.current.fen());
  const [boardOrientation, setBoardOrientation] = useState<PlayerColor>('w');
  
  // Gameplay State
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [mode, setMode] = useState<GameMode>('ai');
  const [turn, setTurn] = useState<PlayerColor>('w');
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [hintSquares, setHintSquares] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{from: string, to: string} | null>(null);
  
  // Status State
  const [timeRemaining, setTimeRemaining] = useState<TimeState>({ w: INITIAL_TIME, b: INITIAL_TIME });
  const [isGameOver, setIsGameOver] = useState(false);
  const [statusMessage, setStatusMessage] = useState('System Ready. Awaiting Input...');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [moveHistory, setMoveHistory] = useState<string[]>([]);
  const [evalScore, setEvalScore] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Refs for intervals/timers
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // --- Helpers ---

  const addLog = useCallback((msg: string) => {
    setLogs(prev => [...prev, {
      id: Date.now(),
      time: new Date().toLocaleTimeString(),
      message: msg
    }]);
    // Scroll to bottom logic handled in component via useEffect usually, or CSS
    setTimeout(() => {
        const el = document.getElementById('log-end');
        el?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }, []);

  const checkGameState = useCallback(() => {
    const game = chessRef.current;
    if (game.isCheckmate()) {
      setIsGameOver(true);
      setStatusMessage("CHECKMATE. Game Over.");
      addLog(`Result: ${game.turn() === 'w' ? "0-1" : "1-0"}`);
      if (soundEnabled) playSound('gameover');
      return true;
    } else if (game.isDraw()) {
      setIsGameOver(true);
      setStatusMessage("DRAW DETECTED.");
      addLog("Result: 1/2-1/2");
      return true;
    } else if (game.isCheck()) {
      setStatusMessage("WARNING: King in Check");
      if (soundEnabled) playSound('check');
    } else {
      setStatusMessage(game.turn() === 'w' ? "White's Turn" : "Black's Turn");
    }
    return false;
  }, [addLog, soundEnabled]);

  const updateStats = useCallback(() => {
    const game = chessRef.current;
    setFen(game.fen());
    setTurn(game.turn());
    setMoveHistory(game.history());
    setEvalScore(evaluateBoardState(game));
  }, []);

  const handleMove = useCallback((source: string, target: string) => {
    const game = chessRef.current;
    try {
      const move = game.move({
        from: source,
        to: target,
        promotion: 'q' // always promote to queen for simplicity
      });

      if (move) {
        setLastMove({ from: move.from, to: move.to });
        setHintSquares([]);
        setSelectedSquare(null);
        if (soundEnabled) playSound(move.captured ? 'capture' : 'move');
        
        const san = move.san;
        const player = move.color === 'w' ? 'White' : 'Black';
        if (mode === 'ai' && move.color === 'w') {
           addLog(`You played: ${san}`);
        } else if (mode === 'ai' && move.color === 'b') {
           addLog(`GM 3000 plays: ${san}`);
        } else {
           addLog(`${player} plays: ${san}`);
        }

        updateStats();
        
        if (!checkGameState()) {
          // Continue game
        }
        return true;
      }
    } catch (e) {
      return false;
    }
    return false;
  }, [mode, soundEnabled, addLog, updateStats, checkGameState]);

  // --- AI Logic ---

  useEffect(() => {
    if (mode === 'ai' && turn === 'b' && !isGameOver) {
      // Small delay for realism
      const timer = setTimeout(() => {
        const game = chessRef.current;
        let move = getOpeningBookMove(game);
        if (!move) {
            move = searchBestMove(game, difficulty);
        }
        
        if (move) {
          handleMove(move.from, move.to);
          if (game.isCheck()) {
              addLog("GM 3000: You are exposed.");
          }
        }
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [fen, mode, turn, isGameOver, difficulty, handleMove, addLog]);

  // --- Timer Logic ---

  useEffect(() => {
    if (isGameOver) {
        if (timerRef.current) clearInterval(timerRef.current);
        return;
    }

    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        const next = { ...prev };
        if (turn === 'w') next.w -= 1;
        else next.b -= 1;

        if (next.w <= 0 || next.b <= 0) {
            setIsGameOver(true);
            const loser = next.w <= 0 ? 'White' : 'Black';
            setStatusMessage(`${loser} ran out of time.`);
            addLog(`Clock Flag: ${loser} loses on time.`);
            if (timerRef.current) clearInterval(timerRef.current);
            return prev; // stop updating
        }
        return next;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [turn, isGameOver, addLog]);

  // --- User Interactions ---

  const onSquareClick = (square: Square) => {
    if (isGameOver) return;
    if (mode === 'ai' && turn === 'b') return; // Not user turn

    if (selectedSquare === square) {
      setSelectedSquare(null);
      return;
    }

    if (selectedSquare) {
      const success = handleMove(selectedSquare, square);
      if (!success) {
         // If move invalid, check if clicking another own piece
         const piece = chessRef.current.get(square);
         if (piece && piece.color === turn) {
             setSelectedSquare(square);
         } else {
             setSelectedSquare(null);
         }
      }
    } else {
      const piece = chessRef.current.get(square);
      if (piece && piece.color === turn) {
        setSelectedSquare(square);
      }
    }
  };

  const resetGame = () => {
    chessRef.current = new Chess();
    setFen(chessRef.current.fen());
    setTurn('w');
    setIsGameOver(false);
    setTimeRemaining({ w: INITIAL_TIME, b: INITIAL_TIME });
    setLogs([]);
    setMoveHistory([]);
    setLastMove(null);
    setHintSquares([]);
    setSelectedSquare(null);
    setEvalScore(0);
    setStatusMessage('System Reset. New Game initialized.');
    addLog('System Reset. New Game initialized.');
    if (soundEnabled) playSound('move');
  };

  const undoMove = () => {
    if (isGameOver) return;
    const game = chessRef.current;
    
    const undoCount = mode === 'ai' ? 2 : 1;
    // Check if we can undo
    if (game.history().length < undoCount) return;

    for (let i = 0; i < undoCount; i++) game.undo();
    
    updateStats();
    setLastMove(null);
    setHintSquares([]);
    setSelectedSquare(null);
    addLog('Move undone.');
  };

  const flipBoard = () => {
    setBoardOrientation(prev => prev === 'w' ? 'b' : 'w');
  };

  const suggestMove = () => {
      if (isGameOver) return;
      const game = chessRef.current;
      // Use AI to find best move for current player
      // We temporarily need to treat it as if we are the AI searching
      // Note: searchBestMove calculates for current turn
      // We can use the 'hard' setting for hints
      const move = getOpeningBookMove(game) || searchBestMove(game, 'hard');
      if (move) {
          setHintSquares([move.from, move.to]);
          addLog(`Hint: ${move.san}`);
      }
  };

  const exportPGN = () => {
      const pgn = chessRef.current.pgn();
      navigator.clipboard.writeText(pgn).then(() => {
          addLog("PGN copied to clipboard.");
      }).catch(() => {
          addLog("Clipboard access denied.");
      });
  };

  const toggleMode = () => {
      setMode(prev => {
          const newMode = prev === 'ai' ? 'pvp' : 'ai';
          addLog(`${newMode === 'ai' ? 'AI' : '2 Player'} mode engaged.`);
          return newMode;
      });
  };

  const toggleSound = () => setSoundEnabled(prev => !prev);

  // Initial Log
  useEffect(() => {
    addLog("GM 3000 Neural Net Loaded.");
    addLog("Target: Human User");
  }, [addLog]);

  return (
    <div className="relative w-screen h-screen flex flex-col items-center justify-center p-4">
      <MatrixBackground />
      
      <div className="z-10 flex flex-col lg:flex-row gap-6 bg-[rgba(0,10,0,0.85)] p-6 border border-[#0f0] box-glow backdrop-blur-sm rounded-sm max-h-full overflow-y-auto lg:overflow-visible">
        <ChessBoard 
            game={chessRef.current}
            boardOrientation={boardOrientation}
            onSquareClick={onSquareClick}
            selectedSquare={selectedSquare}
            lastMove={lastMove}
            hintSquares={hintSquares}
        />
        
        <GameHUD 
            statusMessage={statusMessage}
            timeRemaining={timeRemaining}
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            mode={mode}
            toggleMode={toggleMode}
            soundEnabled={soundEnabled}
            toggleSound={toggleSound}
            evalScore={evalScore}
            logs={logs}
            moveHistory={moveHistory}
            onReset={resetGame}
            onFlip={flipBoard}
            onUndo={undoMove}
            onHint={suggestMove}
            onExport={exportPGN}
        />
      </div>
    </div>
  );
};

export default App;