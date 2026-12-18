import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";

function Section({ title, children, cols = 2 }) {
  const gridClass = cols === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2';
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

export default function DesignationInfoTab({
  formData,
  formErrors,
  onChange,
  technicalOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="Designation Details">
        {/* Designation Name */}
        <Field label="Designation Name" required className="col-span-1">
          <TextInput
            name="name"
            value={formData.name || ""}
            onChange={onChange}
            error={formErrors.name}
            placeholder="Enter designation name..."
          />
        </Field>

        {/* Is Technical */}
        <Field label="Is Technical" className="col-span-1">
          <SelectInput
            name="is_technical"
            value={formData.is_technical || "1"}
            onChange={onChange}
            options={technicalOptions}
            showAll={false}
          />
        </Field>
      </Section>
    </div>
  );
}
