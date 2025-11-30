
import React from 'react';
import { TournamentData, TournamentType } from '../types';
import { Trophy, Medal, Crown, Table2, X, Activity, Calendar } from 'lucide-react';
import { Button } from './Button';

interface TournamentSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: TournamentData;
  onExit: () => void;
}

export const TournamentSummaryModal: React.FC<TournamentSummaryModalProps> = ({
  isOpen,
  onClose,
  data,
  onExit
}) => {
  if (!isOpen) return null;

  // Determine Champion and Runner Up
  let championName = '';
  let runnerUpName = '';
  let totalMatches = 0;
  let totalPoints = 0; // Just a fun stat sum of all points

  // Helper to clean names
  const getName = (idx: number | null, defaultName: string) => {
     if (idx === null || idx === undefined || idx === -1) return defaultName;
     return data.teams[idx] || defaultName;
  };

  if (data.type === 'round-robin') {
    // Logic: Standings are already sorted in App.tsx before passing or we sort here
    // We need to check if there were playoffs.
    const playoffMatches = data.matches.filter(m => m.isPlayoff);
    
    if (playoffMatches.length > 0) {
        // Determine winner from the Final (Round 99)
        const finalMatch = playoffMatches.find(m => m.round === 99);
        if (finalMatch && finalMatch.winnerIndex !== null) {
            championName = getName(finalMatch.winnerIndex, 'Unknown');
            runnerUpName = getName(
                finalMatch.winnerIndex === finalMatch.t1Index ? finalMatch.t2Index : finalMatch.t1Index, 
                'Unknown'
            );
        }
    } else {
        // Pure Round Robin - Top of table
        const sortedStandings = data.teams.map((name, idx) => ({
            name,
            ...data.standings[idx]
        })).sort((a, b) => b.won - a.won || b.pointsDiff - a.pointsDiff || a.lost - b.lost);
        
        championName = sortedStandings[0]?.name || 'TBD';
        runnerUpName = sortedStandings[1]?.name || 'TBD';
    }
  } else {
    // Knockout
    // Find the match with no nextMatchId (The Final)
    // In our logic, we might have multiple if the tree isn't perfect, but usually it's the last added one or round based.
    // We assigned rounds. Let's find the highest round.
    const maxRound = Math.max(...data.matches.map(m => m.round || 0));
    const finalMatch = data.matches.find(m => m.round === maxRound);
    
    if (finalMatch && finalMatch.winnerIndex !== null) {
        championName = getName(finalMatch.winnerIndex, 'TBD');
        runnerUpName = getName(
            finalMatch.winnerIndex === finalMatch.t1Index ? finalMatch.t2Index : finalMatch.t1Index,
            'TBD'
        );
    }
  }

  // Calculate Stats
  totalMatches = data.matches.filter(m => m.status === 'completed' && m.scoreSummary !== 'Bye').length;
  
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-yellow-500/30 rounded-2xl max-w-lg w-full shadow-2xl shadow-yellow-900/20 overflow-hidden relative flex flex-col animate-in zoom-in-95 duration-300">
        
        {/* Confetti/Bg Effect */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-20 -left-20 w-60 h-60 bg-yellow-500/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-20 -right-20 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl" />
        </div>

        {/* Header */}
        <div className="relative p-6 text-center border-b border-slate-800 space-y-2">
            <div className="inline-flex items-center justify-center p-3 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full shadow-lg shadow-yellow-500/30 mb-2">
                <Trophy className="w-8 h-8 text-slate-900 fill-current" />
            </div>
            <h2 className="text-2xl font-black text-white uppercase tracking-wide">Tournament Complete</h2>
            <p className="text-slate-400 text-sm">And the winner is...</p>
            
            <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white">
                <X className="w-6 h-6" />
            </button>
        </div>

        {/* Champion Section */}
        <div className="relative p-8 text-center bg-gradient-to-b from-slate-900 to-slate-800/50 space-y-6">
            <div className="space-y-2 animate-in slide-in-from-bottom-4 delay-150 duration-500">
                <Crown className="w-8 h-8 text-yellow-400 mx-auto" />
                <h1 className="text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-600 drop-shadow-sm">
                    {championName}
                </h1>
                <div className="inline-block px-3 py-1 rounded-full bg-yellow-500/20 border border-yellow-500/50 text-yellow-400 text-xs font-bold tracking-wider uppercase">
                    Champion
                </div>
            </div>

            <div className="flex justify-center items-center space-x-8 pt-4 border-t border-slate-800/50">
                 <div className="text-center space-y-1">
                     <div className="text-slate-500 text-xs font-bold uppercase">Runner Up</div>
                     <div className="text-slate-300 font-semibold text-lg">{runnerUpName}</div>
                 </div>
            </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 divide-x divide-slate-800 border-t border-slate-800 bg-slate-900/50">
            <div className="p-4 text-center space-y-1">
                <Activity className="w-5 h-5 text-emerald-500 mx-auto" />
                <div className="text-2xl font-bold text-white">{data.teams.length}</div>
                <div className="text-[10px] text-slate-500 uppercase font-bold">Teams</div>
            </div>
            <div className="p-4 text-center space-y-1">
                <Calendar className="w-5 h-5 text-blue-500 mx-auto" />
                <div className="text-2xl font-bold text-white">{totalMatches}</div>
                <div className="text-[10px] text-slate-500 uppercase font-bold">Matches</div>
            </div>
             <div className="p-4 text-center space-y-1">
                <Table2 className="w-5 h-5 text-purple-500 mx-auto" />
                <div className="text-2xl font-bold text-white">{data.type === 'round-robin' ? 'League' : 'Bracket'}</div>
                <div className="text-[10px] text-slate-500 uppercase font-bold">Format</div>
            </div>
        </div>

        {/* Actions */}
        <div className="p-4 bg-slate-900 border-t border-slate-800 flex gap-3">
            <Button variant="ghost" onClick={onExit} className="flex-1 border border-slate-700 text-slate-400 hover:text-white">
                Exit Tournament
            </Button>
            <Button variant="primary" onClick={onClose} className="flex-1">
                View Bracket/Table
            </Button>
        </div>
      </div>
    </div>
  );
};
