import React, { useState, useEffect, useRef, useCallback } from 'react';
import { PracticeConfig, DrillProblem, Mode, Operation } from '../types';
import { generateProblem } from '../services/mathUtils';
import { generateOralDrillAudio } from '../services/geminiService';
import Keypad from './Keypad';

interface PracticeScreenProps {
  config: PracticeConfig;
  onFinish: (results: any) => void;
  onExit: () => void;
}

const PracticeScreen: React.FC<PracticeScreenProps> = ({ config, onFinish, onExit }) => {
  const [currentProblem, setCurrentProblem] = useState<DrillProblem | null>(null);
  const [input, setInput] = useState('');
  const [timer, setTimer] = useState(0); // in seconds
  const [count, setCount] = useState(0); // number of problems solved
  const [correctCount, setCorrectCount] = useState(0);
  const [isOralPlaying, setIsOralPlaying] = useState(false);
  const [oralStatus, setOralStatus] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);

  const [history, setHistory] = useState<any[]>([]);

  // Timer Ref
  const timerRef = useRef<number | null>(null);
  
  // Audio Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isTimed = config.mode === Mode.TIMED;
  const isOral = config.mode === Mode.ORAL;
  const isSteadyPace = config.mode === Mode.STEADY_PACE;

  const loadNextProblem = useCallback(() => {
    const problem = generateProblem(config);
    setCurrentProblem(problem);
    setInput('');
    setFeedback(null);
    
    // For Steady Pace, reset timer for the new question
    if (isSteadyPace) {
      setTimer(config.secondsPerQuestion);
    }
    
    if (isOral) {
        playOralSequence(problem);
    }
  }, [config, isOral, isSteadyPace]);

  // Initial Start
  useEffect(() => {
    loadNextProblem();
    
    // Global timer for 'Beat the Clock' mode
    if (isTimed) {
      const limitSeconds = config.timeLimit * 60;
      timerRef.current = window.setInterval(() => {
        setTimer((prev) => {
          if (prev >= limitSeconds) {
            finishSession();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount

  // Per-Question Timer for Steady Pace
  useEffect(() => {
    if (!isSteadyPace || !currentProblem) return;

    const interval = window.setInterval(() => {
        setTimer(prev => {
            // If already in feedback mode, stop ticking down meaningfully
            if (feedback) return prev;

            if (prev <= 1) { 
                clearInterval(interval);
                return 0;
            }
            return prev - 1;
        });
    }, 1000);

    return () => clearInterval(interval);
  }, [currentProblem, isSteadyPace, feedback]);

  // Watch for timeout in Steady Pace
  useEffect(() => {
    if (isSteadyPace && timer === 0 && currentProblem && !feedback) {
       handleTimeUp();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer, isSteadyPace, currentProblem, feedback]);

  const finishSession = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    onFinish({ correct: correctCount, total: count, history });
  };

  const playOralSequence = async (problem: DrillProblem) => {
    setIsOralPlaying(true);
    setOralStatus('Generating Voice...');
    
    // Try Gemini TTS first
    if (process.env.API_KEY) {
        const audioUrl = await generateOralDrillAudio(problem.numbers, config.interval);
        if (audioUrl) {
            setOralStatus('Listen...');
            const audio = new Audio(audioUrl);
            audioRef.current = audio;
            audio.onended = () => {
                setIsOralPlaying(false);
                setOralStatus('');
            };
            audio.play();
            return;
        }
    }

    // Fallback to Web Speech API
    setOralStatus('Listen...');
    const nums = problem.numbers;
    let i = 0;
    
    const speakNext = () => {
      if (i >= nums.length) {
        setIsOralPlaying(false);
        setOralStatus('');
        // Speak "Answer"
        const u = new SpeechSynthesisUtterance("Answer");
        window.speechSynthesis.speak(u);
        return;
      }

      const utterance = new SpeechSynthesisUtterance(nums[i].toString());
      utterance.rate = 0.9;
      utterance.onend = () => {
        i++;
        setTimeout(speakNext, config.interval * 1000);
      };
      window.speechSynthesis.speak(utterance);
    };

    speakNext();
  };

  const handleInput = (val: string) => {
    if (input.length < 8) setInput(prev => prev + val);
  };

  const handleDelete = () => {
    setInput(prev => prev.slice(0, -1));
  };

  const handleNext = () => {
    if (!currentProblem) return;
    checkAnswerAndAdvance(parseFloat(input));
  };

  const handleTimeUp = () => {
      // Time is up, mark as incorrect regardless of input (usually input is incomplete)
      // We pass the current input as the user's answer, but force logic to incorrect in checking if needed,
      // or just rely on the fact that incomplete input is likely wrong.
      // Actually, if they typed nothing, it's 0 or NaN.
      const val = input ? parseFloat(input) : 0; // Treat empty as 0 or just wrong
      // If user typed correct answer but didn't press enter, we might count it? 
      // Typically 'Time Up' means they failed to submit.
      
      // Let's explicitly mark it as incorrect by passing a special flag or just processing.
      // Simulating a submit.
      checkAnswerAndAdvance(val, true); 
  };

  const checkAnswerAndAdvance = (userVal: number, isTimeout: boolean = false) => {
      if (!currentProblem) return;

      const isCorrect = !isTimeout && Math.abs(userVal - currentProblem.answer) < 0.01;

      setFeedback(isCorrect ? 'correct' : 'incorrect');

      setHistory(prev => [...prev, { problem: currentProblem, userAnswer: userVal, isCorrect }]);
      if (isCorrect) setCorrectCount(prev => prev + 1);
      setCount(prev => prev + 1);

      setTimeout(() => {
          // Check limits
          if ((isOral || isSteadyPace) && count + 1 >= config.numberOfSums) {
            finishSession();
          } else {
            loadNextProblem();
          }
      }, 150);
  };

  // Keyboard Support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (feedback) return; // Block input during feedback
      
      if (e.key >= '0' && e.key <= '9') {
        handleInput(e.key);
      } else if (e.key === '.') {
        handleInput('.');
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, currentProblem, count, config, feedback]); 

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Header Status Display
  const renderStatus = () => {
      if (isTimed) {
          return formatTime(timer);
      }
      if (isSteadyPace) {
          return (
              <div className="flex gap-4">
                  <span>Sum: {count + 1}/{config.numberOfSums}</span>
                  <span className={`${timer <= 3 ? 'text-red-500 animate-pulse' : 'text-yellow-500'}`}>
                      ⏳ {timer}s
                  </span>
              </div>
          );
      }
      // Oral
      return `Sum: ${count + 1}/${config.numberOfSums}`;
  };

  return (
    <div className="flex flex-col h-full bg-black relative">
        {/* Header */}
        <div className="flex justify-between items-center p-4 bg-slate-900/50 backdrop-blur-md sticky top-0 z-10">
            <button onClick={onExit} className="text-gray-400 font-bold hover:text-white transition-colors">✕ Exit</button>
            <div className="text-yellow-500 font-mono text-xl tracking-widest">
                {renderStatus()}
            </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 flex flex-col items-center justify-center p-6">
            
            {/* Answer Box Preview */}
            <div className={`
                flex items-center justify-between w-64 mb-12 p-4 rounded-xl border-2 transition-all duration-200
                ${feedback === 'correct' ? 'border-green-500 bg-green-500/10 scale-105' : 
                  feedback === 'incorrect' ? 'border-red-500 bg-red-500/10 shake' :
                  input ? 'border-yellow-500 text-yellow-500 shadow-yellow-900/20 shadow-lg' : 
                  'border-slate-700 text-slate-700'}
            `}>
                <span className={`text-sm uppercase font-bold tracking-widest absolute -mt-10 bg-black px-2 transition-colors ${
                    feedback === 'correct' ? 'text-green-500' :
                    feedback === 'incorrect' ? 'text-red-500' :
                    'text-gray-500'
                }`}>Answer</span>
                <span className={`text-4xl font-mono w-full text-right h-10 ${
                     feedback === 'correct' ? 'text-green-500' :
                     feedback === 'incorrect' ? 'text-red-500' :
                     ''
                }`}>{input || '_'}</span>
            </div>

            {/* Problem Display */}
            {isOral && isOralPlaying ? (
                 <div className="animate-pulse flex flex-col items-center">
                    <div className="text-6xl mb-4">🎧</div>
                    <div className="text-yellow-500 font-bold text-xl">{oralStatus}</div>
                 </div>
            ) : (
                <div className={`font-mono text-right leading-tight tracking-wider
                    ${currentProblem?.numbers.length && currentProblem.numbers.length > 5 ? 'text-3xl' : 'text-5xl'} 
                    ${isOral ? 'hidden' : 'block'} 
                `}>
                    {/* Visual Mode: Show numbers */}
                    {!isOral && currentProblem && config.operation === Operation.ADD_LESS && (
                         <div className="flex flex-col items-end space-y-2">
                            {currentProblem.numbers.map((n, i) => (
                                <div key={i} className={n < 0 ? 'text-red-400' : 'text-white'}>{n}</div>
                            ))}
                         </div>
                    )}
                    
                    {!isOral && currentProblem && config.operation !== Operation.ADD_LESS && (
                         <div className="text-white text-6xl">
                            {currentProblem.displayString}
                         </div>
                    )}

                    {/* Oral Mode: Show placeholder only when not playing audio (waiting for answer) */}
                    {isOral && (
                        <div className="text-gray-500 text-sm">Enter Answer</div>
                    )}
                </div>
            )}
        </div>

        {/* Keypad */}
        <Keypad onInput={handleInput} onDelete={handleDelete} onNext={handleNext} />
    </div>
  );
};

export default PracticeScreen;