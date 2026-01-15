import React from 'react';
import { SessionRecord, Mode } from '../types';

interface HistoryScreenProps {
  history: SessionRecord[];
  onBack: () => void;
  onClear: () => void;
}

const HistoryScreen: React.FC<HistoryScreenProps> = ({ history, onBack, onClear }) => {
  const sortedHistory = [...history].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const getModeLabel = (mode: Mode) => {
      switch(mode) {
          case Mode.TIMED: return 'Beat Clock';
          case Mode.STEADY_PACE: return 'Steady Pace';
          case Mode.ORAL: return 'Oral';
          default: return mode;
      }
  };

  const getModeColor = (mode: Mode) => {
      switch(mode) {
          case Mode.TIMED: return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
          case Mode.STEADY_PACE: return 'bg-orange-500/20 text-orange-400 border-orange-500/50';
          case Mode.ORAL: return 'bg-purple-500/20 text-purple-400 border-purple-500/50';
          default: return 'bg-slate-700 text-slate-300';
      }
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-950 p-4 pb-24 h-screen max-h-screen">
       <div className="p-4 pt-8 bg-slate-900 border-b border-slate-800 shadow-lg mb-4 rounded-b-2xl">
         <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-yellow-500 tracking-wider uppercase flex items-center gap-2">
                <span>📊</span> History
            </h1>
            {history.length > 0 && (
                 <button onClick={onClear} className="text-xs text-red-400 hover:text-red-300 border border-red-900/30 px-3 py-1.5 rounded-lg transition-colors font-bold uppercase tracking-wider">
                    Clear
                 </button>
            )}
         </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 px-1">
        {sortedHistory.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-slate-500 opacity-50">
                <span className="text-5xl mb-4">📜</span>
                <p className="font-medium">No practice sessions yet.</p>
            </div>
        ) : (
            sortedHistory.map((record) => (
                <div key={record.id} className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex justify-between items-center shadow-md hover:border-slate-700 transition-colors">
                    <div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase tracking-wide ${getModeColor(record.mode)}`}>
                                {getModeLabel(record.mode)}
                            </span>
                             <span className="text-[10px] text-gray-400 uppercase tracking-widest border border-slate-700 px-2 py-0.5 rounded">{record.operation.replace('_', ' ')}</span>
                        </div>
                        <div className="text-xs text-slate-500 font-mono">
                            {new Date(record.date).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </div>
                    </div>
                    <div className="flex flex-col items-end">
                        <div className="text-xl font-mono font-bold text-white tracking-tight">
                            <span className="text-green-400">{record.correct}</span><span className="text-slate-600 mx-1">/</span><span className="text-blue-400">{record.total}</span>
                        </div>
                        <div className={`text-xs font-bold mt-1 ${record.accuracy >= 90 ? 'text-yellow-400' : record.accuracy >= 70 ? 'text-green-400' : 'text-red-400'}`}>
                            {record.accuracy}%
                        </div>
                    </div>
                </div>
            ))
        )}
      </div>

      <div className="mt-4 px-1">
        <button
            onClick={onBack}
            className="w-full py-4 rounded-xl bg-slate-800 text-yellow-600/80 text-lg font-bold border border-transparent hover:border-yellow-900/50 hover:text-yellow-500 transition-all uppercase tracking-widest shadow-lg"
        >
            Back to Config
        </button>
      </div>
    </div>
  );
};

export default HistoryScreen;