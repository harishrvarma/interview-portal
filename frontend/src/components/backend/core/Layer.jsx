import { useState, useEffect, useRef } from "react";
import Spinner from "@/components/backend/core/Spinner";

export default function Layer({ open, onClose, title, zIndex = "z-50", loading = false, widthClass = "max-w-md", scrollable = true, actions, children, overlay, minWidth = 999 }) {
  const [width, setWidth] = useState(null);
  const [isResizing, setIsResizing] = useState(false);
  const panelRef = useRef(null);

  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsResizing(true);
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e) => {
      const newWidth = window.innerWidth - e.clientX;
      const effectiveMin = minWidth != null ? Math.max(320, minWidth) : 320;
      const maxWidth = window.innerWidth - 40;
      if (newWidth >= effectiveMin && newWidth <= maxWidth) {
        setWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.body.style.userSelect = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing]);

  // Reset width state when drawer closes so it uses defaults next time it opens
  useEffect(() => {
    if (!open) {
      setWidth(null);
    }
  }, [open]);

  // Lock body & html scroll when drawer is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className={`fixed inset-0 ${zIndex} overflow-hidden`}>
      {loading && <Spinner fullScreen />}
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/10 transition-opacity"
      />
      <div className="fixed inset-y-0 right-0 pl-10 max-w-full flex">
        <div
          ref={panelRef}
          className={`w-screen ${widthClass} bg-white p-4 shadow-2xl flex flex-col transform h-full overflow-hidden relative ${isResizing ? "" : "transition-all duration-300 ease-in-out"
            }`}
          style={{
            width: width ? `${width}px` : undefined,
            maxWidth: width ? "100%" : undefined,
            minWidth: minWidth != null ? `${minWidth}px` : undefined,
          }}
        >
          {/* Resize Handle */}
          <div
            onMouseDown={handleMouseDown}
            className="absolute top-0 bottom-0 left-0 w-2 cursor-ew-resize hover:bg-orange-500/10 active:bg-orange-500/20 z-50 flex items-center justify-center group"
          >
            <div className="w-0.5 h-8 bg-gray-200 group-hover:bg-orange-400 group-active:bg-orange-600 rounded transition-colors" />
          </div>

          <div className="mb-2 flex items-center justify-between border-b border-gray-100 pb-1 flex-shrink-0">
            <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
            <div className="flex items-center gap-2">
              {actions}
              <button
                type="button"
                onClick={onClose}
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          <div className={scrollable ? "flex-1 overflow-y-auto overflow-x-hidden px-1 min-h-0" : "flex-1 flex flex-col min-h-0"}>
            {children}
          </div>
          {overlay}
        </div>
      </div>
    </div>
  );
}
