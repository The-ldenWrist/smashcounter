import { GameState, TournamentData, SavedMatch } from '../types';

const KEYS = {
  GAME_STATE: 'smashcounter_active_game',
  TOURNAMENT_DATA: 'smashcounter_active_tournament',
  HISTORY_MATCHES: 'smashcounter_history_matches',
  HISTORY_TOURNAMENTS: 'smashcounter_history_tournaments',
  RECENT_PLAYERS: 'smashcounter_recent_players',
  THEME: 'smashcounter_theme',
  SETTINGS: 'smashcounter_settings'
};

export interface AppSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  defaultTargetPoints: number;
  defaultSeriesLength: number;
}

const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  hapticsEnabled: true,
  defaultTargetPoints: 21,
  defaultSeriesLength: 3
};

export const storageService = {
  // Game State
  saveGameState: (state: GameState) => {
    localStorage.setItem(KEYS.GAME_STATE, JSON.stringify(state));
  },
  loadGameState: (): GameState | null => {
    const data = localStorage.getItem(KEYS.GAME_STATE);
    return data ? JSON.parse(data) : null;
  },
  clearGameState: () => {
    localStorage.removeItem(KEYS.GAME_STATE);
  },

  // Tournament Data
  saveTournamentData: (data: TournamentData) => {
    localStorage.setItem(KEYS.TOURNAMENT_DATA, JSON.stringify(data));
  },
  loadTournamentData: (): TournamentData | null => {
    const data = localStorage.getItem(KEYS.TOURNAMENT_DATA);
    return data ? JSON.parse(data) : null;
  },
  clearTournamentData: () => {
    localStorage.removeItem(KEYS.TOURNAMENT_DATA);
  },

  // History
  saveMatchHistory: (matches: SavedMatch[]) => {
    localStorage.setItem(KEYS.HISTORY_MATCHES, JSON.stringify(matches));
  },
  loadMatchHistory: (): SavedMatch[] => {
    const data = localStorage.getItem(KEYS.HISTORY_MATCHES);
    return data ? JSON.parse(data) : [];
  },

  saveTournamentHistory: (tournaments: TournamentData[]) => {
    localStorage.setItem(KEYS.HISTORY_TOURNAMENTS, JSON.stringify(tournaments));
  },
  loadTournamentHistory: (): TournamentData[] => {
    const data = localStorage.getItem(KEYS.HISTORY_TOURNAMENTS);
    return data ? JSON.parse(data) : [];
  },

  // Player Database
  addRecentPlayers: (names: string[]) => {
    const existing = storageService.getRecentPlayers();
    const unique = new Set([...existing, ...names]);
    const filtered = Array.from(unique).filter(n => n && n.trim().length > 0 && n !== 'Player 1' && n !== 'Player 2' && n !== 'TBD' && n !== 'BYE').slice(0, 50); // Keep last 50
    localStorage.setItem(KEYS.RECENT_PLAYERS, JSON.stringify(filtered));
  },
  getRecentPlayers: (): string[] => {
    const data = localStorage.getItem(KEYS.RECENT_PLAYERS);
    return data ? JSON.parse(data) : [];
  },

  // Theme
  saveTheme: (isDark: boolean) => {
    localStorage.setItem(KEYS.THEME, isDark ? 'dark' : 'light');
  },
  loadTheme: (): boolean => {
    return localStorage.getItem(KEYS.THEME) !== 'light'; // Default to dark
  },

  // Global Settings
  saveSettings: (settings: AppSettings) => {
    localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  },
  loadSettings: (): AppSettings => {
    const data = localStorage.getItem(KEYS.SETTINGS);
    return data ? { ...DEFAULT_SETTINGS, ...JSON.parse(data) } : DEFAULT_SETTINGS;
  },

  // DATA PORTABILITY (Backup/Restore)
  exportAllData: (): string => {
    const data = {
      timestamp: Date.now(),
      version: 1,
      matchHistory: storageService.loadMatchHistory(),
      tournamentHistory: storageService.loadTournamentHistory(),
      recentPlayers: storageService.getRecentPlayers(),
      settings: storageService.loadSettings()
    };
    return JSON.stringify(data, null, 2);
  },

  importData: (jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString);
      if (!data.version) throw new Error("Invalid backup file");

      if (data.matchHistory) localStorage.setItem(KEYS.HISTORY_MATCHES, JSON.stringify(data.matchHistory));
      if (data.tournamentHistory) localStorage.setItem(KEYS.HISTORY_TOURNAMENTS, JSON.stringify(data.tournamentHistory));
      if (data.recentPlayers) localStorage.setItem(KEYS.RECENT_PLAYERS, JSON.stringify(data.recentPlayers));
      if (data.settings) localStorage.setItem(KEYS.SETTINGS, JSON.stringify(data.settings));
      
      return true;
    } catch (e) {
      console.error("Import failed", e);
      return false;
    }
  },

  clearAllData: () => {
    localStorage.clear();
  }
};