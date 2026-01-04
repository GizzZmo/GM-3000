import React from 'react';
import { Difficulty, GameMode, TimeState, LogEntry } from '../types';

interface GameHUDProps {
  statusMessage: string;
  timeRemaining: TimeState;
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  mode: GameMode;
  toggleMode: () => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  evalScore: number;
  logs: LogEntry[];
  moveHistory: string[];
  onReset: () => void;
  onFlip: () => void;
  onUndo: () => void;
  onHint: () => void;
  onExport: () => void;
}

const formatTime = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60).toString().padStart(2, '0');
  const s = (total % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const GameHUD: React.FC<GameHUDProps> = ({
  statusMessage,
  timeRemaining,
  difficulty,
  setDifficulty,
  mode,
  toggleMode,
  soundEnabled,
  toggleSound,
  evalScore,
  logs,
  moveHistory,
  onReset,
  onFlip,
  onUndo,
  onHint,
  onExport
}) => {
  // Calculate Evaluation Bar Width
  const EVAL_BAR_CENTER = 50;
  const clampedScore = Math.max(-2500, Math.min(2500, evalScore)); // Clamp logic similar to original but slightly wider range for visuals
  let percent = EVAL_BAR_CENTER + (clampedScore / 50); // Original logic: score / 50 added to 50
  percent = Math.max(5, Math.min(95, percent));

  return (
    <div className="w-full lg:w-[320px] flex flex-col gap-4 text-xs sm:text-sm">
      
      {/* Header Info */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold border-b border-[#0f0] pb-2 mb-2 text-glow">
          GM 3000 <span className="text-xs align-middle">v16.0</span>
        </h1>
        <div className="text-white min-h-[40px] mb-4 text-sm font-semibold animate-pulse">
          {statusMessage}
        </div>
        
        {/* Eval Bar */}
        <div className="w-full h-3 bg-[#333] relative mb-1 border border-[#053305]">
          <div 
            className="h-full bg-[#0f0] transition-all duration-500 ease-in-out" 
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="text-[10px] text-right text-gray-400 mb-4">MATERIAL EVALUATION</div>

        {/* Controls */}
        <div className="grid grid-cols-3 gap-2 mb-2">
            <select 
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as Difficulty)}
              className="bg-black border border-[#0f0] text-[#0f0] p-2 cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#0f0] uppercase"
            >
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <button onClick={toggleMode} className="bg-black border border-[#0f0] text-[#0f0] p-2 hover:bg-[#0f0] hover:text-black transition-all uppercase font-bold btn-glow truncate">
              {mode === 'ai' ? 'VS AI' : 'VS P2'}
            </button>
            <button onClick={toggleSound} className="bg-black border border-[#0f0] text-[#0f0] p-2 hover:bg-[#0f0] hover:text-black transition-all uppercase font-bold btn-glow truncate">
              {soundEnabled ? 'SND:ON' : 'SND:OFF'}
            </button>
        </div>

        {/* Clocks */}
        <div className="flex justify-between items-center text-sm font-mono border-b border-[#053305] pb-4 mb-2">
            <div className="flex items-center gap-2">
                <span>White ⏱</span>
                <span className={timeRemaining.w < 30 ? "text-red-500 animate-pulse" : ""}>{formatTime(timeRemaining.w)}</span>
            </div>
            <div className="flex items-center gap-2">
                <span>Black ⏱</span>
                <span className={timeRemaining.b < 30 ? "text-red-500 animate-pulse" : ""}>{formatTime(timeRemaining.b)}</span>
            </div>
        </div>
      </div>

      {/* Move History */}
      <div className="h-24 overflow-y-auto bg-black border border-[#053305] p-2 font-mono text-xs custom-scrollbar">
        {moveHistory.length === 0 ? (
           <div className="text-gray-600">No moves recorded.</div>
        ) : (
          <div className="grid grid-cols-2 gap-x-2">
              {moveHistory.map((move, index) => {
                 if (index % 2 === 0) {
                     return (
                         <div key={index} className="flex gap-2">
                            <span className="text-gray-500 w-4 text-right">{(index/2)+1}.</span>
                            <span>{move}</span>
                            <span>{moveHistory[index+1] || ''}</span>
                         </div>
                     )
                 }
                 return null;
              })}
          </div>
        )}
      </div>

      {/* Logs */}
      <div className="flex-grow min-h-[150px] max-h-[200px] overflow-y-auto bg-black border border-[#053305] p-2 font-mono text-xs custom-scrollbar">
          {logs.map((log) => (
              <div key={log.id} className="mb-1">
                  <span className="text-gray-600">[{log.time}]</span> <span className="text-[#0f0]">{log.message}</span>
              </div>
          ))}
          <div id="log-end" />
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        <button onClick={onReset} className="col-span-1 bg-black border border-[#0f0] text-[#0f0] p-2 text-[10px] sm:text-xs hover:bg-[#0f0] hover:text-black transition-all uppercase font-bold btn-glow">Reset</button>
        <button onClick={onFlip} className="col-span-1 bg-black border border-[#0f0] text-[#0f0] p-2 text-[10px] sm:text-xs hover:bg-[#0f0] hover:text-black transition-all uppercase font-bold btn-glow">Flip</button>
        <button onClick={onUndo} className="col-span-1 bg-black border border-[#0f0] text-[#0f0] p-2 text-[10px] sm:text-xs hover:bg-[#0f0] hover:text-black transition-all uppercase font-bold btn-glow">Undo</button>
        <button onClick={onHint} className="col-span-1 bg-black border border-[#0f0] text-[#0f0] p-2 text-[10px] sm:text-xs hover:bg-[#0f0] hover:text-black transition-all uppercase font-bold btn-glow">Hint</button>
        <button onClick={onExport} className="col-span-1 bg-black border border-[#0f0] text-[#0f0] p-2 text-[10px] sm:text-xs hover:bg-[#0f0] hover:text-black transition-all uppercase font-bold btn-glow">PGN</button>
      </div>

    </div>
  );
};

export default GameHUD;