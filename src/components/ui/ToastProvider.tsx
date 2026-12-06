"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "motion/react";

interface ToastItem {
  id: string;
  title: string;
  subtitle?: string;
}

interface ToastContextValue {
  notify: (title: string, subtitle?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}

/**
 * Sistema de notificaciones apilables con `AnimatePresence mode="popLayout"`
 * y gesto `drag="x"` para descartar deslizando hacia la derecha.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (title: string, subtitle?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, subtitle }]);
      setTimeout(() => dismiss(id), 3500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}

      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col gap-2.5 sm:right-auto sm:bottom-6 sm:left-6 sm:w-full sm:max-w-xs"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: -80, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              drag="x"
              dragConstraints={{ left: -200, right: 0 }}
              dragElastic={0.15}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70 || info.velocity.x < -300) {
                  dismiss(toast.id);
                }
              }}
              className="pointer-events-auto cursor-grab rounded-2xl border border-crema/15 bg-espresso px-5 py-4 text-crema shadow-xl active:cursor-grabbing"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-serif text-lg italic leading-tight">
                    {toast.title}
                  </p>
                  {toast.subtitle && (
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-caramel">
                      {toast.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  className="font-mono text-xs text-crema/50 transition-colors hover:text-crema"
                  aria-label="Descartar notificación"
                >
                  ✕
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
