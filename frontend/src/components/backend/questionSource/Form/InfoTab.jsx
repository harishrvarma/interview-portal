import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import FormActions from "@/components/backend/core/FormActions";

export default function QuestionSourceInfoTab({
  formData = {},
  formErrors = {},
  onChange,
  isCreate,
  isLayer = false,
  onSave,
  onCancel,
  submitting = false
}) {
  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4"}>
      <div className={isLayer ? "flex-1 overflow-y-auto p-4 space-y-4 min-h-0" : "p-4 space-y-4"}>
        <Field label="Name" required error={formErrors.name}>
          <TextInput
            name="name"
            value={formData.name || ""}
            onChange={onChange}
            placeholder="e.g. GeeksforGeeks, LeetCode, Custom Bank"
            required
          />
        </Field>

        <Field label="URL" error={formErrors.url}>
          <TextInput
            type="url"
            name="url"
            value={formData.url || ""}
            onChange={onChange}
            placeholder="e.g. https://geeksforgeeks.org"
          />
        </Field>

        <Field label="Primary Key / Mapping Code" error={formErrors.primary_key}>
          <TextInput
            name="primary_key"
            value={formData.primary_key || ""}
            onChange={onChange}
            placeholder="e.g. GFG_ID, LEET_CODE"
          />
        </Field>

        <Field label="Note / Description" error={formErrors.note}>
          <TextareaInput
            name="note"
            value={formData.note || ""}
            onChange={onChange}
            rows={4}
            placeholder="Enter additional details or notes about this question source..."
          />
        </Field>
      </div>

      {isLayer && (
        <FormActions
          submitting={submitting}
          onCancel={onCancel}
          saveLabel={isCreate ? "Save Question Source" : "Update Question Source"}
          showSaveAndContinue={false}
        />
      )}
    </div>
  );
}
