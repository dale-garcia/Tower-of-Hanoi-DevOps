import React from "react";

export default function ConfirmDialog({
  message,
  onConfirm,
  onCancel,
  confirmLabel = "YES",
  cancelLabel = "CANCEL",
}) {
  return (
    <div className="confirm-overlay" onClick={onCancel}>
      <div className="confirm-box" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-text">{message}</div>
        <div className="confirm-buttons">
          <button className="btn" onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button className="btn btn-ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
