
import { Difficulty, SudokuCell } from '../types';

export const generateEmptyBoard = (): SudokuCell[][] => {
  return Array.from({ length: 9 }, (_, row) =>
    Array.from({ length: 9 }, (_, col) => ({
      value: null,
      initial: false,
      notes: [],
      row,
      col
    }))
  );
};

const isValid = (board: number[][], row: number, col: number, num: number): boolean => {
  for (let x = 0; x < 9; x++) if (board[row][x] === num) return false;
  for (let x = 0; x < 9; x++) if (board[x][col] === num) return false;
  const startRow = row - (row % 3);
  const startCol = col - (col % 3);
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (board[i + startRow][j + startCol] === num) return false;
    }
  }
  return true;
};

const solveSudoku = (board: number[][]): boolean => {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (board[row][col] === 0) {
        const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
        for (const num of nums) {
          if (isValid(board, row, col, num)) {
            board[row][col] = num;
            if (solveSudoku(board)) return true;
            board[row][col] = 0;
          }
        }
        return false;
      }
    }
  }
  return true;
};

export const generateSudoku = (difficulty: Difficulty): { puzzle: number[][], solution: number[][] } => {
  const solution: number[][] = Array.from({ length: 9 }, () => Array(9).fill(0));
  solveSudoku(solution);

  const puzzle = solution.map(row => [...row]);
  let attempts = 0;
  
  const cluesMap = {
    [Difficulty.EASY]: 40,
    [Difficulty.MEDIUM]: 32,
    [Difficulty.HARD]: 26,
    [Difficulty.EXPERT]: 21
  };
  
  const targetClues = cluesMap[difficulty];
  let currentClues = 81;

  while (currentClues > targetClues && attempts < 1000) {
    const row = Math.floor(Math.random() * 9);
    const col = Math.floor(Math.random() * 9);
    if (puzzle[row][col] !== 0) {
      puzzle[row][col] = 0;
      currentClues--;
    }
    attempts++;
  }

  return { puzzle, solution };
};

export const checkWin = (board: SudokuCell[][], solution: number[][]): boolean => {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c].value !== solution[r][c]) return false;
    }
  }
  return true;
};
