import { useState, useEffect } from "react";
import Button from "@/components/backend/core/Button";
import Spinner from "@/components/backend/core/Spinner";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import SwitchToggle from "@/components/backend/core/form-elements/SwitchToggle";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";

export default function DependencyModal({ show, selectedIds = [], onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [columnMappings, setColumnMappings] = useState([]);
  const [collapsedCols, setCollapsedCols] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!show || selectedIds.length === 0) return;

    const fetchInfo = async () => {
      try {
        setLoading(true);
        setError("");
        const idsParam = selectedIds.map(id => encryptValue(String(id))).join(",");
        const res = await callApi(`/columns/dependency-info?ids=${idsParam}`);
        if (res?.success && res.data) {
          const initialMappings = res.data.map(item => ({
            column_id: item.column_id,
            name: item.name,
            code: item.code,
            entity_id: item.entity_id,
            entity_name: item.entity_name,
            parentOptions: item.parentOptions,
            dependencies: item.existingDependencies.length > 0
              ? item.existingDependencies.map(dep => ({
                parent_id: String(dep.parent_id),
                optional: dep.optional === 1,
                error: ""
              }))
              : [{ parent_id: "", optional: false, error: "" }]
          }));
          setColumnMappings(initialMappings);
        } else {
          setError(res?.message || "Failed to fetch column dependency details.");
        }
      } catch (err) {
        setError(err.message || "An error occurred while loading dependencies.");
      } finally {
        setLoading(false);
      }
    };

    fetchInfo();
  }, [show, selectedIds]);

  const toggleCollapse = (colId) => {
    setCollapsedCols(prev => ({
      ...prev,
      [colId]: !prev[colId]
    }));
  };

  const handleAddRow = (colIdx) => {
    // Expand the column first to make sure they see the new row
    const col = columnMappings[colIdx];
    if (collapsedCols[col.column_id]) {
      setCollapsedCols(prev => ({ ...prev, [col.column_id]: false }));
    }

    setColumnMappings(prev => {
      const next = [...prev];
      next[colIdx] = {
        ...next[colIdx],
        dependencies: [...next[colIdx].dependencies, { parent_id: "", optional: false, error: "" }]
      };
      return next;
    });
  };

  const handleRemoveRow = (colIdx, rowIdx) => {
    setColumnMappings(prev => {
      const next = [...prev];
      next[colIdx] = {
        ...next[colIdx],
        dependencies: next[colIdx].dependencies.filter((_, i) => i !== rowIdx)
      };
      return next;
    });
  };

  const handleRowChange = (colIdx, rowIdx, field, value) => {
    setColumnMappings(prev => {
      const next = [...prev];
      const nextDeps = [...next[colIdx].dependencies];
      nextDeps[rowIdx] = { ...nextDeps[rowIdx], [field]: value, error: "" };
      next[colIdx] = { ...next[colIdx], dependencies: nextDeps };
      return next;
    });
  };

  const handleSave = async () => {
    let globalValid = true;

    const nextMappings = columnMappings.map(col => {
      let colValid = true;
      const nextDeps = col.dependencies.map((dep, idx) => {
        if (!dep.parent_id) {
          colValid = false;
          globalValid = false;
          return { ...dep, error: "Please select a parent column." };
        }
        const isDup = col.dependencies.some((d, i) => d.parent_id === dep.parent_id && i !== idx);
        if (isDup) {
          colValid = false;
          globalValid = false;
          return { ...dep, error: "This parent column is already selected." };
        }
        return dep;
      });

      // Automatically expand any column card that contains validation errors
      if (!colValid) {
        setCollapsedCols(prev => ({ ...prev, [col.column_id]: false }));
      }

      return { ...col, dependencies: nextDeps };
    });

    if (!globalValid) {
      setColumnMappings(nextMappings);
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        dependencies: columnMappings.map(col => ({
          child_id: encryptValue(String(col.column_id)),
          parents: col.dependencies.map(dep => ({
            parent_id: encryptValue(String(dep.parent_id)),
            optional: dep.optional ? 1 : 0
          }))
        }))
      };

      const res = await callApi("/columns/dependency", {
        method: "POST",
        body: payload
      });

      if (res?.success) {
        onSuccess?.();
      } else {
        setError(res?.message || "Failed to save dependencies.");
      }
    } catch (err) {
      setError(err.message || "An error occurred while saving dependencies.");
    } finally {
      setSaving(false);
    }
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/60 backdrop-blur-sm transition-all duration-300">
      {(loading || saving) && <Spinner fullScreen />}

      <div className="relative w-full max-w-4xl rounded-2xl bg-white border border-gray-100 shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-transform duration-300 transform scale-100">

        {/* Modal Header */}
        <div className="bg-gradient-to-r from-orange-500 to-amber-500 px-6 py-4 text-white flex justify-between items-center shadow-sm">
          <h3 className="text-lg font-bold tracking-wide">Manage Column Dependencies</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white transition-colors focus:outline-none"
            aria-label="Close modal"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-6 space-y-6 flex-1 bg-gray-50/50">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 flex items-start gap-2 animate-shake shadow-sm">
              <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {/* Mappings configurations list */}
          <div className="space-y-6">
            {columnMappings.map((col, colIdx) => {
              const isCollapsed = !!collapsedCols[col.column_id];

              return (
                <div
                  key={col.column_id}
                  className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm hover:border-orange-200 transition-all duration-300"
                >
                  {/* Column header formatted: Entity Name -> Column Name (Left) and Add Button (Right) */}
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3 flex-wrap gap-2">
                    {/* Left: clickable labels to collapse/expand */}
                    <div
                      className="flex items-center gap-2 cursor-pointer select-none group"
                      onClick={() => toggleCollapse(col.column_id)}
                      title={isCollapsed ? "Expand column configuration" : "Collapse column configuration"}
                    >
                      <svg
                        className={`w-4 h-4 text-gray-400 group-hover:text-orange-500 transition-transform duration-200 ${isCollapsed ? "" : "rotate-90"}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                      <span className="text-xs font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-2.5 py-1 rounded-md">
                        {col.entity_name}
                      </span>
                      <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                      <span className="text-sm font-semibold text-gray-800 group-hover:text-orange-600 transition-colors">
                        {col.name} <span className="text-gray-400 font-mono text-xs">({col.code})</span>
                      </span>
                    </div>

                    {/* Right: Add Parent Column button */}
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleAddRow(colIdx)}
                        className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 border-indigo-200 py-1.5 px-3 text-xs"
                      >
                        <svg className="w-3.5 h-3.5 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        Add Dependency Column
                      </Button>
                    </div>
                  </div>

                  {/* Rows config (shows only if NOT collapsed) */}
                  {!isCollapsed && (
                    <div className="space-y-3 mt-4 animate-slide-down">
                      {col.dependencies.length === 0 ? (
                        <div className="text-center py-6 border border-dashed border-gray-200 rounded-xl text-gray-400 text-xs">
                          No dependencies configured for this column. Options will load freely.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {col.dependencies.map((dep, rowIdx) => (
                            <div key={rowIdx} className="p-3 border border-gray-100 rounded-xl bg-gray-50/50 flex items-center gap-4">
                              {/* Parent select dropdown */}
                              <div className="flex-1 min-w-[200px]">
                                <div className="w-full">
                                  <div className="relative">
                                    <select
                                      name={`parent_${colIdx}_${rowIdx}`}
                                      value={dep.parent_id}
                                      onChange={(e) => handleRowChange(colIdx, rowIdx, "parent_id", e.target.value)}
                                      className={`w-full rounded-md border bg-white px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 appearance-none pr-8 ${
                                        dep.error ? "border-red-400 focus:ring-red-400" : "border-gray-300 focus:ring-indigo-400"
                                      }`}
                                      style={{
                                        backgroundImage: `url("data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='%239ca3af'%3e%3cpath fill-rule='evenodd' d='M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z' clip-rule='evenodd'/%3e%3c/svg%3e")`,
                                        backgroundPosition: "right 0.75rem center",
                                        backgroundSize: "1rem",
                                        backgroundRepeat: "no-repeat"
                                      }}
                                    >
                                      <option value="">Select parent column...</option>
                                      {col.parentOptions.map(opt => (
                                        <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  {dep.error && <p className="mt-1 text-xs text-red-500">{dep.error}</p>}
                                </div>
                              </div>

                              {/* Optional Toggle */}
                              <div className="w-28 shrink-0 flex items-center gap-2.5">
                                <SwitchToggle
                                  name={`optional_${colIdx}_${rowIdx}`}
                                  checked={dep.optional}
                                  onChange={(e) => handleRowChange(colIdx, rowIdx, "optional", e.target.value)}
                                  size="md"
                                  color="orange"
                                />
                                <span className="text-xs text-gray-600 font-medium select-none">
                                  {dep.optional ? "Optional" : "Required"}
                                </span>
                              </div>

                              {/* Remove Button */}
                              <div>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveRow(colIdx, rowIdx)}
                                  className="p-1.5 text-red-500 hover:text-red-700 rounded hover:bg-red-50 transition-colors focus:outline-none"
                                  title="Remove dependency mapping"
                                >
                                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-gray-100 px-6 py-4 bg-gray-50 flex justify-end gap-3 shadow-inner">
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Mappings"}
          </Button>
        </div>

      </div>
    </div>
  );
}
