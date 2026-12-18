import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";

export default function AdminResourceInfoTab({ formData, formErrors, parentOptions = [], statusOptions = [], onChange }) {
  return (
    <div className="grid grid-cols-2 gap-x-8 gap-y-4">
      <Field label="Name" required>
        <TextInput name="name" value={formData.name || ""} onChange={onChange} placeholder="Resource Name" error={formErrors.name} />
      </Field>

      <Field label="Parent Resource">
        <SelectInput name="parent_resource_id" value={formData.parent_resource_id || ""} onChange={onChange} options={parentOptions} showAll={true} allLabel="None (Root Resource)" placeholder="None (Root Resource)" error={formErrors.parent_resource_id} />
      </Field>

      <Field label="Method">
        <SelectInput name="method" value={formData.method || ""} onChange={onChange} options={[
          { value: "GET", label: "GET" },
          { value: "POST", label: "POST" },
          { value: "PUT", label: "PUT" },
          { value: "DELETE", label: "DELETE" }
        ]} showAll={true} allLabel="None (Folder/Group)" placeholder="None (Folder/Group)" error={formErrors.method} />
      </Field>

      <Field label="Route Path">
        <TextInput name="route" value={formData.route || ""} onChange={onChange} placeholder="/admin/custom-path (optional)" error={formErrors.route} />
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
