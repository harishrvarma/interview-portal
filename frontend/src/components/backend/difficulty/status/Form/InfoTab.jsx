import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import ColorPickerInput from "@/components/backend/core/form-elements/ColorPickerInput";

function Section({ title, children }) {
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">{title}</h3>
      <div className="rounded-lg bg-gray-50 border border-gray-200 p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function DifficultyStatusInfoTab({
  formData,
  formErrors,
  onChange
}) {
  return (
    <div className="space-y-6">
      <Section title="Difficulty Status Details">
        <Field label="Code" required>
          <TextInput
            name="code"
            value={formData.code || ""}
            onChange={onChange}
            error={formErrors.code}
            placeholder="Enter code..."
          />
        </Field>

        <Field label="Display Label" required>
          <TextInput
            name="display_label"
            value={formData.display_label || ""}
            onChange={onChange}
            error={formErrors.display_label}
            placeholder="Enter display label..."
          />
        </Field>

        <Field label="Background Color">
          <ColorPickerInput
            name="bgcolor"
            value={formData.bgcolor || ""}
            onChange={onChange}
            error={formErrors.bgcolor}
          />
        </Field>

        <Field label="Description">
          <TextInput
            name="description"
            value={formData.description || ""}
            onChange={onChange}
            error={formErrors.description}
            placeholder="Enter description..."
          />
        </Field>

        <Field label="Position">
          <TextInput
            name="position"
            value={formData.position || ""}
            onChange={onChange}
            error={formErrors.position}
            placeholder="Enter position (integer)..."
          />
        </Field>

        <Field label="Default Marks">
          <TextInput
            name="default_marks"
            value={formData.default_marks || ""}
            onChange={onChange}
            error={formErrors.default_marks}
            placeholder="Enter default marks..."
          />
        </Field>

        <Field label="Default Time (Seconds)">
          <TextInput
            name="default_time"
            value={formData.default_time || ""}
            onChange={onChange}
            error={formErrors.default_time}
            placeholder="Enter default time in seconds..."
          />
        </Field>
      </Section>
    </div>
  );
}
