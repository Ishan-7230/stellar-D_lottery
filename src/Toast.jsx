import { useState, useCallback } from 'react';
import { CheckCircle, XCircle, Info } from 'lucide-react';

let _setToasts = null;
let _nextId    = 0;

export const useToasts = () => {
  const [toasts, setToasts] = useState([]);
  _setToasts = setToasts;

  const dismiss = useCallback((id) => {
    setToasts(t => t.filter(x => x.id !== id));
  }, []);

  return { toasts, dismiss };
};

const push = (toast) => {
  if (!_setToasts) return;
  const id = ++_nextId;
  const item = { ...toast, id };
  _setToasts(t => [item, ...t].slice(0, 5));
  setTimeout(() => {
    _setToasts(t => t.filter(x => x.id !== id));
  }, toast.duration || 5000);
};

export const toast = {
  success: (title, msg, opts) => push({ type: 'success', title, msg, ...opts }),
  error:   (title, msg, opts) => push({ type: 'error',   title, msg, ...opts }),
  info:    (title, msg, opts) => push({ type: 'info',    title, msg, ...opts }),
};

const ICON_MAP = {
  success: <CheckCircle size={18} color="var(--col-success)" />,
  error:   <XCircle    size={18} color="var(--col-danger)"  />,
  info:    <Info       size={18} color="var(--col-primary)" />,
};

export function ToastContainer({ toasts, dismiss }) {
  return (
    <div className="toast-container">
      {toasts.map(t => (
        <div
          key={t.id}
          className={`toast toast-${t.type}`}
          onClick={() => dismiss(t.id)}
          role="alert"
          style={{ cursor: 'pointer' }}
        >
          <span className="toast-icon">{ICON_MAP[t.type]}</span>
          <div className="toast-body">
            <div className="toast-title">{t.title}</div>
            {t.msg && <div className="toast-msg">{t.msg}</div>}
            {t.link && (
              <a
                href={t.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={e => e.stopPropagation()}
                style={{ fontSize: '0.75rem', color: 'var(--col-primary)' }}
              >
                View on Stellar Expert ↗
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
