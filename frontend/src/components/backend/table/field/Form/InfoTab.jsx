import Field from '@/components/backend/core/form-elements/Field';
import TextInput from '@/components/backend/core/form-elements/TextInput';
import SelectInput from '@/components/backend/core/form-elements/SelectInput';
import SwitchToggle from '@/components/backend/core/form-elements/SwitchToggle';

export default function FieldInfoTab({
  formData, formErrors, isCreate, onChange,
  tableOptions = [], columnOptions = [], fetchColumns,
}) {
  const handleToggle = (e) => {
    onChange({ target: { name: e.target.name, value: e.target.checked ? 1 : 0 } });
  };

  const handleTableChange = (e) => {
    const tableName = e.target.value;
    onChange(e);
    onChange({ target: { name: 'field_name', value: '' } });

    // Auto-generate ref_code
    const autoRefCode = tableName ? tableName : '';
    onChange({ target: { name: 'ref_code', value: autoRefCode } });

    if (fetchColumns) {
      fetchColumns(tableName);
    }
  };

  const handleFieldChange = (e) => {
    const fieldName = e.target.value;
    onChange(e);

    // Auto-generate ref_code
    const tableName = formData.table_name;
    const parts = [];
    if (tableName) parts.push(tableName);
    if (fieldName) parts.push(fieldName);
    const autoRefCode = parts.join('_');
    onChange({ target: { name: 'ref_code', value: autoRefCode } });
  };

  const dataTypeOptions = [
    { value: 'STRING', label: 'STRING' },
    { value: 'ENUM', label: 'ENUM' },
    { value: 'BOOLEAN', label: 'BOOLEAN' },
  ];

  return (
    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
      <Field label="Table Name">
        <SelectInput
          name="table_name"
          value={formData.table_name}
          onChange={handleTableChange}
          options={tableOptions}
          showAll={true}
          allLabel="Select Table..."
          error={formErrors.table_name}
        />
      </Field>

      <Field label="Field Name">
        <SelectInput
          name="field_name"
          value={formData.field_name}
          onChange={handleFieldChange}
          options={columnOptions}
          showAll={true}
          allLabel="Select Field..."
          error={formErrors.field_name}
          disabled={!formData.table_name}
        />
      </Field>

      <Field label="Reference Code" required>
        <TextInput
          name="ref_code"
          value={formData.ref_code || ''}
          onChange={onChange}
          placeholder="e.g. unique_ref_code"
          error={formErrors.ref_code}
          disabled={!!(formData.table_name || formData.field_name)}
        />
      </Field>

      <Field label="Field Label" required>
        <TextInput
          name="field_label"
          value={formData.field_label}
          onChange={onChange}
          placeholder="e.g. Status"
          error={formErrors.field_label}
        />
      </Field>

      <Field label="Data Type" required>
        <SelectInput
          name="data_type"
          value={formData.data_type}
          onChange={onChange}
          options={dataTypeOptions}
          showAll={false}
          error={formErrors.data_type}
        />
      </Field>

      <div className="flex gap-8">
        <Field label="Configurable">
          <SwitchToggle
            name="is_configurable"
            checked={!!formData.is_configurable}
            onChange={handleToggle}
          />
        </Field>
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
