'use client';

import { useState, useEffect } from 'react';
import type { Task, Persona } from '@/lib/types';

interface TriageModalProps {
  task: Task;
  personas: Persona[];
  existingTags: string[];
  onClose: () => void;
  onSave: (taskId: string, updates: {
    personaId: string;
    tags: string[];
    dueAt?: string;
    pinnedToday: boolean;
  }) => void;
}

export default function TriageModal({ task, personas, existingTags, onClose, onSave }: TriageModalProps) {
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(
    personas.find(p => p.isDefault)?.id || personas[0]?.id || ''
  );
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [pinnedToday, setPinnedToday] = useState(false);
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);

  const filteredSuggestions = existingTags.filter(
    tag => tag.toLowerCase().includes(tagInput.toLowerCase()) && !tags.includes(tag)
  );

  const handleAddTag = (tag: string) => {
    if (tag.trim() && !tags.includes(tag.trim())) {
      setTags([...tags, tag.trim()]);
      setTagInput('');
      setShowTagSuggestions(false);
    }
  };

  const handleTagKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      handleAddTag(tagInput);
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleSave = () => {
    if (selectedPersonaId) {
      onSave(task.id, {
        personaId: selectedPersonaId,
        tags,
        dueAt: dueAt || undefined,
        pinnedToday,
      });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div 
        className="bg-[#4a3d32] border-4 border-[#6b5b4f] rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#f5f0e6] font-mono uppercase tracking-wider">
            Triage Task
          </h2>
          <button
            onClick={onClose}
            className="text-[#f5f0e6] hover:text-[#d4a574] text-2xl font-bold w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Task Info */}
        <div className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-4 mb-6">
          <div className="text-[#f5f0e6] font-mono font-bold text-lg mb-1">
            {task.title}
          </div>
          {task.note && (
            <div className="text-[#d4a574] font-mono text-sm">
              {task.note}
            </div>
          )}
        </div>

        {/* Persona Selection */}
        <div className="mb-6">
          <label className="block text-[#d4a574] font-mono text-sm mb-3">
            Assign to Persona *
          </label>
          <div className="grid grid-cols-2 gap-3">
            {personas.map((persona) => (
              <button
                key={persona.id}
                onClick={() => setSelectedPersonaId(persona.id)}
                className={`p-4 rounded border-2 transition-all ${
                  selectedPersonaId === persona.id
                    ? 'bg-[#d4a574] border-[#f5f0e6] scale-105'
                    : 'bg-[#2a1f1b] border-[#6b5b4f] hover:border-[#d4a574]'
                }`}
              >
                <div className="text-3xl mb-1">{persona.icon}</div>
                <div className={`text-sm font-bold font-mono ${
                  selectedPersonaId === persona.id ? 'text-[#2b2b2b]' : 'text-[#f5f0e6]'
                }`}>
                  {persona.name}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Tags */}
        <div className="mb-6">
          <label className="block text-[#d4a574] font-mono text-sm mb-2">
            Tags (optional)
          </label>
          
          {/* Tag chips */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-3">
              {tags.map((tag) => (
                <div
                  key={tag}
                  className="bg-[#6b5b4f] text-[#f5f0e6] px-3 py-1 rounded font-mono text-sm flex items-center gap-2"
                >
                  {tag}
                  <button
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-[#d4a574] font-bold"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Tag input */}
          <div className="relative">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => {
                setTagInput(e.target.value);
                setShowTagSuggestions(e.target.value.length > 0);
              }}
              onKeyPress={handleTagKeyPress}
              onFocus={() => setShowTagSuggestions(tagInput.length > 0)}
              placeholder="Type tag and press Enter..."
              className="w-full bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-4 py-2 text-[#2b2b2b] font-mono focus:outline-none focus:border-[#d4a574]"
            />

            {/* Tag suggestions */}
            {showTagSuggestions && filteredSuggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-[#4a3d32] border-2 border-[#6b5b4f] rounded max-h-32 overflow-y-auto z-10 shadow-xl">
                {filteredSuggestions.map((tag) => (
                  <button
                    key={tag}
                    onClick={() => handleAddTag(tag)}
                    className="w-full text-left px-4 py-2 text-[#f5f0e6] font-mono text-sm hover:bg-[#6b5b4f] transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Due Date */}
        <div className="mb-6">
          <label className="block text-[#d4a574] font-mono text-sm mb-2">
            Due Date (optional)
          </label>
          <input
            type="date"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            className="w-full bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-4 py-2 text-[#2b2b2b] font-mono focus:outline-none focus:border-[#d4a574]"
          />
        </div>

        {/* Pin to Today */}
        <div className="mb-6">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={pinnedToday}
              onChange={(e) => setPinnedToday(e.target.checked)}
              className="w-5 h-5"
            />
            <span className="text-[#f5f0e6] font-mono">
              Pin to Today (Top 3)
            </span>
          </label>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-transparent border-2 border-[#f5f0e6] text-[#f5f0e6] rounded font-bold font-mono uppercase hover:bg-[#f5f0e6] hover:text-[#2b2b2b] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!selectedPersonaId}
            className={`flex-1 px-6 py-3 rounded font-bold font-mono uppercase transition-all ${
              selectedPersonaId
                ? 'bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] hover:scale-105'
                : 'bg-[#4a3d32] text-[#6b5b4f] border-2 border-[#6b5b4f] cursor-not-allowed opacity-50'
            }`}
          >
            Save & Triage
          </button>
        </div>
      </div>
    </div>
  );
}




