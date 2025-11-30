

export enum PlayerSide {
  Player1 = 'P1',
  Player2 = 'P2',
}

export interface Player {
  id: PlayerSide;
  name: string;
  score: number;
  gamesWon: number;
}

export interface PointHistory {
  winner: PlayerSide;
  p1ScoreSnapshot: number;
  p2ScoreSnapshot: number;
  timestamp: number;
  server: PlayerSide;
}

export interface GameState {
  players: {
    [key in PlayerSide]: Player;
  };
  server: PlayerSide;
  matchHistory: PointHistory[];
  gameHistory: PointHistory[]; // Current game history for undo
  isMatchOver: boolean;
  winner: PlayerSide | null;
  currentSet: number;
  targetPoints: number; // Points required to win
  maxPoints: number;    // Hard cap for points
  seriesLength: number; // Total max games (e.g. 1, 3, 5, 7)
}

export interface MatchAnalysis {
  summary: string;
  keyMoments: string[];
}

// Tournament Types
export type TournamentFormat = 'solo' | 'double' | 'squad';
export type TournamentType = 'round-robin' | 'knockout';

export interface TournamentMatch {
  id: string;
  t1Index: number | null; // null if waiting for previous round or BYE
  t2Index: number | null;
  t1Name: string; // "TBD" if unknown, "BYE" if empty slot
  t2Name: string;
  winnerIndex: number | null;
  scoreSummary: string; // e.g. "2-1" or "21-15"
  status: 'pending' | 'active' | 'completed' | 'scheduled'; // scheduled = waiting for opponents
  pointsDiff?: number; // Added for recalculating standings
  
  // Knockout / Playoff specific
  round?: number; // 0 = Round 1, 1 = Round 2... or 99 for Finals
  nextMatchId?: string | null;
  nextMatchSlot?: 0 | 1; // 0 = Top slot (t1), 1 = Bottom slot (t2)
  isPlayoff?: boolean; // To distinguish from group stage
}

export interface TournamentData {
  id: string; // Unique ID for history
  createdAt: number;
  lastUpdated: number;
  isActive: boolean;
  type: TournamentType;
  format: TournamentFormat;
  teams: string[];
  matches: TournamentMatch[];
  standings: {
    played: number;
    won: number;
    lost: number;
    pointsDiff: number;
  }[];
  currentMatchId: string | null;
}

export interface SavedMatch {
  id: string;
  timestamp: number;
  type: 'single' | 'series';
  p1Name: string;
  p2Name: string;
  p1SetsWon: number;
  p2SetsWon: number;
  winner: PlayerSide | null;
  seriesLength: number;
  targetPoints: number;
  serializedState?: GameState; // Full game state for resumption
}