'use client';

import type { Task, Persona } from '@/lib/types';
import TaskListItem from './TaskListItem';
import EmptyState from './EmptyState';
import DropZone from './DropZone';

interface TodayViewProps {
  personas: Persona[];
  tasks: Task[];
  onStartWorking: (taskId: string) => void;
  onStop: (taskId: string) => void;
  onMarkDone: (taskId: string) => void;
  onUnpin: (taskId: string) => void;
  onPin: (taskId: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onDropOnPersona?: (taskId: string, personaId: string) => void;
}

export default function TodayView({
  personas,
  tasks,
  onStartWorking,
  onStop,
  onMarkDone,
  onUnpin,
  onPin,
  onEdit,
  onDelete,
  onDropOnPersona,
}: TodayViewProps) {
  const pinnedTasks = tasks.filter(t => t.pinnedToday && t.status !== 'done').slice(0, 3);
  const queuedByPersona = personas.map(persona => ({
    persona,
    tasks: tasks.filter(t => t.personaId === persona.id && (t.status === 'queued' || t.status === 'working')),
    workingTask: tasks.find(t => t.personaId === persona.id && t.status === 'working'),
  }));

  // Debug: Log when component renders
  console.log('📅 TodayView rendered with', personas.length, 'personas and', tasks.length, 'tasks');
  
  return (
    <div className="h-full flex flex-col bg-[#2b2b2b]">
      {/* Header */}
      <div className="flex-shrink-0 p-4 border-b-2 border-[#6b5b4f]">
        <h2 className="text-xl font-bold text-[#f5f0e6] font-mono uppercase tracking-wider">
          Today
        </h2>
      </div>

      {/* Content - Scrollable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Top 3 Pinned Tasks */}
        <div>
          <h3 className="text-[#d4a574] font-mono font-bold text-base mb-3 flex items-center gap-2">
            📌 Top 3
          </h3>
          {pinnedTasks.length === 0 ? (
            <div className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded-lg p-4">
              <EmptyState
                icon="📍"
                title="No Pinned Tasks"
                description="Pin your top 3 priority tasks to keep them at the top. Click the pin icon on any task in All Tasks."
                variant="subtle"
              />
            </div>
          ) : (
            <div className="space-y-2">
              {pinnedTasks.map(task => (
                <div key={task.id} className="flex items-start gap-2">
                  <TaskListItem
                    task={task}
                    personas={personas}
                    showPersona
                    showCheckbox
                    draggable={true}
                    onStartWorking={onStartWorking}
                    onStop={onStop}
                    onMarkDone={onMarkDone}
                    onUnpin={onUnpin}
                    onPin={onPin}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* By Persona */}
        <div>
          <h3 className="text-[#d4a574] font-mono font-bold text-base mb-3">
            By Persona
          </h3>
          {/* Test DropZone - always visible */}
          <DropZone
            onDrop={(taskId) => {
              console.log('TEST DropZone received drop:', taskId);
              if (personas.length > 0) {
                onDropOnPersona?.(taskId, personas[0].id);
              }
            }}
            label="TEST: Drop here to assign to first persona"
            icon="🧪"
            highlight={true}
          >
            <div className="p-4 bg-[#3a2f2b] border-2 border-[#d4a574] rounded mb-4">
              <div className="text-[#d4a574] font-mono text-sm text-center">
                🧪 TEST: Drag a task here to test drop functionality
              </div>
            </div>
          </DropZone>
          <div className="space-y-4">
            {queuedByPersona.map(({ persona, tasks: personaTasks, workingTask }) => {
              const queuedCount = personaTasks.filter(t => t.status === 'queued').length;
              
              return (
                <DropZone
                  key={persona.id}
                  onDrop={(taskId) => onDropOnPersona?.(taskId, persona.id)}
                  label={`Drop to assign to ${persona.name}`}
                  icon={persona.icon}
                  highlight={personaTasks.length === 0}
                >
                  <details 
                    open={workingTask !== undefined || queuedCount > 0} 
                    className="w-full"
                  >
                    <summary className="cursor-pointer bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-3 hover:border-[#d4a574] transition-colors list-none">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="text-xl">{persona.icon}</span>
                            <span className="text-[#f5f0e6] font-mono font-bold">{persona.name}</span>
                            <span className="text-[#d4a574] font-mono text-sm">
                              ({personaTasks.length} task{personaTasks.length !== 1 ? 's' : ''})
                            </span>
                          </div>
                          <span className="text-[#6b5b4f] font-mono text-sm">▼</span>
                        </div>
                      </summary>
                      
                      <div className="mt-2 ml-4 space-y-2">
                        {personaTasks.length === 0 ? (
                          <div className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded-lg p-3 ml-1">
                            <EmptyState
                              icon="💤"
                              title="No Tasks Yet"
                              description={`Assign tasks to ${persona.name} from the inbox or drag tasks here!`}
                              variant="subtle"
                            />
                          </div>
                        ) : (
                          personaTasks.map(task => (
                            <TaskListItem
                              key={task.id}
                              task={task}
                              personas={personas}
                              showCheckbox
                              draggable={true}
                              onStartWorking={onStartWorking}
                              onStop={onStop}
                              onMarkDone={onMarkDone}
                              onPin={onPin}
                              onUnpin={onUnpin}
                              onEdit={onEdit}
                              onDelete={onDelete}
                            />
                          ))
                        )}
                      </div>
                    </details>
                  </DropZone>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

