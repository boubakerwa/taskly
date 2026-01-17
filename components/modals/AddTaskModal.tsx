'use client';

import { useState } from 'react';
import type { Persona } from '@/lib/types';
import TemplatePickerModal from './TemplatePickerModal';
import type { TaskTemplate } from '@/lib/taskTemplates';

interface AddTaskModalProps {
  onClose: () => void;
  onAdd: (title: string, note?: string, priority?: 'high' | 'medium' | 'low', personaId?: string) => void;
  personas: Persona[];
  defaultPersonaId?: string;
}

export default function AddTaskModal({ onClose, onAdd, personas, defaultPersonaId }: AddTaskModalProps) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [selectedPersonaId, setSelectedPersonaId] = useState<string | null>(null);
  const [showTemplatePicker, setShowTemplatePicker] = useState(false);

  const handleSubmit = () => {
    if (title.trim()) {
      onAdd(title.trim(), note.trim() || undefined, priority, selectedPersonaId || undefined);
      onClose();
    }
  };

  const handleTemplateSelect = (template: TaskTemplate) => {
    setTitle(template.title);
    setNote(template.note || '');
    setPriority(template.priority);
    setShowTemplatePicker(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      handleSubmit();
    }
    
    // 'T' for templates
    if ((e.key === 't' || e.key === 'T') && !title && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      setShowTemplatePicker(true);
      e.preventDefault();
      return;
    }
    
    // Quick persona selection with number keys
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      const key = e.key;
      if (key >= '1' && key <= '9') {
        const index = parseInt(key) - 1;
        if (index < personas.length) {
          setSelectedPersonaId(personas[index].id);
          e.preventDefault();
        }
      } else if (key === '0' || key === 'i') {
        setSelectedPersonaId(null);
        e.preventDefault();
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div 
        className="bg-[#4a3d32] border-4 border-[#d4a574] rounded-lg p-6 max-w-2xl w-full"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyPress}
        tabIndex={-1}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#f5f0e6] font-mono uppercase tracking-wider">
            ➕ Add Task
          </h2>
          <button
            onClick={onClose}
            className="text-[#f5f0e6] hover:text-[#d4a574] text-2xl font-bold w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Form */}
        <div className="space-y-4">
          {/* Title Input with Template Button */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-[#d4a574] font-mono text-sm">
                What needs doing? *
              </label>
              <button
                type="button"
                onClick={() => setShowTemplatePicker(true)}
                className="text-[#d4a574] hover:text-[#f5f0e6] font-mono text-xs uppercase px-2 py-1 border border-[#6b5b4f] rounded hover:border-[#d4a574] transition-colors"
              >
                📋 Use Template (T)
              </button>
            </div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="e.g., Fix API bug, Review design..."
              autoFocus
              className="w-full bg-[#2b2b2b] border-2 border-[#6b5b4f] rounded px-4 py-3 text-[#f5f0e6] font-mono text-lg focus:outline-none focus:border-[#d4a574]"
            />
          </div>

          {/* Priority */}
          <div>
            <label className="block text-[#d4a574] font-mono text-sm mb-2">
              Priority
            </label>
            <div className="flex gap-2">
              {(['high', 'medium', 'low'] as const).map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`flex-1 px-4 py-2 rounded border-2 font-mono text-sm uppercase transition-all ${
                    priority === p
                      ? 'bg-[#d4a574] border-[#f5f0e6] text-[#2b2b2b]'
                      : 'bg-[#2b2b2b] border-[#6b5b4f] text-[#f5f0e6] hover:border-[#d4a574]'
                  }`}
                >
                  {p === 'high' ? '🔴' : p === 'medium' ? '🟡' : '🔵'} {p}
                </button>
              ))}
            </div>
          </div>

          {/* Assign To */}
          <div>
            <label className="block text-[#d4a574] font-mono text-sm mb-2">
              ⚡ Assign To (Optional - or add to inbox)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {/* Inbox option */}
              <button
                type="button"
                onClick={() => setSelectedPersonaId(null)}
                className={`px-3 py-3 border-2 rounded font-mono transition-all ${
                  selectedPersonaId === null
                    ? 'bg-[#d4a574] text-[#2b2b2b] border-[#d4a574] ring-2 ring-[#f5f0e6]'
                    : 'bg-[#2b2b2b] text-[#d4a574] border-[#6b5b4f] hover:border-[#d4a574]'
                }`}
              >
                <div className="text-2xl mb-1">📥</div>
                <div className="text-xs font-bold">Inbox</div>
                <div className="text-xs opacity-70">(0)</div>
              </button>

              {/* Persona options */}
              {personas.map((persona, index) => (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => setSelectedPersonaId(persona.id)}
                  className={`px-3 py-3 border-2 rounded font-mono transition-all ${
                    selectedPersonaId === persona.id
                      ? 'bg-[#d4a574] text-[#2b2b2b] border-[#d4a574] ring-2 ring-[#f5f0e6]'
                      : 'bg-[#2b2b2b] text-[#d4a574] border-[#6b5b4f] hover:border-[#d4a574]'
                  }`}
                >
                  <div className="text-2xl mb-1">{persona.icon}</div>
                  <div className="text-xs font-bold truncate">{persona.name}</div>
                  <div className="text-xs opacity-70">({index + 1})</div>
                </button>
              ))}
            </div>
            <p className="text-[#6b5b4f] text-xs font-mono mt-2">
              💡 Tip: Press 0 for Inbox, or 1-{personas.length} to quick-assign
            </p>
          </div>

          {/* Note Textarea */}
          <div>
            <label className="block text-[#d4a574] font-mono text-sm mb-2">
              Any details? (optional)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add notes, links, or context..."
              rows={3}
              className="w-full bg-[#2b2b2b] border-2 border-[#6b5b4f] rounded px-4 py-2 text-[#f5f0e6] font-mono resize-none focus:outline-none focus:border-[#d4a574]"
            />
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
            onClick={handleSubmit}
            disabled={!title.trim()}
            className={`flex-1 px-6 py-3 rounded font-bold font-mono uppercase transition-all ${
              title.trim()
                ? 'bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] hover:scale-105'
                : 'bg-[#4a3d32] text-[#6b5b4f] border-2 border-[#6b5b4f] cursor-not-allowed opacity-50'
            }`}
          >
            {selectedPersonaId ? '✨ Add & Assign' : '➕ Add to Inbox'}
          </button>
        </div>

        <div className="text-[#6b5b4f] text-xs font-mono mt-3 text-center">
          Press Ctrl+Enter to save • Press T for templates
        </div>
      </div>

      {/* Template Picker Modal */}
      {showTemplatePicker && (
        <TemplatePickerModal
          onClose={() => setShowTemplatePicker(false)}
          onSelectTemplate={handleTemplateSelect}
        />
      )}
    </div>
  );
}
