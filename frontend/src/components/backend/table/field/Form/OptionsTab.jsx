import { useEffect, useRef } from "react";
import { GripVertical, Trash2, Plus } from "lucide-react";
import SwitchToggle from '@/components/backend/core/form-elements/SwitchToggle';
import TextInput from '@/components/backend/core/form-elements/TextInput';

export default function FieldOptionsTab({
  formData, onChange, formErrors,
  fieldId, fetchTableFieldOptions, optionsLoading,
}) {
  const options = formData.options || [];
  const isConfigurable = formData.is_configurable === 1;

  useEffect(() => {
    if (fieldId && fetchTableFieldOptions && formData.options === null) {
      fetchTableFieldOptions(fieldId);
    }
  }, [fieldId, fetchTableFieldOptions, formData.options]);

  const handleAddOption = () => {
    const newOptions = [
      ...options,
      {
        field_option_id: null,
        option_label: '',
        option_value: '',
        position: options.length + 1.00,
        is_default: 0,
        is_active: 1,
        metadata_json: '',
      }
    ];
    onChange({ target: { name: 'options', value: newOptions } });
  };

  const handleRemoveOption = (index) => {
    const newOptions = options.filter((_, idx) => idx !== index);
    const adjustedOptions = newOptions.map((opt, idx) => ({
      ...opt,
      position: idx + 1.00
    }));
    onChange({ target: { name: 'options', value: adjustedOptions } });
  };

  const handleOptionChange = (index, field, val) => {
    const newOptions = options.map((opt, idx) => {
      if (idx !== index) return opt;
      return { ...opt, [field]: val };
    });

    if (field === 'is_default' && val === 1) {
      // Clear default on all other options
      const clearedOptions = newOptions.map((opt, idx) => {
        if (idx === index) return opt;
        return { ...opt, is_default: 0 };
      });
      onChange({ target: { name: 'options', value: clearedOptions } });
    } else {
      onChange({ target: { name: 'options', value: newOptions } });
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e, index) => {
    e.dataTransfer.setData('text/plain', index);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, index) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
    if (isNaN(dragIndex) || dragIndex === index) return;

    const dragItem = options[dragIndex];
    const newOptions = [...options];
    newOptions.splice(dragIndex, 1);
    newOptions.splice(index, 0, dragItem);

    // Re-adjust positions
    const adjustedOptions = newOptions.map((opt, idx) => ({
      ...opt,
      position: idx + 1.00
    }));

    onChange({ target: { name: 'options', value: adjustedOptions } });
  };

  if (!isConfigurable) {
    return (
      <div className="p-6 text-center text-sm text-gray-500 bg-gray-50 rounded-lg border border-dashed border-gray-300">
        Field is set as non-configurable. Options tab is not required. Toggle configurable on "Field Info" to add options.
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Options Configuration</h3>
        <button
          type="button"
          onClick={handleAddOption}
          className="flex items-center gap-1 rounded bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-600 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Option
        </button>
      </div>

      {formErrors.options && (
        <div className="mb-4 rounded-md bg-red-50 p-3 border border-red-200">
          <p className="text-xs text-red-500">{formErrors.options}</p>
        </div>
      )}

      {options.length === 0 ? (
        <div className="p-8 text-center text-sm text-gray-400 bg-gray-50 rounded-lg border border-dashed border-gray-200">
          No options added yet. Click "Add Option" to configure values.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm text-gray-500">
            <thead className="bg-gray-50 text-xs font-semibold uppercase text-gray-700 border-b border-gray-200">
              <tr>
                <th className="w-10 px-4 py-3"></th>
                <th className="px-4 py-3">Option Label</th>
                <th className="px-4 py-3">Option Value</th>
                <th className="w-28 px-4 py-3 text-center">Is Default</th>
                <th className="w-24 px-4 py-3 text-center">Active</th>
                <th className="px-4 py-3">Metadata (JSON)</th>
                <th className="w-16 px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {options.map((opt, index) => (
                <tr
                  key={index}
                  draggable
                  onDragStart={(e) => handleDragStart(e, index)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, index)}
                  className="hover:bg-gray-50/50 transition-colors group cursor-move"
                >
                  <td className="px-4 py-3 text-center text-gray-400">
                    <GripVertical className="h-4 w-4 cursor-grab active:cursor-grabbing text-gray-400 group-hover:text-gray-600 transition-colors" />
                  </td>
                  <td className="px-4 py-3">
                    <TextInput
                      name={`options[${index}].option_label`}
                      value={opt.option_label}
                      onChange={(e) => handleOptionChange(index, 'option_label', e.target.value)}
                      placeholder="e.g. Active"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <TextInput
                      name={`options[${index}].option_value`}
                      value={opt.option_value}
                      onChange={(e) => handleOptionChange(index, 'option_value', e.target.value)}
                      placeholder="e.g. 1"
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center">
                      <SwitchToggle
                        name={`options[${index}].is_default`}
                        checked={parseInt(opt.is_default) === 1}
                        onChange={(e) => handleOptionChange(index, 'is_default', e.target.checked ? 1 : 0)}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex justify-center">
                      <SwitchToggle
                        name={`options[${index}].is_active`}
                        checked={parseInt(opt.is_active) === 1}
                        onChange={(e) => handleOptionChange(index, 'is_active', e.target.checked ? 1 : 0)}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <TextInput
                      name={`options[${index}].metadata_json`}
                      value={opt.metadata_json}
                      onChange={(e) => handleOptionChange(index, 'metadata_json', e.target.value)}
                      placeholder='e.g. {"color": "green"}'
                    />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(index)}
                      className="rounded p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 transition-all"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
