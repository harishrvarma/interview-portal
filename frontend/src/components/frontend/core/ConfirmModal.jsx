
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from './Button';

export default function ConfirmModal({
  show,
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel = "Yes, Submit",
  cancelLabel = "No, Cancel",
  confirmVariant = "primary",
  widthClass = "max-w-sm"
}) {
  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm"
        onClick={onCancel}
      ></div>

      {/* Content Card */}
      <div className={`relative ${widthClass} w-full bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 space-y-4 shadow-2xl overflow-hidden z-50`}>
        <div className="absolute top-[-30%] right-[-10%] h-64 w-64 bg-orange-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="space-y-1.5">
          <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-orange-500" />
            {title}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            {message}
          </p>
        </div>

        <div className="flex gap-3 pt-1">
          <Button
            onClick={onCancel}
            variant="secondary"
            className="flex-1 font-bold rounded-xl"
          >
            {cancelLabel}
          </Button>
          <Button
            onClick={onConfirm}
            variant={confirmVariant}
            className="flex-1 font-bold rounded-xl shadow-md shadow-orange-500/15"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
