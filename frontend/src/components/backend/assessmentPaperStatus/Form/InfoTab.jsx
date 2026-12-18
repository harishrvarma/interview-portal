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

export default function AssessmentPaperStatusInfoTab({
  formData,
  formErrors,
  onChange,
  allow_candidate_entryOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="Assessment Paper Status Details">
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

        <Field label="Description">
          <TextInput
            name="description"
            value={formData.description || ""}
            onChange={onChange}
            error={formErrors.description}
            placeholder="Enter description..."
          />
        </Field>

        <Field label="Allow Candidate Entry">
          <SelectInput
            name="allow_candidate_entry"
            value={formData.allow_candidate_entry ?? ""}
            onChange={onChange}
            options={allow_candidate_entryOptions}
            showAll={false}
          />
        </Field>
      </Section>
    </div>
  );
}
