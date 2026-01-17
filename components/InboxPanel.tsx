'use client';

import type { Task } from '@/lib/types';
import EmptyState from './EmptyState';

interface InboxPanelProps {
  tasks: Task[];
  onTriage: (task: Task) => void;
  onAddTask?: () => void;
}

export default function InboxPanel({ tasks, onTriage, onAddTask }: InboxPanelProps) {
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

