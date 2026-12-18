import { useState, useRef, useEffect } from "react";
import * as LucideIcons from "lucide-react";
import Icon from "@/components/backend/core/Icon";

const COMMON_ICONS = [
  "Settings", "Lock", "Unlock", "Key", "Shield", "Eye", "Mail", "MessageSquare",
  "Send", "Bell", "Phone", "User", "Users", "Briefcase", "ShieldCheck", "Home",
  "Globe", "FileText", "Layout", "List", "Link", "Folder", "HardDrive", "Server",
  "Database", "Code", "Terminal", "Play", "File", "Image", "Trash", "Edit",
  "Plus", "Check", "X", "HelpCircle", "AlertTriangle", "Info", "RefreshCw",
  "Search", "Menu", "LogOut", "LogIn", "MapPin", "Calendar", "Clock", "Camera",
  "Activity", "Heart", "Star", "Award", "Book", "Bookmark", "Compass", "Map"
];

export default function IconPicker({ name, value, onChange, placeholder = "Select an icon" }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const popoverRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredIcons = COMMON_ICONS.filter((icon) =>
    icon.toLowerCase().includes(search.toLowerCase())
  );

  const displayValue = (value === "0" || value === 0 || value === "0.00" || !value) ? "" : String(value);

  let selectedIcon = null;
  if (displayValue) {
    selectedIcon = LucideIcons[displayValue];
    if (!selectedIcon) {
      const pascalCaseName = displayValue
        .split(/[-_\s]+/)
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join("");
      selectedIcon = LucideIcons[pascalCaseName] || null;
    }
  }

  return (
    <div className="relative w-full" ref={popoverRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-left focus:outline-none focus:ring-2 focus:ring-orange-500 hover:bg-gray-50 transition"
      >
        <div className="flex items-center gap-2">
          {selectedIcon ? (
            <Icon icon={selectedIcon} size={16} className="text-gray-500" />
          ) : (
            <div className="w-4 h-4 border border-dashed border-gray-300 rounded" />
          )}
          <span className={displayValue ? "text-gray-900 font-medium" : "text-gray-400"}>
            {displayValue || placeholder}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {displayValue && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onChange({ target: { name, value: "" } });
              }}
              className="p-0.5 rounded-full hover:bg-gray-200 text-gray-400 hover:text-rose-600 transition"
              title="Remove Icon"
            >
              <LucideIcons.X className="w-3.5 h-3.5" />
            </span>
          )}
          <LucideIcons.ChevronDown className="w-4 h-4 text-gray-400" />
        </div>
      </button>

      {/* Popover */}
      {isOpen && (
        <div className="absolute z-50 mt-1 w-full rounded-md border border-gray-250 bg-white shadow-lg p-2 space-y-2 max-h-64 overflow-hidden">
          {/* Search Input */}
          <input
            type="text"
            placeholder="Search icons..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
            onClick={(e) => e.stopPropagation()}
          />

          {/* Option to clear selection */}
          {displayValue && (
            <button
              type="button"
              onClick={() => {
                onChange({ target: { name, value: "" } });
                setIsOpen(false);
                setSearch("");
              }}
              className="w-full flex items-center gap-2 px-2 py-1 rounded text-xs text-rose-600 hover:bg-rose-50 font-medium transition"
            >
              <LucideIcons.XCircle className="w-3.5 h-3.5" />
              <span>Remove Selected Icon</span>
            </button>
          )}

          {/* Grid list of icons */}
          <div className="grid grid-cols-4 gap-1 overflow-y-auto max-h-40 pr-1">
            {filteredIcons.map((iconName) => {
              const CurrentIcon = LucideIcons[iconName];
              const isCurrent = displayValue === iconName;
              return (
                <button
                  key={iconName}
                  type="button"
                  onClick={() => {
                    onChange({
                      target: {
                        name,
                        value: iconName
                      }
                    });
                    setIsOpen(false);
                    setSearch("");
                  }}
                  className={`flex flex-col items-center justify-center p-2 rounded hover:bg-orange-50 text-gray-500 hover:text-orange-600 transition ${
                    isCurrent ? "bg-orange-100 text-orange-700 font-semibold" : ""
                  }`}
                  title={iconName}
                >
                  <Icon icon={CurrentIcon} size={18} className="shrink-0" />
                  <span className="text-[9px] truncate max-w-full mt-1">{iconName}</span>
                </button>
              );
            })}
            {filteredIcons.length === 0 && (
              <div className="col-span-4 text-center text-xs text-gray-400 py-3">
                No matching icons found.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
