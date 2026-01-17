'use client';

import { getTodayActivity, getActivityStats } from '@/lib/activityLog';
import type { ActivityLogEntry } from '@/lib/types';

interface ActivityLogModalProps {
  onClose: () => void;
}

export default function ActivityLogModal({ onClose }: ActivityLogModalProps) {
  const todayActivity = getTodayActivity();
  const stats = getActivityStats(todayActivity);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const getActivityIcon = (type: ActivityLogEntry['type']) => {
    switch (type) {
      case 'task_created': return '➕';
      case 'task_triaged': return '🎯';
      case 'task_started': return '▶️';
      case 'task_completed': return '✅';
      case 'task_stopped': return '⏸️';
      case 'timer_started': return '⏱️';
      case 'timer_completed': return '⏰';
      case 'focus_started': return '🎯';
      case 'focus_ended': return '✨';
      case 'break_taken': return '☕';
      default: return '📝';
    }
  };

  const getActivityLabel = (entry: ActivityLogEntry) => {
    switch (entry.type) {
      case 'task_created': return `Created "${entry.taskTitle}"`;
      case 'task_triaged': return `Triaged "${entry.taskTitle}" to ${entry.personaName}`;
      case 'task_started': return `${entry.personaName} started working on "${entry.taskTitle}"`;
      case 'task_completed': return `${entry.personaName} completed "${entry.taskTitle}" ${entry.duration ? `(${formatTime(entry.duration)})` : ''}`;
      case 'task_stopped': return `Stopped working on "${entry.taskTitle}"`;
      case 'timer_started': return `Started ${formatTime(entry.duration || 0)} timer for ${entry.personaName}`;
      case 'timer_completed': return `Timer finished for ${entry.personaName} (${formatTime(entry.duration || 0)})`;
      case 'focus_started': return `Started focus session`;
      case 'focus_ended': return `Ended focus session ${entry.duration ? `(${formatTime(entry.duration)})` : ''}`;
      case 'break_taken': return `Took a break ${entry.duration ? `(${formatTime(entry.duration)})` : ''}`;
      default: return entry.note || 'Activity';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50">
      <div className="bg-[#2a1f1b] border-4 border-[#d4a574] p-8 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#d4a574] font-mono">
            📜 TODAY'S ACTIVITY LOG
          </h2>
          <button
            onClick={onClose}
            className="text-[#d4a574] hover:text-[#f5f0e6] text-2xl"
          >
            ✕
          </button>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-[#1c1512] border-2 border-[#4a3d32] rounded p-3 text-center">
            <div className="text-2xl font-bold text-[#f5f0e6] font-mono">{stats.tasksCompleted}</div>
            <div className="text-xs text-[#d4a574]">Completed</div>
          </div>
          <div className="bg-[#1c1512] border-2 border-[#4a3d32] rounded p-3 text-center">
            <div className="text-2xl font-bold text-[#f5f0e6] font-mono">{stats.tasksStarted}</div>
            <div className="text-xs text-[#d4a574]">Started</div>
          </div>
          <div className="bg-[#1c1512] border-2 border-[#4a3d32] rounded p-3 text-center">
            <div className="text-2xl font-bold text-[#f5f0e6] font-mono">{stats.focusSessions}</div>
            <div className="text-xs text-[#d4a574]">Focus Sessions</div>
          </div>
          <div className="bg-[#1c1512] border-2 border-[#4a3d32] rounded p-3 text-center">
            <div className="text-2xl font-bold text-[#f5f0e6] font-mono">{formatTime(stats.totalFocusTime)}</div>
            <div className="text-xs text-[#d4a574]">Focus Time</div>
          </div>
        </div>

        {/* Activity Timeline */}
        <div className="space-y-3">
          {todayActivity.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📭</div>
              <div className="text-[#f5f0e6] font-mono">No activity yet today</div>
              <div className="text-[#d4a574] text-sm mt-2">Start working to see your activity here!</div>
            </div>
          ) : (
            todayActivity.slice().reverse().map((entry) => (
              <div
                key={entry.id}
                className="bg-[#1c1512] border border-[#4a3d32] rounded p-4 flex items-start gap-4"
              >
                <div className="text-2xl">{getActivityIcon(entry.type)}</div>
                <div className="flex-1">
                  <div className="text-[#f5f0e6] font-mono text-sm">
                    {getActivityLabel(entry)}
                  </div>
                  {entry.note && (
                    <div className="text-[#d4a574] text-xs mt-1">{entry.note}</div>
                  )}
                </div>
                <div className="text-[#d4a574] font-mono text-xs whitespace-nowrap">
                  {formatTimestamp(entry.timestamp)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <button onClick={onClose} className="retro-button">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

