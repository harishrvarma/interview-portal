import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import MultiSelectDropdown from "@/components/backend/core/form-elements/MultiSelectDropdown";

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

export default function AssessmentViolationTypeInfoTab({
  formData,
  formErrors,
  onChange,
  is_activeOptions = [],
  serviceOptions = []
}) {
  const handleMultiSelect = (name, values) => {
    onChange({ target: { name, value: values } });
  };

  return (
    <div className="space-y-6">
      <Section title="Assessment Violation Type Details">
        <Field label="Violation Code" required>
          <TextInput
            name="violation_code"
            value={formData.violation_code || ""}
            onChange={onChange}
            error={formErrors.violation_code}
            placeholder="Enter violation code..."
          />
        </Field>

        <Field label="Violation Name" required>
          <TextInput
            name="violation_name"
            value={formData.violation_name || ""}
            onChange={onChange}
            error={formErrors.violation_name}
            placeholder="Enter violation name..."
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

        <Field label="Linked Services">
          <MultiSelectDropdown
            name="service_ids"
            options={serviceOptions}
            selected={formData.service_ids || []}
            onChange={handleMultiSelect}
            placeholder="Select linked services..."
          />
        </Field>
      </Section>
    </div>
  );
}
