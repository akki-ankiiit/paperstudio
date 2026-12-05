import { useRef } from "react";
import useDialog from "../../hooks/useDialog";

export default function Confirm({ title, message, confirmLabel = "Delete", onConfirm, onCancel }) {
  const ref = useRef(null);
  useDialog(ref, { onClose: onCancel, initialFocus: "[data-cancel]" });

  return (
    <div className="confirm-scrim" onClick={onCancel}>
      <div
        className="confirm"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        ref={ref}
        onClick={e => e.stopPropagation()}
      >
        <h3>{title}</h3>
        {message && <p>{message}</p>}
        <div className="confirm-actions">
          <button type="button" data-cancel onClick={onCancel}>Cancel</button>
          <button type="button" className="danger" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
