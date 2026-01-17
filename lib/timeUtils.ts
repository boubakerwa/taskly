// Time utility functions for task time tracking

export function formatDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  if (minutes < 60) {
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
  }
  
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

export function getElapsedTime(startedAt: string): number {
  const start = new Date(startedAt).getTime();
  const now = Date.now();
  return Math.floor((now - start) / 1000);
}

export function getTotalTimeSpent(task: { startedAt?: string; timeSpentSeconds?: number; status: string }): number {
  let total = task.timeSpentSeconds || 0;
  
  // Add current working time if task is being worked on
  if (task.status === 'working' && task.startedAt) {
    total += getElapsedTime(task.startedAt);
  }
  
  return total;
}

/**
 * Check if a task is overdue (due date is before today, ignoring time)
 * Handles timezone issues by comparing dates at midnight local time
 */
export function isTaskOverdue(task: { dueAt?: string; status: string }): boolean {
  if (!task.dueAt || task.status === 'done') {
    return false;
  }
  
  // Get today at midnight in local timezone
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Parse due date (assuming YYYY-MM-DD format)
  const dueDate = new Date(task.dueAt);
  dueDate.setHours(0, 0, 0, 0);
  
  // Compare dates
  return dueDate < today;
}

/**
 * Get today's date as YYYY-MM-DD string (for comparisons)
 */
export function getTodayDateString(): string {
  const today = new Date();
  return today.toISOString().split('T')[0];
}

