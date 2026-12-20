import { useEffect, type ReactNode } from "react";
import { Button } from "@components/Button";

export interface ModalProps {
  open: boolean;
  title: string;
  onClose?: () => void;
  ornate?: boolean;
  sigil?: string;
  className?: string;
  children: ReactNode;
}

export function Modal({ open, title, onClose, ornate = false, sigil = "♔", className = "", children }: ModalProps) {
  useEffect(() => {
    if (!open || !onClose) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape" && !ev.defaultPrevented) {
        ev.preventDefault();
        ev.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="g5c-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className={`g5c-modal-card ${ornate ? "is-ornate" : ""} ${className}`.trim()}>
        {ornate ? (
          <>
            <div className="g5c-modal-sigil" aria-hidden="true">
              {sigil}
            </div>
            <h2 className="g5c-modal-title">{title}</h2>
          </>
        ) : (
          <div className="g5c-modal-head">
            <h2 className="g5c-modal-title">{title}</h2>
            {onClose && (
              <Button variant="ghost" size="sm" onClick={onClose} aria-label="Fechar modal">
                ✕
              </Button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  body: string;
  detail?: string;
  confirmLabel: string;
  cancelLabel: string;
  confirmVariant?: "danger" | "gold" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  body,
  detail,
  confirmLabel,
  cancelLabel,
  confirmVariant = "danger",
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel} ornate sigil="⚔">
      <p className="g5c-modal-copy">{body}</p>
      {detail && <div className="g5c-modal-detail">{detail}</div>}
      <div className="g5c-modal-actions">
        <Button variant="primary" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={confirmVariant} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
