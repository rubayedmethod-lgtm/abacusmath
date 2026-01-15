import React from 'react';
import { DrillProblem } from '../types';

interface MistakesScreenProps {
  mistakes: { problem: DrillProblem; userAnswer: number; isCorrect: boolean }[];
  onBack: () => void;
}

const MistakesScreen: React.FC<MistakesScreenProps> = ({ mistakes, onBack }) => {
  return (
    <div className="flex-1 flex flex-col bg-slate-950 h-screen max-h-screen">
      <div className="p-4 pt-8 bg-slate-900 border-b border-slate-800 shadow-lg z-10">
         <div className="flex items-center gap-4">
            <button 
                onClick={onBack} 
                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white transition-colors"
            >
                ←
            </button>
            <h1 className="text-xl font-bold text-red-500 tracking-wider uppercase flex items-center gap-2">
                <span>⚠️</span> Review Mistakes
            </h1>
         </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4 pb-safe">
        {mistakes.map((m, idx) => (
            <div key={idx} className="bg-slate-900/50 border border-red-500/20 rounded-2xl p-5 shadow-lg">
                <div className="flex justify-between gap-4">
                    {/* Problem Display */}
                    <div className="flex-1 flex flex-col items-end border-r border-slate-800 pr-4">
                         <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-2">Problem</span>
                         <div className="font-mono text-2xl text-slate-200 text-right leading-tight">
                             {m.problem.displayString.split('\n').map((line, i) => (
                                <div key={i}>{line}</div>
                             ))}
                         </div>
                    </div>
                    
                    {/* Answers */}
                    <div className="flex-1 flex flex-col justify-center space-y-3 pl-2">
                        <div>
                            <span className="block text-[10px] text-red-500 font-bold uppercase tracking-wider mb-0.5">Your Answer</span>
                            <span className="font-mono text-xl text-red-400 border-b border-red-500/20 pb-0.5 inline-block min-w-[2ch]">
                                {m.userAnswer}
                            </span>
                        </div>
                        <div>
                             <span className="block text-[10px] text-green-500 font-bold uppercase tracking-wider mb-0.5">Correct</span>
                             <span className="font-mono text-xl text-green-400 border-b border-green-500/20 pb-0.5 inline-block min-w-[2ch]">
                                {m.problem.answer}
                             </span>
                        </div>
                    </div>
                </div>
            </div>
        ))}
      </div>
    </div>
  );
};

export default MistakesScreen;