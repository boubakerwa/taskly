export type AnimationPriority = 'must' | 'nice';

export interface AnimationQueueTask {
  name: string;
  priority: AnimationPriority;
  run: () => Promise<void>;
  coalesceKey?: string;
}

export interface AnimationQueue {
  enqueue: (task: AnimationQueueTask) => void;
  clear: () => void;
  size: () => number;
  isRunning: () => boolean;
}

export function sleep(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms));
}

export function createAnimationQueue(): AnimationQueue {
  const must: AnimationQueueTask[] = [];
  const nice: AnimationQueueTask[] = [];
  const coalesceKeys = new Set<string>();
  let running = false;
  let cleared = false;

  const pickNext = () => {
    if (must.length > 0) return must.shift()!;
    if (nice.length > 0) return nice.shift()!;
    return null;
  };

  const runLoop = async () => {
    if (running) return;
    running = true;
    cleared = false;
    try {
      while (true) {
        const next = pickNext();
        if (!next) break;
        if (cleared) break;

        if (next.coalesceKey) coalesceKeys.delete(next.coalesceKey);

        try {
          await next.run();
        } catch {
          // Keep going; animation failures should not break the app.
        }
      }
    } finally {
      running = false;
    }
  };

  return {
    enqueue(task) {
      if (task.coalesceKey && coalesceKeys.has(task.coalesceKey)) return;
      if (task.coalesceKey) coalesceKeys.add(task.coalesceKey);
      if (task.priority === 'must') must.push(task);
      else nice.push(task);
      runLoop();
    },
    clear() {
      must.length = 0;
      nice.length = 0;
      coalesceKeys.clear();
      cleared = true;
    },
    size() {
      return must.length + nice.length;
    },
    isRunning() {
      return running;
    },
  };
}

