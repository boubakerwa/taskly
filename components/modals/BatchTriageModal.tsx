'use client';

import React, { useState } from 'react';
import type { Persona, Task } from '@/lib/types';

interface BatchTriageModalProps {
  tasks: Task[];
  personas: Persona[];
  onClose: () => void;
  onBatchAssign: (taskIds: string[], personaId: string) => void;
}

export default function BatchTriageModal({
  tasks,
  personas,
  onClose,
  onBatchAssign,
}: BatchTriageModalProps) {
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set());
  const [selectedPersona, setSelectedPersona] = useState<string>(personas[0]?.id || '');

  const toggleTask = (taskId: string) => {
    const newSelected = new Set(selectedTasks);
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId);
    } else {
      newSelected.add(taskId);
    }
    setSelectedTasks(newSelected);
  };

  const selectAll = () => {
    setSelectedTasks(new Set(tasks.map(t => t.id)));
  };

  const clearAll = () => {
    setSelectedTasks(new Set());
  };

  const handleAssign = () => {
    if (selectedTasks.size > 0 && selectedPersona) {
      onBatchAssign(Array.from(selectedTasks), selectedPersona);
      onClose();
    }
  };

  const handleKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'a') {
      e.preventDefault();
      selectAll();
    }
    if (e.key === 'c') {
      e.preventDefault();
      clearAll();
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAssign();
    }
    if (e.key >= '1' && e.key <= String(Math.min(personas.length, 9))) {
      const idx = parseInt(e.key) - 1;
      const p = personas[idx];
      if (p) {
        setSelectedPersona(p.id);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      tabIndex={0}
      onKeyDown={handleKey}
    >
      <div className="bg-[#2d1b0e] border-4 border-[#6b5b4f] rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto retro-shadow">
        {/* Header */}
        <div className="bg-[#4a3d32] border-b-4 border-[#6b5b4f] p-4 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#f5f0e6] font-mono">⚡ Batch Triage</h2>
            <button
              onClick={onClose}
              className="text-[#f5f0e6] hover:text-white text-3xl leading-none"
            >
              ×
            </button>
          </div>
          <div className="text-[#d4a574] text-sm mt-2">
            Quickly assign multiple tasks at once!
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {tasks.length === 0 ? (
            <div className="text-center text-[#f5f0e6] py-12">
              No tasks in inbox!
            </div>
          ) : (
            <>
              {/* Actions */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex gap-2">
                  <button onClick={selectAll} className="retro-button text-sm">
                    Select All ({tasks.length})
                  </button>
                  <button onClick={clearAll} className="retro-button text-sm">
                    Clear
                  </button>
                </div>
                <div className="text-[#d4a574] font-mono">
                  {selectedTasks.size} selected
                </div>
              </div>

              {/* Task List */}
              <div className="space-y-2 mb-6 max-h-64 overflow-y-auto">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    onClick={() => toggleTask(task.id)}
                    className={`p-3 rounded cursor-pointer transition-all ${
                      selectedTasks.has(task.id)
                        ? 'bg-[#4a3d32] border-2 border-[#d4a574]'
                        : 'bg-[#1c1512] border-2 border-[#4a3d32]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedTasks.has(task.id)}
                        onChange={() => toggleTask(task.id)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <div className="text-[#f5f0e6] font-bold">{task.title}</div>
                        {task.note && (
                          <div className="text-[#d4a574] text-sm mt-1">{task.note}</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Persona Selection */}
              <div className="mb-4">
                <label className="block text-[#d4a574] font-bold mb-2 font-mono">
                  Assign to:
                </label>
                <select
                  value={selectedPersona}
                  onChange={(e) => setSelectedPersona(e.target.value)}
                  className="w-full bg-[#4a3d32] border-2 border-[#6b5b4f] rounded px-4 py-2 text-[#f5f0e6] font-mono"
                >
                  {personas.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.icon} {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Submit */}
              <button
                onClick={handleAssign}
                disabled={selectedTasks.size === 0}
                className="retro-button w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Assign {selectedTasks.size} task{selectedTasks.size !== 1 ? 's' : ''} to{' '}
                {personas.find((p) => p.id === selectedPersona)?.icon}{' '}
                {personas.find((p) => p.id === selectedPersona)?.name}
              </button>

              <div className="text-[#6b5b4f] font-mono text-xs mt-3">
                Hotkeys: A select all, C clear, 1-4 choose persona, Enter assign.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}



