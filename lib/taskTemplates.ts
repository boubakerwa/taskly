// Task templates for common IT consulting tasks

export interface TaskTemplate {
  id: string;
  name: string;
  icon: string;
  title: string;
  note?: string;
  tags: string[];
  priority: 'high' | 'medium' | 'low';
  category: 'meeting' | 'development' | 'operations' | 'documentation' | 'planning';
}

export const taskTemplates: TaskTemplate[] = [
  // Meetings
  {
    id: 'client-meeting',
    name: 'Client Meeting',
    icon: '👔',
    title: 'Client Meeting: ',
    note: 'Prepare agenda, review previous action items',
    tags: ['meeting', 'client'],
    priority: 'high',
    category: 'meeting',
  },
  {
    id: 'standup',
    name: 'Daily Standup',
    icon: '☕',
    title: 'Daily Standup',
    note: 'Yesterday, today, blockers',
    tags: ['meeting', 'team'],
    priority: 'medium',
    category: 'meeting',
  },
  {
    id: 'retrospective',
    name: 'Retrospective',
    icon: '🔄',
    title: 'Sprint Retrospective',
    note: 'What went well, what to improve, action items',
    tags: ['meeting', 'team', 'agile'],
    priority: 'medium',
    category: 'meeting',
  },

  // Development
  {
    id: 'code-review',
    name: 'Code Review',
    icon: '👀',
    title: 'Code Review: ',
    note: 'Review PR, check tests, verify requirements',
    tags: ['development', 'review'],
    priority: 'high',
    category: 'development',
  },
  {
    id: 'bug-fix',
    name: 'Bug Fix',
    icon: '🐛',
    title: 'Fix: ',
    note: 'Reproduce bug, identify root cause, fix, test',
    tags: ['development', 'bug'],
    priority: 'high',
    category: 'development',
  },
  {
    id: 'feature-dev',
    name: 'Feature Development',
    icon: '✨',
    title: 'Feature: ',
    note: 'Design, implement, test, document',
    tags: ['development', 'feature'],
    priority: 'medium',
    category: 'development',
  },
  {
    id: 'refactor',
    name: 'Refactoring',
    icon: '♻️',
    title: 'Refactor: ',
    note: 'Improve code quality without changing functionality',
    tags: ['development', 'tech-debt'],
    priority: 'low',
    category: 'development',
  },

  // Operations
  {
    id: 'deployment',
    name: 'Deploy to Production',
    icon: '🚀',
    title: 'Deploy: ',
    note: 'Test in staging, backup data, deploy, verify, monitor',
    tags: ['ops', 'deployment'],
    priority: 'high',
    category: 'operations',
  },
  {
    id: 'monitoring',
    name: 'System Monitoring',
    icon: '📊',
    title: 'Check System Health',
    note: 'Review logs, check metrics, verify alerts',
    tags: ['ops', 'monitoring'],
    priority: 'medium',
    category: 'operations',
  },
  {
    id: 'incident',
    name: 'Incident Response',
    icon: '🚨',
    title: 'Incident: ',
    note: 'Assess impact, mitigate, fix, post-mortem',
    tags: ['ops', 'incident', 'urgent'],
    priority: 'high',
    category: 'operations',
  },

  // Documentation
  {
    id: 'documentation',
    name: 'Write Documentation',
    icon: '📝',
    title: 'Document: ',
    note: 'Write clear, concise documentation with examples',
    tags: ['docs'],
    priority: 'medium',
    category: 'documentation',
  },
  {
    id: 'api-docs',
    name: 'API Documentation',
    icon: '📚',
    title: 'API Docs: ',
    note: 'Document endpoints, parameters, responses, examples',
    tags: ['docs', 'api'],
    priority: 'medium',
    category: 'documentation',
  },

  // Planning
  {
    id: 'research',
    name: 'Research & Analysis',
    icon: '🔬',
    title: 'Research: ',
    note: 'Investigate options, compare solutions, document findings',
    tags: ['research', 'planning'],
    priority: 'medium',
    category: 'planning',
  },
  {
    id: 'estimate',
    name: 'Task Estimation',
    icon: '⏱️',
    title: 'Estimate: ',
    note: 'Break down work, estimate effort, identify dependencies',
    tags: ['planning', 'estimation'],
    priority: 'medium',
    category: 'planning',
  },
  {
    id: 'architecture',
    name: 'Architecture Design',
    icon: '🏗️',
    title: 'Design: ',
    note: 'Define architecture, consider tradeoffs, document decisions',
    tags: ['architecture', 'design'],
    priority: 'high',
    category: 'planning',
  },
];

export function getTemplatesByCategory() {
  const categories: Record<string, TaskTemplate[]> = {
    meeting: [],
    development: [],
    operations: [],
    documentation: [],
    planning: [],
  };

  taskTemplates.forEach(template => {
    categories[template.category].push(template);
  });

  return categories;
}

export function getTemplateById(id: string): TaskTemplate | undefined {
  return taskTemplates.find(t => t.id === id);
}




