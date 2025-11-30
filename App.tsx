

import React, { useState, useEffect, useMemo } from 'react';
import { 
  PlayerSide, 
  GameState, 
  MatchAnalysis,
  TournamentFormat,
  TournamentType,
  TournamentData,
  TournamentMatch,
  SavedMatch
} from './types';
import { 
  DEFAULT_POINTS_TO_WIN, 
  DEFAULT_MAX_POINTS, 
  POINTS_DIFF_REQUIRED 
} from './constants';
import { PlayerScoreCard } from './components/PlayerScoreCard';
import { Button } from './components/Button';
import { MatchAnalysisModal } from './components/MatchAnalysisModal';
import { StatsModal } from './components/StatsModal';
import { TournamentSummaryModal } from './components/TournamentSummaryModal';
import { ExitConfirmationModal } from './components/ExitConfirmationModal';
import { ShareModal } from './components/ShareModal';
import { EditResultModal } from './components/EditResultModal';
import { SettingsModal } from './components/SettingsModal';
import { generateMatchAnalysis } from './services/geminiService';
import { soundService } from './services/soundService';
import { storageService, AppSettings } from './services/storageService';
import { 
  Undo2, 
  Sparkles, 
  History, 
  Settings2, 
  Trophy,
  Play,
  Users,
  Layers,
  Hash,
  ArrowRight,
  Table2,
  Calendar,
  GitGraph,
  Crown,
  Shuffle,
  Save,
  Archive,
  Trash2,
  Clock,
  Swords,
  BarChart2,
  Menu,
  Check,
  Medal,
  Moon,
  Sun,
  Pencil,
  Share2,
  RefreshCcw,
  GripVertical,
  Dna,
  PauseCircle
} from 'lucide-react';

// --- INTERNAL UTILS ---

const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Recalculate standings from scratch based on matches
const recalculateStandings = (matches: TournamentMatch[], teamCount: number) => {
    const newStandings = Array(teamCount).fill(null).map(() => ({
        played: 0,
        won: 0,
        lost: 0,
        pointsDiff: 0
    }));

    matches.forEach(match => {
        if (match.status === 'completed' && !match.isPlayoff && match.t1Index !== null && match.t2Index !== null && match.winnerIndex !== null) {
            // Update Played
            newStandings[match.t1Index].played += 1;
            newStandings[match.t2Index].played += 1;

            // Update Won/Lost
            if (match.winnerIndex === match.t1Index) {
                newStandings[match.t1Index].won += 1;
                newStandings[match.t2Index].lost += 1;
                // Add diff
                if (match.pointsDiff) {
                    newStandings[match.t1Index].pointsDiff += match.pointsDiff;
                    newStandings[match.t2Index].pointsDiff -= match.pointsDiff;
                }
            } else {
                newStandings[match.t2Index].won += 1;
                newStandings[match.t1Index].lost += 1;
                // Add diff
                if (match.pointsDiff) {
                    newStandings[match.t2Index].pointsDiff += match.pointsDiff;
                    newStandings[match.t1Index].pointsDiff -= match.pointsDiff;
                }
            }
        }
    });

    return newStandings;
};

// --- INTERNAL COMPONENTS ---

// Bracket View Component with SVG Lines
const BracketView: React.FC<{
  matches: TournamentMatch[];
  onMatchClick: (m: TournamentMatch) => void;
  currentMatchId: string | null;
}> = ({ matches, onMatchClick, currentMatchId }) => {
  
  // 1. Group matches by Round
  const rounds = useMemo(() => {
    const r: TournamentMatch[][] = [];
    matches.forEach(m => {
      const roundIdx = m.round || 0;
      if (!r[roundIdx]) r[roundIdx] = [];
      r[roundIdx].push(m);
    });
    return r;
  }, [matches]);

  // 2. Calculate Layout Coordinates
  const CARD_WIDTH = 200;
  const CARD_HEIGHT = 80;
  const GAP_X = 80; // Horizontal space for lines
  const GAP_Y = 30; // Vertical space between cards in Round 0

  const layout = useMemo(() => {
    const map = new Map<string, { x: number, y: number }>();
    
    // Calculate positions column by column
    rounds.forEach((roundMatches, rIdx) => {
      roundMatches.forEach((match, mIdx) => {
         const x = rIdx * (CARD_WIDTH + GAP_X) + 40; // 40px padding-left
         let y = 0;
         
         if (rIdx === 0) {
           // Round 0 determines the vertical rhythm
           y = mIdx * (CARD_HEIGHT + GAP_Y) + 40; // 40px padding-top
         } else {
           // Subsequent rounds are centered relative to their feeders in the previous round
           const prevRound = rounds[rIdx - 1];
           const parent1 = prevRound[mIdx * 2];
           const parent2 = prevRound[mIdx * 2 + 1];
           
           if (parent1 && parent2) {
              const y1 = map.get(parent1.id)?.y || 0;
              const y2 = map.get(parent2.id)?.y || 0;
              y = (y1 + y2) / 2;
           } else {
              // Fallback
              y = mIdx * (CARD_HEIGHT + GAP_Y);
           }
         }
         
         map.set(match.id, { x, y });
      });
    });
    return map;
  }, [rounds]);

  // 3. Calculate Container Dimensions
  const maxWidth = (rounds.length) * (CARD_WIDTH + GAP_X) + 40;
  const maxHeight = (rounds[0]?.length || 0) * (CARD_HEIGHT + GAP_Y) + 80;

  return (
    <div className="w-full h-full overflow-auto bg-slate-50 dark:bg-slate-900 relative cursor-grab active:cursor-grabbing">
      <div style={{ width: Math.max(maxWidth, 1000), height: Math.max(maxHeight, 600) }} className="relative">
         
         {/* SVG Layer for Connecting Lines */}
         <svg className="absolute inset-0 pointer-events-none" width="100%" height="100%">
           <defs>
             <linearGradient id="gradient-line" x1="0%" y1="0%" x2="100%" y2="0%">
               <stop offset="0%" stopColor="#10b981" />
               <stop offset="100%" stopColor="#3b82f6" />
             </linearGradient>
           </defs>
           {matches.map(match => {
              if (!match.nextMatchId) return null;
              const start = layout.get(match.id);
              const end = layout.get(match.nextMatchId);
              if (!start || !end) return null;

              // Coordinates
              const startX = start.x + CARD_WIDTH;
              const startY = start.y + CARD_HEIGHT / 2;
              const endX = end.x;
              const endY = end.y + CARD_HEIGHT / 2;

              // Bezier Control Points
              const c1x = startX + (GAP_X * 0.6);
              const c1y = startY;
              const c2x = endX - (GAP_X * 0.6);
              const c2y = endY;

              const isCompleted = match.status === 'completed';

              return (
                <path 
                  key={`link-${match.id}`}
                  d={`M ${startX} ${startY} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${endX} ${endY}`}
                  fill="none"
                  stroke={isCompleted ? "#10b981" : "#94a3b8"} // slate-400 for light, slate-600 logic handled by color
                  strokeWidth={isCompleted ? 2 : 1.5}
                  className={`transition-all duration-500 opacity-60 dark:opacity-40 ${isCompleted ? 'opacity-80' : ''}`}
                />
              );
           })}
         </svg>

         {/* HTML Layer for Match Cards */}
         {matches.map(match => {
           const pos = layout.get(match.id);
           if (!pos) return null;
           
           const isGhost = match.t1Name === 'BYE' && match.t2Name === 'BYE';
           const isActive = match.status === 'active';
           const isPlayable = match.status === 'pending';
           
           const opacity = isGhost ? 0.1 : 1;

           return (
             <div 
               key={match.id}
               style={{ 
                  position: 'absolute', 
                  left: pos.x, 
                  top: pos.y,
                  width: CARD_WIDTH,
                  height: CARD_HEIGHT,
                  opacity
               }}
               className={`
                  flex flex-col justify-center rounded-lg border shadow-lg transition-all duration-200
                  ${isActive ? 'bg-white dark:bg-slate-800 border-emerald-500 ring-2 ring-emerald-500/50 z-20 scale-105' : 
                    isPlayable ? 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 hover:border-emerald-400 hover:shadow-emerald-500/10 cursor-pointer z-10' :
                    'bg-slate-100 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800'
                  }
               `}
               onClick={() => !isGhost && isPlayable && onMatchClick(match)}
             >
                {/* Team 1 Row */}
                <div className={`flex justify-between items-center px-3 py-1 ${match.winnerIndex !== null && match.winnerIndex === match.t1Index ? 'bg-emerald-500/10' : ''} rounded-t-lg`}>
                   <div className="flex items-center space-x-2 overflow-hidden">
                      <span className={`text-xs font-bold truncate ${match.winnerIndex !== null && match.winnerIndex === match.t1Index ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>
                         {match.t1Name === 'BYE' ? '—' : match.t1Name}
                      </span>
                   </div>
                   {match.winnerIndex !== null && match.winnerIndex === match.t1Index && <Crown className="w-3 h-3 text-yellow-500 dark:text-yellow-400 shrink-0" />}
                </div>

                <div className="h-px bg-slate-200 dark:bg-slate-700/50 w-full" />

                {/* Team 2 Row */}
                <div className={`flex justify-between items-center px-3 py-1 ${match.winnerIndex !== null && match.winnerIndex === match.t2Index ? 'bg-emerald-500/10' : ''} rounded-b-lg`}>
                   <div className="flex items-center space-x-2 overflow-hidden">
                      <span className={`text-xs font-bold truncate ${match.winnerIndex !== null && match.winnerIndex === match.t2Index ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300'}`}>
                         {match.t2Name === 'BYE' ? '—' : match.t2Name}
                      </span>
                   </div>
                   {match.winnerIndex !== null && match.winnerIndex === match.t2Index && <Crown className="w-3 h-3 text-yellow-500 dark:text-yellow-400 shrink-0" />}
                </div>
                
                {isActive && (
                    <div className="absolute -top-2 -right-2 w-4 h-4 bg-emerald-500 rounded-full animate-ping" />
                )}
                {match.scoreSummary && match.scoreSummary !== 'Bye' && !isActive && (
                   <div className="absolute -bottom-5 left-0 w-full text-center">
                     <span className="text-[10px] font-mono text-slate-500 bg-white dark:bg-slate-900 px-2 rounded border border-slate-200 dark:border-slate-800">
                       {match.scoreSummary}
                     </span>
                   </div>
                )}
             </div>
           )
         })}
      </div>
    </div>
  );
};


const initialPlayerState = (name: string, id: PlayerSide) => ({
  id,
  name,
  score: 0,
  gamesWon: 0
});

const initialTournamentData: TournamentData = {
  id: '',
  createdAt: 0,
  lastUpdated: 0,
  isActive: false,
  type: 'round-robin',
  format: 'solo',
  teams: [],
  matches: [],
  standings: [],
  currentMatchId: null
};

const App: React.FC = () => {
  // -- Setup State --
  const [isSetupMode, setIsSetupMode] = useState(true);
  const [matchType, setMatchType] = useState<'single' | 'series' | 'tournament'>('single');
  const [showHistory, setShowHistory] = useState(false);
  const [historyTab, setHistoryTab] = useState<'tournaments' | 'matches'>('tournaments');
  
  // Single/Series Settings (loaded from defaults)
  const [setupTargetPoints, setSetupTargetPoints] = useState<number>(DEFAULT_POINTS_TO_WIN);
  const [setupP1Name, setSetupP1Name] = useState('Player 1');
  const [setupP2Name, setSetupP2Name] = useState('Player 2');
  const [setupSeriesLength, setSetupSeriesLength] = useState<number>(3);

  // Tournament Settings
  const [tourneyFormat, setTourneyFormat] = useState<TournamentFormat>('solo');
  const [tourneyType, setTourneyType] = useState<TournamentType>('round-robin');
  const [tourneyTeamCount, setTourneyTeamCount] = useState<number>(4);
  const [tourneyTeamNames, setTourneyTeamNames] = useState<string[]>([]);
  const [showTourneyNameInput, setShowTourneyNameInput] = useState(false);
  
  // Seeding State
  const [showSeedingStep, setShowSeedingStep] = useState(false);
  const [seedingTeams, setSeedingTeams] = useState<string[]>([]);

  // -- Persistence & History State --
  const [tournamentHistory, setTournamentHistory] = useState<TournamentData[]>([]);
  const [pastMatches, setPastMatches] = useState<SavedMatch[]>([]);
  const [recentPlayers, setRecentPlayers] = useState<string[]>([]);
  const [isDark, setIsDark] = useState(true);
  const [appSettings, setAppSettings] = useState<AppSettings>(storageService.loadSettings());

  // -- App State --
  const [gameState, setGameState] = useState<GameState>({
    players: {
      [PlayerSide.Player1]: initialPlayerState('Player 1', PlayerSide.Player1),
      [PlayerSide.Player2]: initialPlayerState('Player 2', PlayerSide.Player2),
    },
    server: PlayerSide.Player1,
    matchHistory: [],
    gameHistory: [],
    isMatchOver: false,
    winner: null,
    currentSet: 1,
    targetPoints: DEFAULT_POINTS_TO_WIN,
    maxPoints: DEFAULT_MAX_POINTS,
    seriesLength: 1
  });

  const [tournamentData, setTournamentData] = useState<TournamentData>(initialTournamentData);

  const [showAnalysis, setShowAnalysis] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [analysisData, setAnalysisData] = useState<MatchAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Modal States
  const [showSettings, setShowSettings] = useState(false);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveModalMode, setLeaveModalMode] = useState<'match' | 'tournament'>('match');
  const [showTournamentSummary, setShowTournamentSummary] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  
  // Edit States
  const [editingTeamIdx, setEditingTeamIdx] = useState<number | null>(null);
  const [editingMatch, setEditingMatch] = useState<TournamentMatch | null>(null);

  // -- INITIALIZATION --
  useEffect(() => {
    // 1. Load History
    setPastMatches(storageService.loadMatchHistory());
    setTournamentHistory(storageService.loadTournamentHistory());
    setRecentPlayers(storageService.getRecentPlayers());
    const savedSettings = storageService.loadSettings();
    setAppSettings(savedSettings);
    
    // Apply Settings
    soundService.setMuted(!savedSettings.soundEnabled);
    soundService.setHapticsEnabled(savedSettings.hapticsEnabled);
    setSetupTargetPoints(savedSettings.defaultTargetPoints);
    setSetupSeriesLength(savedSettings.defaultSeriesLength);

    // 2. Load Active State
    const savedGame = storageService.loadGameState();
    const savedTourney = storageService.loadTournamentData();
    const savedTheme = storageService.loadTheme();

    setIsDark(savedTheme);

    if (savedTourney && savedTourney.isActive) {
       setTournamentData(savedTourney);
       setIsSetupMode(false);
       if (savedGame && savedTourney.currentMatchId) {
          setGameState(savedGame);
       }
    } else if (savedGame && !savedGame.isMatchOver) {
       setGameState(savedGame);
       setMatchType(savedGame.seriesLength > 1 ? 'series' : 'single');
       setIsSetupMode(false);
    }
  }, []);

  // -- FIX #1: SCREEN WAKE LOCK --
  useEffect(() => {
    let wakeLock: any = null;

    const requestWakeLock = async () => {
      // Only request if match is active and not over
      if (!isSetupMode && !gameState.isMatchOver && 'wakeLock' in navigator) {
        try {
          wakeLock = await (navigator as any).wakeLock.request('screen');
        } catch (err) {
          console.warn('Wake Lock request failed:', err);
        }
      }
    };

    requestWakeLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isSetupMode, gameState.isMatchOver]);


  // -- PERSISTENCE EFFECTS --

  useEffect(() => {
     if (isDark) {
         document.documentElement.classList.add('dark');
     } else {
         document.documentElement.classList.remove('dark');
     }
     storageService.saveTheme(isDark);
  }, [isDark]);

  useEffect(() => {
      if (!isSetupMode && !tournamentData.isActive && !gameState.isMatchOver) {
          storageService.saveGameState(gameState);
      } else if (tournamentData.isActive) {
          storageService.saveTournamentData(tournamentData);
          if (tournamentData.currentMatchId) {
              storageService.saveGameState(gameState);
          }
      }
  }, [gameState, tournamentData, isSetupMode]);
  
  const handleUpdateSettings = (newSettings: AppSettings) => {
    setAppSettings(newSettings);
    storageService.saveSettings(newSettings);
    soundService.setMuted(!newSettings.soundEnabled);
    soundService.setHapticsEnabled(newSettings.hapticsEnabled);
    // Update setup defaults immediately if in setup mode
    if (isSetupMode) {
      setSetupTargetPoints(newSettings.defaultTargetPoints);
      setSetupSeriesLength(newSettings.defaultSeriesLength);
    }
  };

  const handleUpdatePlayerNames = (p1Name: string, p2Name: string) => {
     setGameState(prev => ({
       ...prev,
       players: {
         [PlayerSide.Player1]: { ...prev.players[PlayerSide.Player1], name: p1Name },
         [PlayerSide.Player2]: { ...prev.players[PlayerSide.Player2], name: p2Name }
       }
     }));
  };

  // -- FIX #3: WALKOVER LOGIC --
  const handleWalkover = (winnerSide: PlayerSide) => {
      setGameState(prev => ({
          ...prev,
          winner: winnerSide,
          isMatchOver: true,
      }));
      // This will trigger the "Match Over" state in the UI. 
      // The user can then click "Finish" -> "Confirm Result & Exit" to save correctly to tournament/history.
  };

  // -- Helpers --

  const calculateMaxPoints = (target: number) => {
    if (target <= 11) return 15;
    return Math.max(30, target + 9);
  };

  // Check if tournament is complete
  const isTournamentComplete = useMemo(() => {
    if (!tournamentData.isActive) return false;
    const activeOrPending = tournamentData.matches.filter(m => m.status === 'active' || m.status === 'pending');
    return activeOrPending.length === 0 && tournamentData.matches.every(m => m.status !== 'active');
  }, [tournamentData]);

  // -- Logic: Tournament --

  const initializeTournamentNames = (count: number, format: TournamentFormat) => {
    const base = format === 'solo' ? 'Player' : format === 'double' ? 'Pair' : 'Team';
    const newNames = Array(count).fill('').map((_, i) => `${base} ${i + 1}`);
    setTourneyTeamNames(newNames);
  };

  // Seeding Logic
  const handleSeedingDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData("text/plain", index.toString());
  };

  const handleSeedingDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleSeedingDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    const sourceIndex = parseInt(e.dataTransfer.getData("text/plain"));
    if (sourceIndex === targetIndex) return;

    const newTeams = [...seedingTeams];
    const [movedItem] = newTeams.splice(sourceIndex, 1);
    newTeams.splice(targetIndex, 0, movedItem);
    setSeedingTeams(newTeams);
  };

  const shuffleSeeding = () => {
    const shuffled = [...seedingTeams];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setSeedingTeams(shuffled);
  };

  const smartSeedingSort = () => {
    const n = seedingTeams.length; 
    
    const nextLayer = (currentOrder: number[]) => {
       const m = currentOrder.length * 2;
       const nextOrder: number[] = [];
       for (let i = 0; i < currentOrder.length; i++) {
           nextOrder.push(currentOrder[i]);
           nextOrder.push(m - 1 - currentOrder[i]);
       }
       return nextOrder;
    };

    let seedsIndices = [0];
    while (seedsIndices.length < n) {
        seedsIndices = nextLayer(seedsIndices);
    }
    
    const newOrder = seedsIndices.map(idx => seedingTeams[idx]);
    setSeedingTeams(newOrder);
  };

  const initiateTournamentSetup = () => {
    if (tourneyTeamNames.some(n => !n.trim())) {
      alert("Please enter names for all participants.");
      return;
    }

    // Save names to DB
    storageService.addRecentPlayers(tourneyTeamNames);
    setRecentPlayers(storageService.getRecentPlayers());

    if (tourneyType === 'knockout') {
        // Prepare Seeding Step
        const nextPowerOf2 = Math.pow(2, Math.ceil(Math.log2(tourneyTeamCount)));
        let seeds = [...tourneyTeamNames];
        while (seeds.length < nextPowerOf2) seeds.push("BYE");
        setSeedingTeams(seeds);
        setShowSeedingStep(true);
        setShowTourneyNameInput(false);
    } else {
        // Round Robin - Auto Generate
        generateRoundRobin();
    }
  };

  const generateRoundRobin = () => {
    let matches: TournamentMatch[] = [];
    for (let i = 0; i < tourneyTeamCount; i++) {
        for (let j = i + 1; j < tourneyTeamCount; j++) {
          matches.push({
            id: `m_${i}_${j}`,
            t1Index: i,
            t2Index: j,
            t1Name: tourneyTeamNames[i],
            t2Name: tourneyTeamNames[j],
            winnerIndex: null,
            scoreSummary: '',
            status: 'pending',
            isPlayoff: false
          });
        }
    }
    finalizeTournamentStart(matches, tourneyTeamNames);
  };

  const finalizeKnockoutTournament = () => {
    const seeds = seedingTeams; 
    const totalRounds = Math.log2(seeds.length);
    let matchCounter = 0;
    
    const firstRoundMatches: TournamentMatch[] = [];
    for (let i = 0; i < seeds.length; i += 2) {
        const t1 = seeds[i];
        const t2 = seeds[i+1];
        
        firstRoundMatches.push({
          id: `r0_m${matchCounter++}`,
          t1Index: t1 === "BYE" ? -1 : i, 
          t2Index: t2 === "BYE" ? -1 : i + 1,
          t1Name: t1,
          t2Name: t2,
          winnerIndex: null,
          scoreSummary: '',
          status: 'scheduled', 
          round: 0,
          isPlayoff: true 
        });
    }

    let matches = [...firstRoundMatches];
    let currentRoundMatches = firstRoundMatches;
    
    for (let r = 1; r < totalRounds; r++) {
        const nextRoundMatches: TournamentMatch[] = [];
        for (let i = 0; i < currentRoundMatches.length; i += 2) {
          const m1 = currentRoundMatches[i];
          const m2 = currentRoundMatches[i+1];
          const nextMatchId = `r${r}_m${matchCounter++}`;
          
          m1.nextMatchId = nextMatchId;
          m1.nextMatchSlot = 0;
          m2.nextMatchId = nextMatchId;
          m2.nextMatchSlot = 1;

          nextRoundMatches.push({
            id: nextMatchId,
            t1Index: null, t2Index: null,
            t1Name: "TBD", t2Name: "TBD",
            winnerIndex: null, scoreSummary: '',
            status: 'scheduled', round: r,
            isPlayoff: true
          });
        }
        matches = [...matches, ...nextRoundMatches];
        currentRoundMatches = nextRoundMatches;
    }

    // Process Byes
    const processByes = (ms: TournamentMatch[]) => {
         let changed = false;
         ms.forEach(m => {
            if (m.status === 'completed') return;
            const isBye1 = m.t1Name === 'BYE';
            const isBye2 = m.t2Name === 'BYE';
            
            // Init Round 0
            if (m.round === 0 && !isBye1 && !isBye2 && m.status === 'scheduled') {
               m.status = 'pending';
               changed = true;
            }

            if ((isBye2 && !isBye1) || (isBye1 && !isBye2) || (isBye1 && isBye2)) {
               m.status = 'completed';
               m.scoreSummary = 'Bye';
               m.winnerIndex = isBye2 ? m.t1Index : m.t2Index;
               if (isBye1 && isBye2) { m.t1Name = "BYE"; m.winnerIndex = -1; }
               
               const winnerName = isBye2 ? m.t1Name : (isBye1 && isBye2 ? "BYE" : m.t2Name);
               
               if (m.nextMatchId) {
                  const next = ms.find(n => n.id === m.nextMatchId);
                  if (next) {
                     if (m.nextMatchSlot === 0) { next.t1Name = winnerName; next.t1Index = m.winnerIndex; }
                     else { next.t2Name = winnerName; next.t2Index = m.winnerIndex; }
                  }
               }
               changed = true;
            }

            // Check later rounds
            if (m.round! > 0 && m.t1Name !== 'TBD' && m.t2Name !== 'TBD' && m.t1Name !== 'BYE' && m.t2Name !== 'BYE' && m.status === 'scheduled') {
               m.status = 'pending';
               changed = true;
            }
         });
         if (changed) processByes(ms);
    };
    processByes(matches);

    finalizeTournamentStart(matches, seeds);
  };

  const finalizeTournamentStart = (matches: TournamentMatch[], finalTeams: string[]) => {
    const newTournament: TournamentData = {
      id: generateId(),
      createdAt: Date.now(),
      lastUpdated: Date.now(),
      isActive: true,
      type: tourneyType,
      format: tourneyFormat,
      teams: finalTeams,
      matches: matches,
      standings: finalTeams.map(() => ({ played: 0, won: 0, lost: 0, pointsDiff: 0 })),
      currentMatchId: null
    };

    setTournamentData(newTournament);
    setIsSetupMode(false);
    setShowSeedingStep(false);
  };

  const saveAndExitTournament = () => {
    // Update history
    const current = { ...tournamentData, lastUpdated: Date.now(), isActive: false };
    const newHistory = [current, ...tournamentHistory.filter(t => t.id !== current.id)];
    
    setTournamentHistory(newHistory);
    storageService.saveTournamentHistory(newHistory);
    storageService.clearTournamentData();
    storageService.clearGameState();

    // Reset
    setTournamentData(initialTournamentData);
    setIsSetupMode(true);
    setShowTournamentSummary(false);
  };

  const handleTournamentExit = () => {
    setLeaveModalMode('tournament');
    setShowLeaveModal(true);
  };

  const saveCurrentMatch = () => {
     const p1 = gameState.players[PlayerSide.Player1];
     const p2 = gameState.players[PlayerSide.Player2];

     const newMatch: SavedMatch = {
       id: generateId(),
       timestamp: Date.now(),
       type: gameState.seriesLength > 1 ? 'series' : 'single',
       p1Name: p1.name,
       p2Name: p2.name,
       p1SetsWon: p1.gamesWon,
       p2SetsWon: p2.gamesWon,
       winner: gameState.winner,
       seriesLength: gameState.seriesLength,
       targetPoints: gameState.targetPoints,
       serializedState: gameState // Save full state for resumption
     };

     const newHistory = [newMatch, ...pastMatches];
     setPastMatches(newHistory);
     storageService.saveMatchHistory(newHistory);
     
     // Add to recent players
     storageService.addRecentPlayers([p1.name, p2.name]);
     setRecentPlayers(storageService.getRecentPlayers());
  };

  const resumeMatch = (match: SavedMatch) => {
    if (match.serializedState) {
        setGameState(match.serializedState);
        setMatchType(match.type === 'series' ? 'series' : 'single');
        setTournamentData(initialTournamentData); // Ensure we aren't in a tournament context
        setIsSetupMode(false);
        setShowHistory(false);
    }
  };

  const deleteTournament = (id: string) => {
     const newHist = tournamentHistory.filter(t => t.id !== id);
     setTournamentHistory(newHist);
     storageService.saveTournamentHistory(newHist);
  };

  const deleteMatch = (id: string) => {
     const newHist = pastMatches.filter(m => m.id !== id);
     setPastMatches(newHist);
     storageService.saveMatchHistory(newHist);
  };

  const resumeTournament = (t: TournamentData) => {
     setTournamentData({ ...t, isActive: true });
     setIsSetupMode(false);
     setShowHistory(false);
  };

  const startTournamentMatch = (match: TournamentMatch) => {
    const maxPoints = calculateMaxPoints(setupTargetPoints);
    setGameState({
      players: {
        [PlayerSide.Player1]: initialPlayerState(match.t1Name, PlayerSide.Player1),
        [PlayerSide.Player2]: initialPlayerState(match.t2Name, PlayerSide.Player2),
      },
      server: PlayerSide.Player1,
      matchHistory: [],
      gameHistory: [],
      isMatchOver: false,
      winner: null,
      currentSet: 1,
      targetPoints: setupTargetPoints,
      maxPoints: maxPoints,
      seriesLength: setupSeriesLength
    });
    setTournamentData(prev => ({ ...prev, currentMatchId: match.id }));
    setAnalysisData(null);
  };

  const completeTournamentMatch = () => {
    if (!tournamentData.currentMatchId || !gameState.winner) return;
    const matchId = tournamentData.currentMatchId;
    const p1 = gameState.players[PlayerSide.Player1];
    const p2 = gameState.players[PlayerSide.Player2];
    
    setTournamentData(prev => {
      const matchIndex = prev.matches.findIndex(m => m.id === matchId);
      if (matchIndex === -1) return prev;
      const match = prev.matches[matchIndex];
      const winnerName = gameState.winner === PlayerSide.Player1 ? p1.name : p2.name;
      
      // Calculate Points Difference
      const p1TotalPoints = gameState.matchHistory.filter(h => h.winner === PlayerSide.Player1).length;
      const p2TotalPoints = gameState.matchHistory.filter(h => h.winner === PlayerSide.Player2).length;
      const diff = Math.abs(p1TotalPoints - p2TotalPoints);

      const updatedMatches = [...prev.matches];
      updatedMatches[matchIndex] = {
        ...match,
        status: 'completed',
        winnerIndex: gameState.winner === PlayerSide.Player1 ? match.t1Index : match.t2Index,
        scoreSummary: `${p1.gamesWon}-${p2.gamesWon} (${p1.score}-${p2.score})`,
        pointsDiff: diff
      };

      // Recalculate standings for Round Robin
      let nextStandings = prev.standings;
      if (prev.type === 'round-robin') {
          nextStandings = recalculateStandings(updatedMatches, prev.teams.length);
      }

      // Propagate for Playoffs/Knockout
      if ((prev.type === 'knockout' || (prev.type === 'round-robin' && match.isPlayoff)) && match.nextMatchId) {
         const nextMatchIndex = updatedMatches.findIndex(m => m.id === match.nextMatchId);
         if (nextMatchIndex !== -1) {
             const nextMatch = { ...updatedMatches[nextMatchIndex] };
             if (match.nextMatchSlot === 0) {
                 nextMatch.t1Name = winnerName;
                 nextMatch.t1Index = match.winnerIndex;
             } else {
                 nextMatch.t2Name = winnerName;
                 nextMatch.t2Index = match.winnerIndex;
             }
             if (nextMatch.t1Name !== "TBD" && nextMatch.t2Name !== "TBD") {
                 nextMatch.status = 'pending';
             }
             updatedMatches[nextMatchIndex] = nextMatch;
         }
      }

      // Round Robin Transition Logic
      let nextMatches = updatedMatches;

      if (prev.type === 'round-robin') {
        const groupMatches = updatedMatches.filter(m => !m.isPlayoff);
        const isGroupStageComplete = groupMatches.every(m => m.status === 'completed');
        const hasPlayoffs = updatedMatches.some(m => m.isPlayoff);

        if (isGroupStageComplete && !hasPlayoffs) {
            // TIE BREAKER LOGIC: Wins -> Head-to-Head -> Points Diff -> Losses
            const sortedIndices = prev.teams.map((_, i) => i)
                .sort((a, b) => {
                    const teamA = nextStandings[a];
                    const teamB = nextStandings[b];
                    
                    // 1. Wins
                    if (teamB.won !== teamA.won) return teamB.won - teamA.won;
                    
                    // 2. Head-to-Head
                    // Find if they played each other
                    const h2hMatch = groupMatches.find(m => 
                        (m.t1Index === a && m.t2Index === b) || (m.t1Index === b && m.t2Index === a)
                    );
                    
                    if (h2hMatch && h2hMatch.winnerIndex !== null) {
                        return h2hMatch.winnerIndex === a ? -1 : 1; // Winner comes first
                    }

                    // 3. Points Diff
                    if (teamB.pointsDiff !== teamA.pointsDiff) return teamB.pointsDiff - teamA.pointsDiff;
                    
                    // 4. Losses
                    return teamA.lost - teamB.lost; 
                });

            const count = prev.teams.length;
            
            if (count >= 3 && count <= 5) {
                nextMatches.push({
                    id: `playoff_final`,
                    t1Index: sortedIndices[0], t2Index: sortedIndices[1],
                    t1Name: prev.teams[sortedIndices[0]], t2Name: prev.teams[sortedIndices[1]],
                    winnerIndex: null, scoreSummary: '', status: 'pending', isPlayoff: true, round: 99
                });
            } else if (count >= 6 && count <= 10) {
                const finalId = `playoff_final`;
                nextMatches.push({
                    id: `playoff_semi_1`,
                    t1Index: sortedIndices[0], t2Index: sortedIndices[3],
                    t1Name: prev.teams[sortedIndices[0]], t2Name: prev.teams[sortedIndices[3]],
                    winnerIndex: null, scoreSummary: '', status: 'pending', isPlayoff: true, round: 98,
                    nextMatchId: finalId, nextMatchSlot: 0
                });
                nextMatches.push({
                    id: `playoff_semi_2`,
                    t1Index: sortedIndices[1], t2Index: sortedIndices[2],
                    t1Name: prev.teams[sortedIndices[1]], t2Name: prev.teams[sortedIndices[2]],
                    winnerIndex: null, scoreSummary: '', status: 'pending', isPlayoff: true, round: 98,
                    nextMatchId: finalId, nextMatchSlot: 1
                });
                nextMatches.push({
                    id: finalId,
                    t1Index: null, t2Index: null,
                    t1Name: "TBD", t2Name: "TBD",
                    winnerIndex: null, scoreSummary: '', status: 'scheduled', isPlayoff: true, round: 99
                });
            }
        }
      }
      
      const pendingMatches = nextMatches.filter(m => m.status !== 'completed');
      if (pendingMatches.length === 0) {
          setTimeout(() => setShowTournamentSummary(true), 500);
      }

      return { ...prev, matches: nextMatches, standings: nextStandings, currentMatchId: null };
    });
  };

  const handleManualEditResult = (matchId: string, winnerIndex: number | null, scoreSummary: string) => {
      setTournamentData(prev => {
          const idx = prev.matches.findIndex(m => m.id === matchId);
          if (idx === -1) return prev;
          
          const updatedMatches = [...prev.matches];
          const oldMatch = updatedMatches[idx];
          
          updatedMatches[idx] = {
              ...oldMatch,
              winnerIndex,
              scoreSummary,
              status: winnerIndex !== null ? 'completed' : 'pending'
          };
          
          let nextStandings = prev.standings;
          if (prev.type === 'round-robin') {
              nextStandings = recalculateStandings(updatedMatches, prev.teams.length);
          }
          
          return { ...prev, matches: updatedMatches, standings: nextStandings };
      });
  };

  const handleRematch = (match: TournamentMatch) => {
      // 1. Reset match in tournament data
      setTournamentData(prev => {
          const idx = prev.matches.findIndex(m => m.id === match.id);
          if (idx === -1) return prev;

          const updatedMatches = [...prev.matches];
          updatedMatches[idx] = {
              ...match,
              status: 'pending',
              winnerIndex: null,
              scoreSummary: '',
              pointsDiff: 0
          };

          // 2. Recalculate standings immediately to remove the old result
          let nextStandings = prev.standings;
          if (prev.type === 'round-robin') {
              nextStandings = recalculateStandings(updatedMatches, prev.teams.length);
          }

          return { ...prev, matches: updatedMatches, standings: nextStandings };
      });

      // 3. Start the match immediately
      startTournamentMatch(match);
  };

  const handleStartStandardMatch = () => {
    storageService.addRecentPlayers([setupP1Name, setupP2Name]);
    setRecentPlayers(storageService.getRecentPlayers());

    const maxPoints = calculateMaxPoints(setupTargetPoints);
    const finalSeriesLength = matchType === 'single' ? 1 : setupSeriesLength;
    setGameState({
      players: {
        [PlayerSide.Player1]: initialPlayerState(setupP1Name, PlayerSide.Player1),
        [PlayerSide.Player2]: initialPlayerState(setupP2Name, PlayerSide.Player2),
      },
      server: PlayerSide.Player1,
      matchHistory: [],
      gameHistory: [],
      isMatchOver: false,
      winner: null,
      currentSet: 1,
      targetPoints: setupTargetPoints,
      maxPoints: maxPoints,
      seriesLength: finalSeriesLength
    });
    setIsSetupMode(false);
    setTournamentData(initialTournamentData); 
    setAnalysisData(null);
  };

  const checkGameWinner = (p1Score: number, p2Score: number, target: number, max: number): PlayerSide | null => {
    if (p1Score >= target && (p1Score - p2Score) >= POINTS_DIFF_REQUIRED) return PlayerSide.Player1;
    if (p2Score >= target && (p2Score - p1Score) >= POINTS_DIFF_REQUIRED) return PlayerSide.Player2;
    if (p1Score === max) return PlayerSide.Player1;
    if (p2Score === max) return PlayerSide.Player2;
    return null;
  };

  const handleScore = (scorerId: PlayerSide) => {
    if (gameState.isMatchOver) return;
    
    // Audio/Haptics
    soundService.playScoreSound();
    soundService.vibrate(20);

    setGameState(prev => {
      const p1 = prev.players[PlayerSide.Player1];
      const p2 = prev.players[PlayerSide.Player2];
      const historyEntry = {
        winner: scorerId,
        p1ScoreSnapshot: p1.score,
        p2ScoreSnapshot: p2.score,
        timestamp: Date.now(),
        server: prev.server
      };
      const newP1Score = scorerId === PlayerSide.Player1 ? p1.score + 1 : p1.score;
      const newP2Score = scorerId === PlayerSide.Player2 ? p2.score + 1 : p2.score;
      const gameWinner = checkGameWinner(newP1Score, newP2Score, prev.targetPoints, prev.maxPoints);
      
      let nextServer = scorerId; 
      let nextP1Games = p1.gamesWon;
      let nextP2Games = p2.gamesWon;
      let isMatchFinished = false;
      let finalWinner: PlayerSide | null = null;
      let resetScores = false;

      if (gameWinner) {
        soundService.vibrate([50, 50, 50]); // Success pattern
        if (gameWinner === PlayerSide.Player1) nextP1Games++;
        else nextP2Games++;
        const gamesPlayed = nextP1Games + nextP2Games;
        const remainingGames = prev.seriesLength - gamesPlayed;

        if (nextP1Games > nextP2Games + remainingGames) {
            isMatchFinished = true;
            finalWinner = PlayerSide.Player1;
        } else if (nextP2Games > nextP1Games + remainingGames) {
            isMatchFinished = true;
            finalWinner = PlayerSide.Player2;
        } else if (remainingGames === 0) {
            isMatchFinished = true;
            finalWinner = nextP1Games > nextP2Games ? PlayerSide.Player1 : 
                          nextP2Games > nextP1Games ? PlayerSide.Player2 : null;
        } else {
            resetScores = true;
            nextServer = gameWinner; 
        }
      }
      return {
        ...prev,
        players: {
          [PlayerSide.Player1]: { ...p1, score: resetScores ? 0 : newP1Score, gamesWon: nextP1Games },
          [PlayerSide.Player2]: { ...p2, score: resetScores ? 0 : newP2Score, gamesWon: nextP2Games },
        },
        server: nextServer,
        gameHistory: resetScores ? [] : [...prev.gameHistory, historyEntry],
        matchHistory: [...prev.matchHistory, historyEntry],
        isMatchOver: isMatchFinished,
        winner: finalWinner,
        currentSet: resetScores ? prev.currentSet + 1 : prev.currentSet
      };
    });
  };

  const handleUndo = () => {
    if (gameState.gameHistory.length === 0 || gameState.isMatchOver) return;
    setGameState(prev => {
      const lastAction = prev.gameHistory[prev.gameHistory.length - 1];
      return {
        ...prev,
        players: {
          [PlayerSide.Player1]: { ...prev.players[PlayerSide.Player1], score: lastAction.p1ScoreSnapshot },
          [PlayerSide.Player2]: { ...prev.players[PlayerSide.Player2], score: lastAction.p2ScoreSnapshot },
        },
        server: lastAction.server,
        gameHistory: prev.gameHistory.slice(0, -1),
        matchHistory: prev.matchHistory.slice(0, -1)
      };
    });
  };

  const handleAnalyze = async () => {
    if (!gameState.winner) return;
    try {
      setIsAnalyzing(true);
      setShowAnalysis(true);
      const p1 = gameState.players[PlayerSide.Player1];
      const p2 = gameState.players[PlayerSide.Player2];
      const winnerName = gameState.winner === PlayerSide.Player1 ? p1.name : p2.name;
      
      // Determine Context
      let context = "a casual match";
      if (tournamentData.isActive) {
          const match = tournamentData.matches.find(m => m.id === tournamentData.currentMatchId);
          if (match?.isPlayoff) {
              context = match.round === 99 ? "the Grand Final of the tournament" : "a crucial playoff match";
          } else {
              context = "a group stage match in the tournament";
          }
      }

      const analysis = await generateMatchAnalysis(
        p1.name,
        p2.name,
        gameState.matchHistory,
        winnerName,
        context
      );
      setAnalysisData(analysis);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExitAction = (action: 'save' | 'discard') => {
    if (leaveModalMode === 'tournament') {
        if (action === 'save') {
            saveAndExitTournament();
        } else {
             setTournamentData(initialTournamentData);
             storageService.clearTournamentData();
             setIsSetupMode(true);
             setShowTournamentSummary(false);
        }
    } else {
        // Match Mode
        if (action === 'save') {
            saveCurrentMatch();
            if (tournamentData.isActive && tournamentData.currentMatchId && gameState.isMatchOver) {
                completeTournamentMatch();
                setShowLeaveModal(false);
                return;
            }
        } else {
            // Discarding active match state
            storageService.clearGameState();
        }
        
        if (tournamentData.isActive) {
            setTournamentData(prev => ({ ...prev, currentMatchId: null }));
        } else {
            setIsSetupMode(true);
        }
    }
    setShowLeaveModal(false);
  };

  // --- VIEWS ---

  // 1. History View
  if (showHistory) {
     return (
        <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900 p-4 sm:p-8">
           <div className="max-w-4xl w-full mx-auto space-y-6">
              <div className="flex items-center justify-between">
                 <div className="flex items-center space-x-3">
                    <Button variant="ghost" onClick={() => setShowHistory(false)} icon={<ArrowRight className="w-5 h-5 rotate-180" />}>Back</Button>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">History</h1>
                 </div>
              </div>
              
              <div className="flex space-x-4 border-b border-slate-200 dark:border-slate-700">
                 <button 
                    onClick={() => setHistoryTab('tournaments')}
                    className={`pb-3 px-1 font-semibold text-sm transition-colors ${historyTab === 'tournaments' ? 'text-emerald-500 border-b-2 border-emerald-500' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                 >
                    Tournaments ({tournamentHistory.length})
                 </button>
                 <button 
                    onClick={() => setHistoryTab('matches')}
                    className={`pb-3 px-1 font-semibold text-sm transition-colors ${historyTab === 'matches' ? 'text-emerald-500 border-b-2 border-emerald-500' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                 >
                    Matches ({pastMatches.length})
                 </button>
              </div>

              {historyTab === 'tournaments' ? (
                  tournamentHistory.length === 0 ? (
                     <div className="text-center py-20 bg-slate-100 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                        <Archive className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-4" />
                        <p className="text-slate-500 dark:text-slate-400">No saved tournaments yet.</p>
                     </div>
                  ) : (
                     <div className="grid gap-4">
                        {tournamentHistory.map((t) => (
                           <div key={t.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm hover:shadow-md transition-all">
                              <div className="space-y-1">
                                 <div className="flex items-center space-x-2">
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase ${t.type === 'knockout' ? 'bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400' : 'bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400'}`}>
                                       {t.type}
                                    </span>
                                    <span className="text-slate-900 dark:text-white font-semibold">{t.teams.length} Teams</span>
                                 </div>
                                 <div className="text-xs text-slate-500 flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {new Date(t.lastUpdated).toLocaleDateString()} • {new Date(t.lastUpdated).toLocaleTimeString()}
                                 </div>
                              </div>
                              <div className="flex items-center gap-2 w-full sm:w-auto">
                                 <Button size="sm" onClick={() => resumeTournament(t)} icon={<Play className="w-4 h-4 fill-current" />} className="flex-1 sm:flex-none">Resume</Button>
                                 <Button variant="secondary" size="sm" onClick={() => deleteTournament(t.id)} className="text-rose-500 hover:text-rose-600 border-slate-200 dark:border-slate-700"><Trash2 className="w-4 h-4" /></Button>
                              </div>
                           </div>
                        ))}
                     </div>
                  )
              ) : (
                  pastMatches.length === 0 ? (
                     <div className="text-center py-20 bg-slate-100 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700">
                        <Swords className="w-12 h-12 text-slate-400 dark:text-slate-600 mx-auto mb-4" />
                        <p className="text-slate-500 dark:text-slate-400">No match history yet.</p>
                     </div>
                  ) : (
                     <div className="grid gap-4">
                        {pastMatches.map((m) => (
                           <div key={m.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-5 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm hover:shadow-md transition-all">
                              <div className="flex-1 w-full sm:w-auto">
                                 <div className="flex justify-between items-center mb-2">
                                    <div className="flex items-center gap-2">
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase ${m.type === 'series' ? 'bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400' : 'bg-teal-100 dark:bg-teal-500/20 text-teal-600 dark:text-teal-400'}`}>
                                            {m.type === 'series' ? `Best of ${m.seriesLength}` : 'Single Game'}
                                        </span>
                                        {m.serializedState && !m.winner && (
                                            <span className="text-xs font-bold px-2 py-0.5 rounded uppercase bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400">
                                                In Progress
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-slate-400 text-xs">{new Date(m.timestamp).toLocaleDateString()}</span>
                                 </div>
                                 <div className="flex items-center justify-between space-x-8">
                                    <div className={`flex-1 text-right font-bold ${m.winner === PlayerSide.Player1 ? 'text-emerald-500' : 'text-slate-900 dark:text-white'}`}>{m.p1Name}</div>
                                    <div className="flex items-center space-x-3 bg-slate-100 dark:bg-slate-900 px-3 py-1 rounded-lg font-mono font-bold text-lg border border-slate-200 dark:border-slate-700">
                                       <span className={m.winner === PlayerSide.Player1 ? 'text-emerald-500' : 'text-slate-500'}>{m.p1SetsWon}</span>
                                       <span className="text-slate-400">-</span>
                                       <span className={m.winner === PlayerSide.Player2 ? 'text-blue-500' : 'text-slate-500'}>{m.p2SetsWon}</span>
                                    </div>
                                    <div className={`flex-1 text-left font-bold ${m.winner === PlayerSide.Player2 ? 'text-blue-500' : 'text-slate-900 dark:text-white'}`}>{m.p2Name}</div>
                                 </div>
                              </div>
                              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                                 {m.serializedState && !m.winner && (
                                     <Button size="sm" onClick={() => resumeMatch(m)} icon={<PauseCircle className="w-4 h-4 fill-current" />}>Resume</Button>
                                 )}
                                 <Button variant="secondary" size="sm" onClick={() => deleteMatch(m.id)} className="text-rose-500 hover:text-rose-600 border-slate-200 dark:border-slate-700 shrink-0"><Trash2 className="w-4 h-4" /></Button>
                              </div>
                           </div>
                        ))}
                     </div>
                  )
              )}
           </div>
        </div>
     )
  }

  // 2. Setup Views
  if (isSetupMode) {
    return (
      <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900 items-center justify-center p-4 transition-colors">
        
        {/* Helper Datalist for Names */}
        <datalist id="recent-players">
            {recentPlayers.map((name, i) => <option key={i} value={name} />)}
        </datalist>

        <div className="max-w-md w-full bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-8 space-y-8 animate-in fade-in zoom-in-95 duration-300 overflow-y-auto max-h-screen relative">
          
          <div className="absolute top-4 right-4 flex space-x-2">
             <Button 
               variant="ghost" 
               size="sm" 
               onClick={() => setShowSettings(true)}
             >
               <Settings2 className="w-5 h-5" />
             </Button>
             <Button 
               variant="ghost" 
               size="sm" 
               onClick={() => setShowHistory(true)}
             >
               <History className="w-5 h-5" />
             </Button>
          </div>

          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center bg-emerald-100 dark:bg-emerald-500/10 p-4 rounded-full mb-2">
              <Trophy className="w-10 h-10 text-emerald-600 dark:text-emerald-500" />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">New Game</h1>
            <p className="text-slate-500 dark:text-slate-400">Configure match parameters</p>
          </div>

          <div className="space-y-8">
            {/* MATCH MODE SELECTION */}
            {!showTourneyNameInput && !showSeedingStep && (
              <>
                <div className="space-y-4">
                   <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-medium">
                      <Layers className="w-5 h-5 text-emerald-500" />
                      <span>Match Mode</span>
                   </div>
                   <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                     {(['single', 'series', 'tournament'] as const).map(type => (
                       <button 
                         key={type}
                         onClick={() => setMatchType(type)}
                         className={`py-2 rounded-md text-xs sm:text-sm font-semibold transition-all capitalize ${matchType === type ? 'bg-white dark:bg-emerald-600 text-emerald-600 dark:text-white shadow' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}
                       >
                         {type}
                       </button>
                     ))}
                   </div>
                </div>

                {matchType === 'tournament' && (
                  <div className="space-y-6 animate-in slide-in-from-right-4 fade-in duration-300">
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-medium">
                        <GitGraph className="w-5 h-5 text-emerald-500" />
                        <span>Tournament Type</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => setTourneyType('round-robin')} className={`py-2.5 px-3 rounded-xl border text-sm font-bold transition-all ${tourneyType === 'round-robin' ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'}`}>Round Robin</button>
                        <button onClick={() => setTourneyType('knockout')} className={`py-2.5 px-3 rounded-xl border text-sm font-bold transition-all ${tourneyType === 'knockout' ? 'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-600 dark:text-emerald-400' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'}`}>Knockout</button>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center text-slate-700 dark:text-slate-300 font-medium">
                        <div className="flex items-center space-x-2"><Table2 className="w-5 h-5 text-emerald-500" /><span>Teams</span></div>
                        <span className="text-2xl font-bold text-emerald-500">{tourneyTeamCount}</span>
                      </div>
                      <input type="range" min="3" max="16" step="1" value={tourneyTeamCount} onChange={(e) => setTourneyTeamCount(parseInt(e.target.value))} className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
                    </div>
                  </div>
                )}

                {matchType !== 'tournament' && (
                  <div className="space-y-3 animate-in slide-in-from-left-4 fade-in duration-300">
                    <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-medium">
                      <Users className="w-5 h-5 text-emerald-500" />
                      <span>Players</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                         <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Side 1</label>
                         <input list="recent-players" type="text" value={setupP1Name} onChange={(e) => setSetupP1Name(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none" />
                      </div>
                      <div className="space-y-1">
                         <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Side 2</label>
                         <input list="recent-players" type="text" value={setupP2Name} onChange={(e) => setSetupP2Name(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 outline-none" />
                      </div>
                    </div>
                  </div>
                )}

                {(matchType === 'series' || matchType === 'tournament') && (
                   <div className="space-y-4 pt-2">
                     <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">{matchType === 'tournament' ? 'Format per Match' : 'Series Length'}</label>
                     <div className="grid grid-cols-2 gap-2">
                       {[1, 3, 5, 7].map(num => (
                         <button key={num} onClick={() => setSetupSeriesLength(num)} className={`py-2 rounded-lg border text-sm font-bold transition-all ${setupSeriesLength === num ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:text-slate-800'}`}>{num === 1 ? 'Single Game' : `Best of ${num}`}</button>
                       ))}
                     </div>
                   </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300 font-medium">
                    <Hash className="w-5 h-5 text-emerald-500" />
                    <span>Points per Game</span>
                  </div>
                  <input type="number" value={setupTargetPoints || ''} onChange={(e) => setSetupTargetPoints(parseInt(e.target.value) || 0)} className="w-full bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-3 text-2xl font-black text-center text-slate-900 dark:text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none" min="1" />
                </div>

                {matchType === 'tournament' ? (
                  <Button size="lg" className="w-full py-4 mt-4" onClick={() => { initializeTournamentNames(tourneyTeamCount, tourneyFormat); setShowTourneyNameInput(true); }} icon={<ArrowRight className="w-5 h-5" />}>Next: Team Names</Button>
                ) : (
                  <Button size="lg" className="w-full py-4 mt-4" onClick={handleStartStandardMatch} disabled={setupTargetPoints < 1} icon={<Play className="w-5 h-5 fill-current" />}>Start Match</Button>
                )}
              </>
            )}

            {/* TEAM NAME INPUT VIEW */}
            {showTourneyNameInput && (
              <div className="space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                <div className="flex items-center space-x-2 mb-4">
                   <Button variant="ghost" size="sm" onClick={() => setShowTourneyNameInput(false)} className="px-0 pr-2"><ArrowRight className="w-5 h-5 rotate-180" /></Button>
                   <h3 className="text-lg font-bold text-slate-900 dark:text-white">Participating Teams</h3>
                </div>
                <div className="space-y-3 max-h-[40vh] overflow-y-auto pr-2">
                   {tourneyTeamNames.map((name, idx) => (
                     <div key={idx} className="flex items-center space-x-3">
                       <span className="text-xs font-mono text-slate-500 w-6 text-right">{idx + 1}</span>
                       <input 
                         type="text" 
                         list="recent-players"
                         value={name} 
                         onChange={(e) => { const newNames = [...tourneyTeamNames]; newNames[idx] = e.target.value; setTourneyTeamNames(newNames); }} 
                         placeholder={`Team ${idx + 1}`} 
                         className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm text-slate-900 dark:text-white focus:ring-1 focus:ring-emerald-500 outline-none" 
                       />
                     </div>
                   ))}
                </div>
                <Button size="lg" className="w-full py-4" onClick={initiateTournamentSetup} icon={<ArrowRight className="w-5 h-5" />}>
                   {tourneyType === 'knockout' ? "Next: Seeding" : "Generate Tournament"}
                </Button>
              </div>
            )}

            {/* SEEDING & MATCHUPS VIEW */}
            {showSeedingStep && (
              <div className="space-y-6 animate-in slide-in-from-right-8 fade-in duration-300">
                <div className="flex items-center justify-between mb-4">
                   <div className="flex items-center space-x-2">
                       <Button variant="ghost" size="sm" onClick={() => { setShowSeedingStep(false); setShowTourneyNameInput(true); }} className="px-0 pr-2"><ArrowRight className="w-5 h-5 rotate-180" /></Button>
                       <h3 className="text-lg font-bold text-slate-900 dark:text-white">Bracket Seeding</h3>
                   </div>
                   <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={shuffleSeeding} title="Randomize Order"><Shuffle className="w-4 h-4" /></Button>
                        <Button variant="secondary" size="sm" onClick={smartSeedingSort} title="Ranked Seed Sort (1 vs Last)"><Dna className="w-4 h-4" /></Button>
                   </div>
                </div>

                <div className="text-xs text-slate-500 mb-2">
                    Drag and drop to rearrange matchups. <br />
                    Match 1: Slot 1 vs Slot 2. Match 2: Slot 3 vs Slot 4.
                </div>

                <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-2">
                    {Array.from({ length: seedingTeams.length / 2 }).map((_, i) => {
                         const idx1 = i * 2;
                         const idx2 = i * 2 + 1;
                         return (
                            <div key={i} className="bg-slate-100 dark:bg-slate-900/50 p-2 rounded-lg border border-slate-200 dark:border-slate-700">
                                <div className="text-[10px] uppercase font-bold text-slate-400 mb-1 px-1">Match {i + 1}</div>
                                <div className="space-y-1">
                                    {[idx1, idx2].map(teamIdx => (
                                        <div 
                                            key={teamIdx}
                                            draggable
                                            onDragStart={(e) => handleSeedingDragStart(e, teamIdx)}
                                            onDragOver={handleSeedingDragOver}
                                            onDrop={(e) => handleSeedingDrop(e, teamIdx)}
                                            className={`
                                                flex items-center space-x-3 bg-white dark:bg-slate-800 p-2 rounded border border-slate-200 dark:border-slate-600 cursor-move hover:border-emerald-500 transition-colors
                                                ${seedingTeams[teamIdx] === 'BYE' ? 'opacity-50 border-dashed' : ''}
                                            `}
                                        >
                                            <GripVertical className="w-4 h-4 text-slate-400" />
                                            <span className="text-sm font-medium text-slate-900 dark:text-white flex-1">{seedingTeams[teamIdx]}</span>
                                            <span className="text-xs text-slate-400 font-mono">Slot {teamIdx + 1}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                         );
                    })}
                </div>

                <Button size="lg" className="w-full py-4" onClick={finalizeKnockoutTournament} icon={<Play className="w-5 h-5 fill-current" />}>
                   Start Tournament
                </Button>
              </div>
            )}
          </div>
          
          <SettingsModal 
            isOpen={showSettings} 
            onClose={() => setShowSettings(false)}
            settings={appSettings}
            onUpdateSettings={handleUpdateSettings}
            isDark={isDark}
            toggleTheme={() => setIsDark(!isDark)}
          />

        </div>
      </div>
    );
  }

  // 3. Tournament Lobby View
  if (tournamentData.isActive && !tournamentData.currentMatchId) {
    const playoffMatches = tournamentData.matches.filter(m => m.isPlayoff);
    const regularMatches = tournamentData.matches.filter(m => !m.isPlayoff);

    return (
      <div className="flex flex-col h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white overflow-hidden transition-colors">
        <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-4 shrink-0 shadow-sm z-20">
           <div className="flex items-center space-x-2">
              <div className="bg-emerald-500 p-1.5 rounded-lg">
                <Trophy className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-lg hidden sm:inline">Tournament Hub</span>
              <span className="font-bold text-lg sm:hidden">Hub</span>
              <span className="text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 uppercase">{tournamentData.type}</span>
           </div>
           <div className="flex items-center space-x-2">
               <Button variant="ghost" size="sm" onClick={() => setShowSettings(true)}>
                   <Settings2 className="w-4 h-4" />
               </Button>
               {isTournamentComplete && (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setShowTournamentSummary(true)}
                    className="text-yellow-600 dark:text-yellow-400 hover:text-yellow-500"
                  >
                     <Crown className="w-4 h-4 mr-2" />
                     Winner
                  </Button>
               )}
               <Button 
                  variant="secondary" 
                  size="sm" 
                  onClick={handleTournamentExit}
               >
                  <Save className="w-4 h-4 mr-2" />
                  Exit & Save
               </Button>
           </div>
        </header>

        <main className="flex-1 overflow-hidden p-4 sm:p-6 relative">
           
           {/* ROUND ROBIN VIEW */}
           {tournamentData.type === 'round-robin' && (
             <div className="space-y-8 max-w-5xl mx-auto w-full overflow-y-auto h-full pb-20">
                {/* Standings Table */}
                <div className="space-y-4">
                    <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                        <Table2 className="w-5 h-5 text-emerald-500" />
                        <h2 className="font-bold text-lg">Standings</h2>
                    </div>
                    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                        <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-700">
                            <tr>
                            <th className="px-4 py-3">Team</th>
                            <th className="px-4 py-3 text-center">Played</th>
                            <th className="px-4 py-3 text-center">Won</th>
                            <th className="px-4 py-3 text-center">Lost</th>
                            <th className="px-4 py-3 text-center">Diff</th>
                            <th className="px-4 py-3 text-center"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 dark:divide-slate-700/50">
                            {tournamentData.teams
                            .map((name, idx) => ({ ...tournamentData.standings[idx], name, idx }))
                            .sort((a, b) => b.won - a.won || b.pointsDiff - a.pointsDiff || a.lost - b.lost) 
                            .map((team) => (
                                <tr key={team.idx} className="hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors">
                                <td className="px-4 py-3 font-medium flex items-center justify-between group">
                                    <span>{team.name}</span>
                                    {editingTeamIdx === team.idx ? (
                                        <div className="flex gap-1">
                                            <input 
                                                autoFocus
                                                className="w-24 px-1 py-0.5 text-xs rounded border border-emerald-500 bg-white dark:bg-slate-900"
                                                defaultValue={team.name}
                                                onBlur={(e) => {
                                                    const newName = e.target.value;
                                                    if(newName.trim()) {
                                                        const newTeams = [...tournamentData.teams];
                                                        newTeams[team.idx] = newName;
                                                        // Also update past matches names if needed, but for now just team list
                                                        // Actually, we must update match t1Name/t2Name in local state to reflect immediately
                                                        const newMatches = tournamentData.matches.map(m => ({
                                                            ...m,
                                                            t1Name: m.t1Index === team.idx ? newName : m.t1Name,
                                                            t2Name: m.t2Index === team.idx ? newName : m.t2Name
                                                        }));
                                                        setTournamentData(prev => ({ ...prev, teams: newTeams, matches: newMatches }));
                                                    }
                                                    setEditingTeamIdx(null);
                                                }}
                                                onKeyDown={(e) => { if(e.key === 'Enter') e.currentTarget.blur(); }}
                                            />
                                        </div>
                                    ) : (
                                        <button onClick={() => setEditingTeamIdx(team.idx)} className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-emerald-500"><Pencil className="w-3 h-3" /></button>
                                    )}
                                </td>
                                <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-300">{team.played}</td>
                                <td className="px-4 py-3 text-center text-emerald-600 dark:text-emerald-400 font-bold">{team.won}</td>
                                <td className="px-4 py-3 text-center text-rose-500 dark:text-rose-400 font-bold">{team.lost}</td>
                                <td className={`px-4 py-3 text-center font-bold ${team.pointsDiff > 0 ? 'text-emerald-500' : team.pointsDiff < 0 ? 'text-rose-500' : 'text-slate-400'}`}>
                                    {team.pointsDiff > 0 ? '+' : ''}{team.pointsDiff}
                                </td>
                                <td className="px-4 py-3 text-center">
                                    {team.played > 0 && team.won === team.played && <span className="text-yellow-600 dark:text-yellow-500 text-[10px] font-bold bg-yellow-100 dark:bg-yellow-500/10 px-1.5 py-0.5 rounded border border-yellow-200 dark:border-transparent">TOP</span>}
                                </td>
                                </tr>
                            ))}
                        </tbody>
                        </table>
                    </div>
                </div>

                {/* Match List */}
                <div className="space-y-4">
                    <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                        <Calendar className="w-5 h-5 text-blue-500" />
                        <h2 className="font-bold text-lg">Group Stage</h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {regularMatches.map((match) => (
                        <div 
                            key={match.id} 
                            className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all relative group
                            ${match.status === 'completed' 
                                ? 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 opacity-75' 
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-600 shadow-md hover:border-emerald-500/50'
                            }
                            `}
                        >
                            <div className="flex justify-between items-center">
                              <div className={`font-bold ${match.winnerIndex === match.t1Index ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>{match.t1Name}</div>
                              <div className="text-xs font-mono text-slate-400">VS</div>
                              <div className={`font-bold ${match.winnerIndex === match.t2Index ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>{match.t2Name}</div>
                            </div>
                            
                            {match.status === 'completed' ? (
                            <div className="flex items-center justify-between">
                                <div className="text-center py-1.5 px-3 bg-slate-100 dark:bg-slate-900/50 rounded-lg text-xs font-mono text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex-1">
                                    {match.scoreSummary}
                                </div>
                                <div className="flex gap-1 ml-2">
                                    <button 
                                        onClick={() => handleRematch(match)}
                                        className="p-1.5 text-slate-400 hover:text-blue-500 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm"
                                        title="Rematch / Replay"
                                    >
                                        <RefreshCcw className="w-3 h-3" />
                                    </button>
                                    <button 
                                        onClick={() => setEditingMatch(match)}
                                        className="p-1.5 text-slate-400 hover:text-emerald-500 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm"
                                        title="Edit Result"
                                    >
                                        <Pencil className="w-3 h-3" />
                                    </button>
                                </div>
                            </div>
                            ) : (
                            <Button 
                                onClick={() => startTournamentMatch(match)}
                                className="w-full justify-center"
                                size="sm"
                                icon={<Play className="w-3 h-3 fill-current" />}
                            >
                                Play Match
                            </Button>
                            )}
                        </div>
                        ))}
                    </div>
                </div>

                {/* Playoff Matches */}
                {playoffMatches.length > 0 && (
                   <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex items-center space-x-2 text-yellow-600 dark:text-yellow-500 animate-in fade-in zoom-in">
                          <Medal className="w-6 h-6" />
                          <h2 className="font-bold text-2xl">Finals & Playoffs</h2>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {playoffMatches.map((match) => (
                             <div 
                                key={match.id} 
                                className={`p-5 rounded-xl border-2 flex flex-col justify-between gap-3 transition-all relative overflow-hidden
                                ${match.status === 'completed' 
                                    ? 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700' 
                                    : 'bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 border-yellow-500/50 shadow-yellow-500/10 shadow-xl'
                                }
                                `}
                             >
                                <div className="absolute top-0 right-0 bg-yellow-500/20 px-2 py-0.5 rounded-bl text-[10px] font-bold text-yellow-600 dark:text-yellow-500 uppercase">
                                   {match.id.includes('semi') ? 'Semi-Final' : 'Grand Final'}
                                </div>
                                
                                <div className="flex justify-between items-center mt-2">
                                   <div className={`font-bold text-lg ${match.winnerIndex === match.t1Index ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-900 dark:text-white'}`}>
                                      {match.t1Name}
                                   </div>
                                   <div className="text-xs font-bold text-slate-500 px-2">VS</div>
                                   <div className={`font-bold text-lg ${match.winnerIndex === match.t2Index ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-900 dark:text-white'}`}>
                                      {match.t2Name}
                                   </div>
                                </div>
                                
                                {match.status === 'completed' ? (
                                   <div className="flex items-center justify-between gap-2 mt-2">
                                       <div className="text-center py-2 bg-yellow-50 dark:bg-slate-950/50 rounded-lg text-sm font-bold text-yellow-600 dark:text-yellow-500/80 flex-1">
                                          Winner: {match.winnerIndex === match.t1Index ? match.t1Name : match.t2Name}
                                       </div>
                                       <button onClick={() => setEditingMatch(match)} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-400 hover:text-emerald-500 border border-slate-200 dark:border-slate-700">
                                            <Pencil className="w-4 h-4" />
                                       </button>
                                   </div>
                                ) : match.status === 'scheduled' ? (
                                   <div className="text-center py-2 bg-slate-100 dark:bg-slate-800/50 rounded-lg text-xs text-slate-500 italic">
                                      Waiting for opponents...
                                   </div>
                                ) : (
                                   <Button 
                                      onClick={() => startTournamentMatch(match)}
                                      className="w-full justify-center bg-yellow-600 hover:bg-yellow-500 text-white border-none shadow-lg shadow-yellow-900/20"
                                      size="sm"
                                      icon={<Swords className="w-4 h-4" />}
                                   >
                                      Start Finals
                                   </Button>
                                )}
                             </div>
                          ))}
                      </div>
                   </div>
                )}
             </div>
           )}

           {/* KNOCKOUT BRACKET VIEW */}
           {tournamentData.type === 'knockout' && (
             <BracketView 
                matches={tournamentData.matches} 
                onMatchClick={startTournamentMatch}
                currentMatchId={null}
             />
           )}

           <TournamentSummaryModal 
              isOpen={showTournamentSummary}
              onClose={() => setShowTournamentSummary(false)}
              data={tournamentData}
              onExit={saveAndExitTournament}
           />
           
           <SettingsModal 
            isOpen={showSettings} 
            onClose={() => setShowSettings(false)}
            settings={appSettings}
            onUpdateSettings={handleUpdateSettings}
            isDark={isDark}
            toggleTheme={() => setIsDark(!isDark)}
          />

           <ExitConfirmationModal 
              isOpen={showLeaveModal}
              onClose={() => setShowLeaveModal(false)}
              onConfirm={() => handleExitAction('save')}
              onDiscard={() => handleExitAction('discard')}
              mode="tournament"
              isMatchOver={false}
           />
           
           <EditResultModal 
             isOpen={!!editingMatch}
             match={editingMatch}
             onClose={() => setEditingMatch(null)}
             onSave={handleManualEditResult}
           />
        </main>
      </div>
    );
  }

  // 4. Standard Scoreboard View
  return (
    <div className="flex flex-col h-screen bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white overflow-hidden transition-colors">
      {/* Top Bar */}
      <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-4 shrink-0 z-20 shadow-sm">
        <div className="flex items-center space-x-2">
          <div className="bg-emerald-500 p-1.5 rounded-lg">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => saveCurrentMatch()}
            className="text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-white"
            title="Save Match"
          >
            <Save className="w-5 h-5" />
          </Button>
          <span className="font-bold text-lg tracking-tight hidden sm:inline">Smash<span className="text-emerald-500">Counter</span></span>
        </div>

        <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-3 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-full text-xs font-medium text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">{gameState.targetPoints} pts</span>
                <span className="w-px h-3 bg-slate-300 dark:bg-slate-600"></span>
                <span className="hidden sm:inline">
                  {gameState.seriesLength === 1 ? "Single Game" : `Set ${gameState.currentSet} / ${gameState.seriesLength}`}
                </span>
                <span className="sm:hidden">
                  {gameState.seriesLength === 1 ? "1G" : `S${gameState.currentSet}`}
                </span>
            </div>
            <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setShowSettings(true)}
            >
                <Settings2 className="w-5 h-5" />
            </Button>
        </div>
      </header>

      {/* Settings Modal (Global) */}
      <SettingsModal 
         isOpen={showSettings} 
         onClose={() => setShowSettings(false)}
         settings={appSettings}
         onUpdateSettings={handleUpdateSettings}
         isDark={isDark}
         toggleTheme={() => setIsDark(!isDark)}
         gameState={gameState}
         onUpdatePlayerNames={handleUpdatePlayerNames}
         onWalkover={handleWalkover}
      />

      {/* Main Score Area */}
      <main className="flex-1 flex flex-col md:flex-row relative overflow-hidden">
          <PlayerScoreCard 
              player={gameState.players[PlayerSide.Player1]}
              isServer={gameState.server === PlayerSide.Player1}
              onScore={() => handleScore(PlayerSide.Player1)}
              winner={gameState.winner === PlayerSide.Player1}
          />
          
          <div className="hidden md:block w-px bg-slate-200 dark:bg-slate-700/50 h-full relative z-20" />

          <PlayerScoreCard 
              player={gameState.players[PlayerSide.Player2]}
              isServer={gameState.server === PlayerSide.Player2}
              onScore={() => handleScore(PlayerSide.Player2)}
              winner={gameState.winner === PlayerSide.Player2}
          />
      </main>

      {/* Footer Controls */}
      <footer className="p-2 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 z-20 relative shadow-[0_-5px_15px_rgba(0,0,0,0.05)] dark:shadow-none">
         <div className="flex items-center justify-between w-full max-w-lg gap-2">
            <Button 
                variant="secondary" 
                onClick={handleUndo} 
                disabled={gameState.gameHistory.length === 0 || gameState.isMatchOver}
                icon={<Undo2 className="w-4 h-4 sm:w-5 sm:h-5" />}
                className="flex-1 text-sm px-2"
            >
                <span className="hidden xs:inline">Undo</span>
            </Button>

            <Button 
                variant="secondary"
                onClick={() => setShowStats(true)}
                disabled={gameState.matchHistory.length === 0}
                icon={<BarChart2 className="w-4 h-4 sm:w-5 sm:h-5" />}
                className="flex-1 text-sm px-2"
            >
                <span>Stats</span>
            </Button>

            <Button 
                variant={gameState.winner ? "primary" : "secondary"}
                onClick={handleAnalyze}
                disabled={!gameState.winner || isAnalyzing}
                icon={isAnalyzing ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" /> : <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />}
                className="flex-1 text-sm px-2"
            >
                <span className="hidden sm:inline">AI Analysis</span>
            </Button>

            <Button
                variant="secondary"
                onClick={() => setShowShareModal(true)}
                disabled={gameState.matchHistory.length === 0}
                icon={<Share2 className="w-4 h-4 sm:w-5 sm:h-5" />}
                className="flex-1 text-sm px-2"
            >
                 <span className="hidden sm:inline">Share</span>
            </Button>

            <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1" />

            <Button 
                variant={gameState.isMatchOver ? "primary" : "secondary"}
                onClick={() => { setLeaveModalMode('match'); setShowLeaveModal(true); }}
                icon={gameState.isMatchOver ? <Check className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
                className={`flex-1 text-sm px-2 ${gameState.isMatchOver ? "bg-emerald-500 hover:bg-emerald-600 ring-2 ring-emerald-500/50" : "text-rose-500 border-slate-200 dark:border-slate-700"}`}
            >
                <span className="hidden sm:inline">{gameState.isMatchOver ? "Finish" : "Menu"}</span>
            </Button>
         </div>
      </footer>

      <ExitConfirmationModal 
          isOpen={showLeaveModal}
          onClose={() => setShowLeaveModal(false)}
          onConfirm={() => handleExitAction('save')}
          onDiscard={() => handleExitAction('discard')}
          mode="match"
          isMatchOver={gameState.isMatchOver}
      />

      <MatchAnalysisModal 
        isOpen={showAnalysis} 
        onClose={() => setShowAnalysis(false)} 
        analysis={analysisData}
        isLoading={isAnalyzing}
      />

      <StatsModal 
        isOpen={showStats}
        onClose={() => setShowStats(false)}
        p1={gameState.players[PlayerSide.Player1]}
        p2={gameState.players[PlayerSide.Player2]}
        history={gameState.matchHistory}
      />

      <ShareModal 
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        p1={gameState.players[PlayerSide.Player1]}
        p2={gameState.players[PlayerSide.Player2]}
        history={gameState.matchHistory}
      />

    </div>
  );
};

export default App;
