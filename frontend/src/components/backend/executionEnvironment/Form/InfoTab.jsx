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

export default function ExecutionEnvironmentInfoTab({
  formData,
  formErrors,
  onChange,
  is_activeOptions = [],
  runtimeTypeOptions = [],
  booleanOptions = []
}) {
  return (
    <div className="space-y-6">
      <Section title="General Details">
        <Field label="Runtime Name" required>
          <TextInput
            name="runtime_name"
            value={formData.runtime_name || ""}
            onChange={onChange}
            error={formErrors.runtime_name}
            placeholder="e.g. Python 3"
          />
        </Field>

        <Field label="Runtime Code" required>
          <TextInput
            name="runtime_code"
            value={formData.runtime_code || ""}
            onChange={onChange}
            error={formErrors.runtime_code}
            placeholder="e.g. python3"
          />
        </Field>

        <Field label="Runtime Type" required>
          <SelectInput
            name="runtime_type"
            value={formData.runtime_type ?? ""}
            onChange={onChange}
            options={runtimeTypeOptions}
            showAll={false}
            error={formErrors.runtime_type}
          />
        </Field>

        <Field label="File Extension">
          <TextInput
            name="file_extension"
            value={formData.file_extension || ""}
            onChange={onChange}
            error={formErrors.file_extension}
            placeholder="e.g. py"
          />
        </Field>

        <Field label="Version">
          <TextInput
            name="version"
            value={formData.version || ""}
            onChange={onChange}
            error={formErrors.version}
            placeholder="e.g. 3.8.1"
          />
        </Field>
      </Section>

      <Section title="Language Configurations">
        <Field label="Judge0 Language ID">
          <TextInput
            name="judge0_language_id"
            type="number"
            value={formData.judge0_language_id || ""}
            onChange={onChange}
            error={formErrors.judge0_language_id}
            placeholder="e.g. 71"
          />
        </Field>

        <Field label="Judge0 Language Name">
          <TextInput
            name="judge0_language_name"
            value={formData.judge0_language_name || ""}
            onChange={onChange}
            error={formErrors.judge0_language_name}
            placeholder="e.g. Python (3.8.1)"
          />
        </Field>

        <Field label="Monaco Language ID">
          <TextInput
            name="monaco_language_id"
            value={formData.monaco_language_id || ""}
            onChange={onChange}
            error={formErrors.monaco_language_id}
            placeholder="e.g. python"
          />
        </Field>
      </Section>

      <Section title="Execution Engine Configuration">
        <Field label="Execution Engine">
          <SelectInput
            name="execution_engine"
            value={formData.execution_engine ?? "judge0"}
            onChange={onChange}
            options={[
              { value: 'judge0', label: 'Judge0 API' },
              { value: 'custom_api', label: 'Custom Backend API' }
            ]}
            showAll={false}
            error={formErrors.execution_engine}
          />
        </Field>

        <Field label="Execution API URL">
          <TextInput
            name="execution_api_url"
            value={formData.execution_api_url || ""}
            onChange={onChange}
            error={formErrors.execution_api_url}
            placeholder="e.g. /questions/run-node-code"
          />
        </Field>
      </Section>

      <Section title="Capability & Status">
        <Field label="Supports Stdin">
          <SelectInput
            name="supports_stdin"
            value={formData.supports_stdin ?? ""}
            onChange={onChange}
            options={booleanOptions}
            showAll={false}
          />
        </Field>

        <Field label="Supports Function Mode">
          <SelectInput
            name="supports_function_mode"
            value={formData.supports_function_mode ?? ""}
            onChange={onChange}
            options={booleanOptions}
            showAll={false}
          />
        </Field>

        <Field label="Supported in Judge0">
          <SelectInput
            name="is_supported_in_judge0"
            value={formData.is_supported_in_judge0 ?? ""}
            onChange={onChange}
            options={booleanOptions}
            showAll={false}
          />
        </Field>

        <Field label="Supported in Monaco">
          <SelectInput
            name="is_supported_in_monaco"
            value={formData.is_supported_in_monaco ?? ""}
            onChange={onChange}
            options={booleanOptions}
            showAll={false}
          />
        </Field>

        <Field label="Is Working">
          <SelectInput
            name="is_working"
            value={formData.is_working ?? ""}
            onChange={onChange}
            options={booleanOptions}
            showAll={false}
          />
        </Field>

        <Field label="Status">
          <SelectInput
            name="is_active"
            value={formData.is_active ?? ""}
            onChange={onChange}
            options={is_activeOptions}
            showAll={false}
          />
        </Field>
      </Section>
    </div>
  );
}
