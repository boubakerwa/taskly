// Dexie database setup and CRUD operations

import Dexie, { type EntityTable } from 'dexie';
import { v4 as uuidv4 } from 'uuid';
import type {
  Task,
  Persona,
  Settings,
  TaskInput,
  TaskUpdate,
  PersonaInput,
  PersonaUpdate,
} from './types';

// Define the database schema
class TasklyDatabase extends Dexie {
  tasks!: EntityTable<Task, 'id'>;
  personas!: EntityTable<Persona, 'id'>;
  settings!: EntityTable<Settings, 'id'>;

  constructor() {
    super('TasklyDB');
    
    // Schema version 1
    this.version(1).stores({
      tasks: 'id, status, personaId, dueAt, pinnedToday, createdAt, updatedAt',
      personas: 'id, name, isDefault, createdAt',
      settings: 'id',
    });
  }
}

// Create a single database instance
export const db = new TasklyDatabase();

// ============================================================================
// TASK CRUD OPERATIONS
// ============================================================================

/**
 * Create a new task
 */
export async function createTask(input: TaskInput): Promise<Task> {
  const now = new Date().toISOString();
  const task: Task = {
    id: uuidv4(),
    ...input,
    createdAt: now,
    updatedAt: now,
  };
  await db.tasks.add(task);
  return task;
}

/**
 * Get a task by ID
 */
export async function getTask(id: string): Promise<Task | undefined> {
  return await db.tasks.get(id);
}

/**
 * Get all tasks
 */
export async function getAllTasks(): Promise<Task[]> {
  return await db.tasks.toArray();
}

/**
 * Get tasks by status
 */
export async function getTasksByStatus(status: Task['status']): Promise<Task[]> {
  return await db.tasks.where('status').equals(status).toArray();
}

/**
 * Get tasks by persona
 */
export async function getTasksByPersona(personaId: string): Promise<Task[]> {
  return await db.tasks.where('personaId').equals(personaId).toArray();
}

/**
 * Get pinned tasks (Today's Top 3)
 */
export async function getPinnedTasks(): Promise<Task[]> {
  return await db.tasks.where('pinnedToday').equals(1 as any).toArray();
}

/**
 * Update a task
 */
export async function updateTask(id: string, updates: TaskUpdate): Promise<void> {
  await db.tasks.update(id, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Delete a task
 */
export async function deleteTask(id: string): Promise<void> {
  await db.tasks.delete(id);
}

/**
 * Get overdue tasks (dueAt < today and not done)
 */
export async function getOverdueTasks(): Promise<Task[]> {
  const allTasks = await db.tasks.toArray();
  // Import the utility function
  const { isTaskOverdue } = await import('./timeUtils');
  return allTasks.filter(task => isTaskOverdue(task));
}

// ============================================================================
// PERSONA CRUD OPERATIONS
// ============================================================================

/**
 * Create a new persona
 */
export async function createPersona(input: PersonaInput): Promise<Persona> {
  const now = new Date().toISOString();
  const persona: Persona = {
    id: uuidv4(),
    ...input,
    createdAt: now,
    updatedAt: now,
  };
  await db.personas.add(persona);
  return persona;
}

/**
 * Get a persona by ID
 */
export async function getPersona(id: string): Promise<Persona | undefined> {
  return await db.personas.get(id);
}

/**
 * Get all personas
 */
export async function getAllPersonas(): Promise<Persona[]> {
  return await db.personas.toArray();
}

/**
 * Get default persona
 */
export async function getDefaultPersona(): Promise<Persona | undefined> {
  return await db.personas.where('isDefault').equals(1 as any).first();
}

/**
 * Update a persona
 */
export async function updatePersona(id: string, updates: PersonaUpdate): Promise<void> {
  await db.personas.update(id, {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Delete a persona (only if no tasks assigned)
 */
export async function deletePersona(id: string): Promise<void> {
  // Check if persona has any tasks
  const tasks = await getTasksByPersona(id);
  if (tasks.length > 0) {
    throw new Error('Cannot delete persona with assigned tasks. Reassign tasks first.');
  }
  await db.personas.delete(id);
}

/**
 * Set a persona as default (and unset others)
 */
export async function setDefaultPersona(id: string): Promise<void> {
  // Unset all defaults
  const allPersonas = await getAllPersonas();
  for (const persona of allPersonas) {
    if (persona.isDefault) {
      await updatePersona(persona.id, { isDefault: false });
    }
  }
  // Set the new default
  await updatePersona(id, { isDefault: true });
  
  // Update settings
  await updateSettings({ defaultPersonaId: id });
}

/**
 * Reassign all tasks from one persona to another
 */
export async function reassignPersonaTasks(fromPersonaId: string, toPersonaId: string): Promise<void> {
  const tasks = await getTasksByPersona(fromPersonaId);
  for (const task of tasks) {
    await updateTask(task.id, { personaId: toPersonaId });
  }
}

// ============================================================================
// SETTINGS OPERATIONS
// ============================================================================

/**
 * Get settings (creates default if doesn't exist)
 */
export async function getSettings(): Promise<Settings | undefined> {
  return await db.settings.get('1');
}

/**
 * Create initial settings
 */
export async function createSettings(defaultPersonaId: string): Promise<Settings> {
  const now = new Date().toISOString();
  const settings: Settings = {
    id: '1',
    defaultPersonaId,
    createdAt: now,
    updatedAt: now,
  };
  
  // Check if settings already exist to prevent duplicate key error
  const existing = await db.settings.get('1');
  if (existing) {
    // Update existing instead of creating new
    await db.settings.update('1', {
      defaultPersonaId,
      updatedAt: now,
    });
    return existing;
  }
  
  await db.settings.add(settings);
  return settings;
}

/**
 * Update settings
 */
export async function updateSettings(updates: Partial<Omit<Settings, 'id' | 'createdAt'>>): Promise<void> {
  await db.settings.update('1', {
    ...updates,
    updatedAt: new Date().toISOString(),
  });
}

// ============================================================================
// INITIALIZATION & SETUP
// ============================================================================

/**
 * Check if database is initialized (has personas)
 */
export async function isInitialized(): Promise<boolean> {
  const personas = await getAllPersonas();
  return personas.length > 0;
}

/**
 * Initialize database with default personas
 */
export async function initializeDatabase(personas: PersonaInput[], defaultPersonaIndex: number = 0): Promise<void> {
  // Create personas
  const createdPersonas: Persona[] = [];
  for (let i = 0; i < personas.length; i++) {
    const persona = await createPersona({
      ...personas[i],
      isDefault: i === defaultPersonaIndex,
    });
    createdPersonas.push(persona);
  }
  
  // Create settings
  await createSettings(createdPersonas[defaultPersonaIndex].id);
}

/**
 * Clear all data (for testing or reset)
 */
export async function clearAllData(): Promise<void> {
  await db.tasks.clear();
  await db.personas.clear();
  await db.settings.clear();
}

// ============================================================================
// EXPORT / IMPORT
// ============================================================================

export interface ExportData {
  version: number;
  exportedAt: string;
  personas: Persona[];
  tasks: Task[];
  settings: Settings | null;
}

/**
 * Export all data as JSON
 */
export async function exportData(): Promise<ExportData> {
  const [personas, tasks, settings] = await Promise.all([
    getAllPersonas(),
    getAllTasks(),
    getSettings(),
  ]);
  
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    personas,
    tasks,
    settings: settings || null,
  };
}

/**
 * Import data from JSON (merge mode)
 */
export async function importData(data: ExportData, mode: 'merge' | 'replace' = 'merge'): Promise<void> {
  if (mode === 'replace') {
    await clearAllData();
  }
  
  // Import personas
  for (const persona of data.personas) {
    await db.personas.put(persona);
  }
  
  // Import tasks
  for (const task of data.tasks) {
    await db.tasks.put(task);
  }
  
  // Import settings
  if (data.settings) {
    await db.settings.put(data.settings);
  }
}

