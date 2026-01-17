'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Task, Persona, TaskStatus } from '@/lib/types';
import { formatDuration, getTotalTimeSpent, isTaskOverdue } from '@/lib/timeUtils';
import EmptyState from '../EmptyState';

interface AllTasksModalProps {
  personas: Persona[];
  tasks: Task[];
  onClose: () => void;
  onTriage: (task: Task) => void;
  onStartWorking: (taskId: string) => void;
  onStop: (taskId: string) => void;
  onMarkDone: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onPin: (taskId: string) => void;
  onUnpin: (taskId: string) => void;
}

export default function AllTasksModal({
  personas,
  tasks,
  onClose,
  onTriage,
  onStartWorking,
  onStop,
  onMarkDone,
  onEdit,
  onDelete,
  onPin,
  onUnpin,
}: AllTasksModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPersona, setFilterPersona] = useState<string>('all');
  const [filterTag, setFilterTag] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'all'>('all');

  // Extract all unique tags
  const allTags = useMemo(() => {
    const tagsSet = new Set<string>();
    tasks.forEach(task => task.tags.forEach(tag => tagsSet.add(tag)));
    return Array.from(tagsSet).sort();
  }, [tasks]);

  // Filter tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      // Search filter
      if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      // Persona filter
      if (filterPersona !== 'all' && task.personaId !== filterPersona) {
        return false;
      }
      // Tag filter
      if (filterTag !== 'all' && !task.tags.includes(filterTag)) {
        return false;
      }
      // Status filter
      if (filterStatus !== 'all' && task.status !== filterStatus) {
        return false;
      }
      return true;
    });
  }, [tasks, searchQuery, filterPersona, filterTag, filterStatus]);

  // Group by status
  const groupedTasks = useMemo(() => {
    const groups: Record<TaskStatus, Task[]> = {
      inbox: [],
      queued: [],
      working: [],
      done: [],
    };
    filteredTasks.forEach(task => {
      groups[task.status].push(task);
    });
    return groups;
  }, [filteredTasks]);

  const TaskItem = ({ task }: { task: Task }) => {
    const persona = personas.find(p => p.id === task.personaId);
    const isOverdue = isTaskOverdue(task);
    const isWorking = task.status === 'working';
    const [elapsedTime, setElapsedTime] = useState(getTotalTimeSpent(task));

    // Update elapsed time every second for working tasks
    useEffect(() => {
      if (!isWorking) return;
      
      const interval = setInterval(() => {
        setElapsedTime(getTotalTimeSpent(task));
      }, 1000);
      
      return () => clearInterval(interval);
    }, [isWorking, task]);

    return (
      <div className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-3 hover:border-[#d4a574] transition-colors">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {persona && <span className="text-lg">{persona.icon}</span>}
              <span className="font-mono font-bold text-[#f5f0e6]">{task.title}</span>
              {task.pinnedToday && (
                <span className="text-xs bg-[#d4a574] text-[#2b2b2b] px-2 py-0.5 rounded font-mono font-bold">
                  📌 PINNED
                </span>
              )}
              {isWorking && (
                <span className="text-xs bg-[#d4a574] text-[#2b2b2b] px-2 py-0.5 rounded font-mono font-bold">
                  WORKING · {formatDuration(elapsedTime)}
                </span>
              )}
              {!isWorking && elapsedTime > 0 && (
                <span className="text-xs text-[#d4a574] font-mono">
                  ⏱️ {formatDuration(elapsedTime)}
                </span>
              )}
              {isOverdue && task.status !== 'done' && (
                <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded font-mono font-bold">
                  OVERDUE
                </span>
              )}
            </div>

            {task.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-1">
                {task.tags.map(tag => (
                  <span key={tag} className="text-xs bg-[#6b5b4f] text-[#f5f0e6] px-2 py-0.5 rounded font-mono">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {task.dueAt && (
              <div className="text-xs text-[#d4a574] font-mono">
                Due: {new Date(task.dueAt).toLocaleDateString()}
              </div>
            )}
          </div>

          <div className="flex gap-2 flex-wrap">
            {task.status === 'inbox' && (
              <button
                onClick={() => onTriage(task)}
                className="px-3 py-1 bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
              >
                Triage
              </button>
            )}

            {task.status === 'queued' && (
              <>
                <button
                  onClick={() => onStartWorking(task.id)}
                  className="px-3 py-1 bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                >
                  Start
                </button>
                <button
                  onClick={() => onEdit(task)}
                  className="px-3 py-1 bg-[#6b5b4f] text-[#f5f0e6] border-2 border-[#4a3d32] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                >
                  Edit
                </button>
                <button
                  onClick={() => onDelete(task.id)}
                  className="px-3 py-1 bg-red-800 text-white border-2 border-red-900 rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                >
                  Delete
                </button>
              </>
            )}

            {task.status === 'working' && (
              <>
                <button
                  onClick={() => onMarkDone(task.id)}
                  className="px-3 py-1 bg-green-600 text-white border-2 border-green-700 rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                >
                  Done
                </button>
                <button
                  onClick={() => onStop(task.id)}
                  className="px-3 py-1 bg-[#6b5b4f] text-[#f5f0e6] border-2 border-[#4a3d32] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                >
                  Stop
                </button>
              </>
            )}

            {task.status === 'done' && (
              <button
                onClick={() => {
                  if (window.confirm(`Delete "${task.title}"?`)) {
                    onDelete(task.id);
                  }
                }}
                className="px-3 py-1 bg-red-800 text-white border-2 border-red-900 rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
              >
                Delete
              </button>
            )}

            {/* Pin/Unpin */}
            {task.status !== 'inbox' && task.status !== 'done' && (
              <button
                onClick={() => task.pinnedToday ? onUnpin(task.id) : onPin(task.id)}
                className="px-2 py-1 text-[#d4a574] hover:text-[#f5f0e6] font-mono text-sm"
                title={task.pinnedToday ? 'Unpin' : 'Pin to Today'}
              >
                {task.pinnedToday ? '📌' : '📍'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div 
        className="bg-[#4a3d32] border-4 border-[#6b5b4f] rounded-lg p-6 max-w-6xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#f5f0e6] font-mono uppercase tracking-wider">
            All Tasks
          </h2>
          <button
            onClick={onClose}
            className="text-[#f5f0e6] hover:text-[#d4a574] text-2xl font-bold w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Filters */}
        <div className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Search */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by title..."
              className="w-full bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-3 py-2 text-[#2b2b2b] font-mono text-sm focus:outline-none focus:border-[#d4a574]"
            />

            {/* Persona Filter */}
            <select
              value={filterPersona}
              onChange={(e) => setFilterPersona(e.target.value)}
              className="w-full bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-3 py-2 text-[#2b2b2b] font-mono text-sm focus:outline-none focus:border-[#d4a574]"
            >
              <option value="all">All Personas</option>
              {personas.map(persona => (
                <option key={persona.id} value={persona.id}>
                  {persona.icon} {persona.name}
                </option>
              ))}
            </select>

            {/* Tag Filter */}
            <select
              value={filterTag}
              onChange={(e) => setFilterTag(e.target.value)}
              className="w-full bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-3 py-2 text-[#2b2b2b] font-mono text-sm focus:outline-none focus:border-[#d4a574]"
            >
              <option value="all">All Tags</option>
              {allTags.map(tag => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as TaskStatus | 'all')}
              className="w-full bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-3 py-2 text-[#2b2b2b] font-mono text-sm focus:outline-none focus:border-[#d4a574]"
            >
              <option value="all">All Status</option>
              <option value="inbox">Inbox</option>
              <option value="queued">Queued</option>
              <option value="working">Working</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div className="mt-2 text-[#d4a574] font-mono text-sm">
            Showing {filteredTasks.length} of {tasks.length} tasks
          </div>
        </div>

        {/* Grouped Tasks */}
        <div className="space-y-6">
          {(['inbox', 'queued', 'working', 'done'] as TaskStatus[]).map(status => {
            const statusTasks = groupedTasks[status];
            if (statusTasks.length === 0) return null;

            return (
              <details key={status} open={status !== 'done'}>
                <summary className="cursor-pointer bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-3 hover:border-[#d4a574] transition-colors list-none mb-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[#f5f0e6] font-mono font-bold uppercase">
                      {status} ({statusTasks.length})
                    </span>
                    <span className="text-[#6b5b4f] font-mono text-sm">▼</span>
                  </div>
                </summary>
                
                <div className="space-y-2">
                  {statusTasks.map(task => (
                    <TaskItem key={task.id} task={task} />
                  ))}
                </div>
              </details>
            );
          })}
        </div>

        {filteredTasks.length === 0 && tasks.length === 0 && (
          <EmptyState
            icon="📋"
            title="No Tasks Yet"
            description="You haven't created any tasks yet. Press 'A' or click the + button to add your first task!"
            variant="default"
          />
        )}

        {filteredTasks.length === 0 && tasks.length > 0 && (
          <EmptyState
            icon="🔍"
            title="No Matches Found"
            description="Try adjusting your search or filters to find what you're looking for."
            variant="subtle"
          />
        )}
      </div>
    </div>
  );
}

