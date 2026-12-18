import Field from '@/components/backend/core/form-elements/Field';
import TextInput from '@/components/backend/core/form-elements/TextInput';
import TextareaInput from '@/components/backend/core/form-elements/TextareaInput';
import SelectInput from '@/components/backend/core/form-elements/SelectInput';
import SwitchToggle from '@/components/backend/core/form-elements/SwitchToggle';

export default function MassactionInfoTab({
  formData, formErrors, onChange,
  entityOptions = [], methodOptions = [], selectionTypeOptions = [],
  onSuccessOptions = [], statusOptions = [],
}) {
  const handleToggle = (e) => {
    onChange({ target: { name: e.target.name, value: e.target.checked ? 1 : 0 } });
  };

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

      <Field label="Action Code" required>
        <TextInput
          name="action_code"
          value={formData.action_code}
          onChange={onChange}
          placeholder="e.g. update_status"
          error={formErrors.action_code}
        />
      </Field>
      <Field label="Label" required>
        <TextInput
          name="label"
          value={formData.label}
          onChange={onChange}
          placeholder="e.g. Update Status"
          error={formErrors.label}
        />
      </Field>

      <Field label="API Endpoint" required>
        <TextInput
          name="api_endpoint"
          value={formData.api_endpoint}
          onChange={onChange}
          placeholder="e.g. /api/admins/update-status"
          error={formErrors.api_endpoint}
        />
      </Field>

      <Field label="HTTP Method">
        <SelectInput
          name="method"
          value={formData.method}
          onChange={onChange}
          options={methodOptions}
          showAll={false}
          error={formErrors.method}
        />
      </Field>
      <Field label="Selection Type">
        <SelectInput
          name="selection_type"
          value={formData.selection_type}
          onChange={onChange}
          options={selectionTypeOptions}
          showAll={false}
          error={formErrors.selection_type}
        />
      </Field>

      <Field label="On Success">
        <SelectInput
          name="on_success"
          value={formData.on_success}
          onChange={onChange}
          options={onSuccessOptions}
          showAll={false}
          error={formErrors.on_success}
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

      {['redirect', 'modal'].includes(formData.on_success) && (
        <Field label="On Success Config">
          <TextareaInput
            name="on_success_config"
            value={formData.on_success_config || ''}
            onChange={onChange}
            placeholder={formData.on_success === 'redirect' ? 'e.g. /admin/admins' : 'e.g. {"title":"Done"}'}
            rows={3}
          />
        </Field>
      )}

      <div className="flex gap-8">
        <Field label="Active">
          <SwitchToggle
            name="is_active"
            checked={!!formData.is_active}
            onChange={handleToggle}
          />
        </Field>
      </div>

    </div>
  );
}
