
import { GoogleGenAI } from "@google/genai";
import { SudokuCell } from "../types";

export const getGeminiHint = async (
  board: SudokuCell[][], 
  solution: number[][], 
  difficulty: string
): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const boardStr = board.map(row => 
    row.map(c => c.value || 0).join(' ')
  ).join('\n');

  const prompt = `
    Eres un maestro zen experto en Sudoku. Estamos en dificultad ${difficulty}.
    Tablero actual (0 = vacío):
    ${boardStr}

    Instrucciones:
    1. Analiza el tablero y encuentra el siguiente paso lógico.
    2. Da una pista sutil en español sin revelar el número.
    3. Si puedes identificar una técnica (como "Sole Candidate", "Hidden Single", "Pointing Pairs"), menciónala de forma poética.
    4. Dirígete a una fila, columna o bloque de 3x3 específico.
    5. Mantén un tono minimalista, calmado y sabio. Máximo 2 frases cortas.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text?.trim() || "Observa el espacio vacío; la respuesta ya reside allí.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "El silencio también es una respuesta. Sigue buscando.";
  }
};

export const getZenQuote = async (): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: "Dame una frase de 10 palabras máximo sobre la paz de completar un desafío mental en español.",
        config: {
          thinkingConfig: { thinkingBudget: 0 }
        }
      });
      return response.text?.trim() || "En la quietud del orden, la mente encuentra descanso.";
    } catch {
      return "El orden exterior refleja la paz interior.";
    }
};
