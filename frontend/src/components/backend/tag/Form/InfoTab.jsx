import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import Field from "@/components/backend/core/form-elements/Field";

function Section({ title, children, cols = 1 }) {
  const gridClass = cols === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1';
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
        {title}
      </h3>
      <div className="rounded-lg bg-gray-50 border border-gray-200 p-5">
        <div className={`grid ${gridClass} gap-x-6 gap-y-5`}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function InfoTab({
  formData,
  onChange,
  formErrors = {},
  isCreate = true,
  statusOptions = [],
}) {
  return (
    <div className="space-y-6">
      <Section title="General Details">
        <Field label="Tag Name" required error={formErrors.name}>
          <TextInput
            name="name"
            value={formData.name || ""}
            onChange={onChange}
            placeholder="Enter tag name"
            error={formErrors.name}
          />
        </Field>

        <Field label="Position" error={formErrors.position}>
          <TextInput
            type="number"
            name="position"
            value={formData.position !== undefined ? formData.position : "0.00"}
            onChange={onChange}
            placeholder="0.00"
            error={formErrors.position}
            step="0.01"
          />
        </Field>

        <Field label="Status" required error={formErrors.is_active}>
          <SelectInput
            name="is_active"
            value={formData.is_active !== undefined ? String(formData.is_active) : "1"}
            onChange={onChange}
            options={statusOptions}
            showAll={false}
            error={formErrors.is_active}
          />
        </Field>
      </Section>
    </div>
  );
}
