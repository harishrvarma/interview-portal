import { useState, useRef, useEffect } from "react";

export default function SelectInput({
  name,
  value,
  onChange,
  options = [],
  showAll = true,
  allLabel = "All",
  placeholder = "Select...",
  error,
  disabled,
  onOpen,
  showSearch = true,
  autoSelectFirst = true,
  inlineMode = false
}) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const ref = useRef(null);

  const currentValue = value ?? "";

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (!open) {
      setSearchQuery("");
    }
  }, [open]);

  useEffect(() => {
    if (autoSelectFirst && !showAll && currentValue === "" && options.length > 0) {
      onChange({ target: { name, value: String(options[0].value) } });
    }
  }, [options, autoSelectFirst, showAll, currentValue, name, onChange]);

  const [openDirection, setOpenDirection] = useState("down");
  const [alignDirection, setAlignDirection] = useState("left");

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

  const handleSelect = (val) => {
    onChange({ target: { name, value: String(val) } });
    setOpen(false);
  };

  const selectedOption = options.find((opt) => String(opt.value) === String(currentValue));

  let displayLabel = placeholder;
  if (selectedOption) {
    displayLabel = selectedOption.label;
  } else if (showAll && currentValue === "") {
    displayLabel = allLabel;
  }

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderContent = () => (
    <div className="w-full">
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
            placeholder="Search..."
            autoFocus={inlineMode}
            className="w-full rounded border border-gray-300 px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-400"
          />
        </div>
      )}

      <ul className="max-h-48 overflow-y-auto py-1">
        {showAll && (
          <li>
            <button
              type="button"
              onClick={() => handleSelect("")}
              className={`w-full text-left px-3 py-1.5 text-xs hover:bg-gray-50 whitespace-normal break-words ${
                currentValue === ""
                  ? "bg-indigo-50 font-semibold text-indigo-700"
                  : "text-gray-700"
              }`}
            >
              {allLabel}
            </button>
          </li>
        )}
        {filteredOptions.length > 0 ? (
          filteredOptions.map((opt) => (
            <li key={opt.value}>
              <button
                type="button"
                disabled={opt.disabled}
                onClick={() => handleSelect(opt.value)}
                className={`w-full text-left px-3 py-1.5 text-xs whitespace-normal break-words ${
                  String(opt.value) === String(currentValue)
                    ? "bg-indigo-50 font-semibold text-indigo-700"
                    : "text-gray-700"
                } ${opt.disabled ? "opacity-40 cursor-not-allowed bg-gray-50" : "hover:bg-gray-50"}`}
              >
                {opt.label}
              </button>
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
          disabled={disabled}
          className={`flex w-full items-center justify-between rounded-md border bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 ${
            error ? "border-red-400 focus:ring-red-400" : "border-gray-300 focus:ring-indigo-400"
          } ${disabled ? "cursor-not-allowed bg-gray-100 opacity-60" : ""}`}
        >
          <span className="truncate">{displayLabel}</span>
          <span className="ml-auto flex items-center gap-1.5">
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
