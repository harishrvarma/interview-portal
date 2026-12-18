import { createPortal } from "react-dom";
import Button from "@/components/backend/core/Button";
import { AlertCircle } from "lucide-react";

export default function AlertModal({
  show,
  title = "Alert",
  message = "",
  onClose,
  closeLabel = "OK",
  maxWidth = "max-w-lg"
}) {
  if (!show) return null;

  return createPortal(
    <div className="fixed inset-0 flex items-center justify-center bg-black/55 px-4" style={{ zIndex: 9999 }}>
      <div className={`w-full ${maxWidth} rounded-xl bg-white shadow-2xl border border-gray-200`}>
        <div className="flex items-start gap-4 p-6 pb-4">
          <div className="h-10 w-10 rounded-full bg-red-50 flex items-center justify-center text-red-500 shrink-0 mt-0.5">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-base font-semibold text-gray-900 mb-1">{title}</h3>
            <div className="text-sm text-gray-600 leading-relaxed break-words mt-2">
              {message}
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/60 rounded-b-xl">
          <Button variant="primary" onClick={onClose}>{closeLabel}</Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
