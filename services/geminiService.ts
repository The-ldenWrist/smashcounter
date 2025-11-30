import { GoogleGenAI, Type } from "@google/genai";
import { PointHistory, PlayerSide, MatchAnalysis } from '../types';
import { GEMINI_MODEL_FLASH } from '../constants';

// Initialize Gemini API
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateMatchAnalysis = async (
  p1Name: string,
  p2Name: string,
  history: PointHistory[],
  winnerName: string,
  context: string = "a competitive match"
): Promise<MatchAnalysis> => {
  
  if (!history || history.length === 0) {
    return {
      summary: "No match data available for analysis.",
      keyMoments: []
    };
  }

  const historyStr = history.map((h, index) => {
    return `Rally ${index + 1}: Won by ${h.winner === PlayerSide.Player1 ? p1Name : p2Name} (Score: ${h.p1ScoreSnapshot}-${h.p2ScoreSnapshot})`;
  }).join('\n');

  const prompt = `
    You are an enthusiastic expert badminton commentator. 
    Analyze the following match point-by-point history between ${p1Name} and ${p2Name}. 
    This match was ${context}.
    ${winnerName} won the match.
    
    Provide a response in JSON format with two fields:
    1. "summary": A paragraph summarizing the flow of the match, momentum shifts, and the intensity, specifically mentioning that this was ${context}.
    2. "keyMoments": An array of strings, each describing a critical turning point (e.g., "Player X went on a 5-point streak", "Close game at 19-19").
    
    Match History:
    ${historyStr}
  `;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_FLASH,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            keyMoments: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING } 
            }
          },
          required: ["summary", "keyMoments"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as MatchAnalysis;

  } catch (error) {
    console.error("Error generating match analysis:", error);
    return {
      summary: "Unable to generate analysis at this time. Please try again later.",
      keyMoments: ["Analysis failed"]
    };
  }
};