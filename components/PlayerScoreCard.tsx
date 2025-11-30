import React, { useState, useEffect, useRef } from 'react';
import { Player, PlayerSide } from '../types';
import { Trophy, User } from 'lucide-react';

interface PlayerScoreCardProps {
  player: Player;
  isServer: boolean;
  onScore: () => void;
  winner: boolean;
}

export const PlayerScoreCard: React.FC<PlayerScoreCardProps> = ({ 
  player, 
  isServer, 
  onScore,
  winner
}) => {
  // Determine service court based on score
  const serviceSide = player.score % 2 === 0 ? 'R' : 'L';
  
  // Flash state for visual feedback on score change
  const [flash, setFlash] = useState(false);
  const isMounted = useRef(false);

  useEffect(() => {
    if (isMounted.current) {
      setFlash(true);
      const timer = setTimeout(() => setFlash(false), 200);
      return () => clearTimeout(timer);
    } else {
      isMounted.current = true;
    }
  }, [player.score]);

  const isP1 = player.id === PlayerSide.Player1;

  return (
    <div className={`relative flex-1 h-full flex flex-col ${winner ? 'ring-4 ring-yellow-400 z-10' : ''} transition-all duration-300`}>
      {/* Mobile/Desktop responsive layout wrapper */}
      <button 
        onClick={onScore}
        className={`group relative flex-1 w-full flex flex-col items-center justify-center overflow-hidden 
          transition-all duration-200 touch-manipulation
          border-b-4
          ${isP1 
            ? (flash ? 'bg-emerald-100 dark:bg-emerald-900/40 border-emerald-400' : 'bg-white dark:bg-slate-800 border-emerald-500 hover:bg-slate-50 dark:hover:bg-slate-700') 
            : (flash ? 'bg-blue-100 dark:bg-blue-900/40 border-blue-400' : 'bg-slate-50 dark:bg-slate-800/50 border-blue-500 hover:bg-slate-100 dark:hover:bg-slate-700/50')
          }
        `}
      >
        {/* Server Indicator Badge */}
        {isServer && (
          <div className="absolute top-4 right-4 flex items-center space-x-2 bg-slate-900/10 dark:bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full animate-in fade-in duration-300">
            <div className="w-3 h-3 bg-yellow-500 dark:bg-yellow-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(250,204,21,0.6)]" />
            <span className="text-xs font-bold tracking-wider text-yellow-600 dark:text-yellow-400">SERVING ({serviceSide})</span>
          </div>
        )}

        {/* Sets Won Indicator */}
        <div className="absolute top-4 left-4 flex space-x-1">
          {[...Array(player.gamesWon)].map((_, i) => (
            <Trophy key={i} className="w-5 h-5 text-yellow-500 dark:text-yellow-400 fill-current animate-in zoom-in duration-300" />
          ))}
        </div>

        {/* Score Display */}
        <div className="flex flex-col items-center z-10 max-w-full px-4">
          <span 
            key={player.score}
            className={`text-[120px] md:text-[180px] font-black leading-none tracking-tighter tabular-nums select-none
            ${isP1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-blue-600 dark:text-blue-400'}
            drop-shadow-sm dark:drop-shadow-2xl group-active:scale-95 transition-transform duration-100
            animate-in zoom-in-50 slide-in-from-bottom-4 duration-300 ease-out
          `}>
            {player.score}
          </span>
          
          <div className="mt-4 flex items-center space-x-2 bg-slate-100 dark:bg-black/20 px-4 py-2 rounded-xl max-w-full backdrop-blur-sm border border-slate-200 dark:border-transparent">
            <User className="w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0" />
            <h2 className="text-lg md:text-xl font-bold text-slate-800 dark:text-white text-center break-words leading-tight">
              {player.name}
            </h2>
          </div>
        </div>

        {/* Tap hint */}
        <span className="absolute bottom-8 text-slate-400 dark:text-slate-500 text-sm font-medium uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity delay-75">
          Tap to Add Point
        </span>
        
        {/* Flash Overlay */}
        <div className={`absolute inset-0 bg-white/20 dark:bg-white/10 pointer-events-none transition-opacity duration-200 ${flash ? 'opacity-100' : 'opacity-0'}`} />
      </button>
    </div>
  );
};