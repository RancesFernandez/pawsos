import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import "./Toast.css";

const ToastContext = createContext({ toast: () => {}, confirm: async () => false });
export const useToast = () => useContext(ToastContext);

const icons = { success: CheckCircle2, error: AlertTriangle, info: Info };

/** Avisos no bloqueantes y diálogo de confirmación accesible (reemplazan alert/confirm). */
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const [dialog, setDialog] = useState(null);
  const counter = useRef(0);

  const dismiss = useCallback((id) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const toast = useCallback(
    (message, type = "success", duration = 4200) => {
      if (!message) return;
      const id = ++counter.current;
      setItems((list) => [...list.slice(-3), { id, message, type }]);
      if (duration) window.setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );
  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        const opts = typeof options === "string" ? { message: options } : options;
        setDialog({ ...opts, resolve });
      }),
    [],
  );
  const close = (answer) => {
    dialog?.resolve(answer);
    setDialog(null);
  };
  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" role="region" aria-label="Notificaciones" aria-live="polite">
        {items.map((t) => {
          const Icon = icons[t.type] || Info;
          return (
            <div key={t.id} className={`toast toast-${t.type}`} role={t.type === "error" ? "alert" : "status"}>
              <Icon size={18} />
              <span>{t.message}</span>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Cerrar aviso">
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
      {dialog && (
        <div className="confirm-backdrop" onClick={() => close(false)}>
          <div
            className="confirm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === "Escape" && close(false)}
          >
            <h3 id="confirm-title">{dialog.title || "¿Confirmás?"}</h3>
            <p>{dialog.message}</p>
            <div className="confirm-actions">
              <button type="button" className="secondary-button" onClick={() => close(false)} autoFocus>
                {dialog.cancelLabel || "Cancelar"}
              </button>
              <button
                type="button"
                className={dialog.danger ? "danger-button" : "primary-button"}
                onClick={() => close(true)}
              >
                {dialog.confirmLabel || "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}
