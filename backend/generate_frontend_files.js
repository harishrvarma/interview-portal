const fs = require('fs');
const path = require('path');

const FE = '\\\\192.168.0.19\\html\\python_projects\\applications\\harish-i\\frontend\\src';

const entities = [
  {
    name: 'assessmentCandidateStatus',
    label: 'Assessment Candidate Status',
    dir: 'assessmentCandidateStatus',
    formId: 'assessment_candidate_status_form',
    entityCode: 'assessment_candidate_status',
    viewCode: 'assessment_candidate_status_form',
    hookName: 'useAssessmentCandidateStatus',
    formName: 'AssessmentCandidateStatusForm',
    tabName: 'AssessmentCandidateStatusInfoTab',
    apiBase: '/assessment-candidate-statuses',
    routeName: 'assessment_candidate_status',
    defaultSort: 'status_id',
    fields: [
      { name: 'status_code', label: 'Status Code', type: 'text', required: true },
      { name: 'display_label', label: 'Display Label', type: 'text', required: true },
      { name: 'allow_exam_entry', label: 'Allow Exam Entry', type: 'select', required: false },
      { name: 'position', label: 'Position', type: 'text', required: false },
    ]
  },
  {
    name: 'assessmentStatus',
    label: 'Assessment Status',
    dir: 'assessmentStatus',
    formId: 'assessment_status_form',
    entityCode: 'assessment_status',
    viewCode: 'assessment_status_form',
    hookName: 'useAssessmentStatus',
    formName: 'AssessmentStatusForm',
    tabName: 'AssessmentStatusInfoTab',
    apiBase: '/assessment-statuses',
    routeName: 'assessment_status',
    defaultSort: 'status_id',
    fields: [
      { name: 'status_code', label: 'Status Code', type: 'text', required: true },
      { name: 'display_label', label: 'Display Label', type: 'text', required: true },
      { name: 'allowed_next_statuses', label: 'Allowed Next Statuses', type: 'text', required: false },
      { name: 'is_joinable', label: 'Is Joinable', type: 'select', required: false },
      { name: 'position', label: 'Position', type: 'text', required: false },
    ]
  },
  {
    name: 'candidateStatus',
    label: 'Candidate Status',
    dir: 'candidateStatus',
    formId: 'candidate_status_form',
    entityCode: 'candidate_status',
    viewCode: 'candidate_status_form',
    hookName: 'useCandidateStatus',
    formName: 'CandidateStatusForm',
    tabName: 'CandidateStatusInfoTab',
    apiBase: '/candidate-statuses',
    routeName: 'candidate_status',
    defaultSort: 'status_id',
    fields: [
      { name: 'status_code', label: 'Status Code', type: 'text', required: true },
      { name: 'display_label', label: 'Display Label', type: 'text', required: true },
      { name: 'allow_exam_access', label: 'Allow Exam Access', type: 'select', required: false },
    ]
  },
  {
    name: 'candidateType',
    label: 'Candidate Type',
    dir: 'candidateType',
    formId: 'candidate_type_form',
    entityCode: 'candidate_type',
    viewCode: 'candidate_type_form',
    hookName: 'useCandidateType',
    formName: 'CandidateTypeForm',
    tabName: 'CandidateTypeInfoTab',
    apiBase: '/candidate-types',
    routeName: 'candidate_type',
    defaultSort: 'candidate_type_id',
    fields: [
      { name: 'candidate_type_code', label: 'Type Code', type: 'text', required: true },
      { name: 'candidate_type_name', label: 'Type Name', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'text', required: false },
      { name: 'is_active', label: 'Status', type: 'select', required: false },
    ]
  },
  {
    name: 'categoryType',
    label: 'Category Type',
    dir: 'categoryType',
    formId: 'category_type_form',
    entityCode: 'category_type',
    viewCode: 'category_type_form',
    hookName: 'useCategoryType',
    formName: 'CategoryTypeForm',
    tabName: 'CategoryTypeInfoTab',
    apiBase: '/category-types',
    routeName: 'category_type',
    defaultSort: 'category_type_id',
    fields: [
      { name: 'category_type', label: 'Category Type', type: 'text', required: true },
      { name: 'position', label: 'Position', type: 'text', required: false },
      { name: 'is_active', label: 'Status', type: 'select', required: false },
    ]
  },
  {
    name: 'questionStatus',
    label: 'Question Status',
    dir: 'questionStatus',
    formId: 'question_status_form',
    entityCode: 'question_status',
    viewCode: 'question_status_form',
    hookName: 'useQuestionStatus',
    formName: 'QuestionStatusForm',
    tabName: 'QuestionStatusInfoTab',
    apiBase: '/question-statuses',
    routeName: 'question_status',
    defaultSort: 'status_id',
    fields: [
      { name: 'status_code', label: 'Status Code', type: 'text', required: true },
      { name: 'display_label', label: 'Display Label', type: 'text', required: true },
      { name: 'is_editable', label: 'Is Editable', type: 'select', required: false },
      { name: 'is_selectable', label: 'Is Selectable', type: 'select', required: false },
    ]
  },
  {
    name: 'questionType',
    label: 'Question Type',
    dir: 'questionType',
    formId: 'question_type_form',
    entityCode: 'question_type',
    viewCode: 'question_type_form',
    hookName: 'useQuestionType',
    formName: 'QuestionTypeForm',
    tabName: 'QuestionTypeInfoTab',
    apiBase: '/question-types',
    routeName: 'question_type',
    defaultSort: 'question_type_id',
    fields: [
      { name: 'type_code', label: 'Type Code', type: 'text', required: true },
      { name: 'type_name', label: 'Type Name', type: 'text', required: true },
      { name: 'input_component', label: 'Input Component', type: 'text', required: false },
      { name: 'evaluator_engine', label: 'Evaluator Engine', type: 'text', required: false },
      { name: 'max_options_allowed', label: 'Max Options', type: 'text', required: false },
      { name: 'position', label: 'Position', type: 'text', required: false },
      { name: 'status', label: 'Status', type: 'select', required: false },
    ]
  },
  {
    name: 'questionPaperStatus',
    label: 'Question Paper Status',
    dir: 'questionPaperStatus',
    formId: 'question_paper_status_form',
    entityCode: 'question_paper_status',
    viewCode: 'question_paper_status_form',
    hookName: 'useQuestionPaperStatus',
    formName: 'QuestionPaperStatusForm',
    tabName: 'QuestionPaperStatusInfoTab',
    apiBase: '/question-paper-statuses',
    routeName: 'question_paper_status',
    defaultSort: 'status_id',
    fields: [
      { name: 'status_code', label: 'Status Code', type: 'text', required: true },
      { name: 'display_label', label: 'Display Label', type: 'text', required: true },
      { name: 'allow_mapping_to_assessment', label: 'Allow Mapping To Assessment', type: 'select', required: false },
    ]
  },
  {
    name: 'assessmentPaperStatus',
    label: 'Assessment Paper Status',
    dir: 'assessmentPaperStatus',
    formId: 'assessment_paper_status_form',
    entityCode: 'assessment_paper_status',
    viewCode: 'assessment_paper_status_form',
    hookName: 'useAssessmentPaperStatus',
    formName: 'AssessmentPaperStatusForm',
    tabName: 'AssessmentPaperStatusInfoTab',
    apiBase: '/assessment-paper-statuses',
    routeName: 'assessment_paper_status',
    defaultSort: 'status_id',
    fields: [
      { name: 'status_code', label: 'Status Code', type: 'text', required: true },
      { name: 'display_label', label: 'Display Label', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'text', required: false },
      { name: 'allow_candidate_entry', label: 'Allow Candidate Entry', type: 'select', required: false },
    ]
  },
  {
    name: 'assessmentService',
    label: 'Assessment Service',
    dir: 'assessmentService',
    formId: 'assessment_service_form',
    entityCode: 'assessment_service',
    viewCode: 'assessment_service_form',
    hookName: 'useAssessmentService',
    formName: 'AssessmentServiceForm',
    tabName: 'AssessmentServiceInfoTab',
    apiBase: '/assessment-services',
    routeName: 'assessment_service',
    defaultSort: 'service_id',
    fields: [
      { name: 'service_code', label: 'Service Code', type: 'text', required: true },
      { name: 'service_name', label: 'Service Name', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'text', required: false },
      { name: 'is_active', label: 'Status', type: 'select', required: false },
    ]
  },
  {
    name: 'assessmentViolationType',
    label: 'Assessment Violation Type',
    dir: 'assessmentViolationType',
    formId: 'assessment_violation_type_form',
    entityCode: 'assessment_violation_type',
    viewCode: 'assessment_violation_type_form',
    hookName: 'useAssessmentViolationType',
    formName: 'AssessmentViolationTypeForm',
    tabName: 'AssessmentViolationTypeInfoTab',
    apiBase: '/assessment-violation-types',
    routeName: 'assessment_violation_type',
    defaultSort: 'violation_type_id',
    fields: [
      { name: 'violation_code', label: 'Violation Code', type: 'text', required: true },
      { name: 'violation_name', label: 'Violation Name', type: 'text', required: true },
      { name: 'description', label: 'Description', type: 'text', required: false },
      { name: 'is_active', label: 'Status', type: 'select', required: false },
    ]
  },
  {
    name: 'assessmentViolationRule',
    label: 'Assessment Violation Rule',
    dir: 'assessmentViolationRule',
    formId: 'assessment_violation_rule_form',
    entityCode: 'assessment_violation_rule',
    viewCode: 'assessment_violation_rule_form',
    hookName: 'useAssessmentViolationRule',
    formName: 'AssessmentViolationRuleForm',
    tabName: 'AssessmentViolationRuleInfoTab',
    apiBase: '/assessment-violation-rules',
    routeName: 'assessment_violation_rule',
    defaultSort: 'violation_rule_id',
    fields: [
      { name: 'assessment_id', label: 'Assessment', type: 'select', required: false },
      { name: 'violation_type_id', label: 'Violation Type', type: 'select', required: true },
      { name: 'warning_threshold', label: 'Warning Threshold', type: 'text', required: false },
      { name: 'lock_threshold', label: 'Lock Threshold', type: 'text', required: false },
      { name: 'auto_submit_threshold', label: 'Auto Submit Threshold', type: 'text', required: false },
    ]
  },
];

function mkdirp(p) { if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true }); }

function generateInfoTab(e) {
  const selectFields = e.fields.filter(f => f.type === 'select');
  const textFields   = e.fields.filter(f => f.type === 'text');

  const selectProps = selectFields.length
    ? ',\n  ' + selectFields.map(f => `${f.name}Options = []`).join(',\n  ')
    : '';

  const fieldJSX = e.fields.map(f => {
    if (f.type === 'select') {
      return `        <Field label="${f.label}"${f.required ? ' required' : ''}>
          <SelectInput
            name="${f.name}"
            value={formData.${f.name} ?? ""}
            onChange={onChange}
            options={${f.name}Options}
            showAll={false}
          />
        </Field>`;
    }
    return `        <Field label="${f.label}"${f.required ? ' required' : ''}>
          <TextInput
            name="${f.name}"
            value={formData.${f.name} || ""}
            onChange={onChange}
            error={formErrors.${f.name}}
            placeholder="Enter ${f.label.toLowerCase()}..."
          />
        </Field>`;
  }).join('\n\n');

  return `import Field from "@/components/backend/core/form-elements/Field";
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

export default function ${e.tabName}({
  formData,
  formErrors,
  onChange${selectProps}
}) {
  return (
    <div className="space-y-6">
      <Section title="${e.label} Details">
${fieldJSX}
      </Section>
    </div>
  );
}
`;
}

function generateHook(e) {
  const firstRequiredField = e.fields.find(f => f.required);
  const requiredFieldName  = firstRequiredField ? firstRequiredField.name : e.fields[0].name;
  const requiredLabel      = firstRequiredField ? firstRequiredField.label : e.fields[0].label;

  const defaultFormData = e.fields.map(f => `      ${f.name}: "${f.type === 'select' ? '1' : ''}", `).join('\n');

  const fetchBody = e.fields.map(f =>
    `        ${f.name}: record.${f.name} != null ? String(record.${f.name}) : "${f.type === 'select' ? '1' : ''}",`
  ).join('\n');

  const bodyFields = e.fields.filter(f => f.type !== 'select').map(f =>
    `        ${f.name}: formData.${f.name}?.trim?.() ?? formData.${f.name},`
  );
  const selectBodyFields = e.fields.filter(f => f.type === 'select').map(f =>
    `        ${f.name}: formData.${f.name} !== undefined ? parseInt(formData.${f.name}) : undefined,`
  );
  const allBodyFields = [...bodyFields, ...selectBodyFields].join('\n');

  return `import { useState, useCallback, useRef } from "react";
import { useCore } from "@/hooks/backend/core/useCore";
import { useFlash } from "@/context/FlashContext";
import { callApi } from "@/lib/api";

const BASE_URL = "${e.apiBase}";
const LIST_URL = "${e.apiBase}/list";

export function ${e.hookName}({ defaultSortBy = '${e.defaultSort}', defaultSortDir = 'ASC' } = {}) {
  const core = useCore({
    baseUrl: LIST_URL,
    resourceUrl: BASE_URL,
    formId: "${e.formId}",
    routeName: "${e.routeName}",
    defaultSortBy,
    defaultSortDir
  });
  const { showFlash } = useFlash();
  const [submitting, setSubmitting] = useState(false);
  const [statusOptions] = useState([
    { value: "1", label: "Yes" },
    { value: "0", label: "No" },
  ]);

  const formDataRef = useRef(core.formData);
  formDataRef.current = core.formData;

  const fetchFormOptions = useCallback(async () => {
    core.setFormData({
${defaultFormData}
    });
  }, [core]);

  const fetchRecord = useCallback(async (encryptedId) => {
    try {
      core.setError("");
      core.setLoading(true);
      const res = await callApi(\`\${BASE_URL}/\${encryptedId}\`);
      const record = res.data;
      core.setFormData({
${fetchBody}
      });
    } catch (err) {
      showFlash("error", err.message);
    } finally {
      core.setLoading(false);
    }
  }, [core, showFlash]);

  const validateForm = useCallback((formData) => {
    const errs = {};
    if (!formData.${requiredFieldName}?.trim?.()) {
      errs.${requiredFieldName} = "${requiredLabel} is required.";
    }
    core.setFormErrors(errs);
    return Object.keys(errs).length === 0;
  }, [core]);

  const createRecord = useCallback(async (e, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
${allBodyFields}
      };
      const res = await callApi(BASE_URL, { method: "POST", body });
      showFlash("success", res.message || "Created successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) { core.setFormErrors(err.errors); showFlash("error", "Please fix validation errors."); }
      else { showFlash("error", err.message); }
    } finally { setSubmitting(false); }
  }, [validateForm, showFlash, core]);

  const updateRecord = useCallback(async (e, encryptedId, onSuccess) => {
    e.preventDefault();
    const formData = formDataRef.current;
    if (!validateForm(formData)) return;
    try {
      setSubmitting(true);
      const body = {
${allBodyFields}
      };
      const res = await callApi(\`\${BASE_URL}/\${encryptedId}\`, { method: "PUT", body });
      showFlash("success", res.message || "Updated successfully.");
      onSuccess?.(res);
    } catch (err) {
      if (err.errors) { core.setFormErrors(err.errors); showFlash("error", "Please fix validation errors."); }
      else { showFlash("error", err.message); }
    } finally { setSubmitting(false); }
  }, [validateForm, showFlash, core]);

  return {
    ...core,
    fetchFormOptions,
    fetchRecord,
    submitting,
    statusOptions,
    createRecord,
    updateRecord,
  };
}
`;
}

function generateForm(e) {
  const selectFields = e.fields.filter(f => f.type === 'select');
  const tabPropsStr = selectFields.length
    ? `          tabProps={{
            ${e.entityCode}_info: {
              ${selectFields.map(f => `${f.name}Options: statusOptions`).join(',\n              ')}
            }
          }}`
    : '';

  return `import { useEffect, useRef } from "react";
import { ${e.hookName} } from "@/hooks/backend/${e.dir}/${e.hookName}";
import { useFlash } from "@/context/FlashContext";
import Spinner from "@/components/backend/core/Spinner";
import EntityFormTabs from "@/components/backend/core/EntityFormTabs";
import FormActions from "@/components/backend/core/FormActions";
import { encryptValue } from "@/utils/crypto";

export default function ${e.formName}({
  isCreate: propIsCreate,
  id: propId,
  onClose,
  onSuccess,
  onIdChange
}) {
  const { showFlash } = useFlash();
  const id = propId !== undefined ? propId : null;
  const isCreate = propIsCreate !== undefined ? propIsCreate : (id ? false : true);
  const saveModeRef = useRef("save");

  const {
    formData, formErrors, submitting, loading,
    statusOptions,
    handleInputChange,
    fetchRecord, fetchFormOptions,
    createRecord, updateRecord,
  } = ${e.hookName}();

  useEffect(() => {
    if (isCreate) fetchFormOptions();
    else if (id)  fetchRecord(id);
  }, [id, isCreate]);

  const handleSubmit = (e) => {
    const isSave = saveModeRef.current === "save";
    const handleSuccessCallback = (res) => {
      if (onSuccess) onSuccess(saveModeRef.current, res);
      if (isSave) { if (onClose) onClose(); }
    };
    if (isCreate) createRecord(e, handleSuccessCallback);
    else          updateRecord(e, id, handleSuccessCallback);
  };

  if (!isCreate && loading) return <Spinner />;

  return (
    <div className={onClose ? "h-full flex flex-col min-h-0" : ""}>
      <div className={onClose ? "flex-grow flex flex-col min-h-0 bg-white" : "rounded-lg border border-gray-200 bg-white shadow-sm"}>
        <form id="${e.formId}" onSubmit={handleSubmit} noValidate className={onClose ? "flex-grow flex flex-col min-h-0" : ""}>
          <div className={onClose ? "flex-grow flex flex-col min-h-0 pt-0 px-0 pb-0" : "px-6 py-6"}>
            <EntityFormTabs
              entityCode="${e.entityCode}"
              viewCode="${e.viewCode}"
              formData={formData}
              formErrors={formErrors}
              isCreate={isCreate}
              onChange={handleInputChange}
              isLayer={!!onClose}
${tabPropsStr}
            />
          </div>
          <FormActions
            className={onClose ? "mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg" : ""}
            submitting={submitting}
            saveModeRef={saveModeRef}
            onCancel={() => { if (onClose) onClose(); }}
            showSaveAndContinue={false}
          />
        </form>
      </div>
    </div>
  );
}
`;
}

function generateGridPage(e) {
  const pkField = e.defaultSort;
  const gridName = e.label.replace(/\s+/g, '') + 'Grid';
  const gridInnerName = gridName + 'Inner';
  const gridLoaderName = gridName + 'Loader';

  return `import { useEffect } from "react";
import { ${e.hookName} } from "@/hooks/backend/${e.dir}/${e.hookName}";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import ${e.formName} from "@/components/backend/${e.dir}/Form";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  const val = row[columnCode];
  switch (columnCode) {
    case "is_active":
      return val === 1 ? "Active" : "Inactive";
    case "status":
      if (typeof val === "string") {
        return val.toLowerCase() === "active" ? "Active" : "Inactive";
      }
      return val === 1 ? "Active" : "Inactive";
    case "is_editable":
    case "is_selectable":
    case "allow_exam_access":
    case "allow_exam_entry":
    case "is_joinable":
    case "allow_mapping_to_assessment":
      return val === 1 ? "Yes" : "No";
    default:
      return val ?? "—";
  }
}

function ${gridInnerName}() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = ${e.hookName}({
    defaultSortBy: defaultSort?.field || "${pkField}",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "${e.label}s"}
      actionLabel="+ Add ${e.label}"

      rows={col.collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      orderBy={col.orderBy}
      sortOrder={col.sortOrder}
      onSort={col.handleSort}

      currentPage={col.currentPage}
      totalPages={col.totalPages}
      totalRecords={col.totalRecords}
      itemsPerPage={col.itemsPerPage}
      onPageChange={col.handlePageChange}
      onLimitChange={col.handleLimitChange}

      loading={col.loading}
      tableLoading={col.tableLoading}

      filterValues={col.filterValues}
      filterOpen={col.filterOpen}
      filterActive={col.filterActive}
      setFilterOpen={col.setFilterOpen}
      onSearch={col.handleSearch}
      onReset={col.handleReset}

      onDeleteRow={(row) => col.handleDelete(row.${pkField})}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete ${e.label}"
      deleteModalMessage="Are you sure you want to delete this record? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={${e.formName}}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.${pkField}))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function ${gridLoaderName}() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <${gridInnerName} />;
}

export default function ${gridName}() {
  return (
    <EntityConfigProvider entityCode="${e.entityCode}">
      <${gridLoaderName} />
    </EntityConfigProvider>
  );
}
`;
}

// Generate all files
for (const e of entities) {
  // Directories
  const hookDir  = path.join(FE, 'hooks', 'backend', e.dir);
  const compDir  = path.join(FE, 'components', 'backend', e.dir);
  const formDir  = path.join(compDir, 'Form');
  const pageDir  = path.join(FE, 'pages', 'backend', e.dir);

  mkdirp(hookDir); mkdirp(formDir); mkdirp(pageDir);

  // Hook
  fs.writeFileSync(path.join(hookDir, `${e.hookName}.js`), generateHook(e));
  console.log('Hook:', e.hookName);

  // InfoTab
  fs.writeFileSync(path.join(formDir, 'InfoTab.jsx'), generateInfoTab(e));
  console.log('InfoTab:', e.tabName);

  // Form
  fs.writeFileSync(path.join(compDir, 'Form.jsx'), generateForm(e));
  console.log('Form:', e.formName);

  // Grid page
  fs.writeFileSync(path.join(pageDir, 'Grid.jsx'), generateGridPage(e));
  console.log('GridPage:', e.label);
}

console.log('\nAll frontend files generated!');
