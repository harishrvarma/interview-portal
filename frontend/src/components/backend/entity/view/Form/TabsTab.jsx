import { useEffect } from 'react';
import Field from '@/components/backend/core/form-elements/Field';
import TextInput from '@/components/backend/core/form-elements/TextInput';
import SwitchToggle from '@/components/backend/core/form-elements/SwitchToggle';
import Button from '@/components/backend/core/Button';

export default function EntityViewTabsTab({
  formData, formErrors,
  onTabChange, onAddTab, onRemoveTab,
  fetchTabData,
}) {
  useEffect(() => {
    fetchTabData?.('entity_view_tabs');
  }, []);

  const tabs = formData.tabs || [];

  const handleToggle = (index, field) => (e) => {
    // is_default: turning OFF is blocked — set another tab as default instead
    if (field === 'is_default' && !e.target.checked) return;
    onTabChange(index, field, e.target.checked ? 1 : 0);
  };

  return (
    <div>
      {formErrors.tabs && (
        <p className="mb-3 text-xs text-red-500">{formErrors.tabs}</p>
      )}

      {tabs.map((tab, i) => (
        <div key={i} className="mb-4 rounded border border-gray-200 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 uppercase">Tab {i + 1}</span>
            {tabs.length > 1 && (
              <button
                type="button"
                onClick={() => onRemoveTab(i)}
                className="text-xs text-red-500 hover:text-red-700"
              >
                Remove
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-x-4">
            <Field label="Tab Code" required>
              <TextInput
                name={`tab_code_${i}`}
                value={tab.tab_code}
                onChange={e => onTabChange(i, 'tab_code', e.target.value)}
                placeholder="e.g. entity_info"
                error={formErrors[`tabs.${i}.tab_code`]}
              />
            </Field>
            <Field label="Tab Label" required>
              <TextInput
                name={`tab_label_${i}`}
                value={tab.label}
                onChange={e => onTabChange(i, 'label', e.target.value)}
                placeholder="e.g. Entity Info"
                error={formErrors[`tabs.${i}.label`]}
              />
            </Field>
          </div>

          <div className="grid grid-cols-3 gap-x-4">
            <Field label="Component Name">
              <TextInput
                name={`component_name_${i}`}
                value={tab.component_name}
                onChange={e => onTabChange(i, 'component_name', e.target.value)}
                placeholder="e.g. EntityInfoTab"
              />
            </Field>
            <Field label="Position">
              <TextInput
                name={`tab_position_${i}`}
                value={tab.position}
                onChange={e => onTabChange(i, 'position', e.target.value)}
                placeholder="0.00"
                type="number"
                step="0.01"
              />
            </Field>
            <div className="grid grid-cols-2 gap-x-4">
              <Field label="Is Default">
                <SwitchToggle
                  name={`is_default_${i}`}
                  checked={!!tab.is_default}
                  onChange={handleToggle(i, 'is_default')}
                />
              </Field>
              <Field label="Active">
                <SwitchToggle
                  name={`tab_is_active_${i}`}
                  checked={!!tab.is_active}
                  onChange={handleToggle(i, 'is_active')}
                />
              </Field>
            </div>
          </div>
        </div>
      ))}

      <Button type="button" variant="ghost" size="sm" onClick={onAddTab}>
        + Add Tab
      </Button>
    </div>
  );
}
