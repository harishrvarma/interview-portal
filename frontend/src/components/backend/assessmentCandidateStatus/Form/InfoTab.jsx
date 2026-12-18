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

export default function AssessmentCandidateStatusInfoTab({
  formData,
  formErrors,
  onChange,
  allow_exam_entryOptions = [],
  is_editableOptions = [],
  is_selectableOptions = [],
  is_deletableOptions = [],
  nextStatusOptions = []
}) {
  const handleMultiSelect = (name, values) => {
    onChange({ target: { name, value: values } });
  };

  return (
    <div className="space-y-6">
      <Section title="Assessment Candidate Status Details">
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

        <Field label="Allow Exam Entry">
          <SelectInput
            name="allow_exam_entry"
            value={formData.allow_exam_entry ?? ""}
            onChange={onChange}
            options={allow_exam_entryOptions}
            showAll={false}
          />
        </Field>

        <Field label="Is Editable">
          <SelectInput
            name="is_editable"
            value={formData.is_editable ?? ""}
            onChange={onChange}
            options={is_editableOptions}
            showAll={false}
          />
        </Field>

        <Field label="Is Selectable">
          <SelectInput
            name="is_selectable"
            value={formData.is_selectable ?? ""}
            onChange={onChange}
            options={is_selectableOptions}
            showAll={false}
          />
        </Field>

        <Field label="Is Deletable">
          <SelectInput
            name="is_deletable"
            value={formData.is_deletable ?? ""}
            onChange={onChange}
            options={is_deletableOptions}
            showAll={false}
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
      </Section>
    </div>
  );
}
