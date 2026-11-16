// Activity Log - Track what you did throughout the day
import type { ActivityLogEntry } from './types';

const ACTIVITY_LOG_KEY = 'taskly_activity_log';

export function logActivity(entry: Omit<ActivityLogEntry, 'id' | 'timestamp'>): void {
  const log = getActivityLog();
  const newEntry: ActivityLogEntry = {
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  };
  
  log.push(newEntry);
  
  // Keep only last 7 days
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const filtered = log.filter(e => new Date(e.timestamp).getTime() > sevenDaysAgo);
  
  localStorage.setItem(ACTIVITY_LOG_KEY, JSON.stringify(filtered));
}

export function getActivityLog(): ActivityLogEntry[] {
  try {
    const stored = localStorage.getItem(ACTIVITY_LOG_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function getTodayActivity(): ActivityLogEntry[] {
  const log = getActivityLog();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  return log.filter(e => new Date(e.timestamp).getTime() >= today.getTime());
}

export function getActivityStats(entries: ActivityLogEntry[]) {
  const tasksCompleted = entries.filter(e => e.type === 'task_completed').length;
  const tasksStarted = entries.filter(e => e.type === 'task_started').length;
  const focusSessions = entries.filter(e => e.type === 'focus_started').length;
  const totalFocusTime = entries
    .filter(e => e.type === 'focus_ended')
    .reduce((sum, e) => sum + (e.duration || 0), 0);
  
  return {
    tasksCompleted,
    tasksStarted,
    focusSessions,
    totalFocusTime,
  };
}

export function clearActivityLog(): void {
  localStorage.removeItem(ACTIVITY_LOG_KEY);
}




