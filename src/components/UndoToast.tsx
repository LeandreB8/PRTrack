import { RotateCcw, X } from 'lucide-react';
import { useUndoToast } from '../hooks/useUndoToast';

export function UndoToast() {
  const { toast, dismissToast, triggerUndo } = useUndoToast();

  if (!toast) return null;

  const toneClass =
    toast.tone === 'success'
      ? 'bg-emerald-900 text-emerald-50'
      : toast.tone === 'danger'
        ? 'bg-rose-900 text-rose-50'
        : 'bg-slate-900 text-white dark:bg-slate-800';

  return (
    <div className="pointer-events-none fixed right-0 bottom-20 left-0 z-40 flex justify-center px-4">
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-xl ${toneClass}`}
      >
        <span className="text-sm font-medium">{toast.message}</span>
        <div className="flex shrink-0 items-center gap-2">
          {toast.onUndo && (
            <button
              type="button"
              onClick={triggerUndo}
              className="flex items-center gap-1 rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-orange-400"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Annuler
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            className="rounded-lg p-1 text-white/70 transition hover:bg-white/10 hover:text-white"
            aria-label="Fermer la notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
