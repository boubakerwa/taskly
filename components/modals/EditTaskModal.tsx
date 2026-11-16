'use client';

import { useState } from 'react';
import type { Task, Persona } from '@/lib/types';

interface EditTaskModalProps {
  task: Task;
  personas: Persona[];
  existingTags: string[];
  onClose: () => void;
  onSave: (taskId: string, updates: {
    title: string;
    note?: string;
    tags: string[];
    dueAt?: string;
    pinnedToday: boolean;
  }) => void;
}

export default function EditTaskModal({ task, personas, existingTags, onClose, onSave }: EditTaskModalProps) {
  const [title, setTitle] = useState(task.title);
  const [note, setNote] = useState(task.note || '');
  const [tags, setTags] = useState<string[]>(task.tags);
  const [tagInput, setTagInput] = useState('');
  const [dueAt, setDueAt] = useState(task.dueAt || '');
  const [pinnedToday, setPinnedToday] = useState(task.pinnedToday);
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);

  const persona = personas.find(p => p.id === task.personaId);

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
    if (title.trim()) {
      onSave(task.id, {
        title: title.trim(),
        note: note.trim() || undefined,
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
            Edit Task
          </h2>
          <button
            onClick={onClose}
            className="text-[#f5f0e6] hover:text-[#d4a574] text-2xl font-bold w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Persona Info */}
        {persona && (
          <div className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-3 mb-6">
            <div className="flex items-center gap-3">
              <span className="text-3xl">{persona.icon}</span>
              <div>
                <div className="text-[#d4a574] font-mono text-sm">Assigned to</div>
                <div className="text-[#f5f0e6] font-mono font-bold">{persona.name}</div>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="block text-[#d4a574] font-mono text-sm mb-2">
              Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-4 py-3 text-[#2b2b2b] font-mono text-lg focus:outline-none focus:border-[#d4a574]"
            />
          </div>

          {/* Note */}
          <div>
            <label className="block text-[#d4a574] font-mono text-sm mb-2">
              Note (optional)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              className="w-full bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-4 py-3 text-[#2b2b2b] font-mono resize-none focus:outline-none focus:border-[#d4a574]"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="block text-[#d4a574] font-mono text-sm mb-2">
              Tags
            </label>
            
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
          <div>
            <label className="block text-[#d4a574] font-mono text-sm mb-2">
              Due Date
            </label>
            <input
              type="date"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              className="w-full bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-4 py-2 text-[#2b2b2b] font-mono focus:outline-none focus:border-[#d4a574]"
            />
          </div>

          {/* Pin to Today */}
          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={pinnedToday}
                onChange={(e) => setPinnedToday(e.target.checked)}
                className="w-5 h-5"
              />
              <span className="text-[#f5f0e6] font-mono">
                Pin to Today
              </span>
            </label>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-transparent border-2 border-[#f5f0e6] text-[#f5f0e6] rounded font-bold font-mono uppercase hover:bg-[#f5f0e6] hover:text-[#2b2b2b] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!title.trim()}
            className={`flex-1 px-6 py-3 rounded font-bold font-mono uppercase transition-all ${
              title.trim()
                ? 'bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] hover:scale-105'
                : 'bg-[#4a3d32] text-[#6b5b4f] border-2 border-[#6b5b4f] cursor-not-allowed opacity-50'
            }`}
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}




