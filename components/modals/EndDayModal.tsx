'use client';

import type { DayStats } from '@/lib/types';

interface EndDayModalProps {
  stats: DayStats;
  onClose: () => void;
  onConfirmEndDay: () => void;
}

export default function EndDayModal({ stats, onClose, onConfirmEndDay }: EndDayModalProps) {
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m ${secs}s`;
  };

  const formatPercentage = (value: number, total: number) => {
    if (total === 0) return '0%';
    return `${Math.round((value / total) * 100)}%`;
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50">
      <div className="bg-[#2a1f1b] border-4 border-[#d4a574] p-8 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-[#d4a574] font-mono tracking-wider mb-2">
            📊 END OF DAY REPORT
          </h2>
          <div className="text-[#f5f0e6] font-mono text-sm">
            Total Time: {formatTime(stats.totalTime)}
          </div>
        </div>

        {/* Persona Stats */}
        <div className="space-y-6">
          {stats.personaStats.map((persona) => (
            <div 
              key={persona.personaId}
              className="bg-[#1c1512] border-2 border-[#4a3d32] rounded p-6"
            >
              {/* Persona Header */}
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-[#f5f0e6] font-mono">
                  {persona.personaName}
                </h3>
                <div className="text-[#d4a574] font-mono text-sm">
                  {persona.tasksCompleted} task{persona.tasksCompleted !== 1 ? 's' : ''} completed ✅
                </div>
              </div>

              {/* Time Breakdown */}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="bg-[#2d1b0e] border border-[#4a3d32] rounded p-3">
                  <div className="text-[#d4a574] text-xs mb-1">ACTIVE TIME</div>
                  <div className="text-[#f5f0e6] font-bold font-mono text-lg">
                    {formatTime(persona.activeTime)}
                  </div>
                  <div className="text-[#d4a574] text-xs mt-1">
                    {formatPercentage(persona.activeTime, stats.totalTime)} of day
                  </div>
                </div>
                <div className="bg-[#2d1b0e] border border-[#4a3d32] rounded p-3">
                  <div className="text-[#d4a574] text-xs mb-1">IDLE TIME</div>
                  <div className="text-[#f5f0e6] font-bold font-mono text-lg">
                    {formatTime(persona.idleTime)}
                  </div>
                  <div className="text-[#d4a574] text-xs mt-1">
                    {formatPercentage(persona.idleTime, stats.totalTime)} of day
                  </div>
                </div>
              </div>

              {/* Task Breakdown */}
              {persona.taskBreakdown.length > 0 && (
                <div>
                  <div className="text-[#d4a574] text-sm font-bold mb-2">Tasks Worked On:</div>
                  <div className="space-y-2">
                    {persona.taskBreakdown.map((task, idx) => (
                      <div 
                        key={idx}
                        className="bg-[#2d1b0e] border border-[#4a3d32] rounded p-2 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2">
                          <span className={`text-xs ${task.status === 'done' ? 'text-green-400' : 'text-yellow-400'}`}>
                            {task.status === 'done' ? '✅' : '⚙️'}
                          </span>
                          <span className="text-[#f5f0e6] font-mono text-sm">
                            {task.taskTitle}
                          </span>
                        </div>
                        <div className="text-[#d4a574] font-mono text-sm">
                          {formatTime(task.timeSpent)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Footer Actions */}
        <div className="flex gap-4 mt-8">
          <button
            onClick={onClose}
            className="flex-1 retro-button"
          >
            Keep Working
          </button>
          <button
            onClick={onConfirmEndDay}
            className="flex-1 bg-[#c95a3f] border-3 border-[#a94a2f] text-[#f5f0e6] font-mono font-bold px-4 py-3 hover:bg-[#d96a4f] transition-all uppercase"
            style={{
              borderColor: '#a94a2f #d97a5f #d97a5f #a94a2f',
              boxShadow: 'inset -2px -2px 0px #892a1f, inset 2px 2px 0px #e98a7a',
            }}
          >
            End Day & Reset
          </button>
        </div>
      </div>
    </div>
  );
}




