import { useState } from 'react';
import { RefreshCw, Copy, Check } from 'lucide-react';
import Field from '@/components/backend/core/form-elements/Field';
import TextInput from '@/components/backend/core/form-elements/TextInput';
import TextareaInput from '@/components/backend/core/form-elements/TextareaInput';
import SelectInput from '@/components/backend/core/form-elements/SelectInput';
import MultiSelectDropdown from '@/components/backend/core/form-elements/MultiSelectDropdown';
import HierarchicalMultiSelect from '@/components/backend/core/form-elements/HierarchicalMultiSelect';
import DateTimeRangeInput from '@/components/backend/core/form-elements/DateTimeRangeInput';
import FormActions from '@/components/backend/core/FormActions';

function buildCategoryGroups(categoryOptions) {
  // Group by root-level ancestor (first segment of path_ids)
  // e.g. path_ids="5/12/34" → root id is "5", label taken from the first part of the hierarchical label
  const map = new Map();
  for (const cat of categoryOptions) {
    const pathSegments = cat.path_ids ? cat.path_ids.split('/') : [];
    const rootId    = pathSegments[0] ?? '__none__';
    // The hierarchical label is "Root / ... / Leaf"; first token = root name
    const labelParts = (cat.label || '').split(' / ');
    const rootLabel  = labelParts[0] || 'Uncategorized';
    if (!map.has(rootId)) map.set(rootId, { groupKey: rootId, groupLabel: rootLabel, options: [] });
    map.get(rootId).options.push({ value: cat.value, label: cat.label, path_ids: cat.path_ids });
  }
  return Array.from(map.values());
}

function Section({ title, children, cols = 2 }) {
  const gridClass = cols === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2';
  return (
    <div className="space-y-2">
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

export default function AssessmentInfoTab({
  formData,
  formErrors = {},
  isCreate,
  onChange,
  typeOptions = [],
  registrationOptions = [],
  statusOptions = [],
  categoryOptions = [],
  designationOptions = [],
  collegeOptions = [],
  courseOptions = [],
  branchOptions = [],
  onCollegeChange,
  onCourseChange,
  onBranchChange,
  onGenerateUrlKey = null,
  onCopyUrl = null,
  onSave,
  onSaveAndContinue,
  submitting = false,
  onCancel,
  isLayer = false,
  showActions = true,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (onCopyUrl && formData.registration_url_key) {
      onCopyUrl(formData.registration_url_key).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  };

  const handleMultiSelect = (name, values) => {
    onChange({ target: { name, value: values } });
  };

  // Show Technology if no designation selected (default) OR any selected designation has is_technical == 1
  const selectedDesignations = formData.designation_ids || [];
  const hasTechnical = selectedDesignations.some((selId) => {
    const opt = designationOptions.find((d) => Number(d.value) === Number(selId));
    return Number(opt?.is_technical) === 1;
  });
  const showTechnology = true; // Always show Technology dropdown

  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4 pt-6"}>
      <div className={isLayer ? "flex-1 overflow-y-auto px-1 space-y-4 pb-6 min-h-0" : "space-y-4"}>

        {/* ── College / Course / Branch Mapping ────────────────── */}
        <Section title="College / Course / Branch Mapping" cols={3}>
          <Field label="College" required>
            <SelectInput
              name="college_id"
              value={formData.college_ids?.[0] != null ? String(formData.college_ids[0]) : ""}
              onChange={onCollegeChange}
              options={collegeOptions}
              showAll={true}
              allLabel="Select College"
              showSearch={true}
              error={formErrors.college_ids || formErrors.college_id}
            />
          </Field>

          <Field label="Courses" required>
            <MultiSelectDropdown
              name="course_ids"
              options={courseOptions}
              selected={formData.course_ids || []}
              onChange={onCourseChange}
              placeholder="Select Mapped Courses"
              showSearch={true}
              error={formErrors.course_ids}
            />
          </Field>

          <Field label="Branches" required>
            <MultiSelectDropdown
              name="branch_ids"
              options={branchOptions}
              selected={formData.branch_ids || []}
              onChange={onBranchChange}
              placeholder="Select Mapped Branches"
              showSearch={true}
              error={formErrors.branch_ids}
            />
          </Field>
        </Section>

        {/* ── Designations & Technology ─────────────────────── */}
        <Section title="Designations & Technology">
          <Field label="Designations" required>
            <MultiSelectDropdown
              name="designation_ids"
              options={designationOptions}
              selected={formData.designation_ids || []}
              onChange={handleMultiSelect}
              placeholder="Select Designations"
              showSearch={true}
              error={formErrors.designation_ids}
            />
          </Field>

          {showTechnology ? (
            <Field label="Technology" required={hasTechnical}>
              <HierarchicalMultiSelect
                name="category_ids"
                selected={formData.category_ids || []}
                onChange={handleMultiSelect}
                options={categoryOptions}
                placeholder="Select Technologies"
                error={formErrors.category_ids}
                showGroupCheckbox={true}
              />
            </Field>
          ) : (
            <div /> /* keep grid balanced */
          )}
        </Section>

        {/* ── Basic Information ─────────────────────────────── */}
        <Section title="Basic Information">
          <Field label="Drive Code" required>
            <TextInput
              name="assessment_code"
              value={formData.assessment_code || ''}
              onChange={onChange}
              placeholder="e.g. ASM-2026-001"
              error={formErrors.assessment_code}
            />
          </Field>

          <Field label="Title" required>
            <TextInput
              name="title"
              value={formData.title || ''}
              onChange={onChange}
              placeholder="e.g. Software Engineer Aptitude Test"
              error={formErrors.title}
            />
          </Field>

          <div className="md:col-span-2">
            <Field label="Description">
              <TextareaInput
                name="description"
                value={formData.description || ''}
                onChange={onChange}
                placeholder="Enter drive details and guidelines..."
                rows={3}
              />
            </Field>
          </div>

          <Field label="Drive Type">
            <SelectInput
              name="assessment_type_id"
              value={formData.assessment_type_id || ''}
              onChange={onChange}
              options={typeOptions}
              showAll={true}
              allLabel="Select Type"
            />
          </Field>

          <Field label="Drive Status">
            <SelectInput
              name="assessment_status_id"
              value={formData.assessment_status_id ?? '1'}
              onChange={onChange}
              options={statusOptions}
              showAll={false}
            />
          </Field>
        </Section>

        {/* ── Registration ──────────────────────────────────── */}
        <Section title="Registration">
          <Field label="Registration URL Key" required>
            <div className="flex items-start gap-2">
              <TextInput
                name="registration_url_key"
                value={formData.registration_url_key || ''}
                onChange={onChange}
                placeholder={isCreate ? "Click generate or type manually" : "Enter registration URL key"}
                className="flex-1"
                error={formErrors.registration_url_key}
              />
              {formData.registration_url_key && (
                <button
                  type="button"
                  onClick={handleCopy}
                  title="Copy full registration URL"
                  className="flex items-center justify-center p-2.5 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-500 hover:text-gray-700 bg-white transition-colors h-[38px] w-[38px]"
                >
                  {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </button>
              )}
              {isCreate && (
                <button
                  type="button"
                  onClick={onGenerateUrlKey}
                  title="Generate unique URL key"
                  className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-orange-500 hover:bg-orange-600 rounded-lg transition-colors whitespace-nowrap h-[38px]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Generate
                </button>
              )}
            </div>
          </Field>
 
          <Field label="Registration Duration" required>
            <DateTimeRangeInput
              startName="registration_start_at"
              endName="registration_end_at"
              startValue={formData.registration_start_at}
              endValue={formData.registration_end_at}
              onChange={onChange}
              startError={formErrors.registration_start_at}
              endError={formErrors.registration_end_at}
            />
          </Field>
        </Section>



      </div>
      {showActions && (
        <FormActions
          className={isLayer ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : ""}
          submitting={submitting}
          onSave={onSave}
          onSaveAndContinue={onSaveAndContinue}
          onCancel={onCancel}
          showSaveAndContinue={true}
        />
      )}
    </div>
  );
}
