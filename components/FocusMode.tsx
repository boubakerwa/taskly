'use client';

import { useState, useEffect } from 'react';
import type { Task, Persona } from '@/lib/types';

interface FocusModeProps {
  task: Task;
  persona: Persona;
  onComplete: () => void;
  onStop: () => void;
}

export default function FocusMode({ task, persona, onComplete, onStop }: FocusModeProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showAlert, setShowAlert] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [glow, setGlow] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds(prev => {
        const newValue = prev + 1;
        
        // Alert every 30 minutes
        if (newValue % 1800 === 0 && newValue > 0) {
          setShowAlert(true);
          setTimeout(() => setShowAlert(false), 5000);
        }
        
        return newValue;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const glowInterval = setInterval(() => setGlow(g => !g), 1200);
    return () => clearInterval(glowInterval);
  }, []);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-[#120d0a] via-[#1c1511] to-[#0c0907] z-50 flex items-center justify-center p-4 md:p-8">
      {/* Time Alert */}
      {showAlert && (
        <div className="fixed top-8 left-1/2 transform -translate-x-1/2 bg-[#c95a3f] border-4 border-[#d4a574] px-6 py-3 rounded shadow-2xl animate-bounce z-60">
          <div className="text-[#f5f0e6] font-mono font-bold text-lg">
            ⏰ You've been working for {Math.floor(elapsedSeconds / 60)} minutes!
          </div>
          <div className="text-[#f5f0e6] font-mono text-sm text-center">
            Consider taking a break soon ☕
          </div>
        </div>
      )}

      {/* Main Focus UI */}
      <div className="max-w-5xl w-full">
        <div className="text-center mb-6">
          <div className="text-6xl mb-2">🎯</div>
          <div className="text-[#f5f0e6] font-mono text-sm uppercase tracking-widest">Agent Office · Laptop Mode</div>
        </div>

        {/* Retro laptop frame */}
        <div className="bg-[#241b16] border-4 border-[#d4a574] rounded-lg shadow-2xl p-4 md:p-8 relative overflow-hidden">
          <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: glow ? '0 0 18px rgba(212,165,116,0.35)' : '0 0 8px rgba(0,0,0,0.4)' }} />
          
          {/* Screen */}
          <div className="bg-gradient-to-br from-[#0f0c0a] via-[#16100d] to-[#0a0806] border-4 border-[#6b5b4f] rounded-lg p-6 md:p-10 mb-6 relative">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.04),transparent_25%),radial-gradient(circle_at_80%_30%,rgba(255,255,255,0.03),transparent_30%)] pointer-events-none" />
            <div className="text-center relative">
              <div className="text-sm text-[#d4a574] font-mono mb-2 flex items-center justify-center gap-2">
                <span className="text-lg">{persona.icon}</span>
                <span>{persona.name} — Working</span>
              </div>
              <div className="text-2xl md:text-3xl font-bold text-[#f5f0e6] font-mono mb-2">
                {task.title}
              </div>
              {task.note && (
                <div className="text-[#d4a574] font-mono text-sm mb-4">
                  {task.note}
                </div>
              )}
              <div className="text-6xl md:text-7xl font-bold text-[#d4a574] font-mono mb-2">
                {formatTime(elapsedSeconds)}
              </div>
              <div className="text-[#f5f0e6] font-mono text-xs uppercase tracking-wide">
                Retro Laptop Clock
              </div>
            </div>
          </div>

          {/* Keyboard */}
          <div className="bg-[#2a1f1b] border-4 border-[#6b5b4f] rounded-lg p-3 md:p-4">
            <div className="grid grid-cols-8 gap-2 text-[#f5f0e6] font-mono text-xs">
              {Array.from({ length: 32 }).map((_, idx) => (
                <span
                  key={idx}
                  className="h-6 bg-[#3a2f2b] border-2 border-[#6b5b4f] rounded-sm flex items-center justify-center"
                >
                  {idx === 3 ? 'ESC' : idx === 8 ? 'TAB' : idx === 15 ? 'ENTER' : ''}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col md:flex-row gap-3 mt-6">
          <button
            onClick={() => setShowExitConfirm(true)}
            className="flex-1 bg-[#6b5b4f] border-3 text-[#f5f0e6] font-mono font-bold px-6 py-4 hover:bg-[#7b6b5f] transition-all uppercase text-lg"
            style={{
              borderColor: '#8b7a6d #4a3d32 #4a3d32 #8b7a6d',
            }}
          >
            ⏸️ Pause & Exit
          </button>
          <button
            onClick={onComplete}
            className="flex-1 bg-green-700 border-3 text-[#f5f0e6] font-mono font-bold px-6 py-4 hover:bg-green-600 transition-all uppercase text-lg"
            style={{
              borderColor: '#4a7c3f #6faf5f #6faf5f #4a7c3f',
            }}
          >
            ✅ Mark Complete
          </button>
        </div>

        {/* Tips */}
        <div className="mt-6 text-center text-[#d4a574] font-mono text-sm">
          💡 Tip: Laptop lid down = distraction off. Keep typing!
        </div>
      </div>

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-60">
          <div className="bg-[#2a1f1b] border-4 border-[#d4a574] p-8 max-w-md">
            <h2 className="text-2xl font-bold text-[#d4a574] font-mono mb-4 text-center">
              ⚠️ Exit Focus Mode?
            </h2>
            <p className="text-[#f5f0e6] font-mono mb-6 text-center">
              You're making progress! Are you sure you want to stop working on this task?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 retro-button"
              >
                Keep Working
              </button>
              <button
                onClick={() => {
                  setShowExitConfirm(false);
                  onStop();
                }}
                className="flex-1 bg-[#c95a3f] border-3 text-[#f5f0e6] font-mono font-bold px-4 py-2 hover:bg-[#d96a4f] transition-all uppercase"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
