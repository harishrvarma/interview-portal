import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Button from "@/components/backend/core/Button";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import MultiSelectDropdown from "@/components/backend/core/form-elements/MultiSelectDropdown";
import { callApi } from "@/lib/api";

function SuggestiveTextInput({ name, value, onChange, placeholder, options = [], error }) {
  const [show, setShow] = useState(false);
  const wrapperRef = useRef(null);

  const inputValue = value ?? "";
  const trimmed = inputValue.trim().toLowerCase();
  const filtered = trimmed.length > 0
    ? options.filter(opt => (opt.label ?? opt.value ?? "").toLowerCase().includes(trimmed))
    : [];

  useEffect(() => {
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setShow(false);
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <TextInput
        name={name}
        value={inputValue}
        placeholder={placeholder}
        onChange={(e) => { onChange(e); setShow(true); }}
        onFocus={() => { if (trimmed.length > 0) setShow(true); }}
        error={error}
        autoComplete="off"
      />
      {show && filtered.length > 0 && (
        <ul className="absolute left-0 right-0 top-full mt-1 z-50 max-h-48 overflow-y-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg text-sm">
          {filtered.map((opt, idx) => {
            const displayVal = opt.label ?? opt.value;
            return (
              <li
                key={idx}
                onClick={() => {
                  onChange({ target: { name, value: displayVal } });
                  setShow(false);
                }}
                className="cursor-pointer px-3 py-1.5 hover:bg-indigo-50 hover:text-indigo-600 text-gray-700 transition-colors"
              >
                {displayVal}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Resolves whether a field should be visible based on its parent dependency.
 *
 * parent_field_id  — the field_id of the parent field
 * parent_option_id — (optional) a specific option_id that must be selected in the parent.
 *                    If null, any non-empty selection in the parent field makes this visible.
 *
 * fieldValues      — current { field_name: value } map
 * allFields        — full fields array (to look up parent field_name by field_id)
 */
function isFieldVisible(field, allFields, fieldValues) {
  if (!field.parent_field_id) return true;

  const parentField = allFields.find(f => f.field_id === field.parent_field_id);
  if (!parentField) return false;

  const parentValue = fieldValues[parentField.field_name];
  const hasParentValue = Array.isArray(parentValue)
    ? parentValue.length > 0
    : parentValue !== "" && parentValue != null;

  if (!hasParentValue) return false;

  // If parent_option_id is set, the selected option must match
  if (field.parent_option_id) {
    // Find the option in parent's static_options whose option_id matches parent_option_id
    const matchingOption = (parentField.static_options || []).find(
      o => o.option_id === field.parent_option_id
    );
    if (!matchingOption) return false;
    // Check if the parent's current value equals that option's value
    const selectedValues = Array.isArray(parentValue) ? parentValue : [parentValue];
    return selectedValues.includes(matchingOption.value);
  }

  return true;
}

function DynamicFieldRenderer({ field, allFields, fieldValues, onChange, onMultiChange, error, selectedIds, onError }) {
  const [apiOptions, setApiOptions] = useState([]);

  // Resolve parent field name once (stable across renders)
  const parentField = field.parent_field_id
    ? allFields.find(f => f.field_id === field.parent_field_id) || null
    : null;
  const parentValue = parentField ? fieldValues[parentField.field_name] : null;

  // For API-sourced options: re-fetch whenever parent field values or selectedIds change
  useEffect(() => {
    if (field.options_source !== "api" || !field.options_api) return;

    // Collect parent field values to pass as query params
    const params = new URLSearchParams();
    if (parentField) {
      const val = fieldValues[parentField.field_name];
      if (val != null && val !== "") {
        const vals = Array.isArray(val) ? val : [val];
        vals.forEach(v => params.append(parentField.field_name, v));
      }
    }
    if (selectedIds && selectedIds.length > 0) {
      selectedIds.forEach(id => params.append("ids", id));
    }

    const separator = field.options_api.includes("?") ? "&" : "?";
    const url = field.options_api + (params.toString() ? `${separator}${params}` : "");
    callApi(url)
      .then(res => setApiOptions(res.data || res || []))
      .catch((err) => {
        setApiOptions([]);
        if (onError) onError(err.message);
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [field.options_source, field.options_api, parentValue, selectedIds]);

  const options = field.options_source === "static"
    ? (field.static_options || [])
    : apiOptions;

  if (field.field_type === "select") {
    return (
      <SelectInput
        name={field.field_name}
        value={fieldValues[field.field_name] ?? ""}
        onChange={onChange}
        options={options}
        showAll={true}
        allLabel={field.placeholder || `Select ${field.label}...`}
        error={error}
      />
    );
  }

  if (field.field_type === "multiselect") {
    return (
      <MultiSelectDropdown
        name={field.field_name}
        options={options}
        selected={Array.isArray(fieldValues[field.field_name]) ? fieldValues[field.field_name] : []}
        placeholder={field.placeholder || field.label}
        onChange={onMultiChange}
        error={error}
      />
    );
  }

  if (options && options.length > 0) {
    return (
      <SuggestiveTextInput
        name={field.field_name}
        value={fieldValues[field.field_name] ?? ""}
        placeholder={field.placeholder || field.label}
        onChange={onChange}
        options={options}
        error={error}
      />
    );
  }

  return (
    <TextInput
      name={field.field_name}
      value={fieldValues[field.field_name] ?? ""}
      placeholder={field.placeholder || field.label}
      onChange={onChange}
      error={error}
      autoComplete="off"
    />
  );
}

export default function MassActionPanel({ open, massactions = [], selectedIds = [], isAllSelected = false, onSelectionTypeChange, onSuccess, onOpenModal, onError }) {
  const navigate = useNavigate();
  const [activeAction, setActiveAction] = useState(null);
  const [fieldValues, setFieldValues]   = useState({});
  const [errors, setErrors]             = useState({});
  const [submitting, setSubmitting]     = useState(false);

  useEffect(() => {
    if (!open) {
      setActiveAction(null);
      setFieldValues({});
      setErrors({});
      onSelectionTypeChange?.(null);
    }
  }, [open]);

  const handleActionChange = (e) => {
    const ma = massactions.find(m => m.action_code === e.target.value) || null;
    setActiveAction(ma);
    setFieldValues({});
    setErrors({});
    onSelectionTypeChange?.(ma?.selection_type ?? null);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFieldValues(prev => {
      const next = { ...prev, [name]: value };
      // Clear values of any child fields that depended on this field
      clearChildFields(name, activeAction?.fields || [], next);
      return next;
    });
    setErrors(prev => ({ ...prev, [name]: "" }));
  };

  const handleMultiChange = (name, selected) => {
    setFieldValues(prev => {
      const next = { ...prev, [name]: selected };
      clearChildFields(name, activeAction?.fields || [], next);
      return next;
    });
    setErrors(prev => ({ ...prev, [name]: "" }));
  };

  // When a parent field value changes, clear all direct and transitive child field values
  const clearChildFields = (changedFieldName, allFields, values) => {
    const changedField = allFields.find(f => f.field_name === changedFieldName);
    if (!changedField) return;
    allFields.forEach(f => {
      if (f.parent_field_id === changedField.field_id) {
        values[f.field_name] = Array.isArray(values[f.field_name]) ? [] : "";
        // Recurse for grandchildren
        clearChildFields(f.field_name, allFields, values);
      }
    });
  };

  const allFields = activeAction?.fields || [];
  const visibleFields = allFields.filter(f => isFieldVisible(f, allFields, fieldValues));

  const selectionType = activeAction?.selection_type ?? "multiple";

  const selectionError = () => {
    if (!activeAction) return null;
    if (selectionType === "none") return null;
    if (selectionType === "single" && selectedIds.length !== 1) return "Please select exactly one record to proceed.";
    if (selectionType === "multiple" && selectedIds.length === 0) return "Please select at least one record to perform mass action.";
    return null;
  };

  const validate = () => {
    if (selectionError()) return false;
    if (!activeAction) return false;
    const errs = {};
    visibleFields.forEach(f => {
      if (!f.is_required) return;
      const val = fieldValues[f.field_name];
      const empty = Array.isArray(val) ? val.length === 0 : !val && val !== 0;
      if (empty) errs[f.field_name] = `${f.label} is required.`;
    });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    const successBehavior = activeAction.on_success || "refresh_grid";
    const successConfig   = activeAction.on_success_config || {};

    if (activeAction.action_code === "export_result") {
      try {
        setSubmitting(true);
        const payload = {};
        visibleFields.forEach(f => { payload[f.field_name] = fieldValues[f.field_name]; });
        const blob = await callApi(activeAction.api_endpoint, {
          method: activeAction.method || 'POST',
          body: { action: activeAction.action_code, ids: selectedIds, select_all: isAllSelected, payload },
          responseType: 'blob',
        });
        const url = URL.createObjectURL(new Blob([blob], { type: 'text/csv;charset=utf-8;' }));
        const link = document.createElement('a');
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
        link.setAttribute('href', url);
        link.setAttribute('download', `assessment_results_${timestamp}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setActiveAction(null);
        setFieldValues({});
        setErrors({});
        onSuccess?.('Your file export has started and will download automatically.');
      } catch (err) {
        onError?.(err.message);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (successBehavior === "redirect") {
      navigate((successConfig.url || "").replace(":id", selectedIds[0]));
      return;
    }

    if (successBehavior === "modal") {
      onOpenModal?.(activeAction, selectedIds);
      return;
    }

    try {
      setSubmitting(true);
      // Only send visible field values
      const payload = {};
      visibleFields.forEach(f => { payload[f.field_name] = fieldValues[f.field_name]; });

      const res = await callApi(activeAction.api_endpoint, {
        method: activeAction.method || "POST",
        body: { action: activeAction.action_code, ids: selectedIds, select_all: isAllSelected, payload },
      });
      setActiveAction(null);
      setFieldValues({});
      setErrors({});
      if (successBehavior === "refresh_grid") onSuccess?.(res?.message || res?.msg);
    } catch (err) {
      onError?.(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="mb-4 rounded-lg border border-gray-200 bg-white shadow-sm">
      <div className="flex items-stretch border-b border-gray-100 last:border-b-0">
        <div className="flex w-fit shrink-0 items-center rounded-l-lg border-r border-gray-100 bg-gray-50 px-4 py-4">
          <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">Mass Actions</span>
        </div>

        <div className="flex flex-1 flex-wrap items-end gap-4 px-6 py-4">
          {/* Action dropdown */}
          <div className="w-48">
            <SelectInput
              name="action_code"
              value={activeAction?.action_code ?? ""}
              onChange={handleActionChange}
              options={massactions.map(ma => ({ value: ma.action_code, label: ma.label }))}
              showAll={true}
              allLabel="Select action..."
              showSearch={false}
            />
          </div>

          {/* Visible dynamic fields only */}
          {visibleFields.map(field => (
            <div key={field.field_id ?? field.field_name} className="w-48">
              <DynamicFieldRenderer
                field={field}
                allFields={allFields}
                fieldValues={fieldValues}
                onChange={handleChange}
                onMultiChange={(name, selected) => handleMultiChange(name, selected)}
                error={errors[field.field_name]}
                selectedIds={selectedIds}
                onError={onError}
              />
            </div>
          ))}

          {activeAction && (
            <Button
              variant="primary"
              size="md"
              onClick={handleSubmit}
              disabled={submitting || !!selectionError()}
            >
              {submitting ? "Applying..." : "Apply"}
            </Button>
          )}

          {activeAction && selectionError() && (
            <p className="text-xs text-amber-600">{selectionError()}</p>
          )}
        </div>
      </div>
    </div>
  );
}
