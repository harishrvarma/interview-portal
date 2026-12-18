import { useState, useRef, useEffect, useMemo } from "react";
import { Folder, Link as LinkIcon } from "lucide-react";

function ChevronIcon({ expanded, onClick }) {
  return (
    <button
      type="button"
      onClick={e => {
        e.stopPropagation();
        onClick();
      }}
      className="w-5 h-5 flex items-center justify-center rounded hover:bg-gray-200/60 text-gray-500 hover:text-gray-700 transition-colors shrink-0"
    >
      <svg
        className={`h-3.5 w-3.5 transform transition-transform duration-150 ${expanded ? "rotate-90" : ""}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2.5}
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
      </svg>
    </button>
  );
}

function FolderIcon() {
  return <Folder className="h-4 w-4 fill-gray-100 text-gray-400 shrink-0 inline-block mr-1.5" />;
}

function LinkComponentIcon() {
  return <LinkIcon className="h-4 w-4 text-gray-400 shrink-0 inline-block mr-1.5" />;
}

function renderItemIcon(opt, isGroup = false) {
  const type = String(opt?.menu_type || opt?.type || "").toUpperCase();
  if (type === "FOLDER") return <FolderIcon />;
  if (type === "LINK") return <LinkComponentIcon />;
  if (isGroup) return <FolderIcon />;
  return <LinkComponentIcon />;
}

function Spacer() {
  return <div className="w-5 h-5 shrink-0" />;
}

function buildCategoryGroups(categoryOptions) {
  if (!Array.isArray(categoryOptions)) return [];
  const map = new Map();
  for (const cat of categoryOptions) {
    const labelParts = (cat.label || '').split(' / ');
    const rootLabel  = labelParts[0] ? labelParts[0].trim() : 'Uncategorized';
    const groupKey   = rootLabel;
    if (!map.has(groupKey)) {
      map.set(groupKey, { groupKey: groupKey, groupLabel: rootLabel, options: [] });
    }
    map.get(groupKey).options.push({
      value: cat.value,
      label: cat.label,
      path_ids: cat.path_ids,
      menu_type: cat.menu_type,
      type: cat.type,
      position: cat.position
    });
  }
  const result = Array.from(map.values());
  return result;
}

/**
 * HierarchicalSingleSelect
 *
 * Supports collapsible/expandable category tree structure for single-item selection.
 */
export default function HierarchicalSingleSelect({
  name,
  value = "",
  onChange,
  groups: rawGroups = [],
  options = [],
  allLabel = "Select...",
  error,
  disabled = false,
  showSearch = true,
  defaultExpanded = true,
  onOpen,
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [openDirection, setOpenDirection] = useState("down");
  const [alignDirection, setAlignDirection] = useState("left");
  const [collapsedMap, setCollapsedMap] = useState({});
  const ref = useRef(null);

  const groups = useMemo(() => {
    if (Array.isArray(rawGroups) && rawGroups.length > 0) return rawGroups;
    if (Array.isArray(options) && options.length > 0) return buildCategoryGroups(options);
    return [];
  }, [rawGroups, options]);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => { if (!open) setSearch(""); }, [open]);

  const allOptions = useMemo(() => {
    if (groups && groups.length > 0) {
      return groups.flatMap(g => g.options || []);
    }
    if (options && options.length > 0) {
      return options;
    }
    return [];
  }, [groups, options]);

  const toggleCollapse = (key) => {
    setCollapsedMap(prev => ({
      ...prev,
      [key]: prev[key] === undefined ? !defaultExpanded : !prev[key]
    }));
  };

  const handleOpen = () => {
    if (disabled) return;
    if (!open && onOpen) {
      const allowed = onOpen();
      if (allowed === false) return;
    }
    if (!open && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setOpenDirection(window.innerHeight - rect.bottom < 380 ? "up" : "down");
      const spaceRight = window.innerWidth - rect.left;
      const spaceLeft = rect.right;
      const expectedMenuWidth = rect.width * 1.5;
      if (spaceRight < expectedMenuWidth && spaceLeft > spaceRight) {
        setAlignDirection("right");
      } else {
        setAlignDirection("left");
      }
    }
    setOpen(p => !p);
  };

  const handleSelect = (val) => {
    onChange({ target: { name, value: String(val) } });
    setOpen(false);
  };

  const q = search.toLowerCase();

  // Structure groups into sub-groups identical to HierarchicalMultiSelect, with level-accurate position ASC sorting priority
  const treeGroups = useMemo(() => {
    const getPos = (o) => (o && o.position !== undefined && o.position !== null ? Number(o.position) : null);
    
    // Resolve Level 1 Group position from root option (parts.length === 1) or fallback to min position
    const getL1GroupPos = (g) => {
      const rootOpt = (g.options || []).find(o => {
        const parts = (o.label || '').split(' / ');
        return parts.length === 1 || parts[0].trim() === (o.label || '').trim();
      });
      if (rootOpt) {
        const pos = getPos(rootOpt);
        if (pos !== null) return pos;
      }
      const positions = (g.options || []).map(getPos).filter(p => p !== null);
      return positions.length > 0 ? Math.min(...positions) : null;
    };

    // Resolve Level 2 Sub-Group position from subgroup header option (parts.length === 2) or fallback to min position
    const getL2SubGroupPos = (sg) => {
      const subOpt = (sg.options || []).find(o => {
        const parts = (o.label || '').split(' / ');
        return parts.length === 2 && parts[1].trim() === sg.subLabel.trim();
      });
      if (subOpt) {
        const pos = getPos(subOpt);
        if (pos !== null) return pos;
      }
      const positions = (sg.options || []).map(getPos).filter(p => p !== null);
      return positions.length > 0 ? Math.min(...positions) : null;
    };

    const sortedGroups = [...groups].sort((a, b) => {
      const posA = getL1GroupPos(a);
      const posB = getL1GroupPos(b);
      if (posA !== null && posB !== null && posA !== posB) return posA - posB;
      return (a.groupLabel || a.groupKey || '').localeCompare(b.groupLabel || b.groupKey || '', undefined, { sensitivity: 'base' });
    });

    return sortedGroups.map(g => {
      const subGroupMap = new Map();
      const directOpts = [];

      (g.options || []).forEach(opt => {
        const parts = (opt.label || '').split(' / ').map(p => p.trim());
        if (parts.length >= 3) {
          // Level 1 / Level 2 / Level 3
          const subName = parts[1];
          const leafName = parts.slice(2).join(' / ');
          if (!subGroupMap.has(subName)) {
            subGroupMap.set(subName, {
              subKey: `${g.groupKey}||${subName}`,
              subLabel: subName,
              options: []
            });
          }
          subGroupMap.get(subName).options.push({ ...opt, leafLabel: leafName });
        } else if (parts.length === 2) {
          const leafName = parts[1];
          if (parts[0] !== g.groupLabel) {
            if (!subGroupMap.has(parts[0])) {
              subGroupMap.set(parts[0], {
                subKey: `${g.groupKey}||${parts[0]}`,
                subLabel: parts[0],
                options: []
              });
            }
            subGroupMap.get(parts[0]).options.push({ ...opt, leafLabel: leafName });
          } else {
            directOpts.push({ ...opt, leafLabel: leafName });
          }
        } else {
          directOpts.push({ ...opt, leafLabel: opt.label });
        }
      });

      const subGroups = Array.from(subGroupMap.values());
      subGroups.sort((a, b) => {
        const posA = getL2SubGroupPos(a);
        const posB = getL2SubGroupPos(b);
        if (posA !== null && posB !== null && posA !== posB) return posA - posB;
        return (a.subLabel || '').localeCompare(b.subLabel || '', undefined, { sensitivity: 'base' });
      });

      subGroups.forEach(sg => {
        sg.options.sort((a, b) => {
          const posA = getPos(a);
          const posB = getPos(b);
          if (posA !== null && posB !== null && posA !== posB) return posA - posB;
          return (a.leafLabel || a.label || '').localeCompare(b.leafLabel || b.label || '', undefined, { sensitivity: 'base' });
        });
      });

      directOpts.sort((a, b) => {
        const posA = getPos(a);
        const posB = getPos(b);
        if (posA !== null && posB !== null && posA !== posB) return posA - posB;
        return (a.leafLabel || a.label || '').localeCompare(b.leafLabel || b.label || '', undefined, { sensitivity: 'base' });
      });

      return {
        ...g,
        subGroups,
        directOptions: directOpts
      };
    });
  }, [groups]);

  const expandAll = (e) => {
    e.preventDefault();
    const newCollapsedMap = {};
    treeGroups.forEach(g => {
      newCollapsedMap[g.groupKey] = false;
      g.subGroups.forEach(sg => {
        newCollapsedMap[sg.subKey] = false;
      });
    });
    setCollapsedMap(newCollapsedMap);
  };

  const collapseAll = (e) => {
    e.preventDefault();
    const newCollapsedMap = {};
    treeGroups.forEach(g => {
      newCollapsedMap[g.groupKey] = true;
      g.subGroups.forEach(sg => {
        newCollapsedMap[sg.subKey] = true;
      });
    });
    setCollapsedMap(newCollapsedMap);
  };

  const selectedOption = useMemo(() => {
    return allOptions.find(o => String(o.value) === String(value));
  }, [allOptions, value]);

  const displayLabel = selectedOption ? selectedOption.label : allLabel;

  return (
    <div className="w-full">
      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={handleOpen}
          disabled={disabled}
          className={`flex w-full items-center justify-between rounded-md border bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 ${
            disabled ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed" :
            error    ? "border-red-400 focus:ring-red-400" :
                       "border-gray-300 focus:ring-emerald-500"
          }`}
        >
          <span className="truncate flex items-center text-sm">
            {selectedOption && renderItemIcon(selectedOption, false)}
            {displayLabel}
          </span>
          <span className="ml-auto flex items-center gap-1.5 shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </span>
        </button>

        {open && (
          <div className={`absolute z-50 min-w-full max-w-[160%] w-max rounded-md border border-gray-200 bg-white shadow-lg ${
            alignDirection === "right" ? "right-0" : "left-0"
          } ${openDirection === "up" ? "bottom-full mb-1" : "mt-1"}`}>
            
            {/* Top Toolbar with Expand / Collapse Controls */}
            <div className="flex items-center justify-between border-b px-3 py-1.5 bg-gray-50/80 gap-3">
              <span className="text-xs font-medium text-gray-500">Tree Selection</span>
              <div className="flex items-center gap-2">
                <button onClick={expandAll} className="text-xs font-medium text-gray-600 hover:text-emerald-700 hover:underline">Expand All</button>
                <span className="text-gray-300">|</span>
                <button onClick={collapseAll} className="text-xs font-medium text-gray-600 hover:text-emerald-700 hover:underline">Collapse All</button>
              </div>
            </div>

            {showSearch && (
              <div className="border-b px-2 py-1.5">
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && e.preventDefault()}
                  placeholder="Search..."
                  className="w-full rounded border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  autoFocus
                />
              </div>
            )}

            <ul className="max-h-64 overflow-y-auto py-1 text-sm divide-y divide-gray-100">
              {/* Option to clear selection / select Root */}
              {allLabel && (
                <li className="px-1.5 py-1">
                  <button
                    type="button"
                    onClick={() => handleSelect("")}
                    className={`w-full text-left px-2.5 py-1.5 text-sm rounded transition-colors font-medium ${
                      value === "" || value === null
                        ? "bg-emerald-50 text-emerald-700 font-semibold"
                        : "text-gray-500 hover:bg-gray-100"
                    }`}
                  >
                    {allLabel}
                  </button>
                </li>
              )}

              {treeGroups.map(g => {
                const allL1Vals = g.options.map(o => String(o.value));
                const filteredL1Vals = q ? g.options.filter(o => (o.label || '').toLowerCase().includes(q)) : g.options;

                if (q && filteredL1Vals.length === 0) return null;

                const isL1Collapsed = collapsedMap[g.groupKey] !== undefined ? collapsedMap[g.groupKey] : !defaultExpanded;
                const isL1Expanded = q ? true : !isL1Collapsed;

                // Check if root option matches group header
                const rootOpt = g.options.find(o => {
                  const parts = (o.label || '').split(' / ');
                  return parts.length === 1 || parts[0].trim() === (o.label || '').trim();
                });
                const isGroupSelected = rootOpt && String(rootOpt.value) === String(value);

                return (
                  <li key={g.groupKey} className="py-1">
                    {/* Level 1 Header */}
                    <div
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 cursor-pointer select-none rounded transition-colors ${
                        isGroupSelected
                          ? "bg-emerald-50/90 hover:bg-emerald-100/90 text-emerald-900 font-bold"
                          : "bg-gray-50/90 hover:bg-gray-100/80"
                      }`}
                      onClick={() => toggleCollapse(g.groupKey)}
                    >
                      <ChevronIcon
                        expanded={isL1Expanded}
                        onClick={() => toggleCollapse(g.groupKey)}
                      />

                      {rootOpt ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelect(rootOpt.value);
                          }}
                          className={`text-sm font-bold flex-1 truncate text-left hover:underline flex items-center ${
                            isGroupSelected ? "text-emerald-900 font-bold" : "text-gray-700 font-bold"
                          }`}
                        >
                          {renderItemIcon(rootOpt, true)}
                          {g.groupLabel}
                        </button>
                      ) : (
                        <span className="text-sm font-bold flex-1 truncate text-gray-700 flex items-center">
                          {renderItemIcon(g.options[0], true)}
                          {g.groupLabel}
                        </span>
                      )}
                    </div>

                    {/* Collapsible Children */}
                    {isL1Expanded && (
                      <div className="py-1 space-y-1">
                        {/* Sub Groups (Level 2) */}
                        {g.subGroups.map(sg => {
                          const filteredL2Vals = q ? sg.options.filter(o => (o.label || '').toLowerCase().includes(q)) : sg.options;

                          if (q && filteredL2Vals.length === 0) return null;

                          const isL2Collapsed = collapsedMap[sg.subKey] !== undefined ? collapsedMap[sg.subKey] : !defaultExpanded;
                          const isL2Expanded = q ? true : !isL2Collapsed;

                          // Check if subgroup match category
                          const sgOpt = sg.options.find(o => {
                            const parts = (o.label || '').split(' / ');
                            return parts.length === 2 && parts[1].trim() === sg.subLabel.trim();
                          });
                          const isSubSelected = sgOpt && String(sgOpt.value) === String(value);

                          return (
                            <div key={sg.subKey} className="ml-[26px]">
                              {/* Level 2 Sub-Header */}
                              <div
                                className={`flex items-center gap-1.5 py-1 pr-1.5 border-l border-emerald-200/80 pl-1.5 rounded cursor-pointer select-none transition-colors ${
                                  isSubSelected
                                    ? "bg-emerald-50/90 hover:bg-emerald-100/90 text-emerald-950 font-medium"
                                    : "hover:bg-gray-50 text-gray-800 font-medium"
                                }`}
                                onClick={() => toggleCollapse(sg.subKey)}
                              >
                                <ChevronIcon
                                  expanded={isL2Expanded}
                                  onClick={() => toggleCollapse(sg.subKey)}
                                />

                                {sgOpt ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSelect(sgOpt.value);
                                    }}
                                    className={`text-sm font-medium flex-1 truncate text-left hover:underline flex items-center ${
                                      isSubSelected ? "text-emerald-900 font-medium" : "text-gray-800 font-medium"
                                    }`}
                                  >
                                    {renderItemIcon(sgOpt, true)}
                                    {sg.subLabel}
                                  </button>
                                ) : (
                                  <span className="text-sm font-medium flex-1 truncate flex items-center">
                                    {renderItemIcon(sg.options[0], true)}
                                    {sg.subLabel}
                                  </span>
                                )}
                              </div>

                              {/* Level 3 Leaf Buttons */}
                              {isL2Expanded && (
                                <div className="ml-[26px] border-l border-gray-200/60 pl-1.5 pt-0.5 space-y-0.5">
                                  {filteredL2Vals.map(opt => {
                                    if (sgOpt && String(opt.value) === String(sgOpt.value)) return null;
                                    const isSelected = String(opt.value) === String(value);
                                    return (
                                      <button
                                        key={opt.value}
                                        type="button"
                                        onClick={() => handleSelect(opt.value)}
                                        className={`flex w-full items-center text-left py-1 px-1.5 text-sm font-normal rounded transition-colors ${
                                          isSelected
                                            ? "bg-emerald-50 hover:bg-emerald-100/80 text-emerald-900 font-normal"
                                            : "hover:bg-gray-50 text-gray-700 font-normal"
                                        }`}
                                      >
                                        <Spacer />
                                        {renderItemIcon(opt, false)}
                                        <span className="break-words font-normal">{opt.leafLabel || opt.label}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* Direct options under Level 1 */}
                        {g.directOptions.length > 0 && (
                          <div className="ml-[26px] border-l border-gray-200/60 pl-1.5 space-y-0.5">
                            {(q ? g.directOptions.filter(o => (o.label || '').toLowerCase().includes(q)) : g.directOptions).map(opt => {
                              if (rootOpt && String(opt.value) === String(rootOpt.value)) return null;
                              const isSelected = String(opt.value) === String(value);
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() => handleSelect(opt.value)}
                                  className={`flex w-full items-center text-left py-1 px-1.5 text-sm font-normal rounded transition-colors ${
                                    isSelected
                                      ? "bg-emerald-50 hover:bg-emerald-100/80 text-emerald-900 font-normal"
                                      : "hover:bg-gray-50 text-gray-700 font-normal"
                                  }`}
                                >
                                  <Spacer />
                                  {renderItemIcon(opt, false)}
                                  <span className="break-words font-normal">{opt.leafLabel || opt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}

              {groups.length === 0 && (
                <li className="px-3 py-2 text-xs text-gray-500 text-center">No options available</li>
              )}
            </ul>
          </div>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
