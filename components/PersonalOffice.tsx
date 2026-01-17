'use client';

import { useState, useEffect } from 'react';
import type { Persona, Task } from '@/lib/types';
import { isTaskOverdue } from '@/lib/timeUtils';

interface PersonalOfficeProps {
  persona: Persona;
  tasks: Task[];
  activeTimer?: { endTime: number; duration: number; notified: boolean };
  onExit: () => void;
  onStartTask: (taskId: string) => void;
  onCompleteTask: (taskId: string) => void;
  onSetTimer: (durationMinutes: number) => void;
}

export default function PersonalOffice({
  persona,
  tasks,
  activeTimer,
  onExit,
  onStartTask,
  onCompleteTask,
  onSetTimer,
}: PersonalOfficeProps) {
  const [pomodoroMinutes, setPomodoroMinutes] = useState(25);
  const [pomodoroSeconds, setPomodoroSeconds] = useState(0);
  const [pomodoroActive, setPomodoroActive] = useState(false);
  const [pomodoroMode, setPomodoroMode] = useState<'work' | 'break'>('work');

  // Pomodoro timer
  useEffect(() => {
    if (!pomodoroActive) return;

    const interval = setInterval(() => {
      if (pomodoroSeconds === 0) {
          if (pomodoroMinutes === 0) {
            // Timer done!
            setPomodoroActive(false);
            if (pomodoroMode === 'work') {
              // Show notification instead of alert
              if ('Notification' in window && Notification.permission === 'granted') {
                new Notification(`${persona.icon} Work session complete!`, {
                  body: 'Time for a break!',
                });
              }
              setPomodoroMode('break');
              setPomodoroMinutes(5);
            } else {
              // Show notification instead of alert
              if ('Notification' in window && Notification.permission === 'granted') {
                new Notification(`${persona.icon} Break over!`, {
                  body: 'Ready to work?',
                });
              }
              setPomodoroMode('work');
              setPomodoroMinutes(25);
            }
          } else {
          setPomodoroMinutes(pomodoroMinutes - 1);
          setPomodoroSeconds(59);
        }
      } else {
        setPomodoroSeconds(pomodoroSeconds - 1);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [pomodoroActive, pomodoroMinutes, pomodoroSeconds, pomodoroMode, persona.icon]);

  const queuedTasks = tasks.filter(t => t.status === 'queued');
  const workingTask = tasks.find(t => t.status === 'working');
  const overdueTasks = tasks.filter(t => isTaskOverdue(t));

  // Get persona color based on icon
  const getPersonaColor = () => {
    const colors: Record<string, string> = {
      '👨‍💻': '#3b6aa3',
      '👩‍💻': '#2d5d3a',
      '👨‍🎨': '#8b4e8c',
      '👩‍🎨': '#c95a3f',
    };
    return colors[persona.icon] || '#3b6aa3';
  };

  const bgColor = getPersonaColor();

  return (
    <div className="min-h-screen bg-[#2b2b2b] relative overflow-hidden">
      {/* Personalized background */}
      <div 
        className="absolute inset-0 opacity-10"
        style={{ background: `radial-gradient(circle at 30% 50%, ${bgColor}, transparent 70%)` }}
      />

      {/* Exit button */}
      <button
        onClick={onExit}
        className="absolute top-4 left-4 retro-button z-50"
      >
        ← Back to Office
      </button>

      {/* Main content */}
      <div className="relative z-10 p-8 pt-20">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-8xl mb-4 animate-bounce">{persona.icon}</div>
          <h1 className="text-4xl font-bold text-[#f5f0e6] font-mono mb-2">
            {persona.name}'s Office
          </h1>
          <div className="text-[#d4a574] font-mono">
            {workingTask ? '💪 Working hard!' : queuedTasks.length > 0 ? '📋 Ready to work' : '☕ Taking it easy'}
          </div>
        </div>

        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Task List */}
          <div className="lg:col-span-2 space-y-6">
            {/* Currently Working */}
            {workingTask && (
              <div className="bg-[#2d1b0e] border-4 border-[#6b5b4f] rounded-lg p-6">
                <h2 className="text-2xl font-bold text-[#f5f0e6] font-mono mb-4 flex items-center gap-2">
                  ⚡ Currently Working
                </h2>
                <div className="bg-[#4a3d32] border-2 border-[#d4a574] rounded p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="text-xl font-bold text-[#f5f0e6] mb-2">{workingTask.title}</div>
                      {workingTask.note && (
                        <div className="text-[#d4a574] mb-3">{workingTask.note}</div>
                      )}
                      {workingTask.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {workingTask.tags.map((tag) => (
                            <span key={tag} className="text-xs bg-[#2a1f1b] text-[#d4a574] px-2 py-1 rounded">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => onCompleteTask(workingTask.id)}
                      className="retro-button bg-green-700 hover:bg-green-600"
                    >
                      ✅ Done!
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Overdue Alert */}
            {overdueTasks.length > 0 && (
              <div className="bg-[#8b2e2e] border-4 border-[#d43f3f] rounded-lg p-4 animate-pulse">
                <div className="text-[#f5f0e6] font-bold">
                  ⚠️ {overdueTasks.length} OVERDUE TASK{overdueTasks.length !== 1 ? 'S' : ''}!
                </div>
              </div>
            )}

            {/* Queue */}
            <div className="bg-[#2d1b0e] border-4 border-[#6b5b4f] rounded-lg p-6">
              <h2 className="text-2xl font-bold text-[#f5f0e6] font-mono mb-4">
                📋 Queue ({queuedTasks.length})
              </h2>
              {queuedTasks.length === 0 ? (
                <div className="text-center text-[#d4a574] py-8">
                  <div className="text-6xl mb-2">☕</div>
                  <div>All caught up! Time for coffee?</div>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {queuedTasks.map((task) => {
                    const isOverdue = isTaskOverdue(task);
                    return (
                      <div
                        key={task.id}
                        className={`bg-[#1c1512] border-2 rounded p-4 ${
                          isOverdue ? 'border-[#d43f3f]' : 'border-[#4a3d32]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="font-bold text-[#f5f0e6] mb-1">{task.title}</div>
                            {task.note && (
                              <div className="text-sm text-[#d4a574] mb-2">{task.note}</div>
                            )}
                            {task.dueAt && (
                              <div className={`text-xs ${isOverdue ? 'text-red-400' : 'text-[#d4a574]'}`}>
                                {isOverdue && '⚠️ '} Due: {new Date(task.dueAt).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                          {!workingTask && (
                            <button
                              onClick={() => onStartTask(task.id)}
                              className="retro-button text-sm"
                            >
                              Start 🚀
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Timers */}
          <div className="space-y-6">
            {/* Custom Timer Display (if active) */}
            {activeTimer && (
              <div className="bg-[#c95a3f] border-4 border-[#d4a574] rounded-lg p-6 animate-pulse">
                <h2 className="text-xl font-bold text-[#f5f0e6] font-mono mb-2 text-center">
                  ⏱️ TIMER ACTIVE
                </h2>
                <div className="text-center">
                  <div className="text-5xl font-bold text-[#f5f0e6] font-mono">
                    {Math.floor((activeTimer.endTime - Date.now()) / 60000)}:{String(Math.floor(((activeTimer.endTime - Date.now()) % 60000) / 1000)).padStart(2, '0')}
                  </div>
                  <div className="text-[#f5f0e6] text-sm mt-2">
                    {activeTimer.duration} minute timer
                  </div>
                </div>
              </div>
            )}

            {/* Quick Timer Presets (if no active timer) */}
            {!activeTimer && (
              <div className="bg-[#2d1b0e] border-4 border-[#6b5b4f] rounded-lg p-6">
                <h2 className="text-xl font-bold text-[#f5f0e6] font-mono mb-4 text-center">
                  ⏱️ Quick Timer
                </h2>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <button onClick={() => onSetTimer(15)} className="retro-button text-sm">15m</button>
                  <button onClick={() => onSetTimer(30)} className="retro-button text-sm">30m</button>
                  <button onClick={() => onSetTimer(45)} className="retro-button text-sm">45m</button>
                  <button onClick={() => onSetTimer(60)} className="retro-button text-sm">1hr</button>
                </div>
                <div className="text-[#d4a574] text-xs text-center">
                  Get notified when time's up!
                </div>
              </div>
            )}

            {/* Pomodoro Timer */}
            <div className="bg-[#2d1b0e] border-4 border-[#6b5b4f] rounded-lg p-6 sticky top-4">
              <h2 className="text-xl font-bold text-[#f5f0e6] font-mono mb-4 text-center">
                🍅 Pomodoro
              </h2>
              
              <div className="text-center mb-6">
                <div className="text-[#d4a574] text-sm mb-2">
                  {pomodoroMode === 'work' ? '⚡ WORK SESSION' : '☕ BREAK TIME'}
                </div>
                <div className="text-6xl font-bold text-[#f5f0e6] font-mono">
                  {String(pomodoroMinutes).padStart(2, '0')}:{String(pomodoroSeconds).padStart(2, '0')}
                </div>
              </div>

              <div className="space-y-3">
                {!pomodoroActive ? (
                  <>
                    <button
                      onClick={() => {
                        setPomodoroActive(true);
                        if (pomodoroMode === 'work' && pomodoroMinutes === 25 && pomodoroSeconds === 0) {
                          // Starting fresh work session
                        }
                      }}
                      className="retro-button w-full text-lg"
                    >
                      ▶️ Start {pomodoroMode === 'work' ? 'Working' : 'Break'}
                    </button>
                    
                    {pomodoroMode === 'work' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setPomodoroMinutes(25); setPomodoroSeconds(0); }}
                          className="retro-button flex-1 text-sm"
                        >
                          25m
                        </button>
                        <button
                          onClick={() => { setPomodoroMinutes(50); setPomodoroSeconds(0); }}
                          className="retro-button flex-1 text-sm"
                        >
                          50m
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <button
                    onClick={() => setPomodoroActive(false)}
                    className="retro-button w-full text-lg bg-red-700 hover:bg-red-600"
                  >
                    ⏸️ Pause
                  </button>
                )}

                <button
                  onClick={() => {
                    setPomodoroActive(false);
                    setPomodoroMinutes(pomodoroMode === 'work' ? 25 : 5);
                    setPomodoroSeconds(0);
                  }}
                  className="retro-button w-full text-sm"
                >
                  🔄 Reset
                </button>
              </div>

              <div className="mt-6 p-4 bg-[#1c1512] rounded border border-[#4a3d32]">
                <div className="text-[#d4a574] text-xs font-mono">
                  💡 Work in focused 25-minute sprints. Take 5-minute breaks to stay fresh!
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

