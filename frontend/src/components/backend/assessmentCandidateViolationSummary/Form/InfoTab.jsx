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

export default function AssessmentCandidateViolationSummaryInfoTab({
  formData,
  formErrors,
  onChange,
  candidate_paper_idOptions = [],
  violation_type_idOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="Participant Violation Summary Details">
        <Field label="Participant Paper Attempt" required>
          <SelectInput
            name="candidate_paper_id"
            value={formData.candidate_paper_id ?? ""}
            onChange={onChange}
            options={candidate_paper_idOptions}
            showAll={false}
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

        <Field label="Total Count">
          <TextInput
            name="total_count"
            type="number"
            value={formData.total_count || "0"}
            onChange={onChange}
            error={formErrors.total_count}
            placeholder="Enter total infractions count..."
          />
        </Field>

        <Field label="First Violation At">
          <TextInput
            name="first_violation_at"
            type="datetime-local"
            value={formData.first_violation_at || ""}
            onChange={onChange}
            error={formErrors.first_violation_at}
          />
        </Field>

        <Field label="Last Violation At">
          <TextInput
            name="last_violation_at"
            type="datetime-local"
            value={formData.last_violation_at || ""}
            onChange={onChange}
            error={formErrors.last_violation_at}
          />
        </Field>
      </Section>
    </div>
  );
}
