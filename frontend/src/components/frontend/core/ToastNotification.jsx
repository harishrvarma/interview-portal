
// 1. Added useEffect here
import React, { useEffect } from 'react';
import { Check, AlertCircle, X, Info } from 'lucide-react';

const VARIANTS = {
  success: {
    wrapperStyle: { backgroundColor: '#E4EECA', borderColor: '#C4D78E' },
    icon: <Check className="h-4 w-4" style={{ color: '#347436' }} />,
    textStyle: { color: '#347436' },
    closeStyle: { color: '#347436' },
    title: null,
  },
  error: {
    wrapperStyle: { backgroundColor: '#FFE8E8', borderColor: '#F2918F' },
    icon: <AlertCircle className="h-4 w-4" style={{ color: '#D72622' }} />,
    textStyle: { color: '#D72622' },
    closeStyle: { color: '#D72622' },
    title: null,
  },
  info: {
    wrapper: 'bg-blue-50 border-blue-200',
    icon: <Info className="h-4 w-4 text-blue-600" />,
    textClass: 'text-blue-800',
    closeClass: 'text-blue-400 hover:text-blue-600',
    title: null,
  },
};

export default function ToastNotification({ message, type = 'success', title, onClose, duration = 10000 }) {
  const onCloseRef = React.useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // 2. Add the Auto-Close logic inside the component
  useEffect(() => {
    // Only set the timer if a message exists and an onClose function is provided
    if (!message || !onCloseRef.current) return;

    const timer = setTimeout(() => {
      onCloseRef.current?.();
    }, duration);

    // Cleanup the timer if the component unmounts or message changes
    return () => clearTimeout(timer);
  }, [message, duration]);

  if (!message) return null;

  const variant = VARIANTS[type] || VARIANTS.success;
  const heading = title || variant.title;

  return (
    <div className="fixed left-0 right-0 z-[60] flex justify-center px-4" style={{ top: '84px' }}>
      <div
        className={`w-full max-w-md rounded-xl border shadow-lg flex items-center gap-3 px-4 py-3 ${variant.wrapper || 'border'}`}
        style={variant.wrapperStyle || {}}
      >
        {/* Icon — white circle background */}
        <div className="flex-shrink-0 h-8 w-8 rounded-full bg-white flex items-center justify-center shadow-sm">
          {variant.icon}
        </div>

        {/* Text — vertically centered */}
        <div className="flex-1 min-w-0">
          {heading && (
            <p
              className={`text-sm font-bold leading-none mb-0.5 ${variant.textClass || ''}`}
              style={variant.textStyle || {}}
            >
              {heading}
            </p>
          )}
          <p
            className={`text-xs leading-snug ${variant.textClass || ''}`}
            style={variant.textStyle ? { ...variant.textStyle, opacity: heading ? 0.85 : 1 } : {}}
          >
            {message}
          </p>
        </div>

        {/* Close */}
        <button
          type="button"
          onClick={onClose}
          className={`flex-shrink-0 p-1 rounded-lg transition-colors ${variant.closeClass || ''}`}
          style={variant.closeStyle || {}}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}