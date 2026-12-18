import { useState, useEffect } from "react";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import IconPicker from "@/components/backend/core/form-elements/IconPicker";

const formatConfigKey = (label) => {
  if (!label) return "";
  return label
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s_]/g, "")
    .replace(/[\s\-_]+/g, "_")
    .replace(/^_+|_+$/g, "");
};

export default function ConfigInfoTab({ formData, formErrors, onChange, activePathLabel, isEditMode, editConfigId }) {
  const [isKeyEditable, setIsKeyEditable] = useState(!isEditMode);

  useEffect(() => {
     setIsKeyEditable(!isEditMode);
  }, [isEditMode, editConfigId]);

  const handleLabelChange = (e) => {
    onChange(e);
    if (isKeyEditable) {
      const formatted = formatConfigKey(e.target.value);
      onChange({
        target: {
          name: "config_key",
          value: formatted
        }
      });
    }
  };

  const handleKeyChange = (e) => {
    if (isKeyEditable) {
      const formatted = formatConfigKey(e.target.value);
      onChange({
        target: {
          name: "config_key",
          value: formatted
        }
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb Path Display */}
      {activePathLabel && (
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-3">
          <span className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Configuration Path</span>
          <span className="text-sm font-semibold text-gray-700">{activePathLabel}</span>
        </div>
      )}

      {/* Row 1: Label & Config Key */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Label */}
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-gray-700">
            Label <span className="text-red-500">*</span>
          </label>
          <TextInput
            name="label"
            value={formData.label}
            onChange={handleLabelChange}
            placeholder="e.g. System Parameters"
            error={formErrors.label}
          />
        </div>

        {/* Config Key */}
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-gray-700">
            Config Key <span className="text-red-500">*</span>
          </label>
          <div className="flex items-center gap-3">
            <div className="flex-grow">
              <TextInput
                name="config_key"
                value={formData.config_key}
                onChange={handleKeyChange}
                placeholder="e.g. system_parameters"
                error={formErrors.config_key}
                disabled={!isKeyEditable}
              />
            </div>
            <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
              <input
                type="checkbox"
                id="isKeyEditable"
                checked={isKeyEditable}
                onChange={(e) => setIsKeyEditable(e.target.checked)}
                className="w-4 h-4 text-orange-600 border-gray-300 rounded focus:ring-orange-500 cursor-pointer"
              />
              <label htmlFor="isKeyEditable" className="text-xs font-medium text-gray-500 cursor-pointer select-none">
                Editable
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Icon Name & Sorting Position */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Icon */}
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-gray-700">Icon Name</label>
          <IconPicker
            name="icon"
            value={formData.icon}
            onChange={onChange}
            placeholder="Select icon..."
          />
        </div>

        {/* Position */}
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-gray-700">Sorting Position</label>
          <TextInput
            type="number"
            name="position"
            value={formData.position}
            onChange={onChange}
          />
        </div>
      </div>

      {/* Row 3: Description (Full width) */}
      <div className="space-y-1">
        <label className="block text-sm font-semibold text-gray-700">Description</label>
        <TextareaInput
          name="description"
          value={formData.description}
          onChange={onChange}
          placeholder="Provide a brief explanation of this configuration module."
          rows={3}
        />
      </div>
    </div>
  );
}
