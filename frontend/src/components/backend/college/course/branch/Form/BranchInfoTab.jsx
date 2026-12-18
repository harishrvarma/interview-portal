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

export default function BranchInfoTab({
  formData,
  formErrors,
  onChange,
  statusOptions = [],
  coreTechOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="Branch Details">
        {/* Branch Code */}
        <Field label="Branch Code" required className="col-span-1">
          <TextInput
            name="branch_code"
            value={formData.branch_code || ""}
            onChange={onChange}
            error={formErrors.branch_code}
            placeholder="e.g. CSE, IT, ME..."
          />
        </Field>

        {/* Display Label / Branch Name */}
        <Field label="Branch Name" required className="col-span-1">
          <TextInput
            name="display_label"
            value={formData.display_label || ""}
            onChange={onChange}
            error={formErrors.display_label}
            placeholder="e.g. Computer Science & Engineering..."
          />
        </Field>

        {/* Is Core Tech */}
        <Field label="Is Core Tech" className="col-span-1">
          <SelectInput
            name="is_core_tech"
            value={formData.is_core_tech || "0"}
            onChange={onChange}
            options={coreTechOptions}
            showAll={false}
          />
        </Field>

        {/* Status Option */}
        <Field label="Status" className="col-span-1">
          <SelectInput
            name="is_active"
            value={formData.is_active || "1"}
            onChange={onChange}
            options={statusOptions}
            showAll={false}
          />
        </Field>
      </Section>
    </div>
  );
}
