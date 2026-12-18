import { useState, useRef } from 'react';
import Field from '@/components/backend/core/form-elements/Field';
import TextInput from '@/components/backend/core/form-elements/TextInput';
import SelectInput from '@/components/backend/core/form-elements/SelectInput';
import SwitchToggle from '@/components/backend/core/form-elements/SwitchToggle';
import Button from '@/components/backend/core/Button';

export default function MassactionFieldsTab({
  formData, formErrors, isCreate = true,
  fieldTypeOptions = [], optionsSourceOptions = [],
  fields = [],
  onAddField, onRemoveField, onUpdateField,
  onAddFieldOption, onRemoveFieldOption, onUpdateFieldOption,
}) {
  const [expandedIdx, setExpandedIdx] = useState(null);
  const dragOptIdx = useRef(null);

  const handleFieldChange = (idx, key, value) => {
    const updated = { ...fields[idx], [key]: value };
    if (key === 'field_type' && !['select', 'multiselect'].includes(value)) {
      updated.options = [];
      updated.options_source = null;
      updated.options_api = '';
    }
    if (key === 'options_source' && value === 'api') {
      updated.options = [];
    }
    if (key === 'parent_field_id') {
      updated.parent_option_id = null;
    }
    onUpdateField(idx, updated);
  };

  // Build parent field options for a given field index (other fields in same massaction)
  const getParentFieldOptions = (idx) =>
    fields
      .map((f, i) => ({ value: String(f.field_id ?? `_new_${i}`), label: f.label || f.field_name || `Field ${i + 1}`, _idx: i }))
      .filter((_, i) => i !== idx && fields[i]?.field_id);

  // Build parent option options for the selected parent_field_id
  const getParentOptionOptions = (parentFieldId) => {
    if (!parentFieldId) return [];
    const parentField = fields.find(f => String(f.field_id) === String(parentFieldId));
    return (parentField?.options || [])
      .filter(o => o.option_id)
      .map(o => ({ value: String(o.option_id), label: o.option_label }));
  };

  // Drag-and-drop sort for options
  const handleOptDragStart = (optIdx) => { dragOptIdx.current = optIdx; };
  const handleOptDrop = (fieldIdx, targetIdx) => {
    if (dragOptIdx.current === null || dragOptIdx.current === targetIdx) return;
    const opts = [...(fields[fieldIdx].options || [])];
    const [moved] = opts.splice(dragOptIdx.current, 1);
    opts.splice(targetIdx, 0, moved);
    const reordered = opts.map((o, i) => ({ ...o, position: i + 1 }));
    onUpdateField(fieldIdx, { ...fields[fieldIdx], options: reordered });
    dragOptIdx.current = null;
  };

  // Duplicate check helpers
  const getDupLabels = (options) => {
    const seen = {}, dups = new Set();
    options.forEach((o, i) => {
      const v = o.option_label?.trim();
      if (v) { if (seen[v] !== undefined) { dups.add(seen[v]); dups.add(i); } else seen[v] = i; }
    });
    return dups;
  };
  const getDupValues = (options) => {
    const seen = {}, dups = new Set();
    options.forEach((o, i) => {
      const v = o.option_value?.trim();
      if (v) { if (seen[v] !== undefined) { dups.add(seen[v]); dups.add(i); } else seen[v] = i; }
    });
    return dups;
  };

  return (
    <div>
      {fields.length === 0 && (
        <p className="mb-4 text-sm text-gray-400">No fields added yet. Click "+ Add Field" to create one.</p>
      )}

      {fields.map((field, idx) => {
        const parentFieldOptions = getParentFieldOptions(idx);
        const parentOptionOptions = getParentOptionOptions(field.parent_field_id);
        const options = field.options || [];
        const dupLabels = getDupLabels(options);
        const dupValues = getDupValues(options);

        return (
          <div key={idx} className="mb-4 rounded border border-gray-200 p-4">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-gray-700">{field.label || `Field ${idx + 1}`}</span>
                {field.field_name && <span className="ml-2 text-xs text-gray-400">{field.field_type} · {field.field_name}</span>}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                  className="text-xs text-indigo-500 hover:text-indigo-700"
                >
                  {expandedIdx === idx ? 'Collapse' : 'Expand'}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveField(idx)}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            </div>

            {expandedIdx === idx && (
              <div className="border-t border-gray-100 pt-4">
                <div className="grid grid-cols-2 gap-x-4">
                  <Field label="Field Name" required>
                    <TextInput
                      name={`field_name_${idx}`}
                      value={field.field_name}
                      onChange={e => handleFieldChange(idx, 'field_name', e.target.value)}
                      placeholder="e.g. status"
                      error={formErrors?.[`field_${idx}_name`]}
                    />
                  </Field>
                  <Field label="Field Label" required>
                    <TextInput
                      name={`field_label_${idx}`}
                      value={field.label}
                      onChange={e => handleFieldChange(idx, 'label', e.target.value)}
                      placeholder="e.g. Status"
                      error={formErrors?.[`field_${idx}_label`]}
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-x-4">
                  <Field label="Field Type" required>
                    <SelectInput
                      name={`field_type_${idx}`}
                      value={field.field_type}
                      onChange={e => handleFieldChange(idx, 'field_type', e.target.value)}
                      options={fieldTypeOptions}
                      showAll={false}
                      error={formErrors?.[`field_${idx}_type`]}
                    />
                  </Field>
                  <Field label="Placeholder">
                    <TextInput
                      name={`placeholder_${idx}`}
                      value={field.placeholder || ''}
                      onChange={e => handleFieldChange(idx, 'placeholder', e.target.value)}
                      placeholder="e.g. Select status"
                    />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-x-4">
                  <Field label="Position">
                    <TextInput
                      name={`position_${idx}`}
                      value={field.position}
                      onChange={e => handleFieldChange(idx, 'position', e.target.value)}
                      type="number"
                      placeholder="0.00"
                      step="0.01"
                    />
                  </Field>
                  <Field label="Required">
                    <SwitchToggle
                      name={`is_required_${idx}`}
                      checked={!!field.is_required}
                      onChange={e => handleFieldChange(idx, 'is_required', e.target.checked ? 1 : 0)}
                    />
                  </Field>
                </div>

                {/* Parent field / option — edit only */}
                {!isCreate && (
                  <div className="grid grid-cols-2 gap-x-4">
                    <Field label="Parent Field">
                      <SelectInput
                        name={`parent_field_id_${idx}`}
                        value={field.parent_field_id ? String(field.parent_field_id) : ''}
                        onChange={e => handleFieldChange(idx, 'parent_field_id', e.target.value || null)}
                        options={parentFieldOptions}
                        showAll={true}
                        allLabel="— None —"
                      />
                    </Field>
                    <Field label="Parent Option">
                      <SelectInput
                        name={`parent_option_id_${idx}`}
                        value={field.parent_option_id ? String(field.parent_option_id) : ''}
                        onChange={e => handleFieldChange(idx, 'parent_option_id', e.target.value || null)}
                        options={parentOptionOptions}
                        showAll={true}
                        allLabel="— None —"
                        disabled={!field.parent_field_id || parentOptionOptions.length === 0}
                      />
                    </Field>
                  </div>
                )}

                {['select', 'multiselect'].includes(field.field_type) && (
                  <div className="mt-2 rounded border border-orange-200 bg-orange-50 p-4">
                    <Field label="Options Source">
                      <SelectInput
                        name={`options_source_${idx}`}
                        value={field.options_source || ''}
                        onChange={e => handleFieldChange(idx, 'options_source', e.target.value)}
                        options={optionsSourceOptions}
                        showAll={true}
                      />
                    </Field>

                    {field.options_source === 'api' && (
                      <Field label="Options API Endpoint">
                        <TextInput
                          name={`options_api_${idx}`}
                          value={field.options_api || ''}
                          onChange={e => handleFieldChange(idx, 'options_api', e.target.value)}
                          placeholder="e.g. /api/options/status"
                        />
                      </Field>
                    )}

                    {field.options_source === 'static' && (
                      <div>
                        {/* Header row */}
                        {options.length > 0 && (
                          <div className="mb-1 grid grid-cols-[24px_1fr_1fr_60px_40px] gap-2 text-xs font-medium text-gray-500">
                            <span />
                            <span>Label *</span>
                            <span>Value *</span>
                            <span>Sort</span>
                            <span />
                          </div>
                        )}

                        {options.map((opt, optIdx) => (
                          <div
                            key={optIdx}
                            draggable
                            onDragStart={() => handleOptDragStart(optIdx)}
                            onDragOver={e => e.preventDefault()}
                            onDrop={() => handleOptDrop(idx, optIdx)}
                            className="mb-2 grid grid-cols-[24px_1fr_1fr_60px_40px] items-start gap-2"
                          >
                            {/* Drag handle */}
                            <span className="mt-1.5 cursor-grab select-none text-gray-400" title="Drag to reorder">⠿</span>

                            <div>
                              <TextInput
                                name={`opt_label_${idx}_${optIdx}`}
                                value={opt.option_label}
                                onChange={e => onUpdateFieldOption(idx, optIdx, { option_label: e.target.value })}
                                placeholder="Label"
                                error={
                                  formErrors?.[`field_${idx}_opt_${optIdx}_label`] ||
                                  (dupLabels.has(optIdx) ? 'Duplicate label' : undefined)
                                }
                              />
                            </div>

                            <div>
                              <TextInput
                                name={`opt_value_${idx}_${optIdx}`}
                                value={opt.option_value}
                                onChange={e => onUpdateFieldOption(idx, optIdx, { option_value: e.target.value })}
                                placeholder="Value"
                                error={
                                  formErrors?.[`field_${idx}_opt_${optIdx}_value`] ||
                                  (dupValues.has(optIdx) ? 'Duplicate value' : undefined)
                                }
                              />
                            </div>

                            <TextInput
                              name={`opt_pos_${idx}_${optIdx}`}
                              value={opt.position}
                              onChange={e => onUpdateFieldOption(idx, optIdx, { position: e.target.value })}
                              type="number"
                              placeholder="0.00"
                              step="0.01"
                            />

                            <button
                              type="button"
                              onClick={() => onRemoveFieldOption(idx, optIdx)}
                              className="mt-1 text-xs text-red-500 hover:text-red-700"
                            >
                              ✕
                            </button>
                          </div>
                        ))}

                        {formErrors?.[`field_${idx}_options`] && (
                          <p className="mb-2 text-xs text-red-500">{formErrors[`field_${idx}_options`]}</p>
                        )}
                        <Button type="button" variant="ghost" size="sm" onClick={() => onAddFieldOption(idx)}>
                          + Add Option
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}

      <Button type="button" variant="ghost" size="sm" onClick={onAddField}>
        + Add Field
      </Button>
    </div>
  );
}
