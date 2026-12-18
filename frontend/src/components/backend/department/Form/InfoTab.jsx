import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";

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

export default function DepartmentInfoTab({
  formData,
  formErrors,
  onChange
}) {
  return (
    <div className="space-y-6">
      <Section title="Department Details">
        {/* Department Name */}
        <Field label="Department Name" required className="col-span-2">
          <TextInput
            name="name"
            value={formData.name || ""}
            onChange={onChange}
            error={formErrors.name}
            placeholder="Enter department name..."
          />
        </Field>
      </Section>
    </div>
  );
}
