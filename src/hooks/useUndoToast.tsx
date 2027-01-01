import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

interface ToastState {
  id: number;
  message: string;
  onUndo?: () => void | Promise<void>;
  tone: 'default' | 'success' | 'danger';
}

interface UndoToastContextValue {
  toast: ToastState | null;
  showToast: (
    message: string,
    options?: { onUndo?: () => void | Promise<void>; tone?: ToastState['tone']; durationMs?: number }
  ) => void;
  dismissToast: () => void;
  triggerUndo: () => Promise<void>;
}

const UndoToastContext = createContext<UndoToastContextValue | null>(null);

export function UndoToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | null>(null);
  const idRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  const showToast: UndoToastContextValue['showToast'] = useCallback(
    (message, options = {}) => {
      clearTimer();
      const id = ++idRef.current;
      const durationMs = options.durationMs ?? (options.onUndo ? 8000 : 3500);
      setToast({
        id,
        message,
        onUndo: options.onUndo,
        tone: options.tone ?? 'default',
      });
      timerRef.current = window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
        timerRef.current = null;
      }, durationMs);
    },
    [clearTimer]
  );

  const triggerUndo = useCallback(async () => {
    if (!toast?.onUndo) return;
    const action = toast.onUndo;
    dismissToast();
    await action();
  }, [toast, dismissToast]);

  return (
    <UndoToastContext.Provider value={{ toast, showToast, dismissToast, triggerUndo }}>
      {children}
    </UndoToastContext.Provider>
  );
}

export function useUndoToast(): UndoToastContextValue {
  const ctx = useContext(UndoToastContext);
  if (!ctx) {
    throw new Error('useUndoToast doit être utilisé dans UndoToastProvider');
  }
  return ctx;
}
