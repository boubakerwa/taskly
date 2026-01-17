'use client';

import React, { useState } from 'react';
import type { Persona, Task } from '@/lib/types';
import { isTaskOverdue } from '@/lib/timeUtils';

interface DailyStandupModalProps {
  personas: Persona[];
  tasks: Task[];
  onClose: () => void;
  onStartWorking: (taskId: string) => void;
  onPin: (taskId: string) => void;
  onUnpin: (taskId: string) => void;
}

export default function DailyStandupModal({
  personas,
  tasks,
  onClose,
  onStartWorking,
  onPin,
  onUnpin,
}: DailyStandupModalProps) {
  const [currentPersonaIndex, setCurrentPersonaIndex] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const currentPersona = personas[currentPersonaIndex];
  
  // Keyboard navigation
  React.useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        nextPersona();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        prevPersona();
      }
    };
    
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [currentPersonaIndex, personas.length]);
  
  // Get tasks for current persona
  const personaTasks = tasks.filter(t => 
    t.personaId === currentPersona?.id && 
    (t.status === 'queued' || t.status === 'working')
  );
  
  const workingTask = personaTasks.find(t => t.status === 'working');
  const queuedTasks = personaTasks.filter(t => t.status === 'queued');

  // Get overdue tasks
  const overdueTasks = queuedTasks.filter(t => isTaskOverdue(t));

  // Funny status messages based on queue state
  const getStatusMessage = () => {
    if (!currentPersona) return '';
    
    if (workingTask && queuedTasks.length === 0) {
      return `"${currentPersona.icon} All good! Just working on one thing!"`;
    }
    if (workingTask && queuedTasks.length <= 2) {
      return `"${currentPersona.icon} Making progress! A few more to go..."`;
    }
    if (workingTask && queuedTasks.length > 2) {
      return `"${currentPersona.icon} I'm swamped! Help!"`;
    }
    if (!workingTask && queuedTasks.length === 0) {
      return `"${currentPersona.icon} Nothing on my plate... need coffee?"`;
    }
    if (!workingTask && queuedTasks.length > 0) {
      return `"${currentPersona.icon} Ready to start... which one first?"`;
    }
    return `"${currentPersona.icon} ..."`;
  };

  const nextPersona = () => {
    if (currentPersonaIndex < personas.length - 1) {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentPersonaIndex(prev => prev + 1);
        setIsAnimating(false);
      }, 300);
    }
  };

  const prevPersona = () => {
    if (currentPersonaIndex > 0) {
      setIsAnimating(true);
      setTimeout(() => {
        setCurrentPersonaIndex(prev => prev - 1);
        setIsAnimating(false);
      }, 300);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-[#2d1b0e] border-4 border-[#6b5b4f] rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto retro-shadow">
        {/* Header */}
        <div className="bg-[#4a3d32] border-b-4 border-[#6b5b4f] p-4 sticky top-0 z-10">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-2xl font-bold text-[#f5f0e6] font-mono">🎪 DAILY STANDUP</h2>
            <button
              onClick={onClose}
              className="text-[#f5f0e6] hover:text-white text-3xl leading-none"
            >
              ×
            </button>
          </div>
          <div className="text-[#d4a574] text-sm font-mono">
            "Let's sync up team! Who wants to go first? 🍩☕"
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {personas.length === 0 ? (
            <div className="text-center text-[#f5f0e6] py-12">
              No personas found. Create some team members first!
            </div>
          ) : (
            <>
              {/* Persona Navigation */}
              <div className="flex items-center justify-between mb-6 bg-[#1c1512] p-4 rounded border-2 border-[#4a3d32]">
                <button
                  onClick={prevPersona}
                  disabled={currentPersonaIndex === 0}
                  className="retro-button text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  ← Previous
                </button>
                
                <div className="text-center">
                  <div className={`text-6xl mb-2 transition-all ${isAnimating ? 'scale-75 opacity-0' : 'scale-100 opacity-100'}`}>
                    {currentPersona?.icon || '👤'}
                  </div>
                  <div className="text-2xl font-bold text-[#f5f0e6] font-mono">
                    {currentPersona?.name || 'Unknown'}
                  </div>
                  <div className="text-sm text-[#d4a574] mt-1">
                    {currentPersonaIndex + 1} of {personas.length}
                  </div>
                </div>
                
                <button
                  onClick={nextPersona}
                  disabled={currentPersonaIndex === personas.length - 1}
                  className="retro-button text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Next →
                </button>
              </div>

              {/* Status Message */}
              <div className="bg-[#1c1512] border-2 border-[#4a3d32] p-4 rounded mb-6 text-center">
                <div className="text-[#d4a574] text-lg font-mono italic">
                  {getStatusMessage()}
                </div>
              </div>

              {/* Overdue Alert */}
              {overdueTasks.length > 0 && (
                <div className="bg-[#8b2e2e] border-2 border-[#d43f3f] p-4 rounded mb-6 animate-pulse">
                  <div className="text-[#f5f0e6] font-bold mb-2">⚠️ OVERDUE ALERT!</div>
                  <div className="text-[#f5f0e6] text-sm">
                    {overdueTasks.length} task{overdueTasks.length !== 1 ? 's' : ''} past due date!
                  </div>
                </div>
              )}

              {/* Working On */}
              {workingTask && (
                <div className="mb-6">
                  <h3 className="text-[#d4a574] font-bold mb-3 font-mono">
                    🔧 Currently Working On:
                  </h3>
                  <div className="bg-[#1c1512] border-2 border-[#4a3d32] p-4 rounded">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="text-[#f5f0e6] font-bold mb-1">{workingTask.title}</div>
                        {workingTask.note && (
                          <div className="text-[#d4a574] text-sm mb-2">{workingTask.note}</div>
                        )}
                        {workingTask.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {workingTask.tags.map((tag) => (
                              <span key={tag} className="text-xs bg-[#4a3d32] text-[#d4a574] px-2 py-1 rounded">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="text-4xl animate-bounce">💪</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Queued Tasks */}
              {queuedTasks.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-[#d4a574] font-bold mb-3 font-mono">
                    📋 In Queue ({queuedTasks.length}):
                  </h3>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {queuedTasks.map((task) => {
                      const isOverdue = isTaskOverdue(task);
                      return (
                        <div
                          key={task.id}
                          className={`bg-[#1c1512] border-2 p-3 rounded ${
                            isOverdue ? 'border-[#d43f3f]' : 'border-[#4a3d32]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex-1">
                              <div className="text-[#f5f0e6] font-bold text-sm mb-1 flex items-center gap-2">
                                {task.title}
                                {task.pinnedToday && <span className="text-yellow-400">📌</span>}
                                {isOverdue && <span className="text-red-400 text-xs">⚠️ OVERDUE</span>}
                              </div>
                              {task.note && (
                                <div className="text-[#d4a574] text-xs mb-2">{task.note}</div>
                              )}
                              {task.dueAt && (
                                <div className={`text-xs ${isOverdue ? 'text-red-400' : 'text-[#d4a574]'}`}>
                                  Due: {new Date(task.dueAt).toLocaleDateString()}
                                </div>
                              )}
                            </div>
                            <div className="flex flex-col gap-1">
                              {!workingTask && (
                                <button
                                  onClick={() => onStartWorking(task.id)}
                                  className="retro-button text-xs whitespace-nowrap"
                                >
                                  Start 🚀
                                </button>
                              )}
                              {task.pinnedToday ? (
                                <button
                                  onClick={() => onUnpin(task.id)}
                                  className="retro-button text-xs"
                                >
                                  Unpin
                                </button>
                              ) : (
                                <button
                                  onClick={() => onPin(task.id)}
                                  className="retro-button text-xs"
                                >
                                  Pin 📌
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* No Tasks */}
              {!workingTask && queuedTasks.length === 0 && (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">☕️</div>
                  <div className="text-[#f5f0e6] font-mono">
                    {currentPersona?.name} has nothing on their plate!
                  </div>
                  <div className="text-[#d4a574] text-sm mt-2">
                    Time for a coffee break? ☕
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="bg-[#4a3d32] border-t-4 border-[#6b5b4f] p-4 sticky bottom-0">
          <div className="flex items-center justify-between mb-3">
            <button
              onClick={prevPersona}
              disabled={currentPersonaIndex === 0}
              className="retro-button disabled:opacity-30 disabled:cursor-not-allowed"
            >
              ⬅️ Prev (Arrow ←)
            </button>
            
            <div className="text-[#d4a574] text-sm font-mono text-center">
              💡 Use <kbd className="bg-[#2a1f1b] px-2 py-1 rounded">←</kbd> <kbd className="bg-[#2a1f1b] px-2 py-1 rounded">→</kbd> to navigate
            </div>
            
            <button
              onClick={nextPersona}
              disabled={currentPersonaIndex === personas.length - 1}
              className="retro-button disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Next (Arrow →) ➡️
            </button>
          </div>
          <div className="text-center">
            <button onClick={onClose} className="retro-button">
              End Meeting 👍 (Esc)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

