import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import FormActions from "@/components/backend/core/FormActions";

function Section({ title, children, cols = 2 }) {
  const gridClass = cols === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2';
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
        {title}
      </h3>
      <div className="rounded-lg bg-gray-50 border border-gray-200 p-5">
        <div className={`grid ${gridClass} gap-x-6 gap-y-5`}>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function QuestionPolicyInfoTab({
  formData,
  formErrors,
  onChange,
  isCreate,
  difficultyOptions = [],
  designationOptions = [],
  statusOptions = [],
  isLayer = false,
  onSave,
  onSaveAndContinue,
  onCancel,
  submitting = false
}) {
  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4"}>
      <div className={isLayer ? "flex-1 overflow-y-auto px-1 space-y-6 pb-6 min-h-0" : "space-y-6"}>
        
        <Section title="General Information">
          <Field label="Policy Title" required>
            <TextInput
              name="title"
              value={formData.title || ""}
              onChange={onChange}
              placeholder="e.g. JavaScript Basic Policy"
              error={formErrors.title}
            />
          </Field>

          <Field label="Designation">
            <SelectInput
              name="designation_id"
              value={formData.designation_id || ""}
              onChange={onChange}
              options={designationOptions}
              showAll={true}
              allLabel="Select Designation..."
              error={formErrors.designation_id}
            />
          </Field>

          <div className="hidden md:block"></div>

          <div className="col-span-2">
            <Field label="Description">
              <TextareaInput
                name="description"
                value={formData.description || ""}
                onChange={onChange}
                placeholder="Details about the question policy..."
                error={formErrors.description}
                rows={3}
              />
            </Field>
          </div>
        </Section>

        <Section title="Exam Configurations">
          <Field label="Difficulty Status" required>
            <SelectInput
              name="difficulty_level"
              value={formData.difficulty_level || ""}
              onChange={onChange}
              options={difficultyOptions}
              showAll={true}
              allLabel="Select Difficulty..."
              error={formErrors.difficulty_level}
            />
          </Field>

          <Field label="Total Marks" required>
            <TextInput
              type="number"
              name="total_marks"
              value={formData.total_marks || ""}
              onChange={onChange}
              placeholder="e.g. 100"
              error={formErrors.total_marks}
            />
          </Field>

          <Field label="Duration (Minutes)" required>
            <SelectInput
              name="duration_minutes"
              value={formData.duration_minutes || ""}
              onChange={onChange}
              options={[
                { value: "30", label: "30" },
                { value: "60", label: "60" },
                { value: "90", label: "90" },
                { value: "120", label: "120" }
              ]}
              showAll={true}
              allLabel="Select Duration..."
              error={formErrors.duration_minutes}
            />
          </Field>

          <Field label="Status" required>
            <SelectInput
              name="is_active"
              value={formData.is_active !== undefined ? String(formData.is_active) : "1"}
              onChange={onChange}
              options={[
                { value: "1", label: "Active" },
                { value: "0", label: "Inactive" }
              ]}
              showAll={false}
              error={formErrors.is_active}
            />
          </Field>
        </Section>
      </div>

      {isLayer && (
        <FormActions
          className="mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg"
          submitting={submitting}
          onSave={onSave}
          onSaveAndContinue={onSaveAndContinue}
          onCancel={onCancel}
          showSaveAndContinue={true}
          saveLabel="Save"
          saveDisabled={false}
        />
      )}
    </div>
  );
}
