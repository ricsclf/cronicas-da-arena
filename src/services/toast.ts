export type ToastTone = "info" | "success" | "warn" | "error";

export interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

export function createToastService() {
  let nextId = 1;
  let items: ToastItem[] = [];
  const listeners = new Set<() => void>();
  const timers = new Map<number, ReturnType<typeof setTimeout>>();

  function notify() {
    listeners.forEach((cb) => {
      try {
        cb();
      } catch {
        // isolate subscriber errors
      }
    });
  }

  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot(): ToastItem[] {
      return items;
    },
    show(message: string, tone: ToastTone = "info", durationMs = 3600): number {
      const id = nextId++;
      items = [...items.slice(-3), { id, message, tone }];
      notify();
      const handle = setTimeout(() => {
        this.dismiss(id);
      }, durationMs);
      timers.set(id, handle);
      return id;
    },
    dismiss(id: number): void {
      const t = timers.get(id);
      if (t) {
        clearTimeout(t);
        timers.delete(id);
      }
      if (!items.some((item) => item.id === id)) return;
      items = items.filter((item) => item.id !== id);
      notify();
    },
    clear(): void {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
      items = [];
      notify();
    },
  };
}

export const toastService = createToastService();
