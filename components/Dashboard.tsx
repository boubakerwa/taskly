'use client';

import { useEffect, useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import RetroOffice from './RetroOffice';
import AddTaskModal from './modals/AddTaskModal';
import TriageModal from './modals/TriageModal';
import TodayModal from './modals/TodayModal';
import AllTasksModal from './modals/AllTasksModal';
import EditTaskModal from './modals/EditTaskModal';
import SettingsModal from './modals/SettingsModal';
import DailyStandupModal from './modals/DailyStandupModal';
import BatchTriageModal from './modals/BatchTriageModal';
import PersonalOffice from './PersonalOffice';
import InboxPanel from './InboxPanel';
import EndDayModal from './modals/EndDayModal';
import ActivityLogModal from './modals/ActivityLogModal';
import SetTimerModal from './modals/SetTimerModal';
import FocusMode from './FocusMode';
import TodayView from './TodayView';
import QuickTriageDropdown from './QuickTriageDropdown';
import TaskListItem from './TaskListItem';
import ToastContainer, { showToast } from './Toast';
import ConfirmDialog from './ConfirmDialog';
import KeyboardShortcutsHelp from './KeyboardShortcutsHelp';
import type { Persona, Task, DayStats } from '@/lib/types';
import { logActivity } from '@/lib/activityLog';
import { getNextTaskRecommendation } from '@/lib/recommendations';
import { playSound } from '@/lib/sounds';
import { db } from '@/lib/db';
import { emitEvent } from '@/lib/events';
import { 
  createTask, 
  updateTask, 
  deleteTask,
  updatePersona,
  deletePersona,
  reassignPersonaTasks,
  setDefaultPersona,
  getSettings,
  updateSettings,
  createSettings,
  exportData,
  importData,
} from '@/lib/db';

export default function Dashboard() {
  // Use Dexie live queries for reactive data - auto-updates when DB changes!
  const personas = useLiveQuery(() => db.personas.toArray(), []) || [];
  const allTasks = useLiveQuery(() => db.tasks.toArray(), []) || [];
  const inboxTasks = useLiveQuery(() => db.tasks.where('status').equals('inbox').toArray(), []) || [];
  const settings = useLiveQuery(() => db.settings.get('1'), []);
  
  // Derived state
  const loading = personas.length === 0 && allTasks.length === 0; // Only loading on first mount
  const defaultPersonaId = settings?.defaultPersonaId || personas[0]?.id || '';
  
  // Day state (persisted + session awareness)
  const [dayStartedAt, setDayStartedAt] = useState<string | null>(null);
  const [resumePrompt, setResumePrompt] = useState<{ startedAt: string; stale: boolean } | null>(null);
  
  // Load persisted day state and prompt to resume if present
  useEffect(() => {
    const persisted = settings?.dayStartedAt ?? null;
    if (persisted && !dayStartedAt && !resumePrompt) {
      const persistedDate = new Date(persisted);
      const now = new Date();
      const stale = !(
        persistedDate.getFullYear() === now.getFullYear() &&
        persistedDate.getMonth() === now.getMonth() &&
        persistedDate.getDate() === now.getDate()
      );
      setResumePrompt({ startedAt: persisted, stale });
    }
  }, [settings?.dayStartedAt, dayStartedAt, resumePrompt]);
  
  // Extract all unique tags (memoized for performance)
  const allTags = useMemo(() => {
    const tagsSet = new Set<string>();
    allTasks.forEach(task => task.tags.forEach(tag => tagsSet.add(tag)));
    return Array.from(tagsSet);
  }, [allTasks]);
  const [showAddTask, setShowAddTask] = useState(false);
  const [showToday, setShowToday] = useState(false);
  const [showAllTasks, setShowAllTasks] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showDaily, setShowDaily] = useState(false);
  const [inMeetingRoom, setInMeetingRoom] = useState(false);
  const [showBatchTriage, setShowBatchTriage] = useState(false);
  const [focusedPersona, setFocusedPersona] = useState<Persona | null>(null);
  const [taskToTriage, setTaskToTriage] = useState<Task | null>(null);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [quickAddInput, setQuickAddInput] = useState('');
  const [showMenu, setShowMenu] = useState(false);
  const [showEndDay, setShowEndDay] = useState(false);
  const [dayStats, setDayStats] = useState<DayStats | null>(null);
  const [showActivityLog, setShowActivityLog] = useState(false);
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [showSetTimer, setShowSetTimer] = useState(false);
  const [timerPersona, setTimerPersona] = useState<Persona | null>(null);
  const [personaTimers, setPersonaTimers] = useState<Map<string, { 
    endTime: number; 
    duration: number; 
    notified: boolean;
  }>>(new Map());

  const timersToRecord = (timers: Map<string, { endTime: number; duration: number; notified: boolean }>) => {
    const record: Record<string, { endTime: number; duration: number; notified?: boolean }> = {};
    timers.forEach((timer, personaId) => {
      record[personaId] = { endTime: timer.endTime, duration: timer.duration, notified: timer.notified };
    });
    return record;
  };

  const recordToTimers = (record: Record<string, { endTime: number; duration: number; notified?: boolean }>) => {
    const map = new Map<string, { endTime: number; duration: number; notified: boolean }>();
    Object.entries(record).forEach(([personaId, timer]) => {
      // Ignore expired timers
      if (Date.now() > timer.endTime + 5000) return;
      map.set(personaId, {
        endTime: timer.endTime,
        duration: timer.duration,
        notified: !!timer.notified,
      });
    });
    return map;
  };
  const [showBreakReminder, setShowBreakReminder] = useState(false);
  const [lastBreakReminderTime, setLastBreakReminderTime] = useState<number>(0);
  const [showOffice, setShowOffice] = useState(true); // Office is the main view, default to showing
  const [showTodaySidebar, setShowTodaySidebar] = useState(true); // Today view defaults to visible (docked)
  const [quickTriageTask, setQuickTriageTask] = useState<{ task: Task; position: { x: number; y: number } } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{ message: string; onConfirm: () => void; type?: 'danger' | 'warning' | 'info' } | null>(null);
  const [dismissedRecommendation, setDismissedRecommendation] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const focusTask = useMemo(
    () => (focusTaskId ? allTasks.find(t => t.id === focusTaskId) ?? null : null),
    [focusTaskId, allTasks]
  );
  
  const todayPinnedCount = useMemo(
    () => allTasks.filter(t => t.pinnedToday && t.status !== 'done').length,
    [allTasks]
  );
  const workingCount = useMemo(
    () => allTasks.filter(t => t.status === 'working').length,
    [allTasks]
  );
  const doneTodayCount = useMemo(() => {
    const today = new Date();
    return allTasks.filter(t => {
      if (t.status !== 'done' || !t.completedAt) return false;
      const completed = new Date(t.completedAt);
      return (
        completed.getFullYear() === today.getFullYear() &&
        completed.getMonth() === today.getMonth() &&
        completed.getDate() === today.getDate()
      );
    }).length;
  }, [allTasks]);

  // Load settings on mount (for dayStartedAt)
  useEffect(() => {
    // Settings are already loaded via useLiveQuery, but we need to ensure they exist
    // Only create if we have personas and no settings
    if (!settings && personas.length > 0 && defaultPersonaId) {
      createSettings(defaultPersonaId).catch(err => {
        console.error('Error creating settings:', err);
      });
    }
  }, [settings, personas, defaultPersonaId]);

  // Resume focus session from persisted settings
  useEffect(() => {
    const persistedFocusTaskId = settings?.focusTaskId ?? null;
    if (!persistedFocusTaskId) return;
    if (focusTaskId) return;
    const task = allTasks.find(t => t.id === persistedFocusTaskId);
    if (!task || task.status !== 'working') {
      updateSettings({ focusTaskId: null }).catch(console.error);
      return;
    }
    setFocusTaskId(persistedFocusTaskId);
  }, [settings?.focusTaskId, focusTaskId, allTasks]);

  // Rehydrate timers from persisted settings
  useEffect(() => {
    const persisted = settings?.personaTimers ?? null;
    if (!persisted) return;
    if (personaTimers.size > 0) return;
    setPersonaTimers(recordToTimers(persisted));
  }, [settings?.personaTimers, personaTimers.size]);

  // Timer tick system
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const updatedTimers = new Map(personaTimers);
      let hasChanges = false;

      updatedTimers.forEach((timer, personaId) => {
        if (now >= timer.endTime && !timer.notified) {
        // Timer completed!
        const persona = personas.find(p => p.id === personaId);
        if (persona) {
          // Log activity
          logActivity({
              type: 'timer_completed',
              personaName: persona.name,
              duration: timer.duration * 60,
            });
            
            // Play timer complete sound
            playSound('timerComplete');
            
          // Show notification
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(`⏰ Timer Complete!`, {
              body: `${persona.name}'s timer has finished!`,
              icon: '/icon-192.png',
            });
          }

          // Emit event for office animation
          emitEvent('TIMER_COMPLETE', { personaId });
            
            timer.notified = true;
            hasChanges = true;
          }
        }
        
        // Remove expired timers after 5 seconds
        if (now > timer.endTime + 5000) {
          updatedTimers.delete(personaId);
          hasChanges = true;
        }
      });

      if (hasChanges) {
        setPersonaTimers(updatedTimers);
        updateSettings({ personaTimers: timersToRecord(updatedTimers) }).catch(console.error);
      }
    }, 1000); // Check every second

    return () => clearInterval(interval);
  }, [personaTimers, personas]);

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  // Break reminder system (every 2 hours of work)
  useEffect(() => {
    if (!dayStartedAt) return;

    let hideTimeout: NodeJS.Timeout | null = null;

    const checkBreakReminder = () => {
      const now = Date.now();
      const dayStart = new Date(dayStartedAt).getTime();
      const hoursWorked = (now - dayStart) / (1000 * 60 * 60);
      
      // Remind every 2 hours
      const twoHoursMs = 2 * 60 * 60 * 1000;
      if (now - lastBreakReminderTime >= twoHoursMs && hoursWorked >= 2) {
        setShowBreakReminder(true);
        setLastBreakReminderTime(now);
        
        // Auto-hide after 30 seconds
        hideTimeout = setTimeout(() => setShowBreakReminder(false), 30000);
      }
    };

    const interval = setInterval(checkBreakReminder, 60000); // Check every minute
    return () => {
      clearInterval(interval);
      if (hideTimeout) clearTimeout(hideTimeout);
    };
  }, [dayStartedAt, lastBreakReminderTime]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Don't trigger if typing in input/textarea
      const isTyping = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (isTyping) {
        // Allow '/' to focus quick add input even when typing
        if (e.key === '/' && document.activeElement !== document.querySelector('input[placeholder*="Quick add"]')) {
          e.preventDefault();
          const quickAddInput = document.querySelector('input[placeholder*="Quick add"]') as HTMLInputElement;
          if (quickAddInput) {
            quickAddInput.focus();
            playSound('click');
          }
        }
        return;
      }

      const selectedTask = selectedTaskId ? allTasks.find(t => t.id === selectedTaskId) : null;

      switch(e.key.toLowerCase()) {
        case 'm':
          playSound('click');
          setShowMenu(!showMenu);
          break;
        case 'a':
          if (!showMenu && !showAddTask) {
            playSound('click');
            setShowAddTask(true);
          }
          break;
        case 'd':
          if (showMenu) return;
          if (!inMeetingRoom && !showDaily) {
            playSound('click');
            emitEvent('DAILY_START', undefined);
            setInMeetingRoom(true);
          } else if (inMeetingRoom && !showDaily) {
            playSound('click');
            setShowDaily(true);
          }
          break;
        case 't':
          if (!showMenu) {
            playSound('click');
            setShowTodaySidebar(!showTodaySidebar);
          }
          break;
        case 'b':
          if (!showMenu && inboxTasks.length > 0 && !showBatchTriage) {
            playSound('click');
            setShowBatchTriage(true);
          }
          break;
        case 's':
          // 'S' for settings
          if (!showMenu && !showSettings) {
            playSound('click');
            setShowSettings(true);
          }
          break;
        case 'l':
          // 'L' for all tasks list
          if (!showMenu && !showAllTasks) {
            playSound('click');
            setShowAllTasks(true);
          }
          break;
        case '/':
          // Focus quick add input
          e.preventDefault();
          const quickAddInput = document.querySelector('input[placeholder*="Quick add"]') as HTMLInputElement;
          if (quickAddInput) {
            quickAddInput.focus();
            playSound('click');
          }
          break;
        case 'e':
          // Edit selected task
          if (selectedTask) {
            playSound('click');
            setTaskToEdit(selectedTask);
          }
          break;
        case 'p':
          // Pin/Unpin selected task
          if (selectedTask) {
            playSound('click');
            if (selectedTask.pinnedToday) {
              handleUnpin(selectedTask.id);
            } else {
              handlePin(selectedTask.id);
            }
          }
          break;
        case 'delete':
        case 'backspace':
          // Delete selected task (with confirmation)
          if (selectedTask && e.key === 'Delete') {
            e.preventDefault();
            setConfirmDialog({
              message: `Delete task "${selectedTask.title}"?`,
              type: 'danger',
              onConfirm: () => {
                handleDelete(selectedTask.id);
                setSelectedTaskId(null);
                setConfirmDialog(null);
              },
            });
          }
          break;
        case '?':
          // Show keyboard shortcuts help
          playSound('click');
          setShowKeyboardHelp(!showKeyboardHelp);
          break;
        case 'escape':
          playSound('click');
          // Clear selection first
          if (selectedTaskId) {
            setSelectedTaskId(null);
          } else if (showKeyboardHelp) {
            setShowKeyboardHelp(false);
          } else if (showMenu) {
            setShowMenu(false);
          } else {
            // Close any open modal
            setShowAddTask(false);
            setTaskToTriage(null);
            setShowToday(false);
            setShowTodaySidebar(false);
            setShowAllTasks(false);
            setTaskToEdit(null);
            setShowSettings(false);
            setShowBatchTriage(false);
            if (showDaily) {
              setShowDaily(false);
              setInMeetingRoom(false);
              emitEvent('DAILY_END', undefined);
            }
          }
          break;
      }

      // Number keys (1-9) to assign selected task to persona
      if (selectedTask && !selectedTask.personaId && e.key >= '1' && e.key <= '9') {
        const index = parseInt(e.key) - 1;
        if (index < personas.length) {
          const persona = personas[index];
          playSound('taskAssigned');
          handleTriageSave(selectedTask.id, {
            personaId: persona.id,
            tags: selectedTask.tags,
            dueAt: selectedTask.dueAt,
            pinnedToday: selectedTask.pinnedToday,
            priority: selectedTask.priority,
          });
          setSelectedTaskId(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [showAddTask, showDaily, showToday, showTodaySidebar, showAllTasks, showSettings, showBatchTriage, inMeetingRoom, inboxTasks.length, showMenu, selectedTaskId, allTasks, personas]);

  // loadData() removed - using useLiveQuery instead for reactive updates!

  async function handleAddTask(title: string, note?: string, priority: 'high' | 'medium' | 'low' = 'medium', personaId?: string) {
    try {
      const status = personaId ? 'queued' : 'inbox';
      const newTask = await createTask({
        title,
        note,
        status,
        priority,
        personaId: personaId || null,
        tags: [],
        pinnedToday: false,
      });
      emitEvent('TASK_CREATED', { taskId: newTask.id, status });
      
      // Log activity
      const persona = personas.find(p => p.id === personaId);
      logActivity({
        type: 'task_created',
        taskId: newTask.id,
        taskTitle: title,
        personaId,
        personaName: persona?.name,
      });
      
      // Play sound
      playSound('taskCreated');
      
      // Show success toast
      if (personaId && persona) {
        showToast(`Task "${title}" assigned to ${persona.name}!`, 'success');
      } else {
        showToast(`Task "${title}" added to inbox`, 'success');
      }
      
      // Visual feedback and postman delivery
      if (personaId) {
        // Queue postman delivery for assigned tasks
        emitEvent('TASK_DELIVER', { personaId, taskId: newTask.id });
        playSound('taskAssigned');
      } else {
        // Flash inbox for unassigned tasks
        emitEvent('INBOX_FLASH', undefined);
      }
    } catch (error) {
      console.error('Error adding task:', error);
      playSound('error');
      showToast('Failed to add task', 'error');
    }
  }

  async function handleQuickAdd(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' && quickAddInput.trim()) {
      await handleAddTask(quickAddInput.trim());
      setQuickAddInput('');
    }
  }

  async function handleTriageSave(
    taskId: string,
    updates: { personaId: string; tags: string[]; dueAt?: string; pinnedToday: boolean; priority?: 'high' | 'medium' | 'low' }
  ) {
    try {
      const task = allTasks.find(t => t.id === taskId);
      const persona = personas.find(p => p.id === updates.personaId);
      
      await updateTask(taskId, {
        ...updates,
        status: 'queued',
      });
      
      // Log activity
      if (task && persona) {
        logActivity({
          type: 'task_triaged',
          taskId: task.id,
          taskTitle: task.title,
          personaId: persona.id,
          personaName: persona.name,
        });

        emitEvent('TASK_TRIAGED', { taskId: task.id, personaId: persona.id });
        
        // Play sound
        playSound('taskAssigned');
        
        // Show success toast
        showToast(`Task assigned to ${persona.name}`, 'success');
      }
      
      // Data auto-updates via live query - no need to reload!
      
      // Queue delivery (for postman animation)
      emitEvent('TASK_DELIVER', { personaId: updates.personaId, taskId });
    } catch (error) {
      console.error('Error triaging task:', error);
      playSound('error');
      showToast('Failed to assign task', 'error');
    }
  }

  // Handle drag-drop assignment
  async function handleDropOnPersona(taskId: string, personaId: string) {
    console.log('handleDropOnPersona called:', { taskId, personaId });
    const task = allTasks.find(t => t.id === taskId);
    if (!task) {
      console.warn('Task not found:', taskId);
      return;
    }
    if (task.personaId === personaId) {
      console.log('Task already assigned to this persona');
      return;
    }

    console.log('Assigning task to persona:', task.title, personaId);
    await handleTriageSave(taskId, {
      personaId,
      tags: task.tags,
      dueAt: task.dueAt,
      pinnedToday: task.pinnedToday,
      priority: task.priority,
    });
  }

  async function handleBatchAssign(taskIds: string[], personaId: string) {
    try {
      // Update all tasks
      await Promise.all(
        taskIds.map(taskId =>
          updateTask(taskId, {
            personaId,
            status: 'queued',
          })
        )
      );
      
      // Play sound
      playSound('taskAssigned');
      
      // Data auto-updates via live query
      
      // Queue all deliveries
      taskIds.forEach(taskId => {
        emitEvent('TASK_DELIVER', { personaId, taskId });
      });
      
      const persona = personas.find(p => p.id === personaId);
      showToast(`${taskIds.length} task(s) assigned to ${persona?.name || 'persona'}`, 'success');
    } catch (error) {
      console.error('Error batch assigning:', error);
      playSound('error');
      showToast('Failed to batch assign tasks', 'error');
    }
  }

  async function handleQuickAssignInbox(taskId: string, personaId: string) {
    const task = allTasks.find(t => t.id === taskId);
    const persona = personas.find(p => p.id === personaId);
    if (!task || !persona) return;
    await handleTriageSave(taskId, {
      personaId,
      tags: task.tags,
      dueAt: task.dueAt,
      pinnedToday: task.pinnedToday,
      priority: task.priority,
    });
  }

  async function handleInlineTagsUpdate(taskId: string, tags: string[]) {
    try {
      await updateTask(taskId, { tags });
      showToast('Tags updated', 'success');
    } catch (error) {
      console.error('Error updating tags:', error);
      playSound('error');
      showToast('Failed to update tags', 'error');
    }
  }

  async function handleStartWorking(taskId: string, enterFocusMode = false) {
    try {
      const task = allTasks.find(t => t.id === taskId);
      if (!task) return;

      // Check WIP limit: max 1 working task per persona
      const workingTask = allTasks.find(
        t => t.personaId === task.personaId && t.status === 'working'
      );
      
      if (workingTask) {
        const persona = personas.find(p => p.id === task.personaId);
        // Show confirm dialog instead of window.confirm
        setConfirmDialog({
          message: `${persona?.name || 'This persona'} is already working on "${workingTask.title}". Stop it first?`,
          type: 'warning',
          onConfirm: async () => {
            await updateTask(workingTask.id, { status: 'queued' });
            await updateTask(taskId, { 
              status: 'working',
              startedAt: new Date().toISOString(),
            });
            
            // Log activity
            const persona = personas.find(p => p.id === task.personaId);
            logActivity({
              type: 'task_started',
              taskId: task.id,
              taskTitle: task.title,
              personaName: persona?.name,
            });

            if (task.personaId) {
              emitEvent('TASK_STARTED', { taskId: task.id, personaId: task.personaId });
            }
            
            // Play sound
            if (task.priority === 'high') {
              playSound('priorityAlert');
            } else {
              playSound('startWork');
            }
            
            showToast(`Started working on "${task.title}"`, 'success');
            
            // Clear dismissed recommendation when starting work
            setDismissedRecommendation(null);
            
            // Enter focus mode if requested or if high priority
            if (enterFocusMode || task.priority === 'high') {
              setFocusTaskId(task.id);
              updateSettings({ focusTaskId: task.id }).catch(console.error);
              emitEvent('FOCUS_STARTED', { taskId: task.id, personaId: task.personaId || '' });
            }
            
            setConfirmDialog(null);
          },
        });
        return;
      }

      await updateTask(taskId, { 
        status: 'working',
        startedAt: new Date().toISOString(),
      });
      
      // Log activity
      const persona = personas.find(p => p.id === task.personaId);
      logActivity({
        type: 'task_started',
        taskId: task.id,
        taskTitle: task.title,
        personaName: persona?.name,
      });

      if (task.personaId) {
        emitEvent('TASK_STARTED', { taskId: task.id, personaId: task.personaId });
      }
      
      // Play sound
      if (task.priority === 'high') {
        playSound('priorityAlert');
      } else {
        playSound('startWork');
      }
      
      showToast(`Started working on "${task.title}"`, 'success');
      
      // Clear dismissed recommendation when starting work
      setDismissedRecommendation(null);
      
      // Enter focus mode if requested or if high priority
      if (enterFocusMode || task.priority === 'high') {
        setFocusTaskId(task.id);
        updateSettings({ focusTaskId: task.id }).catch(console.error);
        emitEvent('FOCUS_STARTED', { taskId: task.id, personaId: task.personaId || '' });
      }
    } catch (error) {
      console.error('Error starting work:', error);
      showToast('Failed to start task', 'error');
    }
  }

  async function handleStop(taskId: string) {
    try {
      await updateTask(taskId, { status: 'queued' });
      // Data auto-updates via live query
    } catch (error) {
      console.error('Error stopping work:', error);
    }
  }

  async function handleMarkDone(taskId: string) {
    try {
      const task = allTasks.find(t => t.id === taskId);
      const now = new Date().toISOString();
      
      // Calculate time spent if task was started
      let timeSpent = task?.timeSpentSeconds || 0;
      if (task?.startedAt) {
        const startTime = new Date(task.startedAt).getTime();
        const endTime = new Date(now).getTime();
        timeSpent += Math.floor((endTime - startTime) / 1000);
      }
      
      await updateTask(taskId, { 
        status: 'done',
        completedAt: now,
        timeSpentSeconds: timeSpent,
      });
      
      // Log activity
      const persona = personas.find(p => p.id === task?.personaId);
      if (task) {
        logActivity({
          type: 'task_completed',
          taskId: task.id,
          taskTitle: task.title,
          personaName: persona?.name,
          duration: timeSpent,
        });
        if (task.personaId) {
          emitEvent('TASK_DONE', { taskId: task.id, personaId: task.personaId });
        }
      }
      
      // Play completion sound
      playSound('taskComplete');
      
      // Show success toast
      showToast(`Task "${task.title}" completed! 🎉`, 'success');
      
      // Clear dismissed recommendation if this was the recommended task
      if (dismissedRecommendation === taskId) {
        setDismissedRecommendation(null);
      }
      
      // Data auto-updates via live query
      
      // Trigger celebration animation!
      emitEvent('TASK_DONE_CELEBRATE', undefined);
    } catch (error) {
      console.error('Error marking done:', error);
    }
  }

  async function handleUnpin(taskId: string) {
    try {
      await updateTask(taskId, { pinnedToday: false });
      // Data auto-updates via live query
    } catch (error) {
      console.error('Error unpinning:', error);
    }
  }

  async function handlePin(taskId: string) {
    try {
      const pinnedCount = allTasks.filter(t => t.pinnedToday && t.status !== 'done').length;
      if (pinnedCount >= 3) {
        showToast('Top 3 already pinned. Unpin one to add another.', 'warning');
        playSound('error');
        return;
      }
      await updateTask(taskId, { pinnedToday: true });
      showToast('Pinned to Today', 'success');
    } catch (error) {
      console.error('Error pinning:', error);
      playSound('error');
      showToast('Failed to pin task', 'error');
    }
  }

  async function handleDelete(taskId: string) {
    try {
      const task = allTasks.find(t => t.id === taskId);
      await deleteTask(taskId);
      
      // Play sound
      playSound('taskDeleted');
      
      // Show toast
      if (task) {
        showToast(`Task "${task.title}" deleted`, 'success');
      }
      
      // Clear dismissed recommendation if this was the recommended task
      if (dismissedRecommendation === taskId) {
        setDismissedRecommendation(null);
      }
      
      // Data auto-updates via live query
    } catch (error) {
      console.error('Error deleting task:', error);
      playSound('error');
      showToast('Failed to delete task', 'error');
    }
  }

  async function handleStartDay() {
    try {
      const now = new Date().toISOString();
      console.log('🌅 Starting day:', now);
      
      // Persist and hydrate day state
      setDayStartedAt(now);
      setResumePrompt(null);
      setLastBreakReminderTime(0);
      setDismissedRecommendation(null);
      
      if (!settings) {
        if (!defaultPersonaId) {
          throw new Error('No default persona available to store settings.');
        }
        await createSettings(defaultPersonaId);
      }
      await updateSettings({ dayStartedAt: now });
      
      // Play sound
      playSound('dayStarted');
      
      // Trigger walk-in animation
      emitEvent('WORKDAY_START', undefined);
      
      showToast('Day started! Let\'s make it productive! 🚀', 'success');
    } catch (error) {
      console.error('Error starting day:', error);
      playSound('error');
      showToast('Failed to start day', 'error');
    }
  }

  async function handleResumeDay(startedAt: string, stale: boolean) {
    try {
      setDayStartedAt(startedAt);
      setResumePrompt(null);
      setLastBreakReminderTime(0);
      setDismissedRecommendation(null);
      
      playSound('dayStarted');
      showToast(
        stale ? 'Resumed your last session from a previous day.' : 'Resumed your workday.',
        'success'
      );
    } catch (error) {
      console.error('Error resuming day:', error);
      playSound('error');
      showToast('Failed to resume day', 'error');
    }
  }

  async function handleDiscardDay() {
    try {
      if (!settings && defaultPersonaId) {
        await createSettings(defaultPersonaId);
      }
      await updateSettings({ dayStartedAt: null });
      setDayStartedAt(null);
      setResumePrompt(null);
      setLastBreakReminderTime(0);
      setDismissedRecommendation(null);
      playSound('success');
      showToast('Ended previous day. Ready to start fresh.', 'info');
    } catch (error) {
      console.error('Error ending previous day:', error);
      playSound('error');
      showToast('Failed to end previous day', 'error');
    }
  }

  function calculateDayStats(): DayStats {
    if (!dayStartedAt) {
      return {
        totalTime: 0,
        personaStats: [],
      };
    }

    const dayStart = new Date(dayStartedAt).getTime();
    const now = new Date().getTime();
    const totalTime = Math.floor((now - dayStart) / 1000);

    const personaStats = personas.map(persona => {
      const personaTasks = allTasks.filter(t => t.personaId === persona.id);
      const completedTasks = personaTasks.filter(t => t.status === 'done');
      
      // Calculate active time (time spent on tasks)
      let activeTime = 0;
      personaTasks.forEach(task => {
        if (task.timeSpentSeconds) {
          activeTime += task.timeSpentSeconds;
        }
        // Add current working task time
        if (task.status === 'working' && task.startedAt) {
          const startTime = new Date(task.startedAt).getTime();
          activeTime += Math.floor((now - startTime) / 1000);
        }
      });

      const idleTime = Math.max(0, totalTime - activeTime);

      // Task breakdown
      const taskBreakdown = personaTasks
        .filter(t => t.startedAt) // Only tasks that were worked on
        .map(t => ({
          taskTitle: t.title,
          timeSpent: t.timeSpentSeconds || 0,
          status: t.status,
        }));

      return {
        personaId: persona.id,
        personaName: persona.name,
        activeTime,
        idleTime,
        tasksCompleted: completedTasks.length,
        taskBreakdown,
      };
    });

    return {
      totalTime,
      personaStats,
    };
  }

  async function handleEndDay() {
    const stats = calculateDayStats();
    setDayStats(stats);
    setShowEndDay(true);
    
    // Trigger meeting room animation
    emitEvent('DAILY_START', undefined);
  }

  async function handleConfirmEndDay() {
    try {
      console.log('🌇 Ending day');
      
      if (!settings && defaultPersonaId) {
        await createSettings(defaultPersonaId);
      }
      // Clear persisted day state
      await updateSettings({ dayStartedAt: null });
      setDayStartedAt(null);
      setResumePrompt(null);
      setLastBreakReminderTime(0);
      setDismissedRecommendation(null);
      
      setShowEndDay(false);
      setDayStats(null);
      
      // Play sound
      playSound('dayEnded');
      
      // Clear all timers
      setPersonaTimers(new Map());
      updateSettings({ personaTimers: null }).catch(console.error);
      
      // Exit meeting room
      emitEvent('DAILY_END', undefined);
      
      showToast('Great work today! Rest well. 😴', 'success');
    } catch (error) {
      console.error('Error ending day:', error);
      playSound('error');
      showToast('Failed to end day', 'error');
    }
  }

  function handleSetTimer(personaId: string, durationMinutes: number) {
    const endTime = Date.now() + durationMinutes * 60 * 1000;
    const newTimers = new Map(personaTimers);
    newTimers.set(personaId, {
      endTime,
      duration: durationMinutes,
      notified: false,
    });
    setPersonaTimers(newTimers);
    if (defaultPersonaId) {
      if (!settings) {
        createSettings(defaultPersonaId).catch(console.error);
      }
      updateSettings({ personaTimers: timersToRecord(newTimers) }).catch(console.error);
    }
    
    // Log activity
    const persona = personas.find(p => p.id === personaId);
    logActivity({
      type: 'timer_started',
      personaName: persona?.name,
      duration: durationMinutes * 60,
    });
    
    // Play sound
    playSound('success');
    
    // Show toast
    showToast(`⏱️ Timer set for ${durationMinutes} min (${persona?.name})`, 'success');
    
    // Trigger animation in office
    emitEvent('TIMER_START', { personaId, duration: durationMinutes });
  }

  function handleOpenTimerModal(persona: Persona) {
    setTimerPersona(persona);
    setShowSetTimer(true);
  }

  async function handleEditSave(
    taskId: string,
    updates: { title: string; note?: string; tags: string[]; dueAt?: string; pinnedToday: boolean }
  ) {
    try {
      await updateTask(taskId, updates);
      
      // Play sound
      playSound('success');
      showToast('Task updated', 'success');
      // Data auto-updates via live query
    } catch (error) {
      console.error('Error editing task:', error);
      playSound('error');
      showToast('Failed to update task', 'error');
    }
  }

  async function handleEditPersona(persona: Persona) {
    try {
      await updatePersona(persona.id, { name: persona.name, icon: persona.icon });
      
      // Play sound
      playSound('success');
      showToast('Persona updated', 'success');
      // Data auto-updates via live query
    } catch (error) {
      console.error('Error editing persona:', error);
      playSound('error');
      showToast('Failed to edit persona', 'error');
    }
  }

  async function handleDeletePersona(personaId: string) {
    try {
      await deletePersona(personaId);
      
      // Play sound
      playSound('taskDeleted');
      showToast('Persona deleted', 'success');
      // Data auto-updates via live query
    } catch (error: any) {
      playSound('error');
      if (error.message.includes('assigned tasks')) {
        // Show a better UI for reassigning - for now, show error
        showToast('Cannot delete persona with assigned tasks. Reassign tasks first.', 'error');
      } else {
        console.error('Error deleting persona:', error);
        showToast('Failed to delete persona', 'error');
      }
    }
  }

  async function handleSetDefaultPersona(personaId: string) {
    try {
      await setDefaultPersona(personaId);
      // defaultPersonaId auto-updates via live query
      
      // Play sound
      playSound('success');
      
      const persona = personas.find(p => p.id === personaId);
      showToast(`${persona?.name || 'Persona'} set as default`, 'success');
    } catch (error) {
      console.error('Error setting default persona:', error);
      playSound('error');
      showToast('Failed to set default persona', 'error');
    }
  }

  async function handleExport() {
    try {
      const data = await exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taskly-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      // Play sound
      playSound('success');
      showToast('Data exported successfully', 'success');
    } catch (error) {
      console.error('Error exporting data:', error);
      playSound('error');
      showToast('Failed to export data', 'error');
    }
  }

  async function handleImport(file: File) {
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      // Show confirm dialog
      return new Promise<void>((resolve) => {
        setConfirmDialog({
          message: 'This will replace all current data. Continue?',
          type: 'danger',
          onConfirm: async () => {
            try {
              await importData(data, 'replace');
              // Data auto-updates via live query
              setShowSettings(false);
              
              // Play sound
              playSound('success');
              showToast('Import successful! Data has been loaded.', 'success');
              setConfirmDialog(null);
              resolve();
            } catch (error) {
              console.error('Error importing data:', error);
              playSound('error');
              showToast('Failed to import data. Check file format.', 'error');
              setConfirmDialog(null);
              resolve();
            }
          },
        });
      });
    } catch (error) {
      console.error('Error parsing import file:', error);
      showToast('Failed to parse import file', 'error');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#2b2b2b] flex items-center justify-center">
        <div className="text-[#f5f0e6] font-mono text-xl">Loading office...</div>
      </div>
    );
  }

  // If in focus mode, show only that task
  if (focusTask) {
    const persona = personas.find(p => p.id === focusTask.personaId);
    if (persona) {
      return (
        <FocusMode
          task={focusTask}
          persona={persona}
          onComplete={async () => {
            await handleMarkDone(focusTask.id);
            setFocusTaskId(null);
            updateSettings({ focusTaskId: null }).catch(console.error);
            emitEvent('FOCUS_ENDED', { taskId: focusTask.id, personaId: focusTask.personaId || '', reason: 'completed' });
          }}
          onStop={async () => {
            await handleStop(focusTask.id);
            setFocusTaskId(null);
            updateSettings({ focusTaskId: null }).catch(console.error);
            emitEvent('FOCUS_ENDED', { taskId: focusTask.id, personaId: focusTask.personaId || '', reason: 'stopped' });
          }}
        />
      );
    }
  }

  // If focused on a persona, show their personal office
  if (focusedPersona) {
    const personaTasks = allTasks.filter(t => t.personaId === focusedPersona.id);
    const activeTimer = personaTimers.get(focusedPersona.id);
    
    return (
      <PersonalOffice
        persona={focusedPersona}
        tasks={personaTasks}
        activeTimer={activeTimer}
        onExit={() => setFocusedPersona(null)}
        onStartTask={handleStartWorking}
        onCompleteTask={handleMarkDone}
        onSetTimer={(durationMinutes) => handleSetTimer(focusedPersona.id, durationMinutes)}
      />
    );
  }

  // Handle quick triage with position tracking
  const handleQuickTriage = (task: Task, event: React.MouseEvent) => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    // Position dropdown to the right of the clicked element, or left if not enough space
    const x = rect.right + 10;
    const y = rect.top;
    // Ensure it doesn't go off screen
    const finalX = x + 320 > window.innerWidth ? rect.left - 330 : x;
    const finalY = y + 400 > window.innerHeight ? window.innerHeight - 420 : y;
    setQuickTriageTask({
      task,
      position: { x: finalX, y: finalY },
    });
  };

  return (
    <div className="h-screen w-screen bg-[#2b2b2b] overflow-hidden flex flex-col">
      {/* Top Bar */}
      <div className="flex-shrink-0 flex items-center justify-between p-2 border-b-2 border-[#6b5b4f] bg-[#2a1f1b]">
        <div className="flex items-center gap-2">
          {/* Start/End Day Button */}
          {!dayStartedAt ? (
            <button
              onClick={handleStartDay}
              className="border-2 text-[#f5f0e6] px-3 py-1 font-mono font-bold text-sm transition-all"
              style={{
                imageRendering: 'pixelated',
                backgroundColor: '#4a7c3f',
                borderColor: '#6faf5f',
              }}
            >
              🌅 START
            </button>
          ) : (
            <button
              onClick={handleEndDay}
              className="border-2 text-[#f5f0e6] px-3 py-1 font-mono font-bold text-sm transition-all"
              style={{
                imageRendering: 'pixelated',
                backgroundColor: '#a94a2f',
                borderColor: '#d97a5f',
              }}
            >
              🌇 END DAY
            </button>
          )}

          {/* Today View Toggle */}
          <button
            onClick={() => {
              console.log('Show Today button clicked, current state:', showTodaySidebar);
              playSound('click');
              setShowTodaySidebar(!showTodaySidebar);
              console.log('New state will be:', !showTodaySidebar);
            }}
            className="px-3 py-1 bg-[#4a3d32] border-2 border-[#6b5b4f] text-[#f5f0e6] font-mono font-bold text-sm hover:bg-[#5a4d42] transition-all"
          >
            {showTodaySidebar ? '📅 Hide Today' : '📅 Show Today'}
          </button>

          {/* Inbox Badge */}
          {inboxTasks.length > 0 && (
            <div className="bg-[#c95a3f] border-2 border-[#d4a574] px-3 py-1 font-mono font-bold text-sm text-[#f5f0e6]">
              📥 {inboxTasks.length} in Inbox
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Menu Button */}
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="bg-[#4a3d32] border-2 border-[#d4a574] text-[#f5f0e6] px-3 py-1 font-mono font-bold text-sm hover:bg-[#5a4d42] transition-all"
            style={{
              imageRendering: 'pixelated',
            }}
          >
            {showMenu ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Inbox Sidebar */}
        <div className="w-80 flex-shrink-0 border-r-2 border-[#6b5b4f] bg-[#2a1f1b] flex flex-col">
          <div className="flex-shrink-0 p-3 border-b-2 border-[#6b5b4f]">
            <h3 className="text-[#d4a574] font-mono font-bold text-lg">
              📥 Inbox ({inboxTasks.length})
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <InboxPanel
              tasks={inboxTasks}
              personas={personas}
              onQuickAssign={handleQuickAssignInbox}
              onUpdateTags={handleInlineTagsUpdate}
              onTriage={(task) => setTaskToTriage(task)}
              onAddTask={() => setShowAddTask(true)}
            />
          </div>
        </div>

        {/* Office - Main Content (Center) */}
        <div className="flex-1 relative flex items-center justify-center bg-[#2b2b2b]">
          {showOffice && (
            <RetroOffice 
              personas={personas} 
              tasks={allTasks}
              inboxCount={inboxTasks.length}
              dayStartedAt={dayStartedAt}
              focusedPersona={focusedPersona}
              onPersonaClick={(persona) => setFocusedPersona(persona)}
              onExitFocus={() => setFocusedPersona(null)}
              onAddTask={() => setShowAddTask(true)}
              onOpenToday={() => setShowTodaySidebar(!showTodaySidebar)}
              onOpenAllTasks={() => setShowAllTasks(true)}
              onOpenSettings={() => setShowSettings(true)}
              onDropOnPersona={handleDropOnPersona}
              onDailyClick={() => {
                if (!inMeetingRoom) {
                  emitEvent('DAILY_START', undefined);
                  setInMeetingRoom(true);
                } else {
                  setShowDaily(true);
                }
              }}
            />
          )}
        </div>

        {/* Today View - Optional Right Sidebar */}
        {showTodaySidebar && (
          <div 
            className="w-full md:w-96 flex-shrink-0 border-l-2 border-[#6b5b4f] bg-[#2a1f1b] flex flex-col h-full z-20 relative md:static fixed inset-y-0 right-0 shadow-2xl md:shadow-none"
            onDragOver={(e) => {
              e.preventDefault();
            }}
          >
            <div className="flex-shrink-0 p-3 border-b-2 border-[#6b5b4f] flex items-center justify-between">
              <h3 className="text-[#d4a574] font-mono font-bold text-lg">
                📅 Today
              </h3>
              <button
                onClick={() => setShowTodaySidebar(false)}
                className="text-[#f5f0e6] hover:text-[#d4a574] text-xl font-bold w-6 h-6 flex items-center justify-center"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden">
              <TodayView
                personas={personas}
                tasks={allTasks}
                onStartWorking={handleStartWorking}
                onStop={handleStop}
                onMarkDone={handleMarkDone}
                onUnpin={handleUnpin}
                onPin={handlePin}
                onEdit={(task) => setTaskToEdit(task)}
                onDelete={handleDelete}
                onDropOnPersona={handleDropOnPersona}
                activeTimers={personaTimers}
              />
            </div>
          </div>
        )}
      </div>

      {/* Quick Add - Fixed at bottom */}
      <div className="flex-shrink-0 p-2 border-t-2 border-[#6b5b4f] bg-[#2a1f1b]">
        <div className="max-w-4xl mx-auto">
          <div className="relative">
            <input
              type="text"
              value={quickAddInput}
              onChange={(e) => setQuickAddInput(e.target.value)}
              onKeyPress={handleQuickAdd}
              placeholder="⚡ Quick add task... (Enter) or press A"
              className="w-full bg-[#4a3d32] border-2 border-[#6b5b4f] rounded px-4 py-2 pr-20 text-[#f5f0e6] font-mono text-sm focus:outline-none focus:border-[#d4a574] placeholder-[#6b5b4f] transition-all"
            />
            {quickAddInput && (
              <button
                onClick={async () => {
                  if (quickAddInput.trim()) {
                    await handleAddTask(quickAddInput.trim());
                    setQuickAddInput('');
                  }
                }}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 retro-button text-xs py-1"
              >
                Add
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Toast Notifications */}
      <ToastContainer />

      {/* Keyboard Shortcuts Help */}
      {showKeyboardHelp && (
        <KeyboardShortcutsHelp onClose={() => setShowKeyboardHelp(false)} />
      )}

      {/* Smart Recommendation Widget */}
      {dayStartedAt && (() => {
        const recommendation = getNextTaskRecommendation(allTasks, personas);
        if (!recommendation || dismissedRecommendation === recommendation.task.id) return null;
        
        return (
          <div className="fixed top-16 right-4 z-50 bg-[#2a1f1b] border-3 border-[#d4a574] px-4 py-3 max-w-md shadow-xl"
            style={{ imageRendering: 'pixelated' }}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="text-[#d4a574] font-mono font-bold text-sm">
                🎯 RECOMMENDED NEXT TASK
              </div>
              <button
                onClick={() => {
                  setDismissedRecommendation(recommendation.task.id);
                  playSound('click');
                }}
                className="text-[#f5f0e6] hover:text-[#d4a574] text-xl font-bold w-6 h-6 flex items-center justify-center -mt-1 -mr-1"
                title="Dismiss recommendation"
              >
                ×
              </button>
            </div>
            <div className="text-[#f5f0e6] font-mono font-bold mb-1">
              {recommendation.task.title}
            </div>
            <div className="text-[#d4a574] text-xs font-mono mb-2">
              {recommendation.persona.icon} {recommendation.persona.name}
            </div>
            <div className="flex flex-wrap gap-1 mb-3">
              {recommendation.reasons.map((reason, i) => (
                <span key={i} className="text-xs bg-[#4a3d32] text-[#f5f0e6] px-2 py-0.5 rounded font-mono">
                  {reason}
                </span>
              ))}
            </div>
            <button
              onClick={() => handleStartWorking(recommendation.task.id, true)}
              className="retro-button w-full text-sm"
            >
              ▶️ Start Now
            </button>
          </div>
        );
      })()}

      {/* Retro Game Menu Overlay */}
      {showMenu && (
        <div className="fixed inset-0 bg-black bg-opacity-80 z-40 flex items-center justify-center">
          <div className="bg-[#2a1f1b] border-4 border-[#d4a574] p-8 max-w-md w-full shadow-2xl">
            <h2 className="text-2xl font-bold text-[#d4a574] font-mono text-center mb-6 tracking-wider">
              ⚡ AGENT OFFICE ⚡
            </h2>
            <div className="space-y-3">
              <button
                onClick={() => {
                  setShowAddTask(true);
                  setShowMenu(false);
                }}
                className="w-full retro-button text-left px-4 py-3 flex items-center gap-3"
              >
                <span className="text-xl">➕</span> Add Task <kbd className="ml-auto bg-[#1a1410] px-2 py-1 rounded text-xs">A</kbd>
              </button>
              <button
                onClick={() => {
                  if (inboxTasks.length > 0) {
                    setShowBatchTriage(true);
                    setShowMenu(false);
                  }
                }}
                disabled={inboxTasks.length === 0}
                className="w-full retro-button text-left px-4 py-3 flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="text-xl">📦</span> Batch Triage <kbd className="ml-auto bg-[#1a1410] px-2 py-1 rounded text-xs">B</kbd>
              </button>
              <button
                onClick={() => {
                  setShowTodaySidebar(!showTodaySidebar);
                  setShowMenu(false);
                }}
                className="w-full retro-button text-left px-4 py-3 flex items-center gap-3"
              >
                <span className="text-xl">📅</span> Today View <kbd className="ml-auto bg-[#1a1410] px-2 py-1 rounded text-xs">T</kbd>
              </button>
              <button
                onClick={() => {
                  setShowAllTasks(true);
                  setShowMenu(false);
                }}
                className="w-full retro-button text-left px-4 py-3 flex items-center gap-3"
              >
                <span className="text-xl">📋</span> All Tasks
              </button>
              <button
                onClick={() => {
                  if (!inMeetingRoom) {
                    emitEvent('DAILY_START', undefined);
                    setInMeetingRoom(true);
                    setShowMenu(false);
                  } else {
                    setShowDaily(true);
                    setShowMenu(false);
                  }
                }}
                className="w-full retro-button text-left px-4 py-3 flex items-center gap-3"
              >
                <span className="text-xl">🎪</span> Daily Standup <kbd className="ml-auto bg-[#1a1410] px-2 py-1 rounded text-xs">D</kbd>
              </button>
              <button
                onClick={() => {
                  setShowActivityLog(true);
                  setShowMenu(false);
                }}
                className="w-full retro-button text-left px-4 py-3 flex items-center gap-3"
              >
                <span className="text-xl">📜</span> Activity Log
              </button>
              <button
                onClick={() => {
                  setShowSettings(true);
                  setShowMenu(false);
                }}
                className="w-full retro-button text-left px-4 py-3 flex items-center gap-3"
              >
                <span className="text-xl">⚙️</span> Settings
              </button>
            </div>
            <div className="mt-6 pt-4 border-t border-[#d4a574]/30 text-center text-xs text-[#d4a574] font-mono space-y-1">
              <div>Press <kbd className="bg-[#1a1410] px-2 py-1 rounded">M</kbd> to toggle menu</div>
              <div>Press <kbd className="bg-[#1a1410] px-2 py-1 rounded">ESC</kbd> to close dialogs</div>
            </div>
          </div>
        </div>
      )}
      
      {/* Modals */}
      {showAddTask && (
        <AddTaskModal
          onClose={() => setShowAddTask(false)}
          onAdd={handleAddTask}
          personas={personas}
          defaultPersonaId={defaultPersonaId}
        />
      )}
      
      {/* Quick Triage Dropdown */}
      {quickTriageTask && (
        <QuickTriageDropdown
          task={quickTriageTask.task}
          personas={personas}
          existingTags={allTags}
          defaultPersonaId={defaultPersonaId}
          onSave={handleTriageSave}
          onClose={() => setQuickTriageTask(null)}
          position={quickTriageTask.position}
        />
      )}

      {/* Full Triage Modal (fallback) */}
      {taskToTriage && (
        <TriageModal
          task={taskToTriage}
          personas={personas}
          existingTags={allTags}
          onClose={() => setTaskToTriage(null)}
          onSave={handleTriageSave}
        />
      )}

      {/* Today Modal - kept for backward compatibility but TodayView is now default */}
      {showToday && (
        <TodayModal
          personas={personas}
          tasks={allTasks}
          onClose={() => setShowToday(false)}
          onStartWorking={handleStartWorking}
          onStop={handleStop}
          onMarkDone={handleMarkDone}
          onUnpin={handleUnpin}
        />
      )}

      {showAllTasks && (
        <AllTasksModal
          personas={personas}
          tasks={allTasks}
          onClose={() => setShowAllTasks(false)}
          onTriage={(task) => {
            setShowAllTasks(false);
            setTaskToTriage(task);
          }}
          onStartWorking={handleStartWorking}
          onStop={handleStop}
          onMarkDone={handleMarkDone}
          onEdit={(task) => {
            setShowAllTasks(false);
            setTaskToEdit(task);
          }}
          onDelete={handleDelete}
          onPin={handlePin}
          onUnpin={handleUnpin}
        />
      )}

      {taskToEdit && (
        <EditTaskModal
          task={taskToEdit}
          personas={personas}
          existingTags={allTags}
          onClose={() => setTaskToEdit(null)}
          onSave={handleEditSave}
        />
      )}

      {showSettings && (
        <SettingsModal
          personas={personas}
          defaultPersonaId={defaultPersonaId}
          onClose={() => setShowSettings(false)}
          onEditPersona={handleEditPersona}
          onDeletePersona={handleDeletePersona}
          onSetDefault={handleSetDefaultPersona}
          onExport={handleExport}
          onImport={handleImport}
        />
      )}

      {showBatchTriage && (
        <BatchTriageModal
          tasks={inboxTasks}
          personas={personas}
          onClose={() => setShowBatchTriage(false)}
          onBatchAssign={handleBatchAssign}
        />
      )}

      {showDaily && (
        <DailyStandupModal
          personas={personas}
          tasks={allTasks}
          onClose={() => {
            setShowDaily(false);
            setInMeetingRoom(false);
            emitEvent('DAILY_END', undefined);
          }}
          onStartWorking={handleStartWorking}
          onPin={handlePin}
          onUnpin={handleUnpin}
        />
      )}

      {showEndDay && dayStats && (
        <EndDayModal
          stats={dayStats}
          onClose={() => setShowEndDay(false)}
          onConfirmEndDay={handleConfirmEndDay}
        />
      )}

      {showActivityLog && (
        <ActivityLogModal
          onClose={() => setShowActivityLog(false)}
        />
      )}

      {showSetTimer && timerPersona && (
        <SetTimerModal
          persona={timerPersona}
          onClose={() => {
            setShowSetTimer(false);
            setTimerPersona(null);
          }}
          onSetTimer={handleSetTimer}
        />
      )}

      {/* Resume previous day prompt */}
      {resumePrompt && (
        <ConfirmDialog
          message={`Resume your last workday from ${new Date(resumePrompt.startedAt).toLocaleString()}${resumePrompt.stale ? ' (previous day)' : ''}?`}
          onConfirm={() => handleResumeDay(resumePrompt.startedAt, resumePrompt.stale)}
          onCancel={handleDiscardDay}
          confirmText="Resume"
          cancelText="End Day"
          type="warning"
        />
      )}

      {/* Confirm Dialog */}
      {confirmDialog && (
        <ConfirmDialog
          message={confirmDialog.message}
          onConfirm={confirmDialog.onConfirm}
          onCancel={() => setConfirmDialog(null)}
          type={confirmDialog.type || 'info'}
        />
      )}

      {/* Break Reminder */}
      {showBreakReminder && (
        <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-60">
          <div className="bg-[#2a1f1b] border-4 border-[#d4a574] p-8 max-w-md shadow-2xl animate-bounce">
            <div className="text-center mb-4">
              <div className="text-6xl mb-3">☕</div>
              <h2 className="text-2xl font-bold text-[#d4a574] font-mono mb-2">
                TIME FOR A BREAK!
              </h2>
              <p className="text-[#f5f0e6] font-mono text-sm mb-4">
                You've been working hard for 2 hours.
                <br />
                Take a 10-15 minute break to recharge! 🌟
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowBreakReminder(false)}
                className="flex-1 retro-button"
              >
                Later
              </button>
              <button
                onClick={() => {
                  setShowBreakReminder(false);
                  // Could trigger a break timer here
                }}
                className="flex-1 bg-green-700 border-3 text-[#f5f0e6] font-mono font-bold px-4 py-2 hover:bg-green-600 transition-all uppercase"
              >
                Take Break
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
