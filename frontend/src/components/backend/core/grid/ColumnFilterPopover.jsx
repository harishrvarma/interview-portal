import { useState, useEffect, useRef, useCallback } from "react";
import Button from "@/components/backend/core/Button";
import Spinner from "@/components/backend/core/Spinner";
import { FilterField, DROPDOWN_TYPES } from "@/components/backend/core/grid/FilterPanel";
import { callApi } from "@/lib/api";

/**
 * ColumnFilterPopover
 * 
 * Drop layer popover anchored inside a specific column header cell (<th>).
 * Displays the filter input exclusively for that single column.
 */
export default function ColumnFilterPopover({
  open,
  field,
  column,
  isFirstCol = false,
  value,
  allValues = {},
  allFields = [],
  onApply,
  onClear,
  onClose,
  align = "left",
}) {
  const [localValue, setLocalValue] = useState(value ?? "");
  const [dynamicOptions, setDynamicOptions] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [error, setError] = useState(null);
  const popoverRef = useRef(null);

  // Sync local draft value when prop changes
  useEffect(() => {
    setLocalValue(value ?? "");
  }, [value, open]);

  // Click outside to close
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        if (e.target.closest('th[data-col-header]')) return;
        onClose?.();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open, onClose]);

  // Load dynamic options if needed
  const handleLoadOptions = useCallback(async () => {
    if (!field || loadingOptions) return;
    const isDynamic = (!field.options || field.options.length === 0) && DROPDOWN_TYPES.includes(field.type);
    if (!isDynamic && (!field.dependencies || field.dependencies.length === 0)) return;

    setLoadingOptions(true);
    try {
      const payload = {
        column_code: field.name,
        entity_id: field.entity_id,
      };
      if (field.dependencies) {
        field.dependencies.forEach((dep) => {
          const parentVal = allValues[dep.parent_code];
          if (parentVal !== undefined && parentVal !== null && parentVal !== "") {
            payload[dep.parent_code] = Array.isArray(parentVal) ? parentVal.join(",") : String(parentVal);
          }
        });
      }
      const res = await callApi("/entity-config/column-options", {
        method: "POST",
        body: payload,
      });
      setDynamicOptions(res.data || []);
    } catch {
      setDynamicOptions([]);
    } finally {
      setLoadingOptions(false);
    }
  }, [field, allValues, loadingOptions]);

  const handleOpenField = useCallback(() => {
    if (!field) return true;
    if (field.dependencies && field.dependencies.length > 0) {
      const missingParents = [];
      field.dependencies.forEach((dep) => {
        if (!dep.optional) {
          const parentValue = allValues[dep.parent_code];
          const isSelected = parentValue !== undefined && parentValue !== null && parentValue !== "" && (!Array.isArray(parentValue) || parentValue.length > 0);
          if (!isSelected) {
            const parentField = allFields.find((f) => f.name === dep.parent_code);
            missingParents.push(parentField ? parentField.label : dep.parent_code);
          }
        }
      });
      if (missingParents.length > 0) {
        setError(`Select ${missingParents.join(" & ")} first.`);
        return false;
      }
    }
    setError(null);
    if (dynamicOptions.length === 0 && !loadingOptions) {
      handleLoadOptions();
    }
    return true;
  }, [field, allValues, allFields, dynamicOptions.length, loadingOptions, handleLoadOptions]);

  if (!open || !column) return null;

  const currentField = field
    ? {
      ...field,
      options: (field.options && field.options.length > 0) ? field.options : dynamicOptions,
    }
    : {
      name: column.column_code,
      label: column.column_label,
      type: column.filter_component || "text",
      options: column.options || dynamicOptions,
      is_filtrable: column.is_filtrable,
      is_enabled: column.is_enabled,
    };

  const isFiltrable = Number(currentField.is_filtrable) !== 0;

  const handleChange = (e) => {
    setLocalValue(e.target.value);
  };

  const handleMultiChange = (name, selected) => {
    setLocalValue(selected);
  };

  const handleApply = () => {
    onApply?.(currentField.name, localValue);
    onClose?.();
  };

  const handleClear = () => {
    setLocalValue("");
    onClear?.(currentField.name);
    onClose?.();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && isFiltrable) {
      e.preventDefault();
      handleApply();
    }
  };

  const lowerAlign = align?.toLowerCase();

  return (
    <div
      ref={popoverRef}
      style={{
        position: "absolute",
        top: "calc(100% + 0px)",
        ...(lowerAlign === "right"
          ? { right: 0 }
          : (lowerAlign === "center" && !isFirstCol)
            ? { left: "50%", transform: "translateX(-50%)" }
            : { left: 0 }),
        minWidth: "280px",
        width: "320px",
        maxWidth: "360px",
        zIndex: 9999,
      }}
      className="bg-white rounded-lg border border-gray-200 shadow-2xl p-2.5 text-gray-800 text-xs normal-case font-normal select-none transition-all duration-150 animate-in fade-in zoom-in-95"
      onClick={(e) => e.stopPropagation()}
    >
      {loadingOptions && <Spinner fullScreen />}

      {/* Input Body - Direct Dropdown Content */}
      <div className="py-0.5" onKeyDown={handleKeyDown}>
        <FilterField
          field={currentField}
          value={localValue}
          error={error}
          disabled={!isFiltrable}
          onChange={handleChange}
          onMultiChange={handleMultiChange}
          onOpen={handleOpenField}
          onSearch={handleApply}
          inlineMode={true}
        />
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-2 pt-2.5 mt-2.5 border-t border-gray-100 bg-gray-50/50 -mx-2.5 -mb-2.5 p-2.5 rounded-b-lg">
        <button
          type="button"
          onClick={handleClear}
          disabled={!isFiltrable || (localValue === "" || localValue === null || (Array.isArray(localValue) && localValue.length === 0))}
          className="px-2.5 py-1 text-xs font-medium text-gray-500 hover:text-rose-600 disabled:opacity-30 disabled:hover:text-gray-500 transition-colors rounded hover:bg-gray-100"
        >
          Clear
        </button>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleApply} disabled={!isFiltrable}>
            Apply
          </Button>
        </div>
      </div>
    </div>
  );
}
