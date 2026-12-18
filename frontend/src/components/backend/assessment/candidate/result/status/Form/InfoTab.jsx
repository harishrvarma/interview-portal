import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import MultiSelectDropdown from "@/components/backend/core/form-elements/MultiSelectDropdown";
import ColorPickerInput from "@/components/backend/core/form-elements/ColorPickerInput";

function Section({ title, children }) {
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">{title}</h3>
      <div className="rounded-lg bg-gray-50 border border-gray-200 p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          {children}
        </div>
      </div>
    </div>
  );
}

const DEFAULT_BOOL_OPTIONS = [
  { label: "Yes", value: "1" },
  { label: "No", value: "0" }
];

export default function AssessmentCandidateResultStatusInfoTab({
  formData,
  formErrors,
  onChange,
  is_editableOptions = DEFAULT_BOOL_OPTIONS,
  is_selectableOptions = DEFAULT_BOOL_OPTIONS,
  is_deletableOptions = DEFAULT_BOOL_OPTIONS,
  is_defaultOptions = DEFAULT_BOOL_OPTIONS,
  nextStatusOptions = []
}) {
  const editableOpts = is_editableOptions && is_editableOptions.length > 0 ? is_editableOptions : DEFAULT_BOOL_OPTIONS;
  const selectableOpts = is_selectableOptions && is_selectableOptions.length > 0 ? is_selectableOptions : DEFAULT_BOOL_OPTIONS;
  const deletableOpts = is_deletableOptions && is_deletableOptions.length > 0 ? is_deletableOptions : DEFAULT_BOOL_OPTIONS;
  const defaultOpts = is_defaultOptions && is_defaultOptions.length > 0 ? is_defaultOptions : DEFAULT_BOOL_OPTIONS;
  const handleMultiSelect = (name, values) => {
    onChange({ target: { name, value: values } });
  };

  return (
    <div className="space-y-6">
      <Section title="Assessment Candidate Result Status Details">
        <Field label="Status Code" required>
          <TextInput
            name="status_code"
            value={formData.status_code || ""}
            onChange={onChange}
            error={formErrors.status_code}
            placeholder="Enter status code..."
          />
        </Field>

        <Field label="Display Label" required>
          <TextInput
            name="display_label"
            value={formData.display_label || ""}
            onChange={onChange}
            error={formErrors.display_label}
            placeholder="Enter display label..."
          />
        </Field>

        <Field label="Is Editable">
          <SelectInput
            name="is_editable"
            value={formData.is_editable ?? "1"}
            onChange={onChange}
            options={editableOpts}
            showAll={false}
          />
        </Field>

        <Field label="Is Selectable">
          <SelectInput
            name="is_selectable"
            value={formData.is_selectable ?? "1"}
            onChange={onChange}
            options={selectableOpts}
            showAll={false}
          />
        </Field>

        <Field label="Is Deletable">
          <SelectInput
            name="is_deletable"
            value={formData.is_deletable ?? "1"}
            onChange={onChange}
            options={deletableOpts}
            showAll={false}
          />
        </Field>

        <Field label="Is Default">
          <SelectInput
            name="is_default"
            value={formData.is_default ?? "0"}
            onChange={onChange}
            options={defaultOpts}
            showAll={false}
          />
        </Field>

        <Field label="Next Statuses">
          <MultiSelectDropdown
            name="next_status_ids"
            options={nextStatusOptions}
            selected={formData.next_status_ids || []}
            onChange={handleMultiSelect}
            placeholder="Select next statuses..."
          />
        </Field>

        <Field label="Button Background Color">
          <ColorPickerInput
            name="bgcolor"
            value={formData.bgcolor || ""}
            onChange={onChange}
            error={formErrors.bgcolor}
          />
        </Field>

        <Field label="Description">
          <TextInput
            name="description"
            value={formData.description || ""}
            onChange={onChange}
            error={formErrors.description}
            placeholder="Enter description..."
          />
        </Field>

        <Field label="Position">
          <TextInput
            name="position"
            value={formData.position || ""}
            onChange={onChange}
            error={formErrors.position}
            placeholder="Enter position..."
          />
        </Field>
      </Section>
    </div>
  );
}
