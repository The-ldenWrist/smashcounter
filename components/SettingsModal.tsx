

import React, { useState, useRef } from 'react';
import { Button } from './Button';
import { AppSettings, storageService } from '../services/storageService';
import { 
  X, 
  Settings2, 
  Volume2, 
  VolumeX, 
  Vibrate, 
  Smartphone, 
  Moon, 
  Sun, 
  Download, 
  Upload, 
  Trash2, 
  FileJson,
  Monitor,
  Maximize,
  AlertTriangle,
  Flag
} from 'lucide-react';
import { PlayerSide, GameState } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (s: AppSettings) => void;
  isDark: boolean;
  toggleTheme: () => void;
  gameState?: GameState;
  onUpdatePlayerNames?: (p1: string, p2: string) => void;
  onWalkover?: (winner: PlayerSide) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ 
  isOpen, 
  onClose, 
  settings, 
  onUpdateSettings,
  isDark,
  toggleTheme,
  gameState,
  onUpdatePlayerNames,
  onWalkover
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'match' | 'data'>('general');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleExport = () => {
    const jsonString = storageService.exportAllData();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smashcounter_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = storageService.importData(content);
        if (success) {
          alert("Data imported successfully. The app will now reload.");
          window.location.reload();
        } else {
          alert("Failed to import data. Invalid format.");
        }
      }
    };
    reader.readAsText(file);
  };

  const handleClearData = () => {
    if (confirm("DANGER: This will delete ALL tournament history, match history, and saved players. This cannot be undone. Are you sure?")) {
      storageService.clearAllData();
      window.location.reload();
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch((e) => {
            console.error(`Error attempting to enable fullscreen mode: ${e.message} (${e.name})`);
        });
    } else {
        if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col max-h-[85vh] overflow-hidden">
         
         {/* Header */}
         <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50">
             <div className="flex items-center gap-2 text-slate-900 dark:text-white font-bold text-lg">
                 <Settings2 className="w-5 h-5 text-emerald-500" />
                 Settings
             </div>
             <button onClick={onClose}><X className="w-6 h-6 text-slate-400 hover:text-emerald-500 transition-colors" /></button>
         </div>

         {/* Tabs */}
         <div className="flex border-b border-slate-200 dark:border-slate-800">
             {(['general', 'match', 'data'] as const).map(tab => (
                 <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 py-3 text-sm font-semibold capitalize transition-colors relative ${activeTab === tab ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}
                 >
                     {tab}
                     {activeTab === tab && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-500" />}
                 </button>
             ))}
         </div>

         {/* Content */}
         <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-white dark:bg-slate-900">
             
             {/* GENERAL TAB */}
             {activeTab === 'general' && (
                 <div className="space-y-6">
                     <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Appearance & Feedback</h4>
                        
                        <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                            <div className="flex items-center gap-3">
                                {isDark ? <Moon className="w-5 h-5 text-purple-400" /> : <Sun className="w-5 h-5 text-orange-400" />}
                                <span className="text-sm font-medium dark:text-white">Dark Mode</span>
                            </div>
                            <button 
                                onClick={toggleTheme}
                                className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${isDark ? 'bg-emerald-500' : 'bg-slate-300'}`}
                            >
                                <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform duration-200 ${isDark ? 'translate-x-6' : 'translate-x-0'}`} />
                            </button>
                        </div>

                        <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                            <div className="flex items-center gap-3">
                                {settings.soundEnabled ? <Volume2 className="w-5 h-5 text-emerald-500" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
                                <span className="text-sm font-medium dark:text-white">Sound Effects</span>
                            </div>
                            <button 
                                onClick={() => onUpdateSettings({ ...settings, soundEnabled: !settings.soundEnabled })}
                                className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${settings.soundEnabled ? 'bg-emerald-500' : 'bg-slate-300'}`}
                            >
                                <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform duration-200 ${settings.soundEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                            </button>
                        </div>

                         <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-slate-800">
                            <div className="flex items-center gap-3">
                                {settings.hapticsEnabled ? <Vibrate className="w-5 h-5 text-emerald-500" /> : <Smartphone className="w-5 h-5 text-slate-400" />}
                                <span className="text-sm font-medium dark:text-white">Haptic Feedback</span>
                            </div>
                            <button 
                                onClick={() => onUpdateSettings({ ...settings, hapticsEnabled: !settings.hapticsEnabled })}
                                className={`w-12 h-6 rounded-full p-1 transition-colors duration-200 ease-in-out ${settings.hapticsEnabled ? 'bg-emerald-500' : 'bg-slate-300'}`}
                            >
                                <div className={`w-4 h-4 bg-white rounded-full shadow-sm transform transition-transform duration-200 ${settings.hapticsEnabled ? 'translate-x-6' : 'translate-x-0'}`} />
                            </button>
                        </div>
                     </div>

                     <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Display</h4>
                        <Button variant="secondary" onClick={toggleFullscreen} className="w-full justify-start" icon={<Maximize className="w-4 h-4" />}>
                            Toggle Fullscreen
                        </Button>
                     </div>
                 </div>
             )}

             {/* MATCH TAB */}
             {activeTab === 'match' && (
                 <div className="space-y-6">
                     {gameState && onUpdatePlayerNames && (
                         <div className="space-y-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                             <h4 className="text-xs font-bold text-emerald-500 uppercase tracking-wider flex items-center gap-2">
                                <Monitor className="w-4 h-4" /> Current Match
                             </h4>
                             <div className="grid grid-cols-2 gap-4">
                                 <div>
                                     <label className="text-xs text-slate-500 mb-1 block">Left Side</label>
                                     <input 
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded p-2 text-sm dark:text-white"
                                        value={gameState.players[PlayerSide.Player1].name}
                                        onChange={(e) => onUpdatePlayerNames(e.target.value, gameState.players[PlayerSide.Player2].name)}
                                     />
                                 </div>
                                 <div>
                                     <label className="text-xs text-slate-500 mb-1 block">Right Side</label>
                                     <input 
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded p-2 text-sm dark:text-white"
                                        value={gameState.players[PlayerSide.Player2].name}
                                        onChange={(e) => onUpdatePlayerNames(gameState.players[PlayerSide.Player1].name, e.target.value)}
                                     />
                                 </div>
                             </div>
                         </div>
                     )}

                     {gameState && onWalkover && !gameState.isMatchOver && (
                        <div className="space-y-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                            <h4 className="text-xs font-bold text-orange-500 uppercase tracking-wider flex items-center gap-2">
                                <Flag className="w-4 h-4" /> End Match / Walkover
                            </h4>
                            <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg border border-orange-200 dark:border-orange-800/50">
                                <p className="text-xs text-orange-700 dark:text-orange-300 mb-3">
                                    Force end the match immediately if a player retires or forfeits.
                                </p>
                                <div className="grid grid-cols-1 gap-2">
                                    <Button 
                                        variant="secondary" 
                                        className="text-xs border-orange-200 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900/40"
                                        onClick={() => { if(confirm(`${gameState.players[PlayerSide.Player1].name} is retiring. ${gameState.players[PlayerSide.Player2].name} will win. Confirm?`)) onWalkover(PlayerSide.Player2); onClose(); }}
                                    >
                                        {gameState.players[PlayerSide.Player1].name} Retired (P2 Wins)
                                    </Button>
                                    <Button 
                                        variant="secondary" 
                                        className="text-xs border-orange-200 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900/40"
                                        onClick={() => { if(confirm(`${gameState.players[PlayerSide.Player2].name} is retiring. ${gameState.players[PlayerSide.Player1].name} will win. Confirm?`)) onWalkover(PlayerSide.Player1); onClose(); }}
                                    >
                                        {gameState.players[PlayerSide.Player2].name} Retired (P1 Wins)
                                    </Button>
                                </div>
                            </div>
                        </div>
                     )}

                     <div className="space-y-4">
                        <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Defaults</h4>
                        <div>
                            <label className="text-sm font-medium dark:text-white mb-2 block">Default Target Points</label>
                            <div className="flex gap-2">
                                {[11, 15, 21].map(pts => (
                                    <button
                                        key={pts}
                                        onClick={() => onUpdateSettings({ ...settings, defaultTargetPoints: pts })}
                                        className={`flex-1 py-2 rounded-lg border text-sm font-bold transition-all ${settings.defaultTargetPoints === pts ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}
                                    >
                                        {pts}
                                    </button>
                                ))}
                            </div>
                        </div>
                     </div>
                 </div>
             )}

             {/* DATA TAB */}
             {activeTab === 'data' && (
                 <div className="space-y-6">
                     <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800/50">
                         <h4 className="font-bold text-blue-700 dark:text-blue-400 mb-2 flex items-center gap-2">
                             <FileJson className="w-4 h-4" /> Backup & Restore
                         </h4>
                         <p className="text-xs text-blue-600 dark:text-blue-300 mb-4 leading-relaxed">
                             Save your tournament history and player stats to a file, or restore from a previous backup. Useful when switching devices.
                         </p>
                         <div className="grid grid-cols-2 gap-3">
                             <Button variant="secondary" onClick={handleExport} icon={<Download className="w-4 h-4" />}>
                                 Export JSON
                             </Button>
                             <Button variant="secondary" onClick={() => fileInputRef.current?.click()} icon={<Upload className="w-4 h-4" />}>
                                 Import JSON
                             </Button>
                             <input 
                                type="file" 
                                ref={fileInputRef} 
                                className="hidden" 
                                accept="application/json" 
                                onChange={handleImport}
                             />
                         </div>
                     </div>

                     <div className="bg-rose-50 dark:bg-rose-900/20 p-4 rounded-xl border border-rose-100 dark:border-rose-800/50">
                         <h4 className="font-bold text-rose-700 dark:text-rose-400 mb-2 flex items-center gap-2">
                             <AlertTriangle className="w-4 h-4" /> Danger Zone
                         </h4>
                         <p className="text-xs text-rose-600 dark:text-rose-300 mb-4 leading-relaxed">
                             Permanently delete all data. This action cannot be undone.
                         </p>
                         <Button variant="danger" className="w-full" onClick={handleClearData} icon={<Trash2 className="w-4 h-4" />}>
                             Clear All App Data
                         </Button>
                     </div>
                 </div>
             )}
         </div>
         
         <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-t border-slate-200 dark:border-slate-800 text-center">
             <p className="text-[10px] text-slate-400">SmashCounter v1.1.0 • Built with React & Gemini</p>
         </div>
      </div>
    </div>
  );
};
