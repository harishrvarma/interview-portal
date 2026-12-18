import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';

export default function HierarchicalMultiSelectInput({
  name,
  value = [],
  onChange,
  groups = [],
  options = [],
  placeholder = "Select Technologies...",
  error,
  disabled,
  className = ""
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [dropUp, setDropUp] = useState(false);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);

  // Normalize selected values as an array of strings
  const selectedValues = useMemo(() => {
    if (Array.isArray(value)) return value.map(String);
    if (typeof value === 'string' && value.trim()) return value.split(',').map(s => s.trim());
    if (typeof value === 'number') return [String(value)];
    return [];
  }, [value]);

  // Calculate dropdown direction based on available viewport space
  useEffect(() => {
    if (isOpen && dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const spaceBelow = viewportHeight - rect.bottom;
      const spaceAbove = rect.top;
      if (spaceBelow < 280 && spaceAbove > spaceBelow) {
        setDropUp(true);
      } else {
        setDropUp(false);
      }
    }
  }, [isOpen]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter groups and options by search query
  const filteredGroups = useMemo(() => {
    if (!searchQuery.trim()) return groups;
    const query = searchQuery.toLowerCase().trim();

    return groups.map(group => {
      const parentMatch = group.label.toLowerCase().includes(query);
      const matchingOptions = group.options.filter(opt =>
        opt.label.toLowerCase().includes(query) || parentMatch
      );

      if (matchingOptions.length > 0) {
        return {
          ...group,
          options: matchingOptions
        };
      }
      return null;
    }).filter(Boolean);
  }, [groups, searchQuery]);

  // Map of all leaf options for lookup
  const optionsValueMap = useMemo(() => {
    const map = new Map();
    groups.forEach(g => {
      g.options.forEach(opt => {
        map.set(String(opt.value), opt);
      });
    });
    options.forEach(opt => {
      map.set(String(opt.value), opt);
    });
    return map;
  }, [groups, options]);

  // Trigger change handler
  const emitChange = (newValues) => {
    if (onChange) {
      onChange({
        target: {
          name,
          value: newValues
        }
      });
    }
  };

  // Toggle single child category option
  const toggleOption = (optValue) => {
    const strVal = String(optValue);
    let next;
    if (selectedValues.includes(strVal)) {
      next = selectedValues.filter(v => v !== strVal);
    } else {
      next = [...selectedValues, strVal];
    }
    emitChange(next);
  };

  // Toggle level 1 parent category (selects/deselects all child categories under it)
  const toggleParentGroup = (group) => {
    const childValues = group.options.map(opt => String(opt.value));
    const allSelected = childValues.length > 0 && childValues.every(val => selectedValues.includes(val));

    let next;
    if (allSelected) {
      // Remove all child values of this parent
      next = selectedValues.filter(val => !childValues.includes(val));
    } else {
      // Add all child values of this parent
      next = Array.from(new Set([...selectedValues, ...childValues]));
    }
    emitChange(next);
  };

  const clearAll = (e) => {
    e.stopPropagation();
    emitChange([]);
  };

  return (
    <div className="w-full relative" ref={dropdownRef}>
      {/* Control Box */}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full min-h-[46px] rounded-lg border px-3 py-2 text-sm bg-white border-[#AAAAAA] text-slate-800 flex items-center justify-between gap-2 transition-all cursor-pointer ${error ? "border-red-500 focus-within:ring-2 focus-within:ring-red-500/40" : "hover:border-slate-400 focus-within:ring-2 focus-within:ring-orange-500/40 focus-within:border-orange-500"
          } ${disabled ? "cursor-not-allowed opacity-60 bg-slate-50" : ""} ${className}`}
      >
        <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
          {selectedValues.length === 0 ? (
            <span className="text-slate-400 select-none">{placeholder}</span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-orange-50 text-orange-700 border border-orange-200/80 animate-fadeIn">
              <span>{selectedValues.length} {selectedValues.length === 1 ? 'selected' : 'selected'}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0 text-slate-400">
          {selectedValues.length > 0 && !disabled && (
            <button
              type="button"
              onClick={clearAll}
              className="p-1 hover:text-slate-600 rounded transition-colors text-xs font-semibold text-slate-400"
              title="Clear all"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <ChevronDown className={`h-4 w-4 text-[#666666] transition-transform duration-200 ${isOpen ? "transform rotate-180" : ""}`} />
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600 font-semibold animate-fadeIn">
          <svg className="h-3.5 w-3.5 flex-shrink-0 text-red-500" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* Dropdown Panel */}
      {isOpen && (
        <div className={`absolute z-50 w-full rounded-xl bg-white border border-slate-200 shadow-xl overflow-hidden animate-fadeIn ${dropUp ? "bottom-full mb-1" : "top-full mt-1"
          }`}>
          {/* Search Bar */}
          <div className="p-2 border-b border-slate-100 bg-slate-50/80 sticky top-0 z-10">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search technologies..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-300 focus:border-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto p-1.5  divide-y divide-slate-100">
            {filteredGroups.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 font-medium">
                No technologies found matching "{searchQuery}"
              </div>
            ) : (
              filteredGroups.map((group, gIdx) => {
                const childValues = group.options.map(opt => String(opt.value));
                const allSelected = childValues.length > 0 && childValues.every(val => selectedValues.includes(val));
                const someSelected = childValues.some(val => selectedValues.includes(val));

                return (
                  <div key={gIdx} className="pt-2 first:pt-0">
                    {/* Level 1 Parent Category Header */}
                    <div
                      onClick={() => toggleParentGroup(group)}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-slate-100/80 cursor-pointer select-none group transition-colors"
                    >
                      <div className={`h-4 w-4 rounded border flex items-center justify-center transition-colors ${allSelected
                        ? 'bg-orange-500 border-orange-500 text-white'
                        : someSelected
                          ? 'bg-orange-100 border-orange-400 text-orange-600'
                          : 'border-slate-300 bg-white group-hover:border-slate-400'
                        }`}>
                        {allSelected && <Check className="h-3 w-3 stroke-[3]" />}
                        {!allSelected && someSelected && <div className="h-2 w-2 rounded-sm bg-orange-500" />}
                      </div>
                      <span className="font-bold text-xs text-slate-800 tracking-wide uppercase">
                        {group.label}
                      </span>
                    </div>

                    {/* Level 2 Child Categories */}
                    <div className="ml-5 mt-1 space-y-0.5  pl-2">
                      {group.options.map(opt => {
                        const optValStr = String(opt.value);
                        const isChecked = selectedValues.includes(optValStr);

                        return (
                          <div
                            key={opt.value}
                            onClick={() => toggleOption(opt.value)}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer select-none transition-colors hover:bg-slate-50 text-slate-700 ${isChecked ? 'font-semibold' : 'font-normal'
                              }`}
                          >
                            <div className={`h-3.5 w-3.5 rounded border flex items-center justify-center transition-colors ${isChecked
                              ? 'bg-orange-500 border-orange-500 text-white'
                              : 'border-slate-300 bg-white hover:border-slate-400'
                              }`}>
                              {isChecked && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                            </div>
                            <span>{opt.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
