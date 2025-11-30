import React from 'react';
import { MatchAnalysis } from '../types';
import { X, Sparkles, Quote, Activity } from 'lucide-react';

interface MatchAnalysisModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: MatchAnalysis | null;
  isLoading: boolean;
}

export const MatchAnalysisModal: React.FC<MatchAnalysisModalProps> = ({ 
  isOpen, 
  onClose, 
  analysis, 
  isLoading 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-6 h-6 text-purple-400" />
            <h2 className="text-xl font-bold text-white">AI Match Commentary</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
              <p className="text-slate-400 animate-pulse">Consulting the virtual umpire...</p>
            </div>
          ) : analysis ? (
            <div className="space-y-6">
              <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                <div className="flex items-start space-x-3 mb-2">
                    <Quote className="w-5 h-5 text-purple-400 shrink-0 mt-1" />
                    <h3 className="font-semibold text-purple-200">Match Summary</h3>
                </div>
                <p className="text-slate-300 leading-relaxed pl-8">
                  {analysis.summary}
                </p>
              </div>

              <div>
                <div className="flex items-center space-x-2 mb-4">
                    <Activity className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-semibold text-white">Key Moments</h3>
                </div>
                <ul className="space-y-3">
                  {analysis.keyMoments.map((moment, idx) => (
                    <li key={idx} className="flex items-start space-x-3 text-slate-300 bg-slate-800 p-3 rounded-lg">
                      <span className="flex-shrink-0 w-6 h-6 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center text-xs font-bold">
                        {idx + 1}
                      </span>
                      <span>{moment}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="text-center text-red-400 py-8">
              Failed to load analysis. Please try again.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/50 text-center">
           <p className="text-xs text-slate-500">Powered by Google Gemini 2.5 Flash</p>
        </div>
      </div>
    </div>
  );
};