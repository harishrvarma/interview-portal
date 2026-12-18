import { useState, useCallback } from "react";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import MultiSelectDropdown from "@/components/backend/core/form-elements/MultiSelectDropdown";
import HierarchicalMultiSelect from "@/components/backend/core/form-elements/HierarchicalMultiSelect";
import DateRangeInput from "@/components/backend/core/form-elements/DateRangeInput";
import Spinner from "@/components/backend/core/Spinner";
import Button from "@/components/backend/core/Button";
import { callApi } from "@/lib/api";

export const DROPDOWN_TYPES = ["multiselect", "select", "hierarchical_multiselect", "number_range", "count", "amount", "amount_range"];

export function FilterField({ field, value, error, disabled, onChange, onMultiChange, onOpen, onSearch, inlineMode = false }) {
  const displayLabel = Number(field.is_filtrable) === 0 ? `${field.label} (Not Filtrable)` : field.label;

  const wrap = (children) => (
    <div className={disabled ? "opacity-40 pointer-events-none select-none" : ""}>{children}</div>
  );

  const isDynamic = (!field.options || field.options.length === 0) && DROPDOWN_TYPES.includes(field.type);
  const hasOpenHandler = isDynamic || (field.dependencies && field.dependencies.length > 0);

  const handleOpen = () => {
    if (onOpen) {
      return onOpen(field.name);
    }
    return true;
  };

  if (DROPDOWN_TYPES.includes(field.type)) {
    if (field.type === "select")
      return wrap(
        <SelectInput
          name={field.name}
          value={value ?? ""}
          onChange={onChange}
          options={field.options || []}
          disabled={disabled}
          error={error}
          onOpen={hasOpenHandler ? handleOpen : undefined}
          allLabel={Number(field.is_filtrable) === 0 ? `${field.label} (Not Filtrable)` : `All ${field.label}`}
          inlineMode={inlineMode}
        />
      );
    if (field.type === "hierarchical_multiselect" || field.name === "category_id")
      return wrap(
        <HierarchicalMultiSelect
          name={field.name}
          options={field.options || []}
          selected={Array.isArray(value) ? value : (value ? [String(value)] : [])}
          placeholder={displayLabel}
          onChange={onMultiChange}
          error={error}
          onOpen={hasOpenHandler ? handleOpen : undefined}
          disabled={disabled}
          inlineMode={inlineMode}
        />
      );
    return wrap(
      <MultiSelectDropdown
        name={field.name}
        options={field.options || []}
        selected={Array.isArray(value) ? value : []}
        placeholder={displayLabel}
        onChange={onMultiChange}
        error={error}
        onOpen={hasOpenHandler ? handleOpen : undefined}
        inlineMode={inlineMode}
      />
    );
  }

  if (field.type === "date_range")
    return wrap(
      <DateRangeInput
        name={field.name}
        value={value ?? ""}
        placeholder={displayLabel}
        onChange={onChange}
      />
    );

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && onSearch) {
      onSearch();
    }
  };

  return wrap(
    <TextInput
      name={field.name}
      value={value ?? ""}
      placeholder={displayLabel}
      onChange={onChange}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      error={error}
      autoFocus={inlineMode}
    />
  );
}

/**
 * FilterPanel
 * Props:
 *  open           – boolean
 *  fields         – [{ name, label, type, options, is_static, entity_id, group_name, group_position, dependencies }]
 *  values         – current filter draft values (controlled by parent)
 *  pendingColumns – string[] of currently checked column_codes in ColumnSelector
 *  onChange       – called with updated values on every field change
 */
export default function FilterPanel({ open, fields = [], values = {}, pendingColumns = null, onChange, onSearch, onReset }) {
  const [dynamicOptions, setDynamicOptions] = useState({});
  const [loadingOptions, setLoadingOptions] = useState({});
  const [errors, setErrors] = useState({});

  const handleLoadOptions = useCallback(async (fieldName) => {
    if (dynamicOptions[fieldName] || loadingOptions[fieldName]) return;

    const field = fields.find(f => f.name === fieldName);
    if (!field) return;

    setLoadingOptions(prev => ({ ...prev, [fieldName]: true }));
    try {
      const payload = {
        column_code: field.name,
        entity_id: field.entity_id,
      };

      if (field.dependencies) {
        field.dependencies.forEach(dep => {
          const parentVal = values[dep.parent_code];
          if (parentVal !== undefined && parentVal !== null && parentVal !== "") {
            if (Array.isArray(parentVal)) {
              payload[dep.parent_code] = parentVal.join(",");
            } else {
              payload[dep.parent_code] = String(parentVal);
            }
          }
        });
      }

      const res = await callApi(`/entity-config/column-options`, {
        method: "POST",
        body: payload,
      });
      setDynamicOptions(prev => ({ ...prev, [fieldName]: res.data || [] }));
    } catch {
      setDynamicOptions(prev => ({ ...prev, [fieldName]: [] }));
    } finally {
      setLoadingOptions(prev => ({ ...prev, [fieldName]: false }));
    }
  }, [fields, values, dynamicOptions, loadingOptions]);

  // Recursively find all dependent fields for a given field
  const getDependentFields = useCallback((fieldName) => {
    const dependents = [];
    fields.forEach(f => {
      if (f.dependencies && f.dependencies.some(dep => dep.parent_code === fieldName)) {
        dependents.push(f.name);
        dependents.push(...getDependentFields(f.name));
      }
    });
    return Array.from(new Set(dependents));
  }, [fields]);

  // Handles updating values, clearing dependent field values & option caches, and clearing errors
  const handleFieldChange = (fieldName, newValue) => {
    const dependents = getDependentFields(fieldName);
    
    const nextValues = { ...values, [fieldName]: newValue };
    dependents.forEach(dep => {
      delete nextValues[dep];
    });

    setDynamicOptions(prev => {
      const nextOptions = { ...prev };
      dependents.forEach(dep => {
        delete nextOptions[dep];
      });
      return nextOptions;
    });

    setErrors(prev => {
      const nextErrors = { ...prev };
      delete nextErrors[fieldName];
      dependents.forEach(dep => {
        delete nextErrors[dep];
      });
      return nextErrors;
    });

    onChange(nextValues);
  };

  const handleOpenField = useCallback((fieldName) => {
    const field = fields.find(f => f.name === fieldName);
    if (!field) return true;

    // Check if any required parent dependency is not selected
    if (field.dependencies && field.dependencies.length > 0) {
      const missingParents = [];
      field.dependencies.forEach(dep => {
        if (!dep.optional) { // optional === false
          const parentValue = values[dep.parent_code];
          const isSelected = parentValue !== undefined && parentValue !== null && parentValue !== "" && (!Array.isArray(parentValue) || parentValue.length > 0);
          if (!isSelected) {
            const parentField = fields.find(f => f.name === dep.parent_code);
            missingParents.push(parentField ? parentField.label : dep.parent_code);
          }
        }
      });

      if (missingParents.length > 0) {
        setErrors(prev => ({
          ...prev,
          [fieldName]: `Please select ${missingParents.join(" and ")} first.`
        }));
        return false; // Block opening
      }
    }

    // Clear error if dependencies are met
    setErrors(prev => ({ ...prev, [fieldName]: null }));

    // Load options if not loaded
    if (!dynamicOptions[fieldName] && !loadingOptions[fieldName]) {
      handleLoadOptions(fieldName);
    }
    return true; // Allow opening
  }, [fields, values, dynamicOptions, loadingOptions, handleLoadOptions]);

  if (!open) return null;

  // Merge dynamic options into fields
  const enrichedFields = fields.map(f => ({
    ...f,
    options: (f.options && f.options.length > 0)
      ? f.options
      : (dynamicOptions[f.name] || []),
  }));

  const groupMap = enrichedFields.reduce((acc, field) => {
    const key = field.group_name || "General";
    if (!acc[key]) acc[key] = { sort: field.group_position ?? 999, fields: [] };
    acc[key].fields.push(field);
    return acc;
  }, {});
  const sortedGroups = Object.entries(groupMap).sort((a, b) => {
    const valA = parseFloat(a[1].sort);
    const valB = parseFloat(b[1].sort);
    const posA = isNaN(valA) ? 999.00 : valA;
    const posB = isNaN(valB) ? 999.00 : valB;
    if (posA !== posB) return posA - posB;
    return a[0].localeCompare(b[0]);
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    handleFieldChange(name, value);
  };

  const handleMultiChange = (name, selected) => {
    handleFieldChange(name, selected);
  };

  const isAnyOptionLoading = Object.values(loadingOptions).some(Boolean);

  return (
    <div className="mb-4 rounded-lg border border-gray-200 bg-white shadow-sm relative">
      {isAnyOptionLoading && <Spinner fullScreen />}
      {sortedGroups.map(([groupName, { fields: groupFields }], idx) => (
        <div
          key={groupName}
          className={`flex ${idx !== sortedGroups.length - 1 ? "border-b border-gray-100" : ""}`}
        >
          <div className={`flex w-44 shrink-0 items-center border-r border-gray-100 bg-gray-50 px-4 py-4 ${idx === 0 ? "rounded-tl-lg" : ""} ${idx === sortedGroups.length - 1 ? "rounded-bl-lg" : ""}`}>
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">
              {groupName}
            </span>
          </div>

          <div
              className="flex-1 px-5 py-4"
              style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(234px, 1fr))", gap: "12px 24px" }}
            >
            {groupFields.map((field) => {
              const disabled = !field.is_enabled || 
                               (pendingColumns ? !pendingColumns.includes(field.name) : false) || 
                               (Number(field.is_filtrable) === 0);
              return (
                <div key={field.name}>
                  <FilterField
                    field={field}
                    value={values[field.name]}
                    error={errors[field.name]}
                    disabled={disabled}
                    onChange={handleChange}
                    onMultiChange={handleMultiChange}
                    onOpen={handleOpenField}
                    onSearch={onSearch}
                  />
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex items-center justify-end gap-3 px-5 py-3 border-t border-gray-100 bg-gray-50 rounded-b-lg">
        <Button variant="secondary" size="md" onClick={onReset}>
          Reset
        </Button>
        <Button variant="primary" size="md" onClick={onSearch}>
          Search
        </Button>
      </div>
    </div>
  );
}
