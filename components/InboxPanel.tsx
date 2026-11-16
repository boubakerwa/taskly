'use client';

import { useState } from 'react';
import type { Task } from '@/lib/types';
import EmptyState from './EmptyState';

interface InboxPanelProps {
  tasks: Task[];
  onTriage: (task: Task) => void;
  onAddTask?: () => void;
  onQuickAssign?: (taskId: string, personaId: string) => void;
  personas?: { id: string; name: string; icon: string }[];
  onUpdateTags?: (taskId: string, tags: string[]) => void;
}

export default function InboxPanel({ tasks, onTriage, onAddTask, onQuickAssign, personas = [], onUpdateTags }: InboxPanelProps) {
  const [tagInputs, setTagInputs] = useState<Record<string, string>>({});

  const handleTagChange = (taskId: string, value: string) => {
    setTagInputs(prev => ({ ...prev, [taskId]: value }));
  };

  const submitTags = (taskId: string) => {
    if (!onUpdateTags) return;
    const raw = tagInputs[taskId] || '';
    const tags = raw
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);
    onUpdateTags(taskId, tags);
    setTagInputs(prev => ({ ...prev, [taskId]: '' }));
  };
  if (tasks.length === 0) {
    return (
      <div className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-6">
        <div className="text-[#d4a574] font-mono font-bold text-lg mb-2">
          Inbox (0)
        </div>
        <EmptyState
          icon="🎉"
          title="All caught up!"
          description="Your inbox is empty. Add a new task to get started."
          action={onAddTask ? {
            label: "Add Task",
            onClick: onAddTask,
            shortcut: "Press A"
          } : undefined}
          variant="subtle"
        />
      </div>
    );
  }

  return (
    <div className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-6">
        <div className="text-[#d4a574] font-mono font-bold text-lg mb-4">
          Inbox ({tasks.length})
        </div>

        <div className="space-y-3 max-h-96 overflow-y-auto">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="bg-[#4a3d32] border-2 border-[#6b5b4f] rounded p-4 hover:border-[#d4a574] transition-colors"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                <div className="text-[#f5f0e6] font-mono font-bold mb-1">
                  {task.title}
                </div>
                {task.note && (
                  <div className="text-[#d4a574] font-mono text-sm truncate">
                    {task.note}
                  </div>
                )}
                {task.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {task.tags.map(tag => (
                      <span key={tag} className="text-xs bg-[#6b5b4f] text-[#f5f0e6] px-2 py-0.5 rounded font-mono">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                {onUpdateTags && (
                  <div className="mt-2">
                    <input
                      value={tagInputs[task.id] ?? ''}
                      onChange={(e) => handleTagChange(task.id, e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          submitTags(task.id);
                        }
                      }}
                      placeholder="Add tags (comma separated) then Enter"
                      className="w-full bg-[#3a2f2b] border-2 border-[#6b5b4f] rounded px-3 py-1 text-[#f5f0e6] font-mono text-xs placeholder-[#6b5b4f] focus:border-[#d4a574]"
                    />
                  </div>
                )}
                {onQuickAssign && personas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <span className="text-[#d4a574] font-mono text-xs uppercase">Send to:</span>
                    {personas.slice(0, 4).map(persona => (
                      <button
                          key={persona.id}
                          onClick={() => onQuickAssign(task.id, persona.id)}
                          className="flex items-center gap-1 px-2 py-1 bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded text-[#f5f0e6] font-mono text-xs hover:border-[#d4a574] transition-colors"
                        >
                          <span>{persona.icon}</span>
                          <span>{persona.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              <button
                onClick={() => onTriage(task)}
                className="px-4 py-2 bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] rounded font-bold font-mono text-sm uppercase hover:scale-105 transition-transform whitespace-nowrap"
              >
                Triage
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
