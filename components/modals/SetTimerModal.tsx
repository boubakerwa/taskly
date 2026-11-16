'use client';

import { useState } from 'react';
import type { Persona } from '@/lib/types';

interface SetTimerModalProps {
  persona: Persona;
  onClose: () => void;
  onSetTimer: (personaId: string, durationMinutes: number) => void;
}

export default function SetTimerModal({ persona, onClose, onSetTimer }: SetTimerModalProps) {
  const [duration, setDuration] = useState(25); // Default 25 minutes (Pomodoro)
  const [customDuration, setCustomDuration] = useState('');

  const presets = [
    { label: '15 min', value: 15 },
    { label: '25 min (Pomodoro)', value: 25 },
    { label: '30 min', value: 30 },
    { label: '45 min', value: 45 },
    { label: '1 hour', value: 60 },
    { label: '90 min', value: 90 },
    { label: '2 hours', value: 120 },
  ];

  const handleSetTimer = () => {
    const finalDuration = customDuration ? parseInt(customDuration) : duration;
    if (finalDuration > 0) {
      onSetTimer(persona.id, finalDuration);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50">
      <div className="bg-[#2a1f1b] border-4 border-[#d4a574] p-8 max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="text-4xl mb-2">⏱️</div>
          <h2 className="text-2xl font-bold text-[#d4a574] font-mono mb-2">
            SET TIMER
          </h2>
          <div className="text-[#f5f0e6] font-mono text-sm">
            for {persona.name}
          </div>
        </div>

        {/* Preset Durations */}
        <div className="mb-6">
          <div className="text-[#d4a574] font-mono text-sm mb-3">Quick Select:</div>
          <div className="grid grid-cols-2 gap-2">
            {presets.map((preset) => (
              <button
                key={preset.value}
                onClick={() => {
                  setDuration(preset.value);
                  setCustomDuration('');
                }}
                className={`px-4 py-3 border-2 rounded font-mono text-sm transition-all ${
                  duration === preset.value && !customDuration
                    ? 'bg-[#d4a574] text-[#2a1f1b] border-[#d4a574]'
                    : 'bg-[#1c1512] text-[#f5f0e6] border-[#4a3d32] hover:border-[#d4a574]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Duration */}
        <div className="mb-6">
          <div className="text-[#d4a574] font-mono text-sm mb-2">Or Custom Duration:</div>
          <div className="flex gap-2">
            <input
              type="number"
              min="1"
              max="480"
              value={customDuration}
              onChange={(e) => setCustomDuration(e.target.value)}
              placeholder="e.g., 35"
              className="flex-1 bg-[#1c1512] border-2 border-[#4a3d32] rounded px-4 py-2 text-[#f5f0e6] font-mono focus:outline-none focus:border-[#d4a574]"
            />
            <div className="flex items-center text-[#f5f0e6] font-mono">minutes</div>
          </div>
        </div>

        {/* Preview */}
        <div className="bg-[#1c1512] border-2 border-[#4a3d32] rounded p-4 mb-6 text-center">
          <div className="text-[#d4a574] text-xs mb-1">Timer will run for:</div>
          <div className="text-3xl font-bold text-[#f5f0e6] font-mono">
            {customDuration || duration} min
          </div>
          <div className="text-[#d4a574] text-xs mt-1">
            You'll get a notification when time is up!
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 bg-[#6b5b4f] border-2 border-[#4a3d32] text-[#f5f0e6] font-mono font-bold px-4 py-3 hover:bg-[#7b6b5f] transition-all uppercase"
          >
            Cancel
          </button>
          <button
            onClick={handleSetTimer}
            className="flex-1 bg-green-700 border-2 border-green-800 text-[#f5f0e6] font-mono font-bold px-4 py-3 hover:bg-green-600 transition-all uppercase"
          >
            ⏱️ Start Timer
          </button>
        </div>
      </div>
    </div>
  );
}




