import React, { useEffect } from "react";
import { X } from "lucide-react";

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 560 }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="modal-card stack-md" style={{ maxWidth }}>
        {(title || onClose) && (
          <div className="row-between">
            <div>
              {title && <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>{title}</h2>}
              {subtitle && (
                <div style={{ fontSize: 12.5, color: "var(--text-secondary)", marginTop: 2 }}>
                  {subtitle}
                </div>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={onClose}
                aria-label="Close modal"
              >
                <X size={16} strokeWidth={1.6} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
