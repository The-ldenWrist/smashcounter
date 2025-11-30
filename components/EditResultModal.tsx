import React, { useState, useEffect } from 'react';
import { TournamentMatch } from '../types';
import { Button } from './Button';
import { X, Save, Eraser } from 'lucide-react';

interface EditResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: TournamentMatch | null;
  onSave: (matchId: string, winnerIndex: number | null, scoreSummary: string) => void;
}

export const EditResultModal: React.FC<EditResultModalProps> = ({ isOpen, onClose, match, onSave }) => {
  const [winnerIdx, setWinnerIdx] = useState<number | null>(null);
  const [scoreStr, setScoreStr] = useState('');

  useEffect(() => {
    if (match) {
        setWinnerIdx(match.winnerIndex);
        setScoreStr(match.scoreSummary || '');
    }
  }, [match]);

  if (!isOpen || !match) return null;

  const handleSave = () => {
      onSave(match.id, winnerIdx, scoreStr);
      onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-700">
         <div className="flex justify-between items-center mb-4">
             <h3 className="text-lg font-bold text-slate-900 dark:text-white">Edit Result</h3>
             <button onClick={onClose}><X className="w-5 h-5 text-slate-500" /></button>
         </div>
         
         <div className="space-y-4">
             <div>
                 <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Winner</label>
                 <div className="grid grid-cols-2 gap-2">
                     <button 
                       onClick={() => setWinnerIdx(match.t1Index)}
                       className={`p-3 rounded-lg border text-sm font-bold transition-all ${winnerIdx === match.t1Index ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'}`}
                     >
                         {match.t1Name}
                     </button>
                     <button 
                       onClick={() => setWinnerIdx(match.t2Index)}
                       className={`p-3 rounded-lg border text-sm font-bold transition-all ${winnerIdx === match.t2Index ? 'bg-emerald-500 text-white border-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'}`}
                     >
                         {match.t2Name}
                     </button>
                 </div>
             </div>

             <div>
                 <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Score Summary</label>
                 <input 
                    type="text" 
                    value={scoreStr}
                    onChange={(e) => setScoreStr(e.target.value)}
                    placeholder="e.g. 21-19, 21-15"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-lg px-3 py-2 text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-500"
                 />
             </div>

             <div className="flex gap-2 pt-2">
                 <Button variant="danger" size="sm" onClick={() => { setWinnerIdx(null); setScoreStr(''); }} icon={<Eraser className="w-4 h-4" />}>
                     Clear
                 </Button>
                 <Button className="flex-1" onClick={handleSave} icon={<Save className="w-4 h-4" />}>
                     Save Changes
                 </Button>
             </div>
         </div>
      </div>
    </div>
  );
};