import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import HierarchicalSingleSelect from "@/components/backend/core/form-elements/HierarchicalSingleSelect";
import IconPicker from "@/components/backend/core/form-elements/IconPicker";

export default function MenuInfoTab({ formData, formErrors, parentOptions = [], typeOptions = [], statusOptions = [], onChange }) {
  const isFolder = String(formData.menu_type || "").toUpperCase() === "FOLDER";

  return (
    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
      <Field label="Title" required>
        <TextInput name="title" value={formData.title || ""} onChange={onChange} placeholder="Menu Title" error={formErrors.title} />
      </Field>

      <Field label="Menu Type" required>
        <SelectInput name="menu_type" value={formData.menu_type || "LINK"} onChange={onChange} options={typeOptions} showAll={false} error={formErrors.menu_type} />
      </Field>

      <Field label="Parent Menu">
        <HierarchicalSingleSelect
          name="parent_id"
          value={formData.parent_id || ""}
          onChange={onChange}
          options={parentOptions}
          allLabel="None (Parent Menu)"
          error={formErrors.parent_id}
        />
      </Field>

      <Field label="Route Path">
        <TextInput
          name="route_path"
          value={isFolder ? "" : (formData.route_path || "")}
          onChange={onChange}
          disabled={isFolder}
          placeholder={isFolder ? "Disabled for FOLDER menu type" : "/admin/custom-path"}
          error={formErrors.route_path}
        />
      </Field>

      <Field label="Icon Class">
        <IconPicker
          name="icon_class"
          value={formData.icon_class || ""}
          onChange={onChange}
          placeholder="Select icon..."
        />
      </Field>

      <Field label="Position">
        <TextInput type="number" step="0.01" name="position" value={formData.position || "0.00"} onChange={onChange} placeholder="0.00" error={formErrors.position} />
      </Field>

      <Field label="Status" required>
        <SelectInput name="is_active" value={formData.is_active || "1"} onChange={onChange} options={statusOptions} showAll={false} error={formErrors.is_active} />
      </Field>
    </div>
  );
}
