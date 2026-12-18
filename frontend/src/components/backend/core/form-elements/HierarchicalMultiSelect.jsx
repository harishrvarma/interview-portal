import { useState, useRef, useEffect, useMemo } from "react";

function GroupCheckbox({ checked, indeterminate, onChange }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={e => {
        e.stopPropagation();
        onChange();
      }}
      className="h-3.5 w-3.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
    />
  );
}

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

function Spacer() {
  return <div className="w-5 h-5 shrink-0" />;
}

function parseCategoryPath(opt) {
  if (opt && opt.path_ids) {
    const segments = String(opt.path_ids).split('/');
    const labelParts = (opt.label || '').split(' / ');
    return {
      rootId: segments[0],
      l2Id: segments[1] || null,
      depth: segments.length,
      labelParts: labelParts,
      displayName: labelParts[labelParts.length - 1] || opt.label || ''
    };
  }
  const labelParts = (opt ? opt.label || '' : '').split(' / ');
  return {
    rootId: labelParts[0] || (opt ? String(opt.value) : ''),
    l2Id: labelParts.length >= 2 ? labelParts[1] : null,
    depth: labelParts.length,
    labelParts: labelParts,
    displayName: labelParts[labelParts.length - 1] || (opt ? opt.label : '') || ''
  };
}

function buildCategoryGroups(categoryOptions) {
  if (!Array.isArray(categoryOptions)) return [];
  const map = new Map();
  for (const cat of categoryOptions) {
    const labelParts = (cat.label || '').split(' / ');
    const rootLabel = labelParts[0] ? labelParts[0].trim() : 'Uncategorized';
    const groupKey = rootLabel;
    if (!map.has(groupKey)) {
      map.set(groupKey, { groupKey: groupKey, groupLabel: rootLabel, options: [] });
    }
    map.get(groupKey).options.push({ value: cat.value, label: cat.label, path_ids: cat.path_ids });
  }
  return Array.from(map.values());
}

/**
 * HierarchicalMultiSelect
 *
 * Supports collapsible/expandable parent categories (tree pattern) with perfectly aligned columns.
 * Selected categories display a light green background highlight.
 */
export default function HierarchicalMultiSelect({
  name,
  selected = [],
  onChange,
  groups: rawGroups = [],
  options = [],
  placeholder = "Select...",
  error,
  disabled = false,
  showSearch = true,
  showGroupCheckbox = true,
  defaultExpanded = true,
  onOpen,
  inlineMode = false,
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

  const selectedSet = useMemo(() => {
    let arr = [];
    if (Array.isArray(selected)) arr = selected;
    else if (typeof selected === 'string' && selected.trim()) arr = selected.split(',');
    else if (selected) arr = [selected];
    return new Set(arr.filter(Boolean).map(String));
  }, [selected]);
  const allOptions = useMemo(() => groups.flatMap(g => g.options || []), [groups]);

  const toggle = (val) => {
    const s = String(val);
    const next = selectedSet.has(s)
      ? selected.filter(v => String(v) !== s)
      : [...selected, s];
    onChange(name, next);
  };

  const toggleGroup = (groupOptions) => {
    const groupVals = groupOptions.map(o => String(o.value));
    const allSelected = groupVals.length > 0 && groupVals.every(v => selectedSet.has(v));
    if (allSelected) {
      onChange(name, selected.filter(v => !groupVals.includes(String(v))));
    } else {
      onChange(name, [...new Set([...selected.map(String), ...groupVals])]);
    }
  };

  const toggleCollapse = (key) => {
    setCollapsedMap(prev => ({
      ...prev,
      [key]: prev[key] === undefined ? !defaultExpanded : !prev[key]
    }));
  };

  const selectAll = (e) => { e.preventDefault(); onChange(name, allOptions.map(o => String(o.value))); };
  const clearAll  = (e) => { e.preventDefault(); onChange(name, []); };

  const q = search.toLowerCase();

  // Structure groups into sub-groups without duplicating parent items
  const treeGroups = useMemo(() => {
    const sortedGroups = [...groups].sort((a, b) =>
      (a.groupLabel || a.groupKey || '').localeCompare(b.groupLabel || b.groupKey || '', undefined, { sensitivity: 'base' })
    );

    return sortedGroups.map(g => {
      const subGroupMap = new Map();
      const directOpts = [];

      // 1. Identify Level 2 categories that have Level 3+ children
      const level2ParentIds = new Set();
      (g.options || []).forEach(opt => {
        const info = parseCategoryPath(opt);
        if (info.depth >= 3 && info.l2Id) {
          level2ParentIds.add(info.l2Id);
        }
      });

      // 2. Classify options
      (g.options || []).forEach(opt => {
        const info = parseCategoryPath(opt);

        // Skip root category itself from inner child list (represented by Level 1 header)
        if (info.depth <= 1) return;

        if (info.depth === 2) {
          const l2Id = info.l2Id || String(opt.value);
          const l2Label = info.displayName;

          if (level2ParentIds.has(l2Id)) {
            if (!subGroupMap.has(l2Id)) {
              subGroupMap.set(l2Id, {
                subKey: `${g.groupKey}||${l2Id}`,
                subValue: l2Id,
                subLabel: l2Label,
                options: []
              });
            } else {
              subGroupMap.get(l2Id).subLabel = l2Label;
              subGroupMap.get(l2Id).subValue = l2Id;
            }
          } else {
            directOpts.push({
              ...opt,
              leafLabel: info.displayName
            });
          }
        } else if (info.depth >= 3) {
          const l2Id = info.l2Id;
          const l2Label = info.labelParts[1] || l2Id;

          if (!subGroupMap.has(l2Id)) {
            subGroupMap.set(l2Id, {
              subKey: `${g.groupKey}||${l2Id}`,
              subValue: l2Id,
              subLabel: l2Label,
              options: []
            });
          }

          subGroupMap.get(l2Id).options.push({
            ...opt,
            leafLabel: info.displayName
          });
        }
      });

      const subGroups = Array.from(subGroupMap.values());
      subGroups.sort((a, b) => (a.subLabel || '').localeCompare(b.subLabel || '', undefined, { sensitivity: 'base' }));
      subGroups.forEach(sg => {
        sg.options.sort((a, b) => (a.leafLabel || a.label || '').localeCompare(b.leafLabel || b.label || '', undefined, { sensitivity: 'base' }));
      });
      directOpts.sort((a, b) => (a.leafLabel || a.label || '').localeCompare(b.leafLabel || b.label || '', undefined, { sensitivity: 'base' }));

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

  const displayLabel = useMemo(() => {
    if (selected.length === 0) return placeholder;
    const names = selected.map(id => {
      const opt = allOptions.find(o => String(o.value) === String(id));
      return opt ? opt.label : id;
    });
    return names.join(", ");
  }, [selected, allOptions, placeholder]);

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

  const renderTreeContent = () => (
    <div className="w-full">
      <div className="flex items-center justify-between border-b px-2 py-1.5 bg-gray-50/90 gap-1.5 text-xs">
        <div className="flex items-center gap-1">
          <button type="button" onClick={selectAll} className="px-1.5 py-0.5 rounded font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors text-[11px]">
            Select All
          </button>
          <button type="button" onClick={clearAll} className="px-1.5 py-0.5 rounded font-medium text-gray-600 hover:bg-gray-200/60 transition-colors text-[11px]">
            Clear All
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button type="button" onClick={expandAll} className="px-1.5 py-0.5 rounded text-[11px] font-medium text-gray-600 hover:bg-gray-200/60 transition-colors">
            Expand All
          </button>
          <button type="button" onClick={collapseAll} className="px-1.5 py-0.5 rounded text-[11px] font-medium text-gray-600 hover:bg-gray-200/60 transition-colors">
            Collapse All
          </button>
        </div>
      </div>

      {showSearch && (
        <div className="border-b px-2 py-1.5">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === "Enter" && e.preventDefault()}
            placeholder="Search categories..."
            autoFocus={inlineMode}
            className="w-full rounded border border-gray-300 px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
      )}

      <ul className="max-h-64 overflow-y-auto py-1 text-sm divide-y divide-gray-100">
        {treeGroups.map(g => {
          const allL1Vals = g.options.map(o => String(o.value));
          const filteredL1Vals = q ? g.options.filter(o => o.label.toLowerCase().includes(q)) : g.options;

          if (q && filteredL1Vals.length === 0 && !g.groupLabel.toLowerCase().includes(q)) return null;

          const isL1Collapsed = collapsedMap[g.groupKey] !== undefined ? collapsedMap[g.groupKey] : !defaultExpanded;
          const isL1Expanded = q ? true : !isL1Collapsed;
          const allL1Selected = allL1Vals.length > 0 && allL1Vals.every(v => selectedSet.has(v));
          const someL1Selected = allL1Vals.some(v => selectedSet.has(v));
          const l1SelectedCount = allL1Vals.filter(v => selectedSet.has(v)).length;

          const l1Bg = allL1Selected
            ? "bg-emerald-50/90 hover:bg-emerald-100/90"
            : someL1Selected
              ? "bg-emerald-50/40 hover:bg-emerald-100/60"
              : "bg-gray-50/90 hover:bg-gray-100/80";

          return (
            <li key={g.groupKey} className="py-1">
              {/* Level 1 Header */}
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1.5 cursor-pointer select-none rounded transition-colors ${l1Bg}`}
                onClick={() => toggleCollapse(g.groupKey)}
              >
                {(g.subGroups.length > 0 || g.directOptions.length > 0) ? (
                  <ChevronIcon
                    expanded={isL1Expanded}
                    onClick={() => toggleCollapse(g.groupKey)}
                  />
                ) : (
                  <Spacer />
                )}

                {showGroupCheckbox && (
                  <div onClick={e => e.stopPropagation()}>
                    <GroupCheckbox
                      checked={allL1Selected}
                      indeterminate={someL1Selected && !allL1Selected}
                      onChange={() => toggleGroup(g.options)}
                    />
                  </div>
                )}

                <span className={`text-xs font-bold flex-1 truncate ${someL1Selected || allL1Selected ? "text-emerald-900" : "text-gray-700"}`}>
                  {g.groupLabel}
                </span>

                {someL1Selected && (
                  <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                    {l1SelectedCount}/{allL1Vals.length}
                  </span>
                )}
              </div>

              {/* Collapsible Children */}
              {isL1Expanded && (
                <div className="py-1 space-y-1">
                  {/* Sub Groups (Level 2) */}
                  {g.subGroups.map(sg => {
                    const allL2Vals = sg.options.map(o => String(o.value));
                    const filteredL2Vals = q ? sg.options.filter(o => o.label.toLowerCase().includes(q)) : sg.options;

                    if (q && filteredL2Vals.length === 0 && !sg.subLabel.toLowerCase().includes(q)) return null;

                    const isL2Collapsed = collapsedMap[sg.subKey] !== undefined ? collapsedMap[sg.subKey] : !defaultExpanded;
                    const isL2Expanded = q ? true : !isL2Collapsed;
                    const allL2Selected = allL2Vals.length > 0 && allL2Vals.every(v => selectedSet.has(v));
                    const someL2Selected = allL2Vals.some(v => selectedSet.has(v));
                    const l2SelectedCount = allL2Vals.filter(v => selectedSet.has(v)).length;

                    const l2Bg = allL2Selected
                      ? "bg-emerald-50/90 hover:bg-emerald-100/90 text-emerald-950 font-medium"
                      : someL2Selected
                        ? "bg-emerald-50/50 hover:bg-emerald-100/60 text-emerald-900 font-medium"
                        : "hover:bg-gray-50 text-gray-800 font-medium";

                    return (
                      <div key={sg.subKey} className="ml-[22px]">
                        {/* Level 2 Sub-Header */}
                        <div
                          className={`flex items-center gap-1.5 py-1 pr-1.5 border-l border-emerald-200/80 pl-1.5 rounded cursor-pointer select-none transition-colors ${l2Bg}`}
                          onClick={() => toggleCollapse(sg.subKey)}
                        >
                          {sg.options.length > 0 ? (
                            <ChevronIcon
                              expanded={isL2Expanded}
                              onClick={() => toggleCollapse(sg.subKey)}
                            />
                          ) : (
                            <Spacer />
                          )}

                          {showGroupCheckbox && (
                            <div onClick={e => e.stopPropagation()}>
                              <GroupCheckbox
                                checked={allL2Selected}
                                indeterminate={someL2Selected && !allL2Selected}
                                onChange={() => toggleGroup(sg.options)}
                              />
                            </div>
                          )}

                          <span className="text-xs font-medium flex-1 truncate">
                            {sg.subLabel}
                          </span>

                          {someL2Selected && (
                            <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-100/80 px-1 rounded">
                              {l2SelectedCount}/{allL2Vals.length}
                            </span>
                          )}
                        </div>

                        {/* Level 3 Leaf Checkboxes */}
                        {isL2Expanded && sg.options.length > 0 && (
                          <div className="ml-[22px] border-l border-gray-200/60 pl-1.5 pt-0.5 space-y-0.5">
                            {filteredL2Vals.map(opt => {
                              const isSelected = selectedSet.has(String(opt.value));
                              return (
                                <label
                                  key={opt.value}
                                  className={`flex cursor-pointer items-center gap-1.5 py-1 px-1.5 text-xs font-normal rounded transition-colors ${isSelected
                                      ? "bg-emerald-50 hover:bg-emerald-100/80 text-emerald-900 font-normal"
                                      : "hover:bg-gray-50 text-gray-700 font-normal"
                                    }`}
                                >
                                  <Spacer />
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggle(opt.value)}
                                    className="h-3.5 w-3.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                                  />
                                  <span className="break-words font-normal">{opt.leafLabel || opt.label}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Direct options under Level 1 */}
                  {g.directOptions.length > 0 && (
                    <div className="ml-[22px] border-l border-gray-200/60 pl-1.5 space-y-0.5">
                      {(q ? g.directOptions.filter(o => o.label.toLowerCase().includes(q)) : g.directOptions).map(opt => {
                        const isSelected = selectedSet.has(String(opt.value));
                        return (
                          <label
                            key={opt.value}
                            className={`flex cursor-pointer items-center gap-1.5 py-1 px-1.5 text-xs font-normal rounded transition-colors ${isSelected
                                ? "bg-emerald-50 hover:bg-emerald-100/80 text-emerald-900 font-normal"
                                : "hover:bg-gray-50 text-gray-700 font-normal"
                              }`}
                          >
                            <Spacer />
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggle(opt.value)}
                              className="h-3.5 w-3.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                            />
                            <span className="break-words font-normal">{opt.leafLabel || opt.label}</span>
                          </label>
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
  );

  if (inlineMode) {
    return (
      <div className="w-full">
        {renderTreeContent()}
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
          className={`flex w-full items-center justify-between rounded-md border bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 ${disabled ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed" :
              error ? "border-red-400 focus:ring-red-400" :
                "border-gray-300 focus:ring-emerald-500"
            }`}
        >
          <span className="truncate">{displayLabel}</span>
          <span className="ml-auto flex items-center gap-1.5 shrink-0">
            {selected.length > 0 && (
              <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-800">
                {selected.length}
              </span>
            )}
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </span>
        </button>

        {open && (
          <div className={`absolute z-50 min-w-full w-[300px] max-w-[340px] rounded-md border border-gray-200 bg-white shadow-lg ${alignDirection === "right" ? "right-0" : "left-0"
            } ${openDirection === "up" ? "bottom-full mb-1" : "mt-1"}`}>
            {renderTreeContent()}
          </div>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
