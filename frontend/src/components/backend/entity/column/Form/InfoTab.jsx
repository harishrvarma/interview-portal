import Field from '@/components/backend/core/form-elements/Field';
import TextInput from '@/components/backend/core/form-elements/TextInput';
import TextareaInput from '@/components/backend/core/form-elements/TextareaInput';
import SelectInput from '@/components/backend/core/form-elements/SelectInput';
import SwitchToggle from '@/components/backend/core/form-elements/SwitchToggle';

export default function ColumnInfoTab({
  formData, formErrors, isCreate, onChange,
  groupOptions = [], entityOptions = [],
  fetchGroupOptions,
}) {
  const handleToggle = (e) => {
    onChange({ target: { name: e.target.name, value: e.target.checked ? 1 : 0 } });
  };

  // When entity changes: clear group_id and re-fetch groups for the new entity
  const handleEntityChange = async (e) => {
    onChange(e);
    onChange({ target: { name: 'group_id', value: '' } });
    if (fetchGroupOptions && e.target.value) {
      await fetchGroupOptions(e.target.value);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── 1. Entity & Group Mapping ─────────────────────────── */}
      <div className="border border-gray-150 rounded-xl p-5 bg-gray-50/30 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-4 pb-1.5 border-b border-indigo-100/50">Entity & Group Mapping</h4>
        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
          <Field label="Entity" required>
            <SelectInput
              name="entity_id"
              value={formData.entity_id}
              onChange={handleEntityChange}
              options={entityOptions}
              showAll={true}
              error={formErrors.entity_id}
            />
          </Field>

          <Field label="Group" required>
            <SelectInput
              name="group_id"
              value={formData.group_id}
              onChange={onChange}
              options={groupOptions}
              showAll={true}
              error={formErrors.group_id}
            />
          </Field>
        </div>
      </div>

      {/* ── 2. Column Metadata ────────────────────────────────── */}
      <div className="border border-gray-150 rounded-xl p-5 bg-gray-50/30 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-4 pb-1.5 border-b border-indigo-100/50">Column Metadata</h4>
        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
          <Field label="Column Code" required>
            <TextInput
              name="code"
              value={formData.code}
              onChange={onChange}
              placeholder="e.g. first_name"
              error={formErrors.code}
            />
          </Field>

          <Field label="Reference Code">
            <TextInput
              name="ref_code"
              value={formData.ref_code || ''}
              onChange={onChange}
              placeholder="e.g. ref_code"
              error={formErrors.ref_code}
            />
          </Field>

          <Field label="Column Name" required>
            <TextInput
              name="name"
              value={formData.name}
              onChange={onChange}
              placeholder="e.g. First Name"
              error={formErrors.name}
            />
          </Field>

          <Field label="Description">
            <TextareaInput
              name="description"
              value={formData.description}
              onChange={onChange}
              placeholder="Optional description"
              rows={3}
            />
          </Field>
        </div>
      </div>

      {/* ── 3. Display Configuration ─────────────────────────── */}
      <div className="border border-gray-150 rounded-xl p-5 bg-gray-50/30 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-4 pb-1.5 border-b border-indigo-100/50">Display Configuration</h4>
        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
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

          <Field label="Alignment" required>
            <SelectInput
              name="alignment"
              value={formData.alignment}
              onChange={onChange}
              options={[
                { value: 'Left', label: 'Left' },
                { value: 'Right', label: 'Right' },
                { value: 'Center', label: 'Center' },
              ]}
              showAll={false}
              error={formErrors.alignment}
            />
          </Field>

          <Field label="Filter Component">
            <TextInput
              name="filter_component"
              value={formData.filter_component}
              onChange={onChange}
              placeholder="e.g. text, multiselect, date_range"
            />
          </Field>
        </div>
      </div>

      {/* ── 4. Behavior & Visibility ─────────────────────────── */}
      <div className="border border-gray-150 rounded-xl p-5 bg-gray-50/30 shadow-sm">
        <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-4 pb-1.5 border-b border-indigo-100/50">Behavior & Visibility</h4>
        <div className="flex gap-8 py-2">
          <Field label="Default Checked">
            <SwitchToggle
              name="is_default_checked"
              checked={!!formData.is_default_checked}
              onChange={handleToggle}
            />
          </Field>
          <Field label="Enabled">
            <SwitchToggle
              name="is_enabled"
              checked={!!formData.is_enabled}
              onChange={handleToggle}
            />
          </Field>
          <Field label="Static">
            <SwitchToggle
              name="is_static"
              checked={!!formData.is_static}
              onChange={handleToggle}
            />
          </Field>
          <Field label="Sortable">
            <SwitchToggle
              name="is_sortable"
              checked={!!formData.is_sortable}
              onChange={handleToggle}
            />
          </Field>
          <Field label="Filterable">
            <SwitchToggle
              name="is_filtrable"
              checked={!!formData.is_filtrable}
              onChange={handleToggle}
            />
          </Field>
        </div>
      </div>
    </div>
  );
}
