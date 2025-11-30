
import React from 'react';
import { Button } from './Button';
import { Check, AlertTriangle } from 'lucide-react';

interface ExitConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onDiscard: () => void;
  mode: 'match' | 'tournament';
  isMatchOver: boolean;
}

export const ExitConfirmationModal: React.FC<ExitConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  onDiscard,
  mode,
  isMatchOver
}) => {
  if (!isOpen) return null;

  // In tournament mode, we treat the exit as an alert/warning unless it's a match finish confirmation
  const showSuccessIcon = mode === 'match' && isMatchOver;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-sm w-full p-6 shadow-2xl animate-in zoom-in-95 duration-200">
             <div className="flex flex-col items-center text-center mb-6">
                 <div className={`p-3 rounded-full mb-4 ${showSuccessIcon ? 'bg-emerald-500/10' : 'bg-yellow-500/10'}`}>
                     {showSuccessIcon ? <Check className="w-8 h-8 text-emerald-500" /> : <AlertTriangle className="w-8 h-8 text-yellow-500" />}
                 </div>
                 <h3 className="text-xl font-bold text-white mb-2">
                     {mode === 'tournament' 
                        ? "Exit Tournament?" 
                        : (isMatchOver ? "Match Finished!" : "Leave Match?")
                     }
                 </h3>
                 <p className="text-slate-400 text-sm">
                   {mode === 'tournament'
                       ? "Your progress will be saved in History."
                       : (isMatchOver 
                           ? "Would you like to confirm the results and exit?" 
                           : "You are about to exit the match. Unsaved progress will be lost.")
                   }
                 </p>
             </div>
             <div className="space-y-3">
                 {(!isMatchOver || mode === 'tournament') && (
                   <Button 
                      variant="ghost" 
                      className="w-full border border-slate-700" 
                      onClick={onClose}
                   >
                      {mode === 'tournament' ? "Back to Hub" : "Back to Game"}
                   </Button>
                 )}
                 
                 <Button 
                    variant="primary" 
                    className="w-full bg-emerald-600 hover:bg-emerald-500" 
                    onClick={onConfirm}
                 >
                    {mode === 'tournament' 
                        ? "Save & Exit" 
                        : (isMatchOver ? "Confirm Result & Exit" : "Save & Leave")
                    }
                 </Button>
                 
                 <Button 
                    variant="secondary" 
                    className="w-full text-rose-400 hover:bg-rose-900/20 border-slate-700" 
                    onClick={onDiscard}
                 >
                    {mode === 'tournament'
                        ? "Discard & Exit"
                        : (isMatchOver ? "Discard & Exit" : "Discard & Leave")
                    }
                 </Button>
             </div>
        </div>
    </div>
  );
};
