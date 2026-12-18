import { useEffect, useRef, useState } from "react";

const STYLES = {
  error:   "bg-red-50 border-red-400 text-red-700",
  success: "bg-green-50 border-green-400 text-green-700",
  warning: "bg-amber-50 border-amber-400 text-amber-700",
  info:    "bg-blue-50 border-blue-400 text-blue-700",
};

/**
 * Alert — single-instance, latest-message-wins.
 *
 * New-style (recommended): pass both error + success strings.
 * The one that changed most recently is shown.
 *   <Alert error={error} success={success} onClose={() => { setError(""); setSuccess(""); }} />
 *
 * Legacy single-type:
 *   <Alert type="error" message={msg} onClose={...} />
 */
export default function Alert({ type, message, error, success, onClose }) {
  // Track which prop changed last using a sequence counter
  const [display, setDisplay] = useState(null); // { type, message }
  const timerRef  = useRef(null);
  const prevError   = useRef(error);
  const prevSuccess = useRef(success);

  useEffect(() => {
    // Legacy mode
    if (type && message !== undefined) {
      if (message) {
        show(type, message);
      } else {
        hide();
      }
      return;
    }

    // New-style: detect which prop changed last
    const errorChanged   = error   !== prevError.current;
    const successChanged = success !== prevSuccess.current;
    prevError.current   = error;
    prevSuccess.current = success;

    if (errorChanged && error) {
      show("error", error);
    } else if (successChanged && success) {
      show("success", success);
    } else if (!error && !success) {
      hide();
    }
  }, [error, success, message, type]);

  function show(t, msg) {
    const safeMsg = typeof msg === "string" ? msg : (msg?.message || msg?.msg || (msg ? String(msg) : ""));
    setDisplay({ type: t, message: safeMsg });
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setDisplay(null);
      onClose?.();
    }, 10000);
  }

  function hide() {
    clearTimeout(timerRef.current);
    setDisplay(null);
  }

  const [isHighlighted, setIsHighlighted] = useState(false);

  useEffect(() => {
    if (display) {
      setIsHighlighted(true);
      const timer = setTimeout(() => {
        setIsHighlighted(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [display]);

  const handleClose = () => {
    hide();
    onClose?.();
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (!display) return null;

  const highlightStyle = isHighlighted
    ? {
        borderWidth: "1.5px",
        borderColor: {
          error: "#ef4444",
          success: "#22c55e",
          warning: "#f59e0b",
          info: "#3b82f6",
        }[display.type] || "#3b82f6",
        boxShadow: {
          error: "0 0 0 3px rgba(239, 68, 68, 0.25), 0 4px 6px -1px rgba(0,0,0,0.05)",
          success: "0 0 0 3px rgba(34, 197, 94, 0.25), 0 4px 6px -1px rgba(0,0,0,0.05)",
          warning: "0 0 0 3px rgba(245, 158, 11, 0.25), 0 4px 6px -1px rgba(0,0,0,0.05)",
          info: "0 0 0 3px rgba(59, 130, 246, 0.25), 0 4px 6px -1px rgba(0,0,0,0.05)",
        }[display.type] || "0 0 0 3px rgba(59, 130, 246, 0.25)",
        transform: "scale(1.01)",
        transition: "all 0.3s ease-in-out"
      }
    : {
        transition: "all 0.7s ease-in-out"
      };

  return (
    <div
      className={`flex w-full items-center justify-between border rounded-lg px-4 py-1.5 text-sm shadow-sm ${STYLES[display.type] ?? STYLES.info}`}
      style={highlightStyle}
    >
      <span className="flex-1 leading-relaxed" style={{ whiteSpace: "pre-line" }}>{display.message}</span>
      <button
        type="button"
        onClick={handleClose}
        className="ml-4 shrink-0 font-bold opacity-60 hover:opacity-100 transition-opacity"
        aria-label="Close"
      >
        ✕
      </button>
    </div>
  );
}
