import React, { useEffect, useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  BellRing, 
  AlertOctagon, 
  Activity, 
  CheckCircle,
  HelpCircle
} from 'lucide-react';

import { useStore } from '../store/useStore';

export default function Pomodoro() {
  const queryClient = useQueryClient();
  const { activeTimer, startTimer, pauseTimer, resumeTimer, tickTimer, incrementInterruptions, resetTimer } = useStore();
  const [timerMode, setTimerMode] = useState<'FOCUS' | 'BREAK'>('FOCUS');
  const [focusLength, setFocusLength] = useState(180); // default 3 hours (180 min)
  const [saveStatus, setSaveStatus] = useState('');

  // Web Audio Context Synthesizer alert sound (beep-beep complete chime)
  const playAlertSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const playBeep = (delay: number, frequency: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(frequency, ctx.currentTime + delay);
        gain.gain.setValueAtTime(0.15, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + delay + duration);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + duration);
      };

      // Play double chime
      playBeep(0, 523.25, 0.25); // C5
      playBeep(0.3, 659.25, 0.35); // E5
    } catch (err) {
      console.warn('Audio Context sound play blocked by browser autoplay rules.');
    }
  };

  // Timer Tick Side-effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (activeTimer.isRunning) {
      interval = setInterval(() => {
        tickTimer();
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [activeTimer.isRunning, tickTimer]);

  // Log Pomodoro to API Mutation
  const savePomodoroMutation = useMutation({
    mutationFn: async (payload: any) => {
      const response = await axios.post('/api/study/pomodoros', payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
      setSaveStatus('Success! Logged to profile.');
      setTimeout(() => setSaveStatus(''), 3000);
    },
    onError: () => {
      setSaveStatus('Failed to sync session.');
    }
  });

  // Calculate timer values
  const totalSeconds = activeTimer.duration * 60;
  const remainingSeconds = Math.max(0, totalSeconds - activeTimer.elapsedSeconds);
  
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const progressPct = (activeTimer.elapsedSeconds / totalSeconds) * 100;

  // Handle completion
  useEffect(() => {
    if (activeTimer.isRunning && remainingSeconds === 0) {
      playAlertSound();
      pauseTimer();
      
      if (timerMode === 'FOCUS') {
        setSaveStatus('Saving study session...');
        savePomodoroMutation.mutate({
          startTime: activeTimer.startTime,
          endTime: new Date().toISOString(),
          completed: true,
          distractions: activeTimer.interruptions
        });
        
        // Switch to Break Mode automatically
        setTimerMode('BREAK');
        const breakLen = focusLength >= 180 ? 30 : focusLength >= 60 ? 15 : focusLength >= 45 ? 10 : 5;
        startTimer('BREAK_MODE', breakLen);
        pauseTimer(); // don't start break auto
      } else {
        // Switch back to Focus Mode
        setTimerMode('FOCUS');
        startTimer('FOCUS_MODE', focusLength);
        pauseTimer();
      }
    }
  }, [remainingSeconds, activeTimer.isRunning, timerMode, activeTimer.startTime, activeTimer.interruptions, savePomodoroMutation, startTimer, pauseTimer, focusLength]);

  const handleStart = () => {
    if (!activeTimer.startTime) {
      const startLen = timerMode === 'FOCUS' 
        ? focusLength 
        : (focusLength >= 180 ? 30 : focusLength >= 60 ? 15 : focusLength >= 45 ? 10 : 5);
      startTimer(timerMode === 'FOCUS' ? 'FOCUS_SESSION' : 'BREAK_SESSION', startLen);
    } else {
      resumeTimer();
    }
  };

  const handleReset = () => {
    if (window.confirm('Discard current timer progress?')) {
      resetTimer();
      setTimerMode('FOCUS');
    }
  };

  const handlePreset = (mins: number) => {
    setFocusLength(mins);
    setTimerMode('FOCUS');
    startTimer('FOCUS_SESSION', mins);
    pauseTimer();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold font-outfit text-slate-900 tracking-wide">Smart Pomodoro Timer</h1>
        <p className="text-slate-500 text-sm mt-1">Enhance cognitive retention using structured work blocks.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Timer Box */}
        <div className="lg:col-span-2 glass-panel p-8 rounded-2xl flex flex-col items-center border border-slate-200 shadow-sm">
          {/* Mode Badges */}
          <div className="flex space-x-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200 mb-8">
            <button
              onClick={() => { setTimerMode('FOCUS'); resetTimer(); }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
                timerMode === 'FOCUS' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-850'
              }`}
            >
              Focus Mode
            </button>
            <button
              onClick={() => { setTimerMode('BREAK'); resetTimer(); }}
              className={`px-4 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors ${
                timerMode === 'BREAK' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-850'
              }`}
            >
              Break Mode
            </button>
          </div>

          {/* Circle Clock Progress */}
          <div className="relative w-64 h-64 flex items-center justify-center mb-8">
            {/* SVG Ring background and foreground */}
            <svg className="absolute w-full h-full transform -rotate-90">
              <circle
                cx="128"
                cy="128"
                r="110"
                className="stroke-slate-200"
                strokeWidth="10"
                fill="transparent"
              />
              <circle
                cx="128"
                cy="128"
                r="110"
                className={`transition-all duration-300 ${
                  timerMode === 'FOCUS' ? 'stroke-indigo-500' : 'stroke-emerald-500'
                }`}
                strokeWidth="10"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 110}
                strokeDashoffset={2 * Math.PI * 110 * (1 - progressPct / 100)}
                strokeLinecap="round"
              />
            </svg>
            <div className="flex flex-col items-center">
              <span className="text-5xl font-black font-outfit text-slate-850 tracking-widest leading-none">
                {formattedTime}
              </span>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider mt-2.5">
                {timerMode === 'FOCUS' ? 'Stay Focused' : 'Take a rest'}
              </span>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center space-x-6 mb-6">
            <button
              onClick={handleReset}
              className="p-3 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-850 hover:border-slate-350 transition-colors shadow-sm"
              title="Reset Timer"
            >
              <RotateCcw className="h-5 w-5" />
            </button>

            <button
              onClick={activeTimer.isRunning ? pauseTimer : handleStart}
              className={`p-5 rounded-full text-white shadow-lg transition-all ${
                activeTimer.isRunning 
                  ? 'bg-amber-600 hover:bg-amber-500' 
                  : timerMode === 'FOCUS' 
                    ? 'bg-indigo-600 hover:bg-indigo-500 shadow-sm' 
                    : 'bg-emerald-600 hover:bg-emerald-500 shadow-sm'
              }`}
            >
              {activeTimer.isRunning ? <Pause className="h-7 w-7" /> : <Play className="h-7 w-7" />}
            </button>

            <button
              onClick={incrementInterruptions}
              disabled={!activeTimer.isRunning || timerMode === 'BREAK'}
              className={`p-3 rounded-full bg-white border border-slate-200 text-pink-600 hover:text-pink-750 hover:border-pink-300 transition-colors disabled:opacity-30 disabled:pointer-events-none shadow-sm`}
              title="Flag Distraction/Interruption"
            >
              <AlertOctagon className="h-5 w-5" />
            </button>
          </div>

          {/* Distraction logs / status */}
          <div className="flex items-center space-x-2 text-sm text-slate-500">
            {timerMode === 'FOCUS' && activeTimer.startTime && (
              <>
                <div className="h-1.5 w-1.5 rounded-full bg-pink-500 animate-ping" />
                <span>Interruptions flagged: <span className="font-bold text-pink-600">{activeTimer.interruptions}</span></span>
              </>
            )}
            {saveStatus && (
              <span className="font-semibold text-emerald-600 flex items-center">
                <CheckCircle className="h-4 w-4 mr-1 animate-bounce" /> {saveStatus}
              </span>
            )}
          </div>
        </div>

        {/* Preset Settings Panel */}
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl border border-slate-200">
            <h3 className="text-base font-bold font-outfit text-slate-800 mb-4">Timer Presets</h3>
            <div className="space-y-2.5">
              <button
                onClick={() => handlePreset(25)}
                className="w-full text-left p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-500/50 hover:bg-slate-55 text-sm font-medium transition-all shadow-sm"
              >
                <div className="font-semibold text-slate-850">Classic Focus (25m)</div>
                <div className="text-xs text-slate-500 mt-0.5">25 mins focus, 5 mins break</div>
              </button>
              <button
                onClick={() => handlePreset(45)}
                className="w-full text-left p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-500/50 hover:bg-slate-55 text-sm font-medium transition-all shadow-sm"
              >
                <div className="font-semibold text-slate-850">Double Block (45m)</div>
                <div className="text-xs text-slate-500 mt-0.5">45 mins focus, 10 mins break</div>
              </button>
              <button
                onClick={() => handlePreset(60)}
                className="w-full text-left p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-500/50 hover:bg-slate-55 text-sm font-medium transition-all shadow-sm"
              >
                <div className="font-semibold text-slate-850">Deep Work (60m)</div>
                <div className="text-xs text-slate-500 mt-0.5">60 mins focus, 15 mins break</div>
              </button>
              <button
                onClick={() => handlePreset(180)}
                className="w-full text-left p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-500/50 hover:bg-slate-55 text-sm font-medium transition-all shadow-sm"
              >
                <div className="font-semibold text-slate-850">Marathon Study (3h)</div>
                <div className="text-xs text-slate-500 mt-0.5">180 mins focus, 30 mins break</div>
              </button>
            </div>
          </div>

          <div className="glass-panel p-6 rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-3">
            <h4 className="font-bold text-slate-850 text-sm flex items-center space-x-1.5">
              <HelpCircle className="h-4 w-4 text-indigo-600" />
              <span>Smart Pomodoro Logic</span>
            </h4>
            <p>Every completed Pomodoro automatically calculates a **Focus Score** based on:</p>
            <ul className="list-disc list-inside space-y-1 pl-1">
              <li>Cycle duration</li>
              <li>Flagged interruptions (-4% penalty)</li>
              <li>Auto-save completion bonuses (+25 points)</li>
            </ul>
            <p className="mt-2 text-slate-400">Leaving this tab will not stop the timer; focus runs in background state.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
