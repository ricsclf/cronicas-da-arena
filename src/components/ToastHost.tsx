import { useSyncExternalStore } from "react";
import { toastService } from "@services/toast";

export function ToastHost() {
  const items = useSyncExternalStore(toastService.subscribe, toastService.getSnapshot);
  if (!items.length) return null;

  return (
    <div className="g5c-toast-host" aria-live="polite" aria-label="Notificações">
      {items.map((item) => (
        <div key={item.id} className={`g5c-toast g5c-toast--${item.tone}`} role="status">
          <span>{item.message}</span>
          <button
            type="button"
            className="g5c-toast-close"
            onClick={() => toastService.dismiss(item.id)}
            aria-label="Fechar notificação"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
