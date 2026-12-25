import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismiss = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-2xl shadow-card border text-sm font-medium animate-fade-in ${
              t.type === 'error'
                ? 'bg-red-50 text-red-900 border-red-200'
                : t.type === 'info'
                ? 'bg-amber-50 text-amber-900 border-amber-200'
                : 'bg-forest-700 text-white border-forest-800'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
            ) : t.type === 'info' ? (
              <Info className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-sunset-400 mt-0.5" />
            )}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button onClick={() => dismiss(t.id)} className="opacity-70 hover:opacity-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
