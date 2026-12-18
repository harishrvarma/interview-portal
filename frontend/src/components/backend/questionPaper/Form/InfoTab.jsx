import { useEffect, useRef } from "react";
import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import FormActions from "@/components/backend/core/FormActions";
import PolicyComplianceModal from "@/components/backend/questionPaper/PolicyComplianceModal";
import Icon from "@/components/backend/core/Icon";
import { CheckCircle, ShieldAlert, AlertTriangle } from "lucide-react";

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

export default function PaperInfoTab({
  formData,
  formErrors,
  onChange,
  isCreate,
  designationOptions = [],
  statusOptions = [],
  policyOptions = [],
  difficultyOptions = [],
  isLayer = false,
  policyCompliance = null,
  showComplianceModal = false,
  setShowComplianceModal = () => {},
  checkingPolicy = false,
  checkPolicyCompliance = () => {},
  setFormData,
  onSave,
  onSaveAndContinue,
  onCancel,
  submitting = false
}) {

  const applyPolicyDataToForm = (policy) => {
    if (!policy) return;
    const updates = {};
    if (policy.designation_id != null && policy.designation_id !== "") {
      updates.designation_id = String(policy.designation_id);
    }
    if (policy.title || policy.name) {
      updates.title = String(policy.title || policy.name);
    }
    if (policy.description != null) {
      updates.description = String(policy.description);
    }
    if (policy.total_marks != null) {
      updates.total_marks = String(policy.total_marks);
    }
    if (policy.duration_minutes != null) {
      updates.duration_minutes = String(policy.duration_minutes);
    }
    if (policy.difficulty_status_id != null) {
      updates.difficulty_level = String(policy.difficulty_status_id);
    }

    if (setFormData) {
      setFormData(prev => ({ ...prev, ...updates }));
    } else {
      for (const [k, v] of Object.entries(updates)) {
        onChange({ target: { name: k, value: v } });
      }
    }
  };

  const handlePolicySelectChange = (e) => {
    onChange(e);
    const newPolicyId = e.target.value;
    if (newPolicyId) {
      checkPolicyCompliance(newPolicyId).then((comp) => {
        if (comp?.policy) {
          applyPolicyDataToForm(comp.policy);
        }
      });
    }
  };

  const handleRebuildCheckboxChange = (e) => {
    const checked = e.target.checked;
    onChange({ target: { name: "rebuild_paper", value: checked ? 1 : 0 } });
    if (checked && formData.policy_id) {
      checkPolicyCompliance(formData.policy_id).then((comp) => {
        if (comp?.policy) {
          applyPolicyDataToForm(comp.policy);
        }
      });
    }
  };

  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4"}>
      <div className={isLayer ? "flex-1 overflow-y-auto px-1 space-y-6 pb-6 min-h-0" : "space-y-6"}>
        
        <Section title="Policy Configuration">
          <Field label="Question Policy Config">
            <SelectInput
              name="policy_id"
              value={formData.policy_id || ""}
              onChange={handlePolicySelectChange}
              options={policyOptions}
              showAll={true}
              allLabel="Select Policy Rules..."
              error={formErrors.policy_id}
            />
          </Field>

          <div className="pt-6 flex items-center">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-gray-700 hover:text-gray-900">
              <input
                type="checkbox"
                name="rebuild_paper"
                checked={Boolean(formData.rebuild_paper)}
                onChange={handleRebuildCheckboxChange}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-gray-300 transition-colors"
              />
              <span>Rebuild Paper</span>
            </label>
          </div>

          {checkingPolicy && (
            <div className="col-span-2 text-xs text-gray-500 flex items-center gap-1.5 font-medium">
              <span className="inline-block w-3 h-3 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></span>
              Evaluating Question Bank Availability...
            </div>
          )}

          {/* Warning Message in Edit Mode when Rebuild Paper is checked */}
          {!isCreate && Boolean(formData.rebuild_paper) && (
            <div className="col-span-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5 shadow-sm animate-in fade-in duration-150">
              <Icon icon={AlertTriangle} className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold block text-amber-950 mb-0.5">Warning: Paper Rebuild Requested</strong>
                Saving this form will completely recreate paper sections and questions matching policy rules. Any manual modifications to sections or questions will be elapsed.
              </div>
            </div>
          )}
        </Section>

        <Section title="General Information">
          <Field label="Paper Code" required className="col-span-2">
            <TextInput
              name="code"
              disabled={!isCreate}
              value={formData.code || ""}
              onChange={onChange}
              placeholder="e.g. QPR20260727193347123"
              error={formErrors.code}
            />
          </Field>

          <Field label="Paper Title" required className="col-span-2">
            <TextInput
              name="title"
              value={formData.title || ""}
              onChange={onChange}
              placeholder="e.g. JS Core Concepts Midterm"
              error={formErrors.title}
            />
          </Field>

          {/* Designation (Single Select) */}
          <Field label="Designation" required>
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
                placeholder="Details about the exam paper..."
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

          <Field label="Total Marks">
            <TextInput
              type="number"
              name="total_marks"
              value={formData.total_marks || "0"}
              onChange={onChange}
              placeholder="e.g. 100"
              error={formErrors.total_marks}
            />
          </Field>

          <Field label="Duration (Minutes)">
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
              name="status_id"
              value={formData.status_id || "1"}
              onChange={onChange}
              options={statusOptions}
              showAll={false}
              error={formErrors.status_id}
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

      <PolicyComplianceModal
        isOpen={showComplianceModal}
        onClose={() => setShowComplianceModal(false)}
        complianceData={policyCompliance}
        loading={checkingPolicy}
      />
    </div>
  );
}
