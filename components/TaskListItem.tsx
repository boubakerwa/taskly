'use client';

import { useState, useEffect } from 'react';
import type { Task, Persona } from '@/lib/types';
import { formatDuration, getTotalTimeSpent, isTaskOverdue } from '@/lib/timeUtils';

interface TaskListItemProps {
  task: Task;
  personas: Persona[];
  showPersona?: boolean;
  onStartWorking?: (taskId: string) => void;
  onStop?: (taskId: string) => void;
  onMarkDone?: (taskId: string) => void;
  onEdit?: (task: Task) => void;
  onDelete?: (taskId: string) => void;
  onTriage?: (task: Task) => void;
  onPin?: (taskId: string) => void;
  onUnpin?: (taskId: string) => void;
  showCheckbox?: boolean;
  compact?: boolean;
  isSelected?: boolean;
  onSelect?: (taskId: string) => void;
  draggable?: boolean;
  onDragStart?: (taskId: string) => void;
  onDragEnd?: () => void;
}

export default function TaskListItem({
  task,
  personas,
  showPersona = false,
  onStartWorking,
  onStop,
  onMarkDone,
  onEdit,
  onDelete,
  onTriage,
  onPin,
  onUnpin,
  showCheckbox = false,
  compact = false,
  isSelected = false,
  onSelect,
  draggable = false,
  onDragStart,
  onDragEnd,
}: TaskListItemProps) {
  const persona = personas.find(p => p.id === task.personaId);
  const isWorking = task.status === 'working';
  const isOverdue = isTaskOverdue(task);
  const [elapsedTime, setElapsedTime] = useState(getTotalTimeSpent(task));
  const [showActions, setShowActions] = useState(false);

  // Update elapsed time every second for working tasks
  useEffect(() => {
    if (!isWorking) return;
    
    const interval = setInterval(() => {
      setElapsedTime(getTotalTimeSpent(task));
    }, 1000);
    
    return () => clearInterval(interval);
  }, [isWorking, task]);

  const priorityColors = {
    high: 'bg-red-600',
    medium: 'bg-yellow-600',
    low: 'bg-blue-600',
  };

  const priorityLabels = {
    high: 'HIGH',
    medium: 'MED',
    low: 'LOW',
  };

  return (
    <div 
      draggable={draggable}
      onDragStart={(e) => {
        if (draggable && onDragStart) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', task.id);
          onDragStart(task.id);
        }
      }}
      onDragEnd={() => {
        if (draggable && onDragEnd) {
          onDragEnd();
        }
      }}
      className={`bg-[#2a1f1b] border-2 rounded p-3 hover:border-[#d4a574] transition-colors relative ${
        draggable ? 'cursor-move' : 'cursor-pointer'
      } ${
        isSelected 
          ? 'border-[#d4a574] ring-2 ring-[#d4a574] bg-[#3a2f2b]' 
          : isWorking 
          ? 'ring-2 ring-[#d4a574] border-[#6b5b4f]' 
          : 'border-[#6b5b4f]'
      }`}
      onClick={() => onSelect?.(task.id)}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2 flex-1 min-w-0">
          {/* Checkbox for quick done */}
          {showCheckbox && task.status !== 'done' && (
            <input
              type="checkbox"
              checked={false}
              onChange={() => {
                if (task.status === 'working' && onMarkDone) {
                  onMarkDone(task.id);
                } else if (task.status === 'queued' && onStartWorking) {
                  onStartWorking(task.id);
                }
              }}
              className="mt-1 w-4 h-4 cursor-pointer"
              title={task.status === 'working' ? 'Mark done' : 'Start working'}
            />
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              {showPersona && persona && (
                <span className="text-lg flex-shrink-0">{persona.icon}</span>
              )}
              <span className={`font-mono font-bold flex-shrink-0 ${
                isWorking ? 'text-[#d4a574]' : 'text-[#f5f0e6]'
              }`}>
                {task.title}
              </span>
              
              {/* Priority badge */}
              {task.priority && task.priority !== 'medium' && (
                <span className={`text-xs ${priorityColors[task.priority]} text-white px-1.5 py-0.5 rounded font-mono font-bold text-xs`}>
                  {priorityLabels[task.priority]}
                </span>
              )}

              {isWorking && (
                <span className="text-xs bg-[#d4a574] text-[#2b2b2b] px-2 py-0.5 rounded font-mono font-bold flex-shrink-0">
                  WORKING · {formatDuration(elapsedTime)}
                </span>
              )}
              {!isWorking && elapsedTime > 0 && (
                <span className="text-xs text-[#d4a574] font-mono flex-shrink-0">
                  ⏱️ {formatDuration(elapsedTime)}
                </span>
              )}
              {isOverdue && task.status !== 'done' && (
                <span className="text-xs bg-red-600 text-white px-2 py-0.5 rounded font-mono font-bold flex-shrink-0">
                  OVERDUE
                </span>
              )}
            </div>

            {!compact && (
              <>
                {task.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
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
              </>
            )}
          </div>
        </div>

        {/* Action buttons - show on hover or always for working tasks */}
        <div className={`flex gap-2 flex-shrink-0 ${showActions || isWorking ? 'opacity-100' : 'opacity-0'} transition-opacity`}>
          {task.status === 'inbox' && onTriage && (
            <button
              onClick={() => onTriage(task)}
              className="px-3 py-1 bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
              title="Triage"
            >
              Triage
            </button>
          )}

          {isWorking && (
            <>
              {onMarkDone && (
                <button
                  onClick={() => onMarkDone(task.id)}
                  className="px-3 py-1 bg-green-600 text-white border-2 border-green-700 rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                  title="Mark done (D)"
                >
                  Done
                </button>
              )}
              {onStop && (
                <button
                  onClick={() => onStop(task.id)}
                  className="px-3 py-1 bg-[#6b5b4f] text-[#f5f0e6] border-2 border-[#4a3d32] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                  title="Stop"
                >
                  Stop
                </button>
              )}
            </>
          )}

          {task.status === 'queued' && (
            <>
              {onStartWorking && (
                <button
                  onClick={() => onStartWorking(task.id)}
                  className="px-3 py-1 bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                  title="Start working"
                >
                  Start
                </button>
              )}
              {onEdit && (
                <button
                  onClick={() => onEdit(task)}
                  className="px-2 py-1 bg-[#6b5b4f] text-[#f5f0e6] border-2 border-[#4a3d32] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                  title="Edit (E)"
                >
                  Edit
                </button>
              )}
            </>
          )}

          {task.pinnedToday && onUnpin && (
            <button
              onClick={() => onUnpin(task.id)}
              className="px-2 py-1 text-[#d4a574] hover:bg-[#4a3d32] rounded font-mono text-xs"
              title="Unpin"
            >
              📌
            </button>
          )}

          {!task.pinnedToday && onPin && task.status !== 'done' && (
            <button
              onClick={() => onPin(task.id)}
              className="px-2 py-1 text-[#6b5b4f] hover:text-[#d4a574] rounded font-mono text-xs"
              title="Pin to today"
            >
              📌
            </button>
          )}

          {onDelete && task.status !== 'working' && (
            <button
              onClick={() => onDelete(task.id)}
              className="px-2 py-1 bg-red-800 text-white border-2 border-red-900 rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
              title="Delete"
            >
              ×
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

