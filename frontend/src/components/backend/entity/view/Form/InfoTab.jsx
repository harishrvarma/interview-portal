import { useEffect } from 'react';
import Field from '@/components/backend/core/form-elements/Field';
import TextInput from '@/components/backend/core/form-elements/TextInput';
import SelectInput from '@/components/backend/core/form-elements/SelectInput';

export default function EntityViewInfoTab({
  formData, formErrors, onChange,
  entityOptions = [], renderModeOptions = [], statusOptions = [],
  fetchTabData,
}) {
  useEffect(() => {
    fetchTabData?.('entity_view_info');
  }, []);

  return (
    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
      <Field label="Entity" required>
        <SelectInput
          name="entity_id"
          value={formData.entity_id}
          onChange={onChange}
          options={entityOptions}
          showAll={true}
          error={formErrors.entity_id}
        />
      </Field>

      <Field label="View Code" required>
        <TextInput
          name="view_code"
          value={formData.view_code}
          onChange={onChange}
          placeholder="e.g. entity_form"
          error={formErrors.view_code}
        />
      </Field>

      <Field label="Label" required>
        <TextInput
          name="label"
          value={formData.label}
          onChange={onChange}
          placeholder="e.g. Entity Form"
          error={formErrors.label}
        />
      </Field>

      <Field label="Render Mode" required>
        <SelectInput
          name="render_mode"
          value={formData.render_mode}
          onChange={onChange}
          options={renderModeOptions}
          showAll={false}
          error={formErrors.render_mode}
        />
      </Field>

      <Field label="Position">
        <TextInput
          name="position"
          value={formData.position}
          onChange={onChange}
          placeholder="0.00"
          type="number"
          step="0.01"
        />
      </Field>

      <Field label="Status" required>
        <SelectInput
          name="is_active"
          value={formData.is_active}
          onChange={onChange}
          options={statusOptions}
          showAll={false}
          error={formErrors.is_active}
        />
      </Field>
    </div>
  );
}
