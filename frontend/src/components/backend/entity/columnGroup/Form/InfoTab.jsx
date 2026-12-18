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
      <div className="rounded-lg bg-gray-55 border border-gray-200 p-5">
        <div className={`grid ${gridClass} gap-x-6 gap-y-5`}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function ColumnGroupInfoTab({
  formData,
  formErrors,
  isCreate,
  onChange,
  entityOptions = [],
}) {
  return (
    <div className="space-y-6">
      <Section title="Group Details">
        <Field label="Entity" required>
          <SelectInput
            name="entity_id"
            value={formData.entity_id}
            onChange={onChange}
            options={entityOptions}
            showAll={true}
            error={formErrors.entity_id}
            disabled={!isCreate}
          />
        </Field>

        <Field label="Group Name" required>
          <TextInput
            name="group_name"
            value={formData.group_name}
            onChange={onChange}
            placeholder="e.g. Academic Information"
            error={formErrors.group_name}
          />
        </Field>

        <Field label="Group Code" required>
          <TextInput
            name="group_code"
            value={formData.group_code}
            onChange={onChange}
            placeholder="e.g. academic_information"
            error={formErrors.group_code}
            disabled={!isCreate}
          />
        </Field>
      </Section>

      <Section title="Settings" cols={3}>
        <Field label="Position">
          <TextInput
            name="position"
            value={formData.position}
            onChange={onChange}
            placeholder="0.00"
            error={formErrors.position}
          />
        </Field>

        <Field label="Border Color">
          <div className="flex items-center gap-2">
            <input
              type="color"
              name="border_color"
              value={formData.border_color || '#f3f4f6'}
              onChange={onChange}
              className="h-9 w-12 cursor-pointer rounded border border-gray-300 p-0.5 bg-white"
              title="Pick border color"
            />
            <TextInput
              name="border_color"
              value={formData.border_color || ''}
              onChange={onChange}
              placeholder="#f3f4f6 (default)"
              error={formErrors.border_color}
            />
            {formData.border_color && (
              <button
                type="button"
                onClick={() => onChange({ target: { name: 'border_color', value: '' } })}
                className="text-gray-400 hover:text-red-500 text-xs whitespace-nowrap"
                title="Clear (use default)"
              >
                ✕ Clear
              </button>
            )}
          </div>
        </Field>

        <Field label="Header Background Color">
          <div className="flex items-center gap-2">
            <input
              type="color"
              name="bg_color"
              value={formData.bg_color || '#f9fafb'}
              onChange={onChange}
              className="h-9 w-12 cursor-pointer rounded border border-gray-300 p-0.5 bg-white"
              title="Pick header background color"
            />
            <TextInput
              name="bg_color"
              value={formData.bg_color || ''}
              onChange={onChange}
              placeholder="#f9fafb (default)"
              error={formErrors.bg_color}
            />
            {formData.bg_color && (
              <button
                type="button"
                onClick={() => onChange({ target: { name: 'bg_color', value: '' } })}
                className="text-gray-400 hover:text-red-500 text-xs whitespace-nowrap"
                title="Clear (use default)"
              >
                ✕ Clear
              </button>
            )}
          </div>
        </Field>

        {/* Live preview */}
        {(formData.border_color || formData.bg_color) && (
          <div className="md:col-span-3">
            <p className="text-xs text-gray-500 mb-1">Preview</p>
            <div className="border border-gray-200 rounded overflow-hidden">
              <div
                className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-center border-b"
                style={{
                  backgroundColor: formData.bg_color || '#f9fafb',
                  borderColor: formData.border_color || '#f3f4f6',
                  color: formData.border_color || '#4b5563',
                }}
              >
                {formData.group_name || 'Group Header Preview'}
              </div>
              <div className="px-3 py-3 text-xs text-gray-500 text-center bg-white">
                Grouped Body Cells Content
              </div>
            </div>
          </div>
        )}
      </Section>
    </div>
  );
}
