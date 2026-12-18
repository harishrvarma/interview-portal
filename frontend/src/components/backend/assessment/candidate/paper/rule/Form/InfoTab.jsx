import React from "react";
import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import ColorPickerInput from "@/components/backend/core/form-elements/ColorPickerInput";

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

export default function AssessmentCandidatePaperRuleInfoTab({
  formData,
  formErrors,
  onChange,
  statusOptions = [],
  timeframeOptions = [],
  uiSeverityOptions = [],
  allowEntryOptions = [],
  canModifyAnswersOptions = [],
  isActiveOptions = [],
}) {
  return (
    <div className="space-y-6">
      <Section title="Rule Matching Criteria">
        {/* Timeframe */}
        <Field label="Timeframe Code" required className="col-span-1">
          <SelectInput
            name="paper_timeframe_code"
            value={formData.paper_timeframe_code || ""}
            onChange={onChange}
            error={formErrors.paper_timeframe_code}
            options={timeframeOptions}
            showAll={false}
          />
        </Field>

        {/* Candidate Paper Status */}
        <Field label="Candidate Paper Status" required className="col-span-1">
          <SelectInput
            name="candidate_paper_status_id"
            value={formData.candidate_paper_status_id || ""}
            onChange={onChange}
            error={formErrors.candidate_paper_status_id}
            options={statusOptions}
            showAll={false}
          />
        </Field>
      </Section>

      <Section title="Rule Actions & Settings">
        {/* Allow Entry */}
        <Field label="Allow Entry" className="col-span-1">
          <SelectInput
            name="allow_entry"
            value={formData.allow_entry !== undefined ? String(formData.allow_entry) : "0"}
            onChange={onChange}
            error={formErrors.allow_entry}
            options={allowEntryOptions}
            showAll={false}
          />
        </Field>

        {/* Can Modify Answers */}
        <Field label="Can Modify Answers" className="col-span-1">
          <SelectInput
            name="can_modify_answers"
            value={formData.can_modify_answers !== undefined ? String(formData.can_modify_answers) : "0"}
            onChange={onChange}
            error={formErrors.can_modify_answers}
            options={canModifyAnswersOptions}
            showAll={false}
          />
        </Field>

        {/* UI Severity Code */}
        <Field label="UI Severity Style" className="col-span-1">
          <SelectInput
            name="ui_severity_code"
            value={formData.ui_severity_code || "warning"}
            onChange={onChange}
            error={formErrors.ui_severity_code}
            options={uiSeverityOptions}
            showAll={false}
          />
        </Field>

        {/* Background Color */}
        <Field label="Background Color" className="col-span-1">
          <ColorPickerInput
            name="bgcolor"
            value={formData.bgcolor || ""}
            onChange={onChange}
            error={formErrors.bgcolor}
          />
        </Field>

        {/* Is Active */}
        <Field label="Status" className="col-span-1">
          <SelectInput
            name="is_active"
            value={formData.is_active !== undefined ? String(formData.is_active) : "1"}
            onChange={onChange}
            error={formErrors.is_active}
            options={isActiveOptions}
            showAll={false}
          />
        </Field>
      </Section>

      <Section title="Display Messages & Description" cols={1}>
        {/* Display Title */}
        <Field label="Display Title" required className="col-span-1">
          <TextInput
            name="display_title"
            value={formData.display_title || ""}
            onChange={onChange}
            error={formErrors.display_title}
            placeholder="e.g. This Assessment is Not Yet Open"
          />
        </Field>

        {/* Display Sub Message */}
        <Field label="Display Sub Message" required className="col-span-1">
          <TextareaInput
            name="display_sub_message"
            value={formData.display_sub_message || ""}
            onChange={onChange}
            error={formErrors.display_sub_message}
            placeholder="Enter detailed sub-message. Placeholders like [start_at] or [X] will be replaced dynamically."
            rows={3}
          />
        </Field>

        {/* Description */}
        <Field label="Description" className="col-span-1">
          <TextareaInput
            name="description"
            value={formData.description || ""}
            onChange={onChange}
            error={formErrors.description}
            placeholder="Enter rule description..."
            rows={2}
          />
        </Field>
      </Section>
    </div>
  );
}
