// Smart task recommendation system

import type { Task, Persona } from './types';

export interface TaskRecommendation {
  task: Task;
  persona: Persona;
  score: number;
  reasons: string[];
}

export function getNextTaskRecommendation(
  tasks: Task[],
  personas: Persona[]
): TaskRecommendation | null {
  // Get all available tasks (queued, not overdue, assigned to a persona)
  const availableTasks = tasks.filter(
    t => t.status === 'queued' && t.personaId
  );

  if (availableTasks.length === 0) return null;

  const now = new Date();
  const recommendations: TaskRecommendation[] = [];

  for (const task of availableTasks) {
    const persona = personas.find(p => p.id === task.personaId);
    if (!persona) continue;

    let score = 50; // Base score
    const reasons: string[] = [];

    // Priority scoring (most important)
    if (task.priority === 'high') {
      score += 50;
      reasons.push('🔴 High priority');
    } else if (task.priority === 'medium') {
      score += 25;
      reasons.push('🟡 Medium priority');
    }

    // Due date scoring
    if (task.dueAt) {
      const dueDate = new Date(task.dueAt);
      const daysUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);

      if (daysUntilDue < 0) {
        // Overdue!
        score += 100;
        reasons.push(`⚠️ Overdue by ${Math.abs(Math.floor(daysUntilDue))} days`);
      } else if (daysUntilDue < 1) {
        // Due today
        score += 40;
        reasons.push('📅 Due today');
      } else if (daysUntilDue < 3) {
        // Due soon
        score += 20;
        reasons.push(`📅 Due in ${Math.ceil(daysUntilDue)} days`);
      }
    }

    // Persona workload (prefer less busy personas)
    const personaWorkingTasks = tasks.filter(
      t => t.personaId === persona.id && t.status === 'working'
    ).length;
    const personaQueuedTasks = tasks.filter(
      t => t.personaId === persona.id && t.status === 'queued'
    ).length;

    if (personaWorkingTasks === 0) {
      score += 15;
      reasons.push(`${persona.name} is available`);
    }

    if (personaQueuedTasks <= 2) {
      score += 10;
      reasons.push(`${persona.name} has a light workload`);
    } else if (personaQueuedTasks > 5) {
      score -= 10;
      reasons.push(`${persona.name} is busy (${personaQueuedTasks} tasks)`);
    }

    // Pinned tasks get a boost
    if (task.pinnedToday) {
      score += 15;
      reasons.push('📌 Pinned for today');
    }

    recommendations.push({
      task,
      persona,
      score,
      reasons,
    });
  }

  // Sort by score (highest first)
  recommendations.sort((a, b) => b.score - a.score);

  return recommendations[0] || null;
}




