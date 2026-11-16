'use client';

import { useState } from 'react';
import type { PersonaInput } from '@/lib/types';

interface SetupProps {
  onComplete: (personas: PersonaInput[], defaultIndex: number) => void;
}

const DEFAULT_PERSONAS: PersonaInput[] = [
  { name: 'PM', icon: '🏢', wipLimit: 1, isDefault: false },
  { name: 'Professional', icon: '💼', wipLimit: 1, isDefault: false },
  { name: 'Personal', icon: '🏠', wipLimit: 1, isDefault: false },
  { name: 'Learner', icon: '📚', wipLimit: 1, isDefault: false },
];

const ICON_OPTIONS = ['🏢', '💼', '🏠', '📚', '⚡', '🎯', '🚀', '💡', '🎨', '🔧', '📝', '🎮'];

export default function Setup({ onComplete }: SetupProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [personas, setPersonas] = useState<PersonaInput[]>(DEFAULT_PERSONAS);
  const [defaultIndex, setDefaultIndex] = useState(0);
  const [showIconPicker, setShowIconPicker] = useState<number | null>(null);

  const handleNameChange = (index: number, name: string) => {
    const updated = [...personas];
    updated[index] = { ...updated[index], name };
    setPersonas(updated);
  };

  const handleIconSelect = (index: number, icon: string) => {
    const updated = [...personas];
    updated[index] = { ...updated[index], icon };
    setPersonas(updated);
    setShowIconPicker(null);
  };

  const handleNext = () => {
    if (step === 1) {
      setStep(2);
    } else {
      onComplete(personas, defaultIndex);
    }
  };

  const canProceed = step === 1 
    ? personas.every(p => p.name.trim().length > 0)
    : true;

  return (
    <div className="fixed inset-0 bg-[#2b2b2b] flex items-center justify-center p-4 z-50">
      <div className="bg-[#4a3d32] border-4 border-[#6b5b4f] rounded-lg p-8 max-w-2xl w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-[#f5f0e6] mb-2 font-mono tracking-wider uppercase">
            Welcome to Agent Office
          </h1>
          <p className="text-[#d4a574] font-mono">
            {step === 1 ? 'Step 1: Create Your Team' : 'Step 2: Pick Your Default Persona'}
          </p>
        </div>

        {/* Step 1: Create Personas */}
        {step === 1 && (
          <div className="space-y-4 mb-8">
            {personas.map((persona, index) => (
              <div
                key={index}
                className="bg-[#2b2b2b] border-2 border-[#6b5b4f] rounded p-4 flex items-center gap-4"
              >
                {/* Icon Picker */}
                <div className="relative">
                  <button
                    onClick={() => setShowIconPicker(showIconPicker === index ? null : index)}
                    className="w-16 h-16 text-4xl bg-[#4a3d32] border-2 border-[#6b5b4f] rounded hover:border-[#d4a574] transition-colors flex items-center justify-center"
                  >
                    {persona.icon}
                  </button>
                  
                  {/* Icon picker dropdown */}
                  {showIconPicker === index && (
                    <div className="absolute top-full left-0 mt-2 bg-[#4a3d32] border-2 border-[#6b5b4f] rounded p-2 grid grid-cols-4 gap-2 z-10 shadow-xl">
                      {ICON_OPTIONS.map((icon) => (
                        <button
                          key={icon}
                          onClick={() => handleIconSelect(index, icon)}
                          className="w-10 h-10 text-2xl hover:bg-[#6b5b4f] rounded transition-colors"
                        >
                          {icon}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Name Input */}
                <input
                  type="text"
                  value={persona.name}
                  onChange={(e) => handleNameChange(index, e.target.value)}
                  placeholder="Persona name..."
                  className="flex-1 bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-4 py-3 text-[#2b2b2b] font-mono text-lg focus:outline-none focus:border-[#d4a574]"
                />
              </div>
            ))}
          </div>
        )}

        {/* Step 2: Select Default */}
        {step === 2 && (
          <div className="grid grid-cols-2 gap-4 mb-8">
            {personas.map((persona, index) => (
              <button
                key={index}
                onClick={() => setDefaultIndex(index)}
                className={`p-6 rounded border-4 transition-all ${
                  defaultIndex === index
                    ? 'bg-[#d4a574] border-[#f5f0e6] scale-105'
                    : 'bg-[#2b2b2b] border-[#6b5b4f] hover:border-[#d4a574]'
                }`}
              >
                <div className="text-5xl mb-2">{persona.icon}</div>
                <div className={`text-xl font-bold font-mono ${
                  defaultIndex === index ? 'text-[#2b2b2b]' : 'text-[#f5f0e6]'
                }`}>
                  {persona.name}
                </div>
                {defaultIndex === index && (
                  <div className="text-sm font-mono text-[#2b2b2b] mt-2">✓ DEFAULT</div>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between">
          {step === 2 && (
            <button
              onClick={() => setStep(1)}
              className="px-6 py-3 bg-transparent border-2 border-[#f5f0e6] text-[#f5f0e6] rounded font-bold font-mono uppercase hover:bg-[#f5f0e6] hover:text-[#2b2b2b] transition-colors"
            >
              ← Back
            </button>
          )}
          
          <button
            onClick={handleNext}
            disabled={!canProceed}
            className={`px-8 py-3 rounded font-bold font-mono uppercase transition-all ml-auto ${
              canProceed
                ? 'bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] hover:scale-105 hover:shadow-lg'
                : 'bg-[#4a3d32] text-[#6b5b4f] border-2 border-[#6b5b4f] cursor-not-allowed opacity-50'
            }`}
          >
            {step === 1 ? 'Next →' : 'Start!'}
          </button>
        </div>
      </div>
    </div>
  );
}




