import React, { useRef } from 'react';
import { Player, PointHistory, PlayerSide } from '../types';
import { X, Share2, Download } from 'lucide-react';
import { Button } from './Button';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  p1: Player;
  p2: Player;
  history: PointHistory[];
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose, p1, p2, history }) => {
  const cardRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handleDownload = async () => {
    if (!cardRef.current || typeof window === 'undefined') return;
    const html2canvas = (window as any).html2canvas;
    if (!html2canvas) {
        alert("Image generation library not loaded.");
        return;
    }

    try {
        const canvas = await html2canvas(cardRef.current, {
            scale: 2,
            backgroundColor: '#0f172a', // Enforce dark background for the image
            logging: false
        });
        const link = document.createElement('a');
        link.download = `Match_Result_${p1.name}_vs_${p2.name}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    } catch (e) {
        console.error(e);
        alert("Failed to generate image");
    }
  };

  const p1Sets = p1.gamesWon;
  const p2Sets = p2.gamesWon;
  const winner = p1Sets > p2Sets ? p1.name : (p2Sets > p1Sets ? p2.name : null);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
       <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col">
           <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
               <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                   <Share2 className="w-5 h-5" /> Share Result
               </h3>
               <button onClick={onClose}><X className="w-5 h-5 text-slate-500" /></button>
           </div>

           <div className="p-6 flex justify-center bg-slate-100 dark:bg-slate-950/50">
               {/* Capture Target */}
               <div ref={cardRef} className="w-[320px] bg-slate-900 text-white rounded-xl overflow-hidden shadow-xl border border-slate-700 relative">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-blue-500" />
                    <div className="p-6 text-center space-y-4">
                        <div className="flex items-center justify-center space-x-2 mb-2 opacity-75">
                            <span className="text-xs font-bold tracking-widest uppercase">SmashCounter</span>
                        </div>
                        
                        <div className="flex justify-between items-center">
                            <div className={`text-xl font-bold truncate w-24 text-right ${p1Sets > p2Sets ? 'text-emerald-400' : 'text-slate-300'}`}>{p1.name}</div>
                            <div className="text-3xl font-black font-mono px-3 bg-slate-800 rounded-lg py-1 border border-slate-700">
                                <span className={p1Sets > p2Sets ? 'text-emerald-400' : 'text-slate-400'}>{p1Sets}</span>
                                <span className="text-slate-600 mx-1">-</span>
                                <span className={p2Sets > p1Sets ? 'text-blue-400' : 'text-slate-400'}>{p2Sets}</span>
                            </div>
                            <div className={`text-xl font-bold truncate w-24 text-left ${p2Sets > p1Sets ? 'text-blue-400' : 'text-slate-300'}`}>{p2.name}</div>
                        </div>

                        <div className="py-2">
                            <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">Final Score</div>
                             <div className="text-4xl font-black text-white">
                                 {p1.score} - {p2.score}
                             </div>
                        </div>

                        {winner && (
                            <div className="inline-block px-4 py-1 rounded-full bg-yellow-500/20 text-yellow-400 text-xs font-bold border border-yellow-500/30 uppercase tracking-wide">
                                Winner: {winner}
                            </div>
                        )}
                        
                        <div className="pt-4 border-t border-slate-800 flex justify-between text-[10px] text-slate-500">
                             <span>{new Date().toLocaleDateString()}</span>
                             <span>match duration: {Math.floor((history[history.length-1]?.timestamp - history[0]?.timestamp)/60000) || 0}m</span>
                        </div>
                    </div>
               </div>
           </div>

           <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
               <Button onClick={handleDownload} className="w-full" icon={<Download className="w-4 h-4" />}>
                   Download Image
               </Button>
           </div>
       </div>
    </div>
  );
};