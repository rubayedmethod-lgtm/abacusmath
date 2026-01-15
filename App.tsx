import React, { useState, useEffect } from 'react';
import ConfigScreen from './components/ConfigScreen';
import PracticeScreen from './components/PracticeScreen';
import HistoryScreen from './components/HistoryScreen';
import MistakesScreen from './components/MistakesScreen';
import Navbar from './components/Navbar';
import { Mode, Operation, PracticeConfig, SumsType, SavedPreset, SessionRecord } from './types';
import { getPerformanceAdvice } from './services/geminiService';

const defaultConfig: PracticeConfig = {
  mode: Mode.TIMED,
  operation: Operation.ADD_LESS,
  sumsType: SumsType.ADDITION,
  digits: '1',
  rows: 3,
  timeLimit: 1,
  interval: 2,
  numberOfSums: 5,
  secondsPerQuestion: 10,
  multiplicandDigits: 2,
  multiplicatorDigits: 1,
  dividendDigits: 3,
  divisorDigits: 1,
};

const App: React.FC = () => {
  const [view, setView] = useState<'config' | 'practice' | 'results' | 'history' | 'mistakes'>('config');
  const [config, setConfig] = useState<PracticeConfig>(defaultConfig);
  const [results, setResults] = useState<any>(null);
  const [aiTip, setAiTip] = useState<string>('');
  
  // Preset Management
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>([]);
  // History Management
  const [history, setHistory] = useState<SessionRecord[]>([]);

  useEffect(() => {
    // Load Presets
    const saved = localStorage.getItem('rubayed-method-presets');
    if (saved) {
      try {
        setSavedPresets(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse presets", e);
      }
    }
    
    // Load History
    const savedHistory = localStorage.getItem('rubayed-method-history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  const handleSavePreset = (name: string) => {
    const newPreset: SavedPreset = {
      id: Date.now().toString(),
      name,
      config: { ...config }
    };
    const updated = [...savedPresets, newPreset];
    setSavedPresets(updated);
    localStorage.setItem('rubayed-method-presets', JSON.stringify(updated));
  };

  const handleDeletePreset = (id: string) => {
    const updated = savedPresets.filter(p => p.id !== id);
    setSavedPresets(updated);
    localStorage.setItem('rubayed-method-presets', JSON.stringify(updated));
  };
  
  const handleClearHistory = () => {
      if (window.confirm("Are you sure you want to clear all history?")) {
          setHistory([]);
          localStorage.removeItem('rubayed-method-history');
      }
  };

  const handleStart = () => {
    setView('practice');
  };

  const handleFinish = async (res: any) => {
    setResults(res);
    setView('results');
    
    // Save to History
    const newRecord: SessionRecord = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        mode: config.mode,
        operation: config.operation,
        correct: res.correct,
        total: res.total,
        accuracy: Math.round((res.correct / res.total) * 100) || 0
    };
    const updatedHistory = [...history, newRecord];
    setHistory(updatedHistory);
    localStorage.setItem('rubayed-method-history', JSON.stringify(updatedHistory));
    
    // Get AI Feedback
    const accuracy = Math.round((res.correct / res.total) * 100) || 0;
    const timeSpent = config.mode === Mode.TIMED ? `${config.timeLimit} mins` : 'N/A';
    
    // Only fetch if enabled
    if (process.env.API_KEY) {
        setAiTip("Asking AI Coach...");
        const tip = await getPerformanceAdvice(accuracy, timeSpent);
        setAiTip(tip);
    } else {
        setAiTip(accuracy > 80 ? "Excellent work! Your speed and accuracy are improving." : "Keep practicing to improve speed and accuracy! Consistency is key.");
    }
  };

  const handleExit = () => {
    setView('config');
  };

  const activeTab = view === 'history' ? 'stats' : 'home';

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-white font-sans max-w-md mx-auto shadow-2xl overflow-hidden relative border-x border-slate-900">
      
      {/* View Switcher */}
      {view === 'config' && (
        <>
          <div className="p-4 pt-8 bg-slate-900 border-b border-slate-800 shadow-lg z-10">
             <h1 className="text-xl font-bold text-yellow-500 tracking-wider uppercase flex items-center gap-2">
                <span className="text-2xl">🧮</span> Rubayed Method
             </h1>
          </div>
          <ConfigScreen 
            config={config} 
            setConfig={setConfig} 
            onStart={handleStart} 
            onViewHistory={() => setView('history')}
            savedPresets={savedPresets}
            onSavePreset={handleSavePreset}
            onDeletePreset={handleDeletePreset}
          />
          <Navbar active={activeTab} />
        </>
      )}
      
      {view === 'history' && (
          <HistoryScreen 
            history={history} 
            onBack={() => setView('config')}
            onClear={handleClearHistory}
          />
      )}

      {view === 'practice' && (
        <PracticeScreen 
          config={config} 
          onFinish={handleFinish} 
          onExit={handleExit} 
        />
      )}
      
      {view === 'mistakes' && results && (
          <MistakesScreen 
            mistakes={results.history.filter((h: any) => !h.isCorrect)}
            onBack={() => setView('results')}
          />
      )}

      {view === 'results' && results && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-950 space-y-6 animate-in fade-in zoom-in duration-300">
            <div className="text-center mt-4">
                <h2 className="text-3xl font-bold text-white mb-2">Session Complete</h2>
                <div className="w-16 h-1 bg-yellow-500 mx-auto rounded-full"></div>
            </div>

            <div className="grid grid-cols-3 gap-4 w-full px-2">
                {/* Correct */}
                <div className="bg-slate-900 p-4 rounded-2xl flex flex-col items-center border border-green-500 shadow-[0_0_20px_rgba(34,197,94,0.15)] relative overflow-hidden">
                    <div className="absolute inset-0 bg-green-500/5"></div>
                    <span className="text-4xl font-bold text-green-500 relative z-10">{results.correct}</span>
                    <span className="text-[10px] text-slate-300 uppercase tracking-widest mt-1 font-bold relative z-10">Correct</span>
                </div>
                {/* Wrong */}
                <div className="bg-slate-900 p-4 rounded-2xl flex flex-col items-center border border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.15)] relative overflow-hidden">
                    <div className="absolute inset-0 bg-red-500/5"></div>
                    <span className="text-4xl font-bold text-red-500 relative z-10">{results.total - results.correct}</span>
                    <span className="text-[10px] text-slate-300 uppercase tracking-widest mt-1 font-bold relative z-10">Wrong</span>
                </div>
                {/* Total */}
                <div className="bg-slate-900 p-4 rounded-2xl flex flex-col items-center border border-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.15)] relative overflow-hidden">
                    <div className="absolute inset-0 bg-blue-500/5"></div>
                    <span className="text-4xl font-bold text-blue-500 relative z-10">{results.total}</span>
                    <span className="text-[10px] text-slate-300 uppercase tracking-widest mt-1 font-bold relative z-10">Total</span>
                </div>
                
                {/* Accuracy */}
                <div className="col-span-3 bg-slate-900 p-6 rounded-2xl flex flex-col items-center border border-yellow-500/30 shadow-[0_0_20px_rgba(234,179,8,0.1)] mt-2">
                    <span className="text-6xl font-bold text-yellow-500">
                        {Math.round((results.correct / results.total) * 100) || 0}%
                    </span>
                    <span className="text-xs text-slate-400 uppercase tracking-widest mt-2 font-bold">Accuracy</span>
                </div>

                {/* Review Mistakes Button */}
                {results.total - results.correct > 0 && (
                     <button 
                        onClick={() => setView('mistakes')}
                        className="col-span-3 py-3 mt-1 rounded-xl bg-red-900/20 border border-red-500/30 text-red-400 text-sm font-bold uppercase tracking-widest hover:bg-red-900/30 transition-all flex items-center justify-center gap-2"
                    >
                        Review Mistakes ({results.total - results.correct})
                    </button>
                )}
            </div>

            {/* AI Coach Section */}
            <div className="w-full bg-[#1e2333] border border-indigo-500/30 p-5 rounded-xl shadow-lg">
                <div className="flex items-center gap-2 mb-3">
                    <span className="text-lg">🛡️</span>
                    <h3 className="text-indigo-300 text-[10px] font-bold uppercase tracking-wider">AI Coach Feedback</h3>
                </div>
                <p className="text-gray-200 text-sm italic leading-relaxed font-serif tracking-wide border-l-2 border-indigo-500/50 pl-4">
                    "{aiTip}"
                </p>
            </div>

            <div className="w-full space-y-3 pt-4">
                <button 
                    onClick={handleStart}
                    className="w-full py-4 rounded-xl bg-yellow-600 text-slate-900 text-sm font-bold uppercase tracking-widest hover:bg-yellow-500 transition-colors shadow-lg shadow-yellow-900/20"
                >
                    Practice Again
                </button>
                <button 
                    onClick={handleExit}
                    className="w-full py-4 rounded-xl bg-slate-800 text-yellow-600 border border-yellow-600/30 text-sm font-bold uppercase tracking-widest hover:bg-slate-700 transition-colors"
                >
                    Back to Home
                </button>
            </div>
            <div className="flex-grow"></div>
        </div>
      )}
    </div>
  );
};

export default App;