
export enum Difficulty {
  EASY = 'Fácil',
  MEDIUM = 'Medio',
  HARD = 'Difícil',
  EXPERT = 'Experto'
}

export type Theme = 'dark' | 'light';
export type ErrorStyle = 'shake' | 'glow' | 'minimal';

export interface SudokuCell {
  value: number | null;
  initial: boolean;
  notes: number[];
  row: number;
  col: number;
}

export interface GameState {
  board: SudokuCell[][];
  difficulty: Difficulty;
  time: number;
  startTime: number;
  mistakes: number;
  hintsUsed: number;
  status: 'playing' | 'won' | 'lost';
  selectedCell: [number, number] | null;
  isNoteMode: boolean;
  unlockedLevels: Difficulty[];
  showErrors: boolean;
  theme: Theme;
  errorStyle: ErrorStyle;
  isDailyChallenge: boolean;
}

export interface ProgressData {
  completedCounts: Record<Difficulty, number>;
  unlockedLevels: Difficulty[];
  theme?: Theme;
  errorStyle?: ErrorStyle;
  // Advanced stats
  totalTimeSpent: Record<Difficulty, number>;
  totalMistakes: Record<Difficulty, number>;
  totalHints: Record<Difficulty, number>;
  // Daily Challenge stats
  dailyStreak: number;
  lastDailyDate?: string; // ISO format: YYYY-MM-DD
  totalDailyWins: number;
}
