import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";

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

export default function QuestionTypeInfoTab({
  formData,
  formErrors,
  onChange,
  statusOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="Question Type Details">
        <Field label="Type Code" required>
          <TextInput
            name="type_code"
            value={formData.type_code || ""}
            onChange={onChange}
            error={formErrors.type_code}
            placeholder="Enter type code..."
          />
        </Field>

        <Field label="Type Name" required>
          <TextInput
            name="type_name"
            value={formData.type_name || ""}
            onChange={onChange}
            error={formErrors.type_name}
            placeholder="Enter type name..."
          />
        </Field>

        <Field label="Input Component">
          <TextInput
            name="input_component"
            value={formData.input_component || ""}
            onChange={onChange}
            error={formErrors.input_component}
            placeholder="Enter input component..."
          />
        </Field>

        <Field label="Evaluator Engine">
          <TextInput
            name="evaluator_engine"
            value={formData.evaluator_engine || ""}
            onChange={onChange}
            error={formErrors.evaluator_engine}
            placeholder="Enter evaluator engine..."
          />
        </Field>

        <Field label="Max Options">
          <TextInput
            name="max_options_allowed"
            value={formData.max_options_allowed || ""}
            onChange={onChange}
            error={formErrors.max_options_allowed}
            placeholder="Enter max options..."
          />
        </Field>

        <Field label="Position">
          <TextInput
            name="position"
            value={formData.position || ""}
            onChange={onChange}
            error={formErrors.position}
            placeholder="Enter position..."
          />
        </Field>

        <Field label="Status">
          <SelectInput
            name="status"
            value={formData.status ?? ""}
            onChange={onChange}
            options={statusOptions}
            showAll={false}
          />
        </Field>
      </Section>
    </div>
  );
}
