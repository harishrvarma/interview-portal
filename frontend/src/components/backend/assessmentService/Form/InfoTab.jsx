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

export default function AssessmentServiceInfoTab({
  formData,
  formErrors,
  onChange,
  is_activeOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="Assessment Service Details">
        <Field label="Service Code" required>
          <TextInput
            name="service_code"
            value={formData.service_code || ""}
            onChange={onChange}
            error={formErrors.service_code}
            placeholder="Enter service code..."
          />
        </Field>

        <Field label="Service Name" required>
          <TextInput
            name="service_name"
            value={formData.service_name || ""}
            onChange={onChange}
            error={formErrors.service_name}
            placeholder="Enter service name..."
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
