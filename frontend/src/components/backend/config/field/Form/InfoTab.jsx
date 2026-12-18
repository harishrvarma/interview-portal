import TextInput from "@/components/backend/core/form-elements/TextInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import SwitchToggle from "@/components/backend/core/form-elements/SwitchToggle";
import RichTextEditor from "@/components/backend/core/form-elements/RichTextEditor";

export default function ConfigFieldInfoTab({ formData, formErrors, onChange, selectedSectionPathLabel }) {
  const inputTypeChoices = [
    { value: "TEXT", label: "Text Field" },
    { value: "TEXTAREA", label: "Text Area" },
    { value: "BOOLEAN", label: "Boolean (Yes/No)" },
    { value: "SELECT", label: "Dropdown Select" },
    { value: "MULTISELECT", label: "Multi-select List" },
    { value: "EDITOR", label: "Rich Text Editor" }
  ];

  const isOptionType = ["SELECT", "MULTISELECT", "BOOLEAN"].includes(formData.input_type.toUpperCase());
  const defaultOptionChoices = (formData.options || []).map(opt => ({
    value: opt.value,
    label: opt.label || opt.value || "Untitled"
  }));

  return (
    <div className="space-y-5">
      {/* Breadcrumb Path Display */}
      {selectedSectionPathLabel && (
        <div className="bg-gray-50 border border-gray-100 rounded-lg p-3">
          <span className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">Section Path</span>
          <span className="text-sm font-semibold text-gray-700">{selectedSectionPathLabel}</span>
        </div>
      )}

      {/* Row 1: Label & Config Key */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Label */}
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-gray-700">Label <span className="text-red-500">*</span></label>
          <TextInput
            name="label"
            value={formData.label}
            onChange={onChange}
            placeholder="e.g. Session Expiry Minutes"
            error={formErrors.label}
          />
        </div>

        {/* Config Key */}
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-gray-700">Config Key <span className="text-red-500">*</span></label>
          <TextInput
            name="config_key"
            value={formData.config_key}
            onChange={onChange}
            placeholder="e.g. session_expiry_min"
            error={formErrors.config_key}
          />
        </div>
      </div>

      {/* Row 2: Input UI Type & Required Field */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
        {/* Input Type */}
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-gray-700">Input UI Type</label>
          <SelectInput
            name="input_type"
            value={formData.input_type}
            options={inputTypeChoices}
            showAll={false}
            onChange={onChange}
          />
        </div>

        {/* Is Required */}
        <div className="space-y-1">
          <label className="block text-sm font-semibold text-gray-700">Required Field</label>
          <SelectInput
            name="is_required"
            value={String(formData.is_required)}
            options={[
              { value: "0", label: "No" },
              { value: "1", label: "Yes" }
            ]}
            showAll={false}
            onChange={(e) => onChange({ target: { name: "is_required", value: parseInt(e.target.value) } })}
          />
        </div>
      </div>

      {/* Row 3: Display Position & Default Value */}
      {formData.input_type === "EDITOR" ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Position */}
            <div className="space-y-1">
              <label className="block text-sm font-semibold text-gray-700">Display Position</label>
              <TextInput
                name="position"
                value={formData.position}
                onChange={onChange}
                type="number"
              />
            </div>
          </div>

          {/* Full-width Editor Default Value */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-gray-700">Default Value</label>
            <RichTextEditor
              name="default_value"
              value={formData.default_value}
              onChange={onChange}
              placeholder="Enter default rich text..."
              minHeightClass="min-h-[120px]"
            />
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Position */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-gray-700">Display Position</label>
            <TextInput
              name="position"
              value={formData.position}
              onChange={onChange}
              type="number"
            />
          </div>

          {/* Default Value */}
          <div className="space-y-1">
            <label className="block text-sm font-semibold text-gray-700">Default Value</label>
            {isOptionType ? (
              <SelectInput
                name="default_value"
                value={formData.default_value}
                options={defaultOptionChoices}
                showAll={false}
                placeholder="-- Select Default Option --"
                onChange={onChange}
              />
            ) : formData.input_type === "TEXTAREA" ? (
              <TextareaInput
                name="default_value"
                value={formData.default_value}
                onChange={onChange}
                placeholder="Enter default text..."
                rows={2}
              />
            ) : (
              <TextInput
                name="default_value"
                value={formData.default_value}
                onChange={onChange}
                placeholder="Enter default value"
              />
            )}
          </div>
        </div>
      )}

      {/* Row 4: Description (Full Width) */}
      <div className="space-y-1">
        <label className="block text-sm font-semibold text-gray-700">Description</label>
        <TextareaInput
          name="description"
          value={formData.description}
          onChange={onChange}
          placeholder="Enter helpful tooltip instructions."
          rows={2}
        />
      </div>
    </div>
  );
}
