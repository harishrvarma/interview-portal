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

export default function CandidateTypeInfoTab({
  formData,
  formErrors,
  onChange,
  is_activeOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="Candidate Type Details">
        <Field label="Type Code" required>
          <TextInput
            name="candidate_type_code"
            value={formData.candidate_type_code || ""}
            onChange={onChange}
            error={formErrors.candidate_type_code}
            placeholder="Enter type code..."
          />
        </Field>

        <Field label="Type Name" required>
          <TextInput
            name="candidate_type_name"
            value={formData.candidate_type_name || ""}
            onChange={onChange}
            error={formErrors.candidate_type_name}
            placeholder="Enter type name..."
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

        <Field label="Status">
          <SelectInput
            name="is_active"
            value={formData.is_active ?? ""}
            onChange={onChange}
            options={is_activeOptions}
            showAll={false}
          />
        </Field>
      </Section>
    </div>
  );
}
