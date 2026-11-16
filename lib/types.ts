// Core data models for Taskly

export type TaskStatus = 'inbox' | 'queued' | 'working' | 'done';
export type TaskPriority = 'high' | 'medium' | 'low';

export interface Task {
  id: string; // UUID
  title: string;
  note?: string;
  status: TaskStatus;
  priority: TaskPriority; // Priority level for sorting and focus
  personaId: string | null; // null for inbox tasks, required after triage
  tags: string[];
  dueAt?: string; // ISO date string
  pinnedToday: boolean;
  startedAt?: string; // ISO timestamp - when task was started (status -> working)
  completedAt?: string; // ISO timestamp - when task was completed (status -> done)
  timeSpentSeconds?: number; // Total time spent working on this task
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

// Activity log entry
export interface ActivityLogEntry {
  id: string;
  timestamp: string; // ISO timestamp
  type: 'task_created' | 'task_triaged' | 'task_started' | 'task_completed' | 'task_stopped' | 'timer_started' | 'timer_completed' | 'focus_started' | 'focus_ended' | 'break_taken';
  taskId?: string;
  taskTitle?: string;
  personaId?: string;
  personaName?: string;
  duration?: number; // seconds
  note?: string;
}

export interface Persona {
  id: string; // UUID
  name: string;
  icon: string; // Emoji or icon identifier
  wipLimit: number; // Work-in-progress limit (default: 1)
  isDefault: boolean; // Is this the default persona for triage?
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface Settings {
  id: string; // Always '1' (single settings record)
  defaultPersonaId: string; // UUID of default persona
  dayStartedAt?: string | null; // ISO timestamp - when "Start Working" was clicked today
  focusTaskId?: string | null; // UUID of task currently in focus mode (resume across reloads)
  personaTimers?: Record<string, { endTime: number; duration: number; notified?: boolean }> | null; // Persisted timer state by personaId
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

// Day stats (calculated, not persisted)
export interface DayStats {
  totalTime: number; // Total time since day started (seconds)
  personaStats: {
    personaId: string;
    personaName: string;
    activeTime: number; // Time with working task (seconds)
    idleTime: number; // Time without working task (seconds)
    tasksCompleted: number;
    taskBreakdown: Array<{
      taskTitle: string;
      timeSpent: number; // seconds
      status: TaskStatus;
    }>;
  }[];
}

// For creating new tasks (without id, timestamps)
export type TaskInput = Omit<Task, 'id' | 'createdAt' | 'updatedAt'>;

// For updating tasks (partial fields)
export type TaskUpdate = Partial<Omit<Task, 'id' | 'createdAt'>>;

// For creating new personas
export type PersonaInput = Omit<Persona, 'id' | 'createdAt' | 'updatedAt'>;

// For updating personas
export type PersonaUpdate = Partial<Omit<Persona, 'id' | 'createdAt'>>;

// Animation event types (ephemeral, not persisted to DB)
export type EventType = 'TASK_CREATED' | 'TASK_TRIAGED' | 'TASK_STARTED' | 'TASK_DONE';

export interface AnimationEvent {
  id: string;
  type: EventType;
  taskId: string;
  fromPersonaId?: string;
  toPersonaId?: string;
  timestamp: string; // ISO timestamp
}
