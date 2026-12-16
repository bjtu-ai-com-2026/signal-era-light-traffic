export interface ToastQueue<T> {
  readonly current: T | null;
  readonly pending: number;
  push(item: T): T | null;
  dismiss(): T | null;
  clear(): void;
}

/** 空闲时直接展示，忙碌时才排队——避免首个提示既展示又入队而重复弹出。 */
export function createToastQueue<T>(): ToastQueue<T> {
  let current: T | null = null;
  const waiting: T[] = [];

  return {
    get current() {
      return current;
    },
    get pending() {
      return waiting.length;
    },
    push(item: T): T | null {
      if (current === null) {
        current = item;
        return item;
      }
      waiting.push(item);
      return null;
    },
    dismiss(): T | null {
      current = waiting.shift() ?? null;
      return current;
    },
    clear(): void {
      current = null;
      waiting.length = 0;
    },
  };
}