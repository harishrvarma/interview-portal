import RichTextEditor from "@/components/backend/core/form-elements/RichTextEditor";
import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import FormActions from "@/components/backend/core/FormActions";
import HierarchicalMultiSelect from "@/components/backend/core/form-elements/HierarchicalMultiSelect";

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

function buildCategoryGroups(categoryOptions) {
  if (!Array.isArray(categoryOptions)) return [];
  const map = new Map();
  for (const cat of categoryOptions) {
    const labelParts = (cat.label || '').split(' / ');
    const rootLabel  = labelParts[0] ? labelParts[0].trim() : 'Uncategorized';
    const groupKey   = rootLabel;
    if (!map.has(groupKey)) {
      map.set(groupKey, { groupKey: groupKey, groupLabel: rootLabel, options: [] });
    }
    map.get(groupKey).options.push({ value: cat.value, label: cat.label, path_ids: cat.path_ids });
  }
  return Array.from(map.values());
}

export default function QuestionInfoTab({
  formData,
  formErrors,
  onChange,
  isCreate,
  typeOptions = [],
  statusOptions = [],
  difficultyOptions = [],
  sourceOptions = [],
  categoryOptions = [],
  isLayer = false,
  onSave,
  onSaveAndContinue,
  onCancel,
  submitting = false,
  saveDisabled = false,
  isCustomCode = false,
  handleCustomCodeToggle = () => {},
  codeChecking = false,
}) {
  const selectedCategoryIds = Array.isArray(formData.category_id) ? formData.category_id : [];

  const handleCategoryChange = (name, values) => {
    onChange({ target: { name, value: values } });
  };

  const categoryGroups = buildCategoryGroups(categoryOptions);

  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4"}>
      <div className={isLayer ? "flex-1 overflow-y-auto px-1 space-y-6 pb-6 min-h-0" : "space-y-6"}>
        
        <Section title="General Information">
          <Field label="Question Code" required>
            <div className="space-y-1">
              <div className="flex items-start gap-3">
                <div className="flex-grow relative">
                  <TextInput
                    name="question_code"
                    value={formData.question_code || ""}
                    onChange={onChange}
                    placeholder="e.g. Q_001_JS_CLOSURE"
                    error={formErrors.question_code}
                    disabled={!isCustomCode}
                  />
                  {codeChecking && (
                    <span className="absolute right-3 top-2.5 text-xs text-gray-400 animate-pulse">
                      Checking...
                    </span>
                  )}
                </div>
                <label className="flex items-center gap-1.5 text-sm text-gray-650 cursor-pointer select-none whitespace-nowrap bg-white hover:bg-gray-100/50 border border-gray-205 py-2 px-3 rounded-lg transition-colors h-[38px] mt-0.5">
                  <input
                    type="checkbox"
                    checked={isCustomCode}
                    onChange={(e) => handleCustomCodeToggle(e.target.checked)}
                    className="rounded border-gray-300 text-orange-600 focus:ring-orange-500 h-4 w-4"
                  />
                  <span className="text-xs font-semibold text-gray-700">Custom Code</span>
                </label>
              </div>
            </div>
          </Field>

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

          <Field label="Question Type" required>
            <SelectInput
              name="question_type_id"
              value={formData.question_type_id || ""}
              onChange={onChange}
              options={typeOptions}
              showAll={true}
              allLabel="Select Type..."
              error={formErrors.question_type_id}
              disabled={!isCreate && (String(formData.status_id) !== "1" || formData.isAssigned)}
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

        <Section title="Category" cols={1}>
          <Field label="Category" required className="col-span-1">
            <HierarchicalMultiSelect
              name="category_id"
              selected={selectedCategoryIds}
              onChange={handleCategoryChange}
              options={categoryOptions}
              placeholder="Select Category..."
              error={formErrors.category_id}
              showGroupCheckbox={true}
            />
          </Field>
        </Section>

        {(() => {
          const selectedSourceObj = sourceOptions.find(s => String(s.value) === String(formData.source_id));
          const isManualSource = selectedSourceObj
            ? (selectedSourceObj.name?.toLowerCase() === "manual" || selectedSourceObj.label?.toLowerCase() === "manual" || selectedSourceObj.label?.toLowerCase().startsWith("manual"))
            : true;

          return (
            <Section title="Question Source & Reference">
              <Field label="Question Source" required>
                <SelectInput
                  name="source_id"
                  value={formData.source_id || ""}
                  onChange={onChange}
                  options={sourceOptions}
                  showAll={true}
                  allLabel="Select Source..."
                  error={formErrors.source_id}
                />
              </Field>

              <Field label="Source Primary ID">
                <TextInput
                  name="source_primary_id"
                  value={formData.source_primary_id || ""}
                  onChange={onChange}
                  placeholder={isManualSource ? "Auto-generated for Manual source" : "e.g. GFG_102, LEET_789"}
                  error={formErrors.source_primary_id}
                  disabled={isManualSource}
                />
              </Field>
            </Section>
          );
        })()}

        <Section title="Question Content">
          <div className="col-span-2">
            <Field label="Instruction Text">
              <TextareaInput
                name="instruction_text"
                value={formData.instruction_text || ""}
                onChange={onChange}
                placeholder="e.g. Read the snippet below and select the correct option."
                error={formErrors.instruction_text}
                rows={2}
              />
            </Field>
          </div>

          <div className="col-span-2">
            <Field label="Question Text / Body" required>
              <RichTextEditor
                name="question_text"
                value={formData.question_text || ""}
                onChange={onChange}
                questionCode={formData.question_code || ""}
                placeholder="e.g. What is the output of console.log(typeof NaN)?"
                error={formErrors.question_text}
              />
            </Field>
          </div>

          <div className="col-span-2">
            <Field label="Answer Explanation">
              <TextareaInput
                name="answer_explanation"
                value={formData.answer_explanation || ""}
                onChange={onChange}
                placeholder="e.g. NaN stands for Not-a-Number, but its datatype is number."
                error={formErrors.answer_explanation}
                rows={3}
              />
            </Field>
          </div>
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
          saveDisabled={saveDisabled}
        />
      )}
    </div>
  );
}
