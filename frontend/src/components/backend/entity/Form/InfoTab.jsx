import Field from '@/components/backend/core/form-elements/Field';
import TextInput from '@/components/backend/core/form-elements/TextInput';
import SelectInput from '@/components/backend/core/form-elements/SelectInput';

const SORT_DIRECTION_OPTIONS = [
  { value: 'ASC', label: 'ASC' },
  { value: 'DESC', label: 'DESC' },
];

export default function EntityInfoTab({ formData, formErrors, statusOptions, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
      <Field label="Entity Code" required>
        <TextInput name="entity_code" value={formData.entity_code} onChange={onChange} placeholder="e.g. product" error={formErrors.entity_code} />
      </Field>
      <Field label="Entity Name" required>
        <TextInput name="entity_name" value={formData.entity_name} onChange={onChange} placeholder="e.g. Product" error={formErrors.entity_name} />
      </Field>

      <Field label="Default Sort Field" required>
        <TextInput name="default_sort_field" value={formData.default_sort_field} onChange={onChange} placeholder="e.g. id" error={formErrors.default_sort_field} />
      </Field>
      <Field label="Default Sort Direction" required>
        <SelectInput name="default_sort_direction" value={formData.default_sort_direction} onChange={onChange} options={SORT_DIRECTION_OPTIONS} showAll={false} error={formErrors.default_sort_direction} />
      </Field>

      <Field label="Status" required>
        <SelectInput name="status" value={formData.status} onChange={onChange} options={statusOptions} showAll={false} error={formErrors.status} />
      </Field>
    </div>
  );
}
