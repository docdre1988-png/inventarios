import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useVestia } from '../../context/VestiaContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useVestia();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[60] flex max-w-sm flex-col gap-2">
      {toasts.map((toast) => {
        const styles =
          toast.type === 'error'
            ? 'border-rose-200 bg-rose-50 text-rose-900'
            : toast.type === 'info'
            ? 'border-sky-200 bg-sky-50 text-sky-900'
            : 'border-emerald-200 bg-emerald-50 text-emerald-900';

        const Icon =
          toast.type === 'error'
            ? AlertCircle
            : toast.type === 'info'
            ? Info
            : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-lg ${styles}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1 text-sm font-medium">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded p-0.5 opacity-60 hover:opacity-100"
              aria-label="Cerrar notificación"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
