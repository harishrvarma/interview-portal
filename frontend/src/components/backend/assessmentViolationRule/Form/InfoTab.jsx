import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";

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

export default function AssessmentViolationRuleInfoTab({
  formData,
  formErrors,
  onChange,
  assessment_idOptions = [],
  violation_type_idOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="Assessment Violation Rule Details">
        <Field label="Assessment">
          <SelectInput
            name="assessment_id"
            value={formData.assessment_id ?? ""}
            onChange={onChange}
            options={assessment_idOptions}
            showAll={false}
            autoSelectFirst={false}
          />
        </Field>

        <Field label="Violation Type" required>
          <SelectInput
            name="violation_type_id"
            value={formData.violation_type_id ?? ""}
            onChange={onChange}
            options={violation_type_idOptions}
            showAll={false}
          />
        </Field>

        <Field label="Warning Threshold">
          <TextInput
            name="warning_threshold"
            value={formData.warning_threshold || ""}
            onChange={onChange}
            error={formErrors.warning_threshold}
            placeholder="Enter warning threshold..."
          />
        </Field>

        <Field label="Lock Threshold">
          <TextInput
            name="lock_threshold"
            value={formData.lock_threshold || ""}
            onChange={onChange}
            error={formErrors.lock_threshold}
            placeholder="Enter lock threshold..."
          />
        </Field>

        <Field label="Auto Submit Threshold">
          <TextInput
            name="auto_submit_threshold"
            value={formData.auto_submit_threshold || ""}
            onChange={onChange}
            error={formErrors.auto_submit_threshold}
            placeholder="Enter auto submit threshold..."
          />
        </Field>
      </Section>
    </div>
  );
}
