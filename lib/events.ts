// Simple global event bus for UI/animation events

type EventMap = {
  WORKDAY_START: void;
  DAILY_START: void;
  DAILY_END: void;
  TASK_DELIVER: { personaId: string; taskId: string };
  INBOX_FLASH: void;
  TASK_DONE_CELEBRATE: void;
  TIMER_START: { personaId: string; duration: number };
  TIMER_COMPLETE: { personaId: string };
  TASK_CREATED: { taskId: string; status: 'inbox' | 'queued' };
  TASK_TRIAGED: { taskId: string; personaId: string };
  TASK_STARTED: { taskId: string; personaId: string };
  TASK_DONE: { taskId: string; personaId: string };
  FOCUS_STARTED: { taskId: string; personaId: string };
  FOCUS_ENDED: { taskId: string; personaId: string; reason: 'completed' | 'stopped' | 'exited' };
};

type EventKey = keyof EventMap;
type Listener<K extends EventKey> = (payload: EventMap[K]) => void;

const listeners: { [K in EventKey]: Set<Listener<K>> } = {
  WORKDAY_START: new Set(),
  DAILY_START: new Set(),
  DAILY_END: new Set(),
  TASK_DELIVER: new Set(),
  INBOX_FLASH: new Set(),
  TASK_DONE_CELEBRATE: new Set(),
  TIMER_START: new Set(),
  TIMER_COMPLETE: new Set(),
  TASK_CREATED: new Set(),
  TASK_TRIAGED: new Set(),
  TASK_STARTED: new Set(),
  TASK_DONE: new Set(),
  FOCUS_STARTED: new Set(),
  FOCUS_ENDED: new Set(),
};

export function emitEvent<K extends EventKey>(key: K, payload: EventMap[K]) {
  listeners[key].forEach(listener => listener(payload));
}

export function subscribeEvent<K extends EventKey>(key: K, listener: Listener<K>): () => void {
  listeners[key].add(listener);
  return () => {
    listeners[key].delete(listener);
  };
}
