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
    <div className="fixed inset-0 bg-[#1a1410] z-50 flex items-center justify-center p-8">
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
      <div className="max-w-4xl w-full">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="text-6xl mb-4">🎯</div>
          <h1 className="text-4xl font-bold text-[#d4a574] font-mono mb-2">
            FOCUS MODE
          </h1>
          <div className="text-[#f5f0e6] font-mono">
            {persona.name} is working...
          </div>
        </div>

        {/* Task Card */}
        <div className="bg-[#2a1f1b] border-4 border-[#d4a574] rounded-lg p-8 mb-8">
          <div className="text-center mb-6">
            <div className="text-2xl font-bold text-[#f5f0e6] font-mono mb-2">
              {task.title}
            </div>
            {task.note && (
              <div className="text-[#d4a574] font-mono text-sm">
                {task.note}
              </div>
            )}
          </div>

          {/* Timer */}
          <div className="text-center">
            <div className="text-8xl font-bold text-[#d4a574] font-mono mb-4">
              {formatTime(elapsedSeconds)}
            </div>
            <div className="text-[#f5f0e6] font-mono text-sm">
              Time spent on this task
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <button
            onClick={() => setShowExitConfirm(true)}
            className="flex-1 bg-[#6b5b4f] border-3 text-[#f5f0e6] font-mono font-bold px-6 py-4 hover:bg-[#7b6b5f] transition-all uppercase text-xl"
            style={{
              borderColor: '#8b7a6d #4a3d32 #4a3d32 #8b7a6d',
            }}
          >
            ⏸️ Pause & Exit
          </button>
          <button
            onClick={onComplete}
            className="flex-1 bg-green-700 border-3 text-[#f5f0e6] font-mono font-bold px-6 py-4 hover:bg-green-600 transition-all uppercase text-xl"
            style={{
              borderColor: '#4a7c3f #6faf5f #6faf5f #4a7c3f',
            }}
          >
            ✅ Mark Complete
          </button>
        </div>

        {/* Tips */}
        <div className="mt-8 text-center text-[#d4a574] font-mono text-sm">
          💡 Tip: Focus on ONE task at a time for maximum productivity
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

