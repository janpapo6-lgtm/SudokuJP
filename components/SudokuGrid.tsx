
import React from 'react';
import { SudokuCell, Theme, ErrorStyle } from '../types';

interface SudokuGridProps {
  board: SudokuCell[][];
  selectedCell: [number, number] | null;
  onSelectCell: (r: number, c: number) => void;
  solution: number[][];
  status: 'playing' | 'won' | 'lost';
  showErrors: boolean;
  animatingCells: Set<string>;
  theme: Theme;
  errorStyle: ErrorStyle;
}

const SudokuGrid: React.FC<SudokuGridProps> = ({ 
  board, 
  selectedCell, 
  onSelectCell,
  solution,
  status,
  showErrors,
  animatingCells,
  theme,
  errorStyle
}) => {
  const isSelected = (r: number, c: number) => selectedCell?.[0] === r && selectedCell?.[1] === c;
  const selectedCellValue = selectedCell ? board[selectedCell[0]][selectedCell[1]].value : null;

  const getCellClasses = (r: number, c: number) => {
    const cell = board[r][c];
    const isSel = isSelected(r, c);
    const isMatch = selectedCellValue !== null && cell.value === selectedCellValue;
    const inSameRowOrCol = selectedCell && (selectedCell[0] === r || selectedCell[1] === c);
    const inSameBox = selectedCell && (
      Math.floor(selectedCell[0] / 3) === Math.floor(r / 3) &&
      Math.floor(selectedCell[1] / 3) === Math.floor(c / 3)
    );
    
    const isError = showErrors && cell.value !== null && cell.value !== solution[r][c];
    const isAnimating = animatingCells.has(`${r}-${c}`);

    // Usamos w-full h-full dentro de un contenedor con aspect-square
    let base = "relative cell-transition flex items-center justify-center text-lg sm:text-2xl aspect-square cursor-pointer border select-none ";
    
    if (theme === 'dark') {
      base += "border-stone-700/30 ";
      if (c % 3 === 2 && c !== 8) base += "border-r-2 border-r-stone-500 ";
      if (r % 3 === 2 && r !== 8) base += "border-b-2 border-b-stone-500 ";
    } else {
      base += "border-stone-300 ";
      if (c % 3 === 2 && c !== 8) base += "border-r-2 border-r-stone-400 ";
      if (r % 3 === 2 && r !== 8) base += "border-b-2 border-b-stone-400 ";
    }

    if (isAnimating) {
      base += "animate-completion z-20 ";
    } else if (isSel) {
      base += theme === 'dark' ? "bg-stone-500 text-white z-10 scale-[1.05] shadow-xl " : "bg-stone-400 text-white z-10 scale-[1.05] shadow-md ";
    } else if (isMatch) {
      base += theme === 'dark' ? "bg-stone-700/80 text-white " : "bg-stone-300 text-stone-900 ";
    } else if (inSameRowOrCol || inSameBox) {
      base += theme === 'dark' ? "bg-stone-800/60 " : "bg-stone-200/60 ";
    } else {
      base += theme === 'dark' ? "bg-stone-900 " : "bg-stone-50 ";
    }

    if (cell.initial) {
      base += theme === 'dark' ? "font-semibold text-stone-200 " : "font-bold text-stone-900 ";
    } else {
      base += theme === 'dark' ? "text-stone-400 " : "text-stone-600 ";
    }

    if (isError) {
      if (errorStyle === 'shake') base += "bg-red-900/20 text-red-500 animate-shake ";
      if (errorStyle === 'glow') base += "text-red-500 animate-error-glow ";
      if (errorStyle === 'minimal') base += "text-red-500 border-b-red-500 ";
    }

    return base;
  };

  return (
    <div className={`grid grid-cols-9 w-full max-w-[95vw] sm:max-w-md aspect-square border-2 rounded-lg overflow-hidden shadow-2xl transition-colors duration-500 ${
      theme === 'dark' ? 'border-stone-600 bg-stone-900' : 'border-stone-400 bg-stone-100'
    }`}>
      {board.map((row, rIndex) => (
        row.map((cell, cIndex) => (
          <div 
            key={`${rIndex}-${cIndex}`} 
            className={getCellClasses(rIndex, cIndex)}
            onClick={() => onSelectCell(rIndex, cIndex)}
          >
            {cell.value ? cell.value : (
              <div className="grid grid-cols-3 gap-[1px] p-[2px] w-full h-full pointer-events-none opacity-60">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                  <div key={n} className={`text-[7px] sm:text-[10px] flex items-center justify-center leading-none ${
                    theme === 'dark' ? 'text-stone-500' : 'text-stone-400'
                  }`}>
                    {cell.notes.includes(n) ? n : ''}
                  </div>
                ))}
              </div>
            )}
            {showErrors && errorStyle === 'minimal' && cell.value !== null && cell.value !== solution[rIndex][cIndex] && (
               <div className="absolute top-0.5 right-0.5 w-1 h-1 sm:w-1.5 sm:h-1.5 bg-red-500 rounded-full"></div>
            )}
          </div>
        ))
      ))}
    </div>
  );
};

export default SudokuGrid;
