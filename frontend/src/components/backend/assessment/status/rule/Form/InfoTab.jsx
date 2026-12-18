import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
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

export default function AssessmentStatusRuleInfoTab({
  formData,
  formErrors,
  onChange,
  driveStatusOptions = []
}) {
  const timeframeOptions = [
    { value: "", label: "None (NULL)" },
    { value: "FUTURE", label: "FUTURE" },
    { value: "PRESENT", label: "PRESENT" },
    { value: "PAST", label: "PAST" }
  ];

  return (
    <div className="space-y-6">
      <Section title="Assessment Status Rule Details">
        <Field label="Drive Status">
          <SelectInput
            name="assessment_status_id"
            value={formData.assessment_status_id || ""}
            onChange={onChange}
            error={formErrors.assessment_status_id}
            options={[
              { value: "", label: "Select Drive Status..." },
              ...driveStatusOptions.map(o => ({ value: String(o.value), label: o.label }))
            ]}
          />
        </Field>

        <Field label="Registration State (Timeframe)">
          <SelectInput
            name="assessment_timeframe"
            value={formData.assessment_timeframe || ""}
            onChange={onChange}
            error={formErrors.assessment_timeframe}
            options={timeframeOptions}
          />
        </Field>

        <Field label="Exam State (Timeframe)">
          <SelectInput
            name="paper_timeframe"
            value={formData.paper_timeframe || ""}
            onChange={onChange}
            error={formErrors.paper_timeframe}
            options={timeframeOptions}
          />
        </Field>

        <Field label="Configured Type" required>
          <SelectInput
            name="configured_type"
            value={formData.configured_type || "Proper"}
            onChange={onChange}
            error={formErrors.configured_type}
            options={[
              { value: "Proper", label: "Proper" },
              { value: "Misconfigured", label: "Misconfigured" }
            ]}
          />
        </Field>

        <Field label="Current Stage Label" required>
          <TextInput
            name="display_label"
            value={formData.display_label || ""}
            onChange={onChange}
            error={formErrors.display_label}
            placeholder="Enter stage display label..."
          />
        </Field>

        <Field label="Description">
          <TextInput
            name="description"
            value={formData.description || ""}
            onChange={onChange}
            error={formErrors.description}
            placeholder="Enter rule description..."
          />
        </Field>

        <Field label="Badge Background Color">
          <ColorPickerInput
            name="bgcolor"
            value={formData.bgcolor || ""}
            onChange={onChange}
            error={formErrors.bgcolor}
          />
        </Field>
      </Section>
    </div>
  );
}
