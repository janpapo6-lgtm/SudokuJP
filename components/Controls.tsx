
import React, { useMemo } from 'react';
import { Theme, SudokuCell } from '../types';

interface ControlsProps {
  board: SudokuCell[][];
  onNumberClick: (n: number) => void;
  onErase: () => void;
  onToggleNote: () => void;
  onHint: () => void;
  isNoteMode: boolean;
  showErrors: boolean;
  onToggleErrors: () => void;
  onUndo: () => void;
  isHintLoading: boolean;
  theme: Theme;
  onOpenSettings: () => void;
  onNewGame: () => void;
}

const Controls: React.FC<ControlsProps> = ({ 
  board,
  onNumberClick, 
  onErase, 
  onToggleNote, 
  onHint,
  isNoteMode,
  showErrors,
  onToggleErrors,
  onUndo,
  isHintLoading,
  theme,
  onOpenSettings,
  onNewGame
}) => {
  const btnBase = `h-11 sm:h-14 flex flex-col items-center justify-center rounded-xl transition-all border shadow-sm active:scale-95 text-lg sm:text-xl font-light `;
  const themeClasses = theme === 'dark' 
    ? "bg-stone-800 hover:bg-stone-700 text-stone-200 border-stone-700" 
    : "bg-stone-200 hover:bg-stone-300 text-stone-800 border-stone-300";

  const numberCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    for (let i = 1; i <= 9; i++) counts[i] = 0;
    board.forEach(row => {
      row.forEach(cell => {
        if (cell.value) counts[cell.value]++;
      });
    });
    return counts;
  }, [board]);

  return (
    <div className="flex flex-col gap-4 sm:gap-6 w-full max-w-md mx-auto px-2 sm:px-0">
      {/* Number Pad */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => {
          const isCompleted = numberCounts[n] >= 9;
          return (
            <button
              key={n}
              onClick={() => onNumberClick(n)}
              className={`${btnBase} ${themeClasses} relative group ${isCompleted ? 'opacity-30 grayscale-[0.8]' : ''}`}
            >
              <span className="mb-0.5">{n}</span>
              <span className={`text-[7px] sm:text-[8px] absolute bottom-1 transition-opacity ${isCompleted ? 'text-green-500 font-bold opacity-100' : 'opacity-40'}`}>
                {numberCounts[n]}/9
              </span>
            </button>
          );
        })}
        <button
          onClick={onErase}
          title="Borrar (BackSpace)"
          className={`${btnBase} ${theme === 'dark' ? 'bg-stone-800 text-stone-400 border-stone-700' : 'bg-stone-200 text-stone-500 border-stone-300'}`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <button
          onClick={onUndo}
          className={`flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl border transition-colors ${
             theme === 'dark' ? "bg-stone-800/40 border-stone-700 text-stone-400" : "bg-stone-200 border-stone-300 text-stone-600"
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
          </svg>
          <span className="text-[8px] sm:text-[9px] uppercase tracking-wider">Deshacer</span>
        </button>

        <button
          onClick={onToggleNote}
          className={`flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl border transition-all ${
            isNoteMode 
              ? theme === 'dark' ? "bg-stone-200 text-stone-900 border-white" : "bg-stone-600 text-white border-stone-500"
              : theme === 'dark' ? "bg-stone-800/40 border-stone-700 text-stone-400" : "bg-stone-200 border-stone-300 text-stone-600"
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
          <span className="text-[8px] sm:text-[9px] uppercase tracking-wider">{isNoteMode ? "Notas On" : "Notas Off"}</span>
        </button>

        <button
          onClick={onHint}
          disabled={isHintLoading}
          className={`flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl border transition-colors disabled:opacity-50 ${
             theme === 'dark' ? "bg-stone-800/40 border-stone-700 text-stone-400" : "bg-stone-200 border-stone-300 text-stone-600"
          }`}
        >
          {isHintLoading ? (
            <div className={`animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 mb-1 ${theme === 'dark' ? 'border-stone-400' : 'border-stone-600'}`}></div>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          )}
          <span className="text-[8px] sm:text-[9px] uppercase tracking-wider">Pista</span>
        </button>

        <button
          onClick={onToggleErrors}
          className={`flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl border transition-all ${
            showErrors 
              ? theme === 'dark' ? "bg-stone-600 text-white border-stone-400" : "bg-stone-500 text-white border-stone-600"
              : theme === 'dark' ? "bg-stone-800/40 border-stone-700 text-stone-500" : "bg-stone-200 border-stone-300 text-stone-400"
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span className="text-[8px] sm:text-[9px] uppercase tracking-wider">{showErrors ? "Auto: On" : "Auto: Off"}</span>
        </button>

        <button
          onClick={onOpenSettings}
          className={`flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl border transition-colors ${
             theme === 'dark' ? "bg-stone-800/40 border-stone-700 text-stone-400" : "bg-stone-200 border-stone-300 text-stone-600"
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          </svg>
          <span className="text-[8px] sm:text-[9px] uppercase tracking-wider">Ajustes</span>
        </button>

        <button
          onClick={onNewGame}
          className={`flex flex-col items-center justify-center p-2 sm:p-3 rounded-xl border transition-all ${
             theme === 'dark' ? "bg-stone-100 text-stone-900 border-white" : "bg-stone-800 text-white border-stone-800"
          }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
          <span className="text-[8px] sm:text-[9px] uppercase tracking-wider font-bold">Reiniciar</span>
        </button>
      </div>
    </div>
  );
};

export default Controls;
