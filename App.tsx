
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Difficulty, GameState, SudokuCell, ProgressData, Theme, ErrorStyle } from './types';
import { generateSudoku, generateEmptyBoard, checkWin } from './services/sudokuLogic';
import { getGeminiHint, getZenQuote } from './services/geminiService';
import SudokuGrid from './components/SudokuGrid';
import Controls from './components/Controls';

const STORAGE_KEY = 'sudoku_opaco_progress';

const INITIAL_ADVANCED_STATS = {
  totalTimeSpent: { [Difficulty.EASY]: 0, [Difficulty.MEDIUM]: 0, [Difficulty.HARD]: 0, [Difficulty.EXPERT]: 0 },
  totalMistakes: { [Difficulty.EASY]: 0, [Difficulty.MEDIUM]: 0, [Difficulty.HARD]: 0, [Difficulty.EXPERT]: 0 },
  totalHints: { [Difficulty.EASY]: 0, [Difficulty.MEDIUM]: 0, [Difficulty.HARD]: 0, [Difficulty.EXPERT]: 0 },
  dailyStreak: 0,
  totalDailyWins: 0
};

const App: React.FC = () => {
  const [initialTimeChoice, setInitialTimeChoice] = useState(300);
  const [showSettings, setShowSettings] = useState(false);
  const [showStats, setShowStats] = useState(false);
  
  const [progress, setProgress] = useState<ProgressData>({
    completedCounts: { [Difficulty.EASY]: 0, [Difficulty.MEDIUM]: 0, [Difficulty.HARD]: 0, [Difficulty.EXPERT]: 0 },
    unlockedLevels: [Difficulty.EASY],
    ...INITIAL_ADVANCED_STATS
  });

  const [gameState, setGameState] = useState<GameState>({
    board: generateEmptyBoard(),
    difficulty: Difficulty.EASY,
    time: initialTimeChoice,
    startTime: initialTimeChoice,
    mistakes: 0,
    hintsUsed: 0,
    status: 'playing',
    selectedCell: null,
    isNoteMode: false,
    unlockedLevels: [Difficulty.EASY],
    showErrors: true,
    theme: 'dark',
    errorStyle: 'shake',
    isDailyChallenge: false
  });

  const [solution, setSolution] = useState<number[][]>([]);
  const [history, setHistory] = useState<SudokuCell[][][]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const [isHintLoading, setIsHintLoading] = useState(false);
  const [showWinModal, setShowWinModal] = useState(false);
  const [winQuote, setWinQuote] = useState('');
  const [animatingCells, setAnimatingCells] = useState<Set<string>>(new Set());
  const [showSuccessGesture, setShowSuccessGesture] = useState(false);
  
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    document.body.className = `theme-${gameState.theme}`;
  }, [gameState.theme]);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const data: ProgressData = JSON.parse(saved);
        setProgress(prev => ({
          ...prev,
          ...data,
          totalTimeSpent: data.totalTimeSpent || INITIAL_ADVANCED_STATS.totalTimeSpent,
          totalMistakes: data.totalMistakes || INITIAL_ADVANCED_STATS.totalMistakes,
          totalHints: data.totalHints || INITIAL_ADVANCED_STATS.totalHints,
          dailyStreak: data.dailyStreak || 0,
          totalDailyWins: data.totalDailyWins || 0
        }));
        setGameState(prev => ({
          ...prev,
          unlockedLevels: data.unlockedLevels || [Difficulty.EASY],
          theme: data.theme || 'dark',
          errorStyle: data.errorStyle || 'shake'
        }));
      } catch (e) {
        console.error("Failed to parse progress data", e);
      }
    }
  }, []);

  const persistPrefs = (theme: Theme, errorStyle: ErrorStyle) => {
    const saved = localStorage.getItem(STORAGE_KEY);
    let currentData: ProgressData = { ...progress };
    if (saved) currentData = JSON.parse(saved);
    currentData.theme = theme;
    currentData.errorStyle = errorStyle;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentData));
  };

  const saveProgress = useCallback(() => {
    const timeSpent = gameState.startTime - gameState.time;
    const today = new Date().toISOString().split('T')[0];
    
    setProgress(prev => {
      const newCompletedCounts = { ...prev.completedCounts };
      newCompletedCounts[gameState.difficulty]++;

      const newUnlockedLevels = [...prev.unlockedLevels];
      const levelsOrder = [Difficulty.EASY, Difficulty.MEDIUM, Difficulty.HARD, Difficulty.EXPERT];
      const currentIndex = levelsOrder.indexOf(gameState.difficulty);
      if (currentIndex < levelsOrder.length - 1) {
          const nextLevel = levelsOrder[currentIndex + 1];
          if (!newUnlockedLevels.includes(nextLevel)) {
              newUnlockedLevels.push(nextLevel);
          }
      }

      let newDailyStreak = prev.dailyStreak || 0;
      let newTotalDailyWins = prev.totalDailyWins || 0;
      let newLastDailyDate = prev.lastDailyDate;

      if (gameState.isDailyChallenge) {
        newTotalDailyWins++;
        const lastDate = prev.lastDailyDate;
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];

        if (lastDate === yesterdayStr) {
          newDailyStreak++;
        } else if (lastDate !== today) {
          newDailyStreak = 1;
        }
        newLastDailyDate = today;
      }

      const newData: ProgressData = {
        ...prev,
        completedCounts: newCompletedCounts,
        unlockedLevels: newUnlockedLevels,
        totalTimeSpent: {
          ...prev.totalTimeSpent,
          [gameState.difficulty]: (prev.totalTimeSpent[gameState.difficulty] || 0) + timeSpent
        },
        totalMistakes: {
          ...prev.totalMistakes,
          [gameState.difficulty]: (prev.totalMistakes[gameState.difficulty] || 0) + gameState.mistakes
        },
        totalHints: {
          ...prev.totalHints,
          [gameState.difficulty]: (prev.totalHints[gameState.difficulty] || 0) + gameState.hintsUsed
        },
        dailyStreak: newDailyStreak,
        totalDailyWins: newTotalDailyWins,
        lastDailyDate: newLastDailyDate,
        theme: gameState.theme,
        errorStyle: gameState.errorStyle
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
      setGameState(p => ({ ...p, unlockedLevels: newUnlockedLevels }));
      return newData;
    });
  }, [gameState.difficulty, gameState.theme, gameState.errorStyle, gameState.time, gameState.startTime, gameState.mistakes, gameState.hintsUsed, gameState.isDailyChallenge, progress]);

  const startNewGame = useCallback((diff: Difficulty, customTime?: number, isDaily: boolean = false) => {
    const startTime = customTime || initialTimeChoice;
    const { puzzle, solution: sol } = generateSudoku(diff);
    const newBoard = puzzle.map((row, r) => 
      row.map((val, c) => ({
        value: val === 0 ? null : val,
        initial: val !== 0,
        notes: [],
        row: r,
        col: c
      }))
    );

    setSolution(sol);
    setGameState(prev => ({
      ...prev,
      board: newBoard,
      difficulty: diff,
      time: startTime,
      startTime: startTime,
      mistakes: 0,
      hintsUsed: 0,
      status: 'playing',
      selectedCell: null,
      isNoteMode: false,
      isDailyChallenge: isDaily
    }));
    setHistory([]);
    setHint(null);
    setShowWinModal(false);
    setAnimatingCells(new Set());
    setShowSuccessGesture(false);
  }, [initialTimeChoice]);

  const startDailyChallenge = () => {
    const today = new Date().toISOString().split('T')[0];
    if (progress.lastDailyDate === today) {
      alert("Ya has completado el Reto Diario de hoy.");
      return;
    }
    const dayOfWeek = new Date().getDay();
    let diff = Difficulty.EASY;
    if (dayOfWeek === 0 || dayOfWeek === 6) diff = Difficulty.EXPERT;
    else if (dayOfWeek === 5) diff = Difficulty.HARD;
    else if (dayOfWeek >= 3) diff = Difficulty.MEDIUM;
    startNewGame(diff, 600, true);
  };

  useEffect(() => {
    startNewGame(Difficulty.EASY);
  }, []);

  useEffect(() => {
    if (gameState.status === 'playing') {
      timerRef.current = window.setInterval(() => {
        setGameState(prev => {
          if (prev.time <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            return { ...prev, time: 0, status: 'lost' };
          }
          return { ...prev, time: prev.time - 1 };
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameState.status]);

  const checkLineCompletions = (board: SudokuCell[][], r: number, c: number, val: number) => {
    if (val !== solution[r][c]) return;
    const newAnimating = new Set<string>();
    let lineWasCompleted = false;
    const isRowComplete = board[r].every((cell, idx) => idx === c ? val === solution[r][idx] : cell.value === solution[r][idx]);
    if (isRowComplete) { for (let i = 0; i < 9; i++) newAnimating.add(`${r}-${i}`); lineWasCompleted = true; }
    const isColComplete = board.every((row, idx) => idx === r ? val === solution[idx][c] : row[c].value === solution[idx][c]);
    if (isColComplete) { for (let i = 0; i < 9; i++) newAnimating.add(`${i}-${c}`); lineWasCompleted = true; }
    const startRow = r - (r % 3); const startCol = c - (c % 3); let isBlockComplete = true;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const currR = startRow + i; const currC = startCol + j;
      const cellVal = (currR === r && currC === c) ? val : board[currR][currC].value;
      if (cellVal !== solution[currR][currC]) { isBlockComplete = false; break; }
    }
    if (isBlockComplete) { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) newAnimating.add(`${startRow + i}-${startCol + j}`); lineWasCompleted = true; }

    if (newAnimating.size > 0) {
      setAnimatingCells(prev => new Set([...prev, ...newAnimating]));
      if (lineWasCompleted) { setShowSuccessGesture(true); setTimeout(() => setShowSuccessGesture(false), 1500); }
      setTimeout(() => setAnimatingCells(prev => { const updated = new Set(prev); newAnimating.forEach(cellId => updated.delete(cellId)); return updated; }), 1200); 
    }
  };

  const handleCellSelect = (r: number, c: number) => setGameState(prev => ({ ...prev, selectedCell: [r, c] }));

  const handleNumberInput = useCallback((n: number) => {
    if (!gameState.selectedCell || gameState.status !== 'playing') return;
    const [r, c] = gameState.selectedCell;
    const cell = gameState.board[r][c];
    if (cell.initial) return;
    const newBoard = gameState.board.map(row => row.map(cell => ({ ...cell, notes: [...cell.notes] })));
    if (gameState.isNoteMode) {
      const notes = newBoard[r][c].notes;
      if (notes.includes(n)) newBoard[r][c].notes = notes.filter(x => x !== n);
      else newBoard[r][c].notes.push(n);
    } else {
      if (newBoard[r][c].value === n) return;
      setHistory(prev => [...prev, gameState.board]);
      newBoard[r][c].value = n;
      newBoard[r][c].notes = [];
      if (n !== solution[r][c]) {
        setGameState(prev => ({ ...prev, mistakes: prev.mistakes + 1 }));
        if (gameState.mistakes + 1 >= 5) setGameState(prev => ({ ...prev, status: 'lost' }));
      } else {
        checkLineCompletions(gameState.board, r, c, n);
        if (checkWin(newBoard, solution)) handleWin();
      }
    }
    setGameState(prev => ({ ...prev, board: newBoard }));
  }, [gameState.selectedCell, gameState.status, gameState.board, gameState.isNoteMode, gameState.mistakes, solution]);

  const handleWin = async () => {
    setGameState(prev => ({ ...prev, status: 'won' }));
    const quote = await getZenQuote();
    setWinQuote(quote);
    setShowWinModal(true);
    saveProgress();
  };

  const handleErase = useCallback(() => {
    if (!gameState.selectedCell || gameState.status !== 'playing') return;
    const [r, c] = gameState.selectedCell;
    if (gameState.board[r][c].initial) return;
    setHistory(prev => [...prev, gameState.board]);
    const newBoard = gameState.board.map(row => row.map(cell => ({ ...cell, notes: [...cell.notes] })));
    newBoard[r][c].value = null; newBoard[r][c].notes = [];
    setGameState(prev => ({ ...prev, board: newBoard }));
  }, [gameState.selectedCell, gameState.status, gameState.board]);

  const handleUndo = useCallback(() => {
    if (history.length === 0 || gameState.status !== 'playing') return;
    const last = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    setGameState(prev => ({ ...prev, board: last }));
  }, [history, gameState.status]);

  const handleHint = async () => {
    setIsHintLoading(true);
    setGameState(prev => ({ ...prev, hintsUsed: prev.hintsUsed + 1 }));
    const text = await getGeminiHint(gameState.board, solution, gameState.difficulty);
    setHint(text);
    setIsHintLoading(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showSettings || showStats || showWinModal) return;
      if (e.key >= '1' && e.key <= '9') handleNumberInput(parseInt(e.key));
      else if (e.key === 'Backspace' || e.key === 'Delete') handleErase();
      else if (e.key.toLowerCase() === 'u') handleUndo();
      else if (e.key.toLowerCase() === 'n') setGameState(prev => ({ ...prev, isNoteMode: !prev.isNoteMode }));
      else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        setGameState(prev => {
          if (!prev.selectedCell) return { ...prev, selectedCell: [0, 0] };
          let [r, c] = prev.selectedCell;
          if (e.key === 'ArrowUp') r = (r - 1 + 9) % 9;
          if (e.key === 'ArrowDown') r = (r + 1) % 9;
          if (e.key === 'ArrowLeft') c = (c - 1 + 9) % 9;
          if (e.key === 'ArrowRight') c = (c + 1) % 9;
          return { ...prev, selectedCell: [r, c] };
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNumberInput, handleErase, handleUndo, showSettings, showStats, showWinModal]);

  const formatTime = (s: number) => {
    const mins = Math.floor(Math.abs(s) / 60); const secs = Math.abs(s) % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTimeChange = (mins: number) => {
    const newSeconds = mins * 60; setInitialTimeChoice(newSeconds);
    startNewGame(gameState.difficulty, newSeconds);
  };

  const isLowTime = gameState.time < 30 && gameState.status === 'playing';
  const todayISO = new Date().toISOString().split('T')[0];
  const isDailyDone = progress.lastDailyDate === todayISO;

  return (
    <div className={`min-h-screen flex flex-col items-center justify-start sm:justify-center p-3 sm:p-8 space-y-4 sm:space-y-6 animate-fadeIn transition-colors duration-500`}>
      {/* Header */}
      <div className={`w-full max-w-md flex flex-col space-y-3 border-b pb-4 ${gameState.theme === 'dark' ? 'border-stone-800' : 'border-stone-200'}`}>
        <div className="flex justify-between items-end">
          <div className="flex-1">
            <h1 className={`text-3xl sm:text-4xl font-light tracking-tighter mb-1 ${gameState.theme === 'dark' ? 'text-stone-100' : 'text-stone-800'}`}>
              SUDOKU <span className="text-stone-500">OPACO</span>
            </h1>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {Object.values(Difficulty).map(d => (
                <button
                  key={d}
                  disabled={!gameState.unlockedLevels.includes(d)}
                  onClick={() => startNewGame(d)}
                  className={`text-[8px] sm:text-[9px] px-2 sm:px-3 py-1 rounded-full transition-all uppercase tracking-widest border ${
                    gameState.difficulty === d 
                    ? gameState.theme === 'dark' ? "bg-stone-100 text-stone-900 border-white" : "bg-stone-800 text-stone-100 border-stone-800"
                    : gameState.unlockedLevels.includes(d) 
                      ? gameState.theme === 'dark' ? "text-stone-400 border-stone-800" : "text-stone-500 border-stone-300"
                      : "text-stone-800 border-transparent cursor-not-allowed opacity-10"
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="text-right flex flex-col items-end shrink-0">
            {gameState.isDailyChallenge && (
              <div className="text-[8px] uppercase tracking-widest text-amber-500 mb-0.5 font-bold">
                Reto Diario
              </div>
            )}
            <div className={`text-lg sm:text-xl font-mono font-light tabular-nums ${isLowTime ? 'text-red-500 animate-pulse' : gameState.theme === 'dark' ? 'text-stone-400' : 'text-stone-600'}`}>
              {formatTime(gameState.time)}
            </div>
            <div className={`text-[9px] uppercase tracking-widest px-1.5 py-0.5 rounded ${gameState.mistakes > 3 ? 'bg-red-900/30 text-red-400' : gameState.theme === 'dark' ? 'text-stone-600' : 'text-stone-400'}`}>
              Fallos: {gameState.mistakes}/5
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`text-[8px] sm:text-[9px] uppercase tracking-widest ${gameState.theme === 'dark' ? 'text-stone-600' : 'text-stone-400'}`}>T:</span>
              <div className="flex gap-1">
                {[3, 5, 10, 15].map(m => (
                  <button
                    key={m}
                    onClick={() => handleTimeChange(m)}
                    className={`text-[9px] px-2 py-0.5 rounded transition-all border ${
                      initialTimeChoice === m * 60
                      ? gameState.theme === 'dark' ? "bg-stone-700 text-stone-100 border-stone-500" : "bg-stone-400 text-white border-stone-500"
                      : gameState.theme === 'dark' ? "bg-stone-900/50 text-stone-500 border-stone-800" : "bg-stone-200 text-stone-500 border-stone-300"
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
            </div>
            <div className="flex gap-1.5">
              <button 
                  onClick={startDailyChallenge}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full border transition-all text-[8px] sm:text-[9px] uppercase tracking-widest ${
                      isDailyDone 
                      ? 'opacity-30 border-stone-700 text-stone-600' 
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                  }`}
              >
                  Reto
              </button>
              <button 
                  onClick={() => setShowStats(true)}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-full border transition-all text-[8px] sm:text-[9px] uppercase tracking-widest ${
                      gameState.theme === 'dark' ? 'bg-stone-800 border-stone-700 text-stone-400' : 'bg-stone-200 border-stone-300 text-stone-600'
                  }`}
              >
                  Stats
              </button>
            </div>
        </div>
      </div>

      {/* Main Game Area */}
      <div className="flex flex-col lg:flex-row gap-6 sm:gap-12 items-center lg:items-start max-w-6xl w-full justify-center">
        <div className="relative w-full max-w-[95vw] sm:max-w-md mx-auto">
           <SudokuGrid 
            board={gameState.board} 
            selectedCell={gameState.selectedCell}
            onSelectCell={handleCellSelect}
            solution={solution}
            status={gameState.status}
            showErrors={gameState.showErrors}
            animatingCells={animatingCells}
            theme={gameState.theme}
            errorStyle={gameState.errorStyle}
          />

          {showSuccessGesture && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
              <div className="text-7xl sm:text-9xl animate-success-popup">👍</div>
            </div>
          )}

          {gameState.status === 'lost' && (
             <div className="absolute inset-0 bg-stone-950/80 backdrop-blur-sm flex flex-col items-center justify-center z-20 rounded-lg animate-fadeIn">
                <div className="bg-stone-900 border border-red-900/30 p-6 rounded-2xl text-center shadow-2xl max-w-[260px]">
                  <div className="text-red-500 text-xl font-light uppercase tracking-widest mb-2">Fin del Camino</div>
                  <p className="text-stone-500 text-[11px] mb-4">El silencio te espera en el siguiente intento.</p>
                  <button 
                    onClick={() => startNewGame(gameState.difficulty)}
                    className="w-full py-2.5 bg-stone-800 hover:bg-stone-700 text-stone-100 rounded-xl border border-stone-700 transition-all text-sm uppercase tracking-widest"
                  >
                    Renacer
                  </button>
                </div>
             </div>
          )}
        </div>

        <div className="w-full max-w-md space-y-4 sm:space-y-8">
          <Controls 
            board={gameState.board}
            onNumberClick={handleNumberInput}
            onErase={handleErase}
            onToggleNote={() => setGameState(prev => ({ ...prev, isNoteMode: !prev.isNoteMode }))}
            onHint={handleHint}
            isNoteMode={gameState.isNoteMode}
            showErrors={gameState.showErrors}
            onToggleErrors={() => setGameState(prev => ({ ...prev, showErrors: !prev.showErrors }))}
            onUndo={handleUndo}
            isHintLoading={isHintLoading}
            theme={gameState.theme}
            onOpenSettings={() => setShowSettings(true)}
            onNewGame={() => startNewGame(gameState.difficulty)}
          />

          <div className="min-h-[60px] sm:min-h-[100px]">
            {hint && (
              <div className={`p-4 border rounded-xl text-[11px] sm:text-sm italic animate-slideUp relative ${
                gameState.theme === 'dark' ? 'bg-stone-800/40 border-stone-700/50 text-stone-400' : 'bg-stone-200 border-stone-300 text-stone-600'
              }`}>
                <div className="flex items-center gap-2 mb-2 text-stone-500 uppercase text-[8px] tracking-widest font-bold">
                  <div className={`h-1 w-1 rounded-full animate-pulse ${gameState.theme === 'dark' ? 'bg-stone-400' : 'bg-stone-600'}`}></div>
                  Guía Maestro Zen
                </div>
                "{hint}"
                <button onClick={() => setHint(null)} className="absolute top-1.5 right-1.5 text-stone-600 p-1">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Advanced Stats Modal */}
      {showStats && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className={`p-6 rounded-3xl max-w-sm w-full space-y-5 shadow-2xl border ${gameState.theme === 'dark' ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-200'}`}>
            <div className="flex justify-between items-center border-b pb-3 border-stone-700/30">
                <h3 className={`text-lg font-light uppercase tracking-widest ${gameState.theme === 'dark' ? 'text-stone-100' : 'text-stone-800'}`}>Estadísticas</h3>
                <button onClick={() => setShowStats(false)} className="text-stone-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
                <div className={`p-3 rounded-xl border text-center ${gameState.theme === 'dark' ? 'bg-stone-800/30 border-stone-700' : 'bg-stone-50 border-stone-200'}`}>
                  <div className="text-[9px] uppercase text-stone-500 mb-0.5">Racha</div>
                  <div className="text-lg font-light text-amber-500">{progress.dailyStreak} 🔥</div>
                </div>
                <div className={`p-3 rounded-xl border text-center ${gameState.theme === 'dark' ? 'bg-stone-800/30 border-stone-700' : 'bg-stone-50 border-stone-200'}`}>
                  <div className="text-[9px] uppercase text-stone-500 mb-0.5">Victorias</div>
                  <div className={`text-lg font-light ${gameState.theme === 'dark' ? 'text-stone-100' : 'text-stone-800'}`}>
                    {(Object.values(progress.completedCounts) as number[]).reduce((a, b) => a + b, 0)}
                  </div>
                </div>
            </div>
            <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                {Object.values(Difficulty).map(d => (
                    <div key={d} className={`p-3 rounded-xl border flex justify-between items-center text-[10px] ${
                      gameState.theme === 'dark' ? 'bg-stone-800/20 border-stone-700/50' : 'bg-stone-100 border-stone-200'
                    }`}>
                      <span className="uppercase tracking-widest text-stone-500">{d}</span>
                      <span className={gameState.theme === 'dark' ? 'text-stone-200' : 'text-stone-800'}>{progress.completedCounts[d] || 0} completados</span>
                    </div>
                ))}
            </div>
            <button 
                onClick={() => setShowStats(false)}
                className={`w-full py-3 rounded-xl font-bold text-[10px] uppercase tracking-widest transition-all ${
                   gameState.theme === 'dark' ? 'bg-stone-100 text-stone-900' : 'bg-stone-800 text-white'
                }`}
            >
                Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className={`p-6 rounded-3xl max-w-sm w-full space-y-6 border ${gameState.theme === 'dark' ? 'bg-stone-900 border-stone-800' : 'bg-white border-stone-200'}`}>
            <h3 className={`text-lg font-light uppercase tracking-widest border-b pb-3 ${gameState.theme === 'dark' ? 'text-stone-100 border-stone-800' : 'text-stone-800 border-stone-100'}`}>Ajustes</h3>
            <div className="space-y-5">
              <div className="flex justify-between items-center">
                <span className="text-[10px] uppercase tracking-widest text-stone-500">Tema Visual</span>
                <button onClick={() => {
                  const next = gameState.theme === 'dark' ? 'light' : 'dark';
                  setGameState(prev => ({ ...prev, theme: next }));
                  persistPrefs(next, gameState.errorStyle);
                }} className="text-[10px] uppercase tracking-widest underline">Cambiar</button>
              </div>
              <div className="space-y-2">
                <span className="text-[10px] uppercase tracking-widest text-stone-500 block">Indicador de Error</span>
                <div className="flex gap-1">
                  {(['shake', 'glow', 'minimal'] as ErrorStyle[]).map(style => (
                    <button key={style} onClick={() => {
                      setGameState(prev => ({ ...prev, errorStyle: style }));
                      persistPrefs(gameState.theme, style);
                    }} className={`flex-1 py-1.5 rounded text-[8px] uppercase border transition-all ${
                      gameState.errorStyle === style ? 'bg-stone-600 text-white' : 'border-stone-700 text-stone-500'
                    }`}>
                      {style}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button 
                onClick={() => setShowSettings(false)}
                className="w-full py-3 rounded-xl font-bold text-[10px] uppercase tracking-widest bg-stone-500 text-white"
            >
                Listo
            </button>
          </div>
        </div>
      )}

      {/* Win Modal */}
      {showWinModal && (
        <div className="fixed inset-0 bg-black/95 backdrop-blur-lg flex items-center justify-center z-50 p-6 animate-fadeIn">
          <div className="text-center space-y-6 max-w-xs w-full">
            <div className="text-5xl mb-4">✨</div>
            <h2 className={`text-2xl font-light tracking-tight ${gameState.theme === 'dark' ? 'text-stone-100' : 'text-stone-800'}`}>Equilibrio Hallado</h2>
            <p className="text-stone-500 text-sm italic italic leading-relaxed px-4">"{winQuote}"</p>
            <button onClick={() => startNewGame(gameState.difficulty)} className={`w-full py-4 rounded-xl font-bold transition-all text-xs uppercase tracking-widest ${gameState.theme === 'dark' ? 'bg-stone-100 text-stone-950' : 'bg-stone-800 text-white'}`}>
              Nuevo Ciclo
            </button>
          </div>
        </div>
      )}

      <div className={`w-full max-w-md text-center opacity-30 pt-4 pb-10 ${gameState.theme === 'dark' ? 'text-stone-500' : 'text-stone-400'}`}>
        <p className="text-[8px] uppercase tracking-[0.2em] leading-relaxed">
          Toca el tablero para despertar el orden.<br/>
          Usa gestos suaves para hallar la paz.
        </p>
      </div>
    </div>
  );
};

export default App;
