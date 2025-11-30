import React, { useMemo } from 'react';
import { Player, PlayerSide, PointHistory } from '../types';
import { X, TrendingUp, Zap, Clock } from 'lucide-react';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  p1: Player;
  p2: Player;
  history: PointHistory[];
}

export const StatsModal: React.FC<StatsModalProps> = ({ isOpen, onClose, p1, p2, history }) => {
  if (!isOpen) return null;

  const stats = useMemo(() => {
    // Initialize counters
    let p1Points = 0;
    let p2Points = 0;
    
    let p1Serves = 0;
    let p2Serves = 0;
    
    let p1ServeWins = 0;
    let p2ServeWins = 0;

    let p1MaxStreak = 0;
    let p2MaxStreak = 0;
    let currentStreakWinner: PlayerSide | null = null;
    let currentStreakCount = 0;

    // Duration Calculation
    const startTime = history.length > 0 ? history[0].timestamp : 0;
    const endTime = history.length > 0 ? history[history.length - 1].timestamp : 0;
    const durationMs = endTime - startTime;
    const durationMinutes = Math.floor(durationMs / 60000);
    const durationSeconds = Math.floor((durationMs % 60000) / 1000);

    history.forEach((point) => {
      const winner = point.winner;
      const server = point.server;

      // Total Points
      if (winner === PlayerSide.Player1) p1Points++;
      else p2Points++;

      // Service Stats
      if (server === PlayerSide.Player1) {
        p1Serves++;
        if (winner === PlayerSide.Player1) p1ServeWins++;
      } else {
        p2Serves++;
        if (winner === PlayerSide.Player2) p2ServeWins++;
      }

      // Streak Logic
      if (winner === currentStreakWinner) {
        currentStreakCount++;
      } else {
        // Check if previous streak ended
        if (currentStreakWinner === PlayerSide.Player1) {
           p1MaxStreak = Math.max(p1MaxStreak, currentStreakCount);
        } else if (currentStreakWinner === PlayerSide.Player2) {
           p2MaxStreak = Math.max(p2MaxStreak, currentStreakCount);
        }
        // Start new streak
        currentStreakWinner = winner;
        currentStreakCount = 1;
      }
    });

    // Final streak check
    if (currentStreakWinner === PlayerSide.Player1) {
       p1MaxStreak = Math.max(p1MaxStreak, currentStreakCount);
    } else if (currentStreakWinner === PlayerSide.Player2) {
       p2MaxStreak = Math.max(p2MaxStreak, currentStreakCount);
    }

    const p1BreakWins = p1Points - p1ServeWins;
    const p2BreakWins = p2Points - p2ServeWins;
    // Break opportunities = Opponent serves
    const p1BreakOpps = p2Serves; 
    const p2BreakOpps = p1Serves;

    return {
        p1: {
            points: p1Points,
            serves: p1Serves,
            serveWins: p1ServeWins,
            serveWinRate: p1Serves ? Math.round((p1ServeWins / p1Serves) * 100) : 0,
            maxStreak: p1MaxStreak,
            breakWins: p1BreakWins,
            breakWinRate: p1BreakOpps ? Math.round((p1BreakWins / p1BreakOpps) * 100) : 0
        },
        p2: {
            points: p2Points,
            serves: p2Serves,
            serveWins: p2ServeWins,
            serveWinRate: p2Serves ? Math.round((p2ServeWins / p2Serves) * 100) : 0,
            maxStreak: p2MaxStreak,
            breakWins: p2BreakWins,
            breakWinRate: p2BreakOpps ? Math.round((p2BreakWins / p2BreakOpps) * 100) : 0
        },
        totalPoints: p1Points + p2Points,
        duration: history.length > 0 ? `${durationMinutes}m ${durationSeconds}s` : '0m 0s'
    };
  }, [history]);

  const StatRow = ({ label, p1Value, p2Value, suffix = '' }: { label: string, p1Value: number, p2Value: number, suffix?: string }) => {
     const total = p1Value + p2Value;
     // Prevent division by zero for bar widths
     const p1Percent = total > 0 ? (p1Value / total) * 100 : 0;
     const p2Percent = total > 0 ? (p2Value / total) * 100 : 0;
     
     // If both are 0, show empty bars (50/50 visual balance)
     const p1Bar = total > 0 ? p1Percent : 0;
     const p2Bar = total > 0 ? p2Percent : 0;
     
     return (
        <div className="space-y-2">
           <div className="flex justify-between items-end px-1">
              <span className={`font-bold text-xl ${p1Value > p2Value ? 'text-emerald-400' : 'text-slate-400'}`}>{p1Value}{suffix}</span>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 text-center flex-1 px-2">{label}</span>
              <span className={`font-bold text-xl ${p2Value > p1Value ? 'text-blue-400' : 'text-slate-400'}`}>{p2Value}{suffix}</span>
           </div>
           <div className="flex h-2.5 rounded-full overflow-hidden bg-slate-800 border border-slate-700/50">
              <div style={{ width: `${p1Bar}%` }} className={`transition-all duration-500 ${p1Value > p2Value ? 'bg-emerald-500' : 'bg-emerald-500/50'}`} />
              {/* Spacer if needed, or just rely on remaining space if we used flex-grow. Using explicit widths: */}
              <div style={{ width: `${100 - p1Bar - p2Bar}%` }} className="bg-transparent" /> 
              <div style={{ width: `${p2Bar}%` }} className={`transition-all duration-500 ${p2Value > p1Value ? 'bg-blue-500' : 'bg-blue-500/50'}`} />
           </div>
        </div>
     );
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="bg-slate-900 border border-slate-600 rounded-2xl max-w-md w-full shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 slide-in-from-bottom-4 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-slate-900 shrink-0">
          <div className="flex items-center space-x-3">
            <div className="bg-slate-800 p-2 rounded-lg">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
                <h2 className="text-lg font-bold text-white leading-none">Match Stats</h2>
                <span className="text-xs text-slate-400 flex items-center mt-1 gap-1">
                    <Clock className="w-3 h-3" /> {stats.duration}
                </span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Players Header */}
        <div className="flex border-b border-slate-800 shrink-0">
            <div className="flex-1 p-3 text-center border-r border-slate-800 bg-emerald-950/30">
                <h3 className="font-bold text-emerald-400 truncate text-sm sm:text-base">{p1.name}</h3>
            </div>
            <div className="flex-1 p-3 text-center bg-blue-950/30">
                <h3 className="font-bold text-blue-400 truncate text-sm sm:text-base">{p2.name}</h3>
            </div>
        </div>

        {/* Stats Content */}
        <div className="p-6 overflow-y-auto space-y-8 scrollbar-hide bg-slate-900">
           {history.length === 0 ? (
               <div className="text-center text-slate-500 py-12 flex flex-col items-center">
                   <div className="bg-slate-800 p-4 rounded-full mb-4">
                       <Zap className="w-8 h-8 opacity-50" />
                   </div>
                   <p className="font-medium">No stats available yet.</p>
                   <p className="text-xs mt-1 opacity-70">Start the match to track performance.</p>
               </div>
           ) : (
               <>
                <StatRow 
                    label="Total Points" 
                    p1Value={stats.p1.points} 
                    p2Value={stats.p2.points} 
                />
                
                <StatRow 
                    label="Longest Streak" 
                    p1Value={stats.p1.maxStreak} 
                    p2Value={stats.p2.maxStreak} 
                />

                <div className="h-px bg-slate-800 w-full" />

                <StatRow 
                    label="Service Wins" 
                    p1Value={stats.p1.serveWins} 
                    p2Value={stats.p2.serveWins} 
                />

                <StatRow 
                    label="Serve Win %" 
                    p1Value={stats.p1.serveWinRate} 
                    p2Value={stats.p2.serveWinRate} 
                    suffix="%"
                />

                <div className="h-px bg-slate-800 w-full" />

                <StatRow 
                    label="Break Wins" 
                    p1Value={stats.p1.breakWins} 
                    p2Value={stats.p2.breakWins} 
                />

                 <StatRow 
                    label="Break Win %" 
                    p1Value={stats.p1.breakWinRate} 
                    p2Value={stats.p2.breakWinRate} 
                    suffix="%"
                />
               </>
           )}
        </div>
      </div>
    </div>
  );
};