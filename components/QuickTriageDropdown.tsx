'use client';

import { useState, useRef, useEffect } from 'react';
import type { Task, Persona } from '@/lib/types';

interface QuickTriageDropdownProps {
  task: Task;
  personas: Persona[];
  existingTags: string[];
  defaultPersonaId?: string;
  onSave: (taskId: string, updates: { personaId: string; tags: string[]; dueAt?: string; pinnedToday: boolean; priority?: 'high' | 'medium' | 'low' }) => void;
  onClose: () => void;
  position?: { x: number; y: number };
}

export default function QuickTriageDropdown({
  task,
  personas,
  existingTags,
  defaultPersonaId,
  onSave,
  onClose,
  position,
}: QuickTriageDropdownProps) {
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(defaultPersonaId || personas[0]?.id || '');
  const [tags, setTags] = useState<string[]>(task.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [dueDate, setDueDate] = useState<string>(task.dueAt || '');
  const [pinnedToday, setPinnedToday] = useState(task.pinnedToday || false);
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>(task.priority || 'medium');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const tagInputRef = useRef<HTMLInputElement>(null);

  // Filter tag suggestions
  const tagSuggestions = existingTags.filter(
    tag => tag.toLowerCase().includes(tagInput.toLowerCase()) && !tags.includes(tag)
  ).slice(0, 5);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const handleAddTag = (tag: string) => {
    if (tag.trim() && !tags.includes(tag.trim())) {
      setTags([...tags, tag.trim()]);
      setTagInput('');
      setShowTagSuggestions(false);
    }
  };

  const handleTagInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      handleAddTag(tagInput);
    } else if (e.key === 'Escape') {
      setShowTagSuggestions(false);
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
        dueAt: dueDate || undefined,
        pinnedToday,
        priority,
      });
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      handleSave();
    }
  };

  return (
    <div
      ref={dropdownRef}
      className="fixed z-50 bg-[#4a3d32] border-4 border-[#6b5b4f] rounded-lg p-4 shadow-2xl min-w-[320px] max-w-md"
      style={position ? { left: `${position.x}px`, top: `${position.y}px` } : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}
      onKeyDown={handleKeyDown}
    >
      <div className="mb-3">
        <div className="text-sm text-[#d4a574] font-mono font-bold mb-1">Triage: {task.title}</div>
      </div>

      {/* Persona Selection */}
      <div className="mb-3">
        <label className="block text-xs text-[#d4a574] font-mono mb-2">Persona *</label>
        <div className="grid grid-cols-2 gap-2">
          {personas.map(persona => (
            <button
              key={persona.id}
              onClick={() => setSelectedPersonaId(persona.id)}
              className={`p-2 rounded border-2 transition-all ${
                selectedPersonaId === persona.id
                  ? 'bg-[#d4a574] border-[#f5f0e6] text-[#2b2b2b]'
                  : 'bg-[#2a1f1b] border-[#6b5b4f] text-[#f5f0e6] hover:border-[#d4a574]'
              }`}
            >
              <div className="text-lg">{persona.icon}</div>
              <div className="text-xs font-mono font-bold">{persona.name}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Priority */}
      <div className="mb-3">
        <label className="block text-xs text-[#d4a574] font-mono mb-2">Priority</label>
        <div className="flex gap-2">
          {(['high', 'medium', 'low'] as const).map(p => (
            <button
              key={p}
              onClick={() => setPriority(p)}
              className={`px-3 py-1 rounded border-2 font-mono text-xs uppercase ${
                priority === p
                  ? 'bg-[#d4a574] border-[#f5f0e6] text-[#2b2b2b]'
                  : 'bg-[#2a1f1b] border-[#6b5b4f] text-[#f5f0e6] hover:border-[#d4a574]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Tags */}
      <div className="mb-3">
        <label className="block text-xs text-[#d4a574] font-mono mb-2">Tags</label>
        <div className="relative">
          <input
            ref={tagInputRef}
            type="text"
            value={tagInput}
            onChange={(e) => {
              setTagInput(e.target.value);
              setShowTagSuggestions(e.target.value.length > 0);
            }}
            onKeyDown={handleTagInputKeyDown}
            onFocus={() => setShowTagSuggestions(tagInput.length > 0)}
            placeholder="Type tag and press Enter"
            className="w-full bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded px-2 py-1 text-[#f5f0e6] font-mono text-sm focus:outline-none focus:border-[#d4a574]"
          />
          {showTagSuggestions && tagSuggestions.length > 0 && (
            <div className="absolute z-10 mt-1 w-full bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded max-h-32 overflow-y-auto">
              {tagSuggestions.map(tag => (
                <button
                  key={tag}
                  onClick={() => handleAddTag(tag)}
                  className="w-full text-left px-2 py-1 text-[#f5f0e6] font-mono text-sm hover:bg-[#4a3d32]"
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {tags.map(tag => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 bg-[#6b5b4f] text-[#f5f0e6] px-2 py-0.5 rounded text-xs font-mono"
              >
                {tag}
                <button
                  onClick={() => handleRemoveTag(tag)}
                  className="hover:text-red-400"
                  title="Remove tag"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Due Date */}
      <div className="mb-3">
        <label className="block text-xs text-[#d4a574] font-mono mb-2">Due Date (optional)</label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="w-full bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded px-2 py-1 text-[#f5f0e6] font-mono text-sm focus:outline-none focus:border-[#d4a574]"
        />
      </div>

      {/* Pin to Today */}
      <div className="mb-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={pinnedToday}
            onChange={(e) => setPinnedToday(e.target.checked)}
            className="w-4 h-4"
          />
          <span className="text-xs text-[#f5f0e6] font-mono">Pin to Today</span>
        </label>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={onClose}
          className="flex-1 px-4 py-2 bg-transparent border-2 border-[#f5f0e6] text-[#f5f0e6] rounded font-bold font-mono text-xs uppercase hover:bg-[#f5f0e6] hover:text-[#2b2b2b] transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={!selectedPersonaId}
          className={`flex-1 px-4 py-2 rounded font-bold font-mono text-xs uppercase transition-all ${
            selectedPersonaId
              ? 'bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] hover:scale-105'
              : 'bg-[#4a3d32] text-[#6b5b4f] border-2 border-[#6b5b4f] cursor-not-allowed opacity-50'
          }`}
        >
          Save (Ctrl+Enter)
        </button>
      </div>
    </div>
  );
}

