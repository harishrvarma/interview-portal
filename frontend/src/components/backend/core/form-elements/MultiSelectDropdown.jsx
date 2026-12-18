import { useState, useRef, useEffect } from "react";

export default function MultiSelectDropdown({ name, options = [], selected = [], placeholder = "Select...", onChange, error, onOpen, showSearch = true, disabled = false, inlineMode = false }) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const ref = useRef(null);

  const [openDirection, setOpenDirection] = useState("down");
  const [alignDirection, setAlignDirection] = useState("left");

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (!open) {
      setSearchQuery("");
    }
  }, [open]);

  const toggle = (value) => {
    const stringVal = String(value);
    const isSelected = selected.map(String).includes(stringVal);
    const originalType = selected.length > 0 ? typeof selected[0] : "string";
    const typedVal = originalType === "number" ? Number(value) : value;

    const next = isSelected
      ? selected.filter((v) => String(v) !== stringVal)
      : [...selected, typedVal];
    onChange(name, next);
  };

  const handleOpen = () => {
    if (disabled) return;
    if (!open) {
      if (onOpen) {
        const canOpen = onOpen();
        if (canOpen === false) return;
      }
      if (ref.current) {
        const rect = ref.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        if (spaceBelow < 220) {
          setOpenDirection("up");
        } else {
          setOpenDirection("down");
        }
        const spaceRight = window.innerWidth - rect.left;
        const spaceLeft = rect.right;
        const expectedMenuWidth = rect.width * 1.5;
        if (spaceRight < expectedMenuWidth && spaceLeft > spaceRight) {
          setAlignDirection("right");
        } else {
          setAlignDirection("left");
        }
      }
    }
    setOpen((p) => !p);
  };

  const selectAll = (e) => {
    e.preventDefault();
    const originalType = selected.length > 0 ? typeof selected[0] : "string";
    const next = options.map((o) => (originalType === "number" ? Number(o.value) : o.value));
    onChange(name, next);
  };
  const clearAll  = (e) => { e.preventDefault(); onChange(name, []); };

  const [initialSelectedSet, setInitialSelectedSet] = useState(() => new Set(selected.map(String)));

  useEffect(() => {
    if (open || inlineMode) {
      setInitialSelectedSet(new Set(selected.map(String)));
    }
  }, [open, inlineMode]);

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sortedOptions = [...filteredOptions].sort((a, b) => {
    const aSelected = initialSelectedSet.has(String(a.value));
    const bSelected = initialSelectedSet.has(String(b.value));
    if (aSelected && !bSelected) return -1;
    if (!aSelected && bSelected) return 1;
    return 0;
  });

  const renderContent = () => (
    <div className="w-full">
      <div className="flex items-center justify-between border-b px-2 py-1 bg-gray-50/80">
        <button type="button" onClick={selectAll} className="text-xs font-semibold text-indigo-600 hover:underline">Select All</button>
        <button type="button" onClick={clearAll}  className="text-xs font-medium text-gray-500 hover:underline">Clear All</button>
      </div>

      {showSearch && (
        <div className="border-b px-2 py-1.5">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
              }
            }}
            placeholder="Search options..."
            autoFocus={inlineMode}
            className="w-full rounded border border-gray-300 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-400"
          />
        </div>
      )}

      <ul className="max-h-48 overflow-y-auto py-1">
        {sortedOptions.length > 0 ? (
          sortedOptions.map((opt) => (
            <li key={opt.value}>
              <label
                style={opt.style}
                className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-xs hover:bg-gray-50 whitespace-normal break-words text-gray-700"
              >
                <input
                  type="checkbox"
                  checked={selected.map(String).includes(String(opt.value))}
                  onChange={() => toggle(opt.value)}
                  className="h-3.5 w-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-400 flex-shrink-0"
                />
                {opt.total_marks !== undefined || opt.duration_minutes !== undefined ? (
                  <div className="flex items-center justify-between flex-1 min-w-0 gap-3">
                    <span className="font-semibold text-gray-800 text-xs truncate" title={opt.label}>{opt.label}</span>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {opt.total_marks !== undefined && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-orange-50 text-orange-600 border border-orange-100/60">
                          {opt.total_marks} Marks
                        </span>
                      )}
                      {opt.duration_minutes !== undefined && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-blue-50 text-blue-600 border border-blue-100/60">
                          {opt.duration_minutes} Mins
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  opt.label
                )}
              </label>
            </li>
          ))
        ) : (
          <li className="px-3 py-2 text-xs text-gray-400 text-center font-medium">No options found</li>
        )}
      </ul>
    </div>
  );

  if (inlineMode) {
    return (
      <div className="w-full">
        {renderContent()}
        {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      </div>
    );
  }

  return (
    <div className="w-full">
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={handleOpen}
          className={`flex w-full items-center justify-between rounded border bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 ${
            disabled ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed" :
            error ? "border-red-400 focus:ring-red-400" : "border-gray-300 focus:ring-indigo-400"
          }`}
        >
          <span className="truncate">{placeholder}</span>
          <span className="ml-auto flex items-center gap-1.5">
            {selected.length > 0 && (
              <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-xs font-semibold text-indigo-700">
                {selected.length}
              </span>
            )}
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 shrink-0 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </span>
        </button>

        {open && (
          <div className={`absolute z-50 min-w-full w-[300px] max-w-[340px] rounded border border-gray-200 bg-white shadow-lg ${
            alignDirection === "right" ? "right-0" : "left-0"
          } ${
            openDirection === "up" ? "bottom-full mb-1" : "mt-1"
          }`}>
            {renderContent()}
          </div>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

