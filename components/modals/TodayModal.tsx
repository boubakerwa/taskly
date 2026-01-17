'use client';

import type { Task, Persona } from '@/lib/types';
import { formatDuration, getTotalTimeSpent, isTaskOverdue } from '@/lib/timeUtils';
import { useState, useEffect } from 'react';

interface TodayModalProps {
  personas: Persona[];
  tasks: Task[];
  onClose: () => void;
  onStartWorking: (taskId: string) => void;
  onStop: (taskId: string) => void;
  onMarkDone: (taskId: string) => void;
  onUnpin: (taskId: string) => void;
}

export default function TodayModal({
  personas,
  tasks,
  onClose,
  onStartWorking,
  onStop,
  onMarkDone,
  onUnpin,
}: TodayModalProps) {
  const pinnedTasks = tasks.filter(t => t.pinnedToday && t.status !== 'done').slice(0, 3);
  const queuedByPersona = personas.map(persona => ({
    persona,
    tasks: tasks.filter(t => t.personaId === persona.id && (t.status === 'queued' || t.status === 'working')),
    workingTask: tasks.find(t => t.personaId === persona.id && t.status === 'working'),
  }));

  const TaskItem = ({ task, showPersona = false }: { task: Task; showPersona?: boolean }) => {
    const persona = personas.find(p => p.id === task.personaId);
    const isWorking = task.status === 'working';
    const isOverdue = isTaskOverdue(task);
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
            <div className="flex items-center gap-2 mb-1">
              {showPersona && persona && (
                <span className="text-lg">{persona.icon}</span>
              )}
              <span className={`font-mono font-bold ${isWorking ? 'text-[#d4a574]' : 'text-[#f5f0e6]'}`}>
                {task.title}
              </span>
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
          </div>

          <div className="flex gap-2">
            {isWorking ? (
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
            ) : (
              <button
                onClick={() => onStartWorking(task.id)}
                className="px-3 py-1 bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
              >
                Start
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
        className="bg-[#4a3d32] border-4 border-[#6b5b4f] rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#f5f0e6] font-mono uppercase tracking-wider">
            Today
          </h2>
          <button
            onClick={onClose}
            className="text-[#f5f0e6] hover:text-[#d4a574] text-2xl font-bold w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Top 3 Pinned Tasks */}
        <div className="mb-8">
          <h3 className="text-[#d4a574] font-mono font-bold text-lg mb-3 flex items-center gap-2">
            📌 Top 3
          </h3>
          {pinnedTasks.length === 0 ? (
            <div className="text-[#6b5b4f] font-mono text-sm italic">
              No pinned tasks. Pin tasks from All Tasks view to focus on them.
            </div>
          ) : (
            <div className="space-y-2">
              {pinnedTasks.map(task => (
                <div key={task.id} className="flex items-center gap-2">
                  <TaskItem task={task} showPersona />
                  <button
                    onClick={() => onUnpin(task.id)}
                    className="px-2 py-1 text-[#6b5b4f] hover:text-[#d4a574] font-mono text-xs"
                    title="Unpin"
                  >
                    📌
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* By Persona */}
        <div>
          <h3 className="text-[#d4a574] font-mono font-bold text-lg mb-3">
            By Persona
          </h3>
          <div className="space-y-4">
            {queuedByPersona.map(({ persona, tasks: personaTasks, workingTask }) => {
              const queuedCount = personaTasks.filter(t => t.status === 'queued').length;
              
              return (
                <details key={persona.id} open={workingTask !== undefined || queuedCount > 0}>
                  <summary className="cursor-pointer bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-3 hover:border-[#d4a574] transition-colors list-none">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{persona.icon}</span>
                        <span className="text-[#f5f0e6] font-mono font-bold">{persona.name}</span>
                        <span className="text-[#d4a574] font-mono text-sm">
                          ({personaTasks.length} task{personaTasks.length !== 1 ? 's' : ''})
                        </span>
                      </div>
                      <span className="text-[#6b5b4f] font-mono text-sm">▼</span>
                    </div>
                  </summary>
                  
                  <div className="mt-2 ml-8 space-y-2">
                    {personaTasks.length === 0 ? (
                      <div className="text-[#6b5b4f] font-mono text-sm italic p-2">
                        No tasks queued
                      </div>
                    ) : (
                      personaTasks.map(task => (
                        <TaskItem key={task.id} task={task} />
                      ))
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

