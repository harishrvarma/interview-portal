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

export default function AdminInfoTab({
  formData,
  formErrors,
  roles,
  statusOptions,
  onChange,
  isCreate
}) {
  return (
    <div className="space-y-6">
      <Section title="Personal Information">
        <Field label="First Name" required className="col-span-1">
          <TextInput
            name="first_name"
            value={formData.first_name}
            onChange={onChange}
            placeholder="John"
            error={formErrors.first_name}
          />
        </Field>
        
        <Field label="Last Name" required className="col-span-1">
          <TextInput
            name="last_name"
            value={formData.last_name}
            onChange={onChange}
            placeholder="Doe"
            error={formErrors.last_name}
          />
        </Field>

        <Field label="Email" required className="col-span-2">
          <TextInput
            type="email"
            name="email"
            value={formData.email}
            onChange={onChange}
            placeholder="admin@example.com"
            error={formErrors.email}
          />
        </Field>
      </Section>

      <Section title="Account & Authentication">
        <Field label="Role" className="col-span-1">
          <SelectInput
            name="role_id"
            value={formData.role_id}
            onChange={onChange}
            options={roles}
            showAll={false}
            error={formErrors.role_id}
          />
        </Field>

        <Field label="Status" required className="col-span-1">
          <SelectInput
            name="status"
            value={formData.status}
            onChange={onChange}
            options={statusOptions}
            showAll={false}
            error={formErrors.status}
          />
        </Field>

        <Field label="Password" required={isCreate} className="col-span-1">
          <TextInput
            type="password"
            name="password"
            value={formData.password}
            onChange={onChange}
            placeholder="••••••••"
            error={formErrors.password}
          />
        </Field>

        <Field label="Confirm Password" required={isCreate} className="col-span-1">
          <TextInput
            type="password"
            name="confirm_password"
            value={formData.confirm_password}
            onChange={onChange}
            placeholder="••••••••"
            error={formErrors.confirm_password}
          />
        </Field>

        {!isCreate && (
          <div className="col-span-2 mt-[-8px]">
            <p className="text-xs text-gray-400">Leave blank to keep the current password.</p>
          </div>
        )}
      </Section>
    </div>
  );
}
