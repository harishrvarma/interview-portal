// Force HMR refresh
import { useState, useEffect } from "react";
import { Trash2, Copy, Check, RefreshCw, AlertCircle } from "lucide-react";
import Field from "@/components/backend/core/form-elements/Field";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import TextareaInput from "@/components/backend/core/form-elements/TextareaInput";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import MultiSelectDropdown from "@/components/backend/core/form-elements/MultiSelectDropdown";
import FormActions from "@/components/backend/core/FormActions";
import RichTextEditor from "@/components/backend/core/form-elements/RichTextEditor";
import { getTimeOptions, getDynamicStatus } from "@/hooks/backend/assessment.js";
import { callApi } from "@/lib/api";


const getBadgeStyles = (status) => {
  switch (status) {
    case "Live":
      return "bg-green-50 text-green-700 border-green-200 animate-pulse";
    case "Scheduled":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "Closed":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-gray-50 text-gray-500 border-gray-200";
  }
};

export default function AssessmentPapersTab({
  formData,
  formErrors = {},
  isCreate,
  onChange,
  paperOptions = [],
  onSave,
  onSaveAndContinue,
  submitting = false,
  onCancel,
  generatePaperUrlKey,
  setFormData,
  copyToClipboard,
  mapPaper,
  unmapPaper,
  assessmentIdEncrypted,
  isLayer = false,
  showActions = true,
}) {
  const [selectedPaperIds, setSelectedPaperIds] = useState([]);
  const [selectedPaperId, setSelectedPaperId] = useState(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const timeOptions = getTimeOptions();
  const [configInstructions, setConfigInstructions] = useState("");

  useEffect(() => {
    callApi("/configs/value/instructions")
      .then(res => {
        if (res.success && res.data) {
          setConfigInstructions(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const mappedPapers = formData.papers || [];

  // Automatically sync configInstructions to any paper that has empty/null instructions
  useEffect(() => {
    if (configInstructions && mappedPapers.length > 0) {
      const hasEmptyInstructions = mappedPapers.some(p => !p.instructions || p.instructions.trim() === "");
      if (hasEmptyInstructions) {
        setFormData((prev) => {
          const updated = (prev.papers || []).map((p) => {
            if (!p.instructions || p.instructions.trim() === "") {
              return { ...p, instructions: configInstructions };
            }
            return p;
          });
          return { ...prev, papers: updated };
        });
      }
    }
  }, [configInstructions, mappedPapers.length]);

  // Automatically select the first mapped paper when the list of mapped papers changes
  useEffect(() => {
    if (mappedPapers.length > 0) {
      const stillMapped = mappedPapers.some((p) => p.paper_id === selectedPaperId);
      if (!selectedPaperId || !stillMapped) {
        setSelectedPaperId(mappedPapers[0].paper_id);
      }
    } else {
      setSelectedPaperId(null);
    }
  }, [mappedPapers, selectedPaperId]);

  const yesNoOptions = [
    { value: "1", label: "Yes" },
    { value: "0", label: "No" },
  ];

  const handleMapClick = () => {
    if (selectedPaperIds.length === 0) return;

    const newlyMapped = [];
    const generateLocalUrlKey = () => {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      return Array.from({ length: 16 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
    };

    for (const pid of selectedPaperIds) {
      const option = paperOptions.find((opt) => String(opt.value) === String(pid));
      if (option) {
        const urlKey = generateLocalUrlKey();
        const localPaper = {
          paper_id: Number(pid),
          title: option.label,
          total_marks: option.total_marks ?? 0,
          duration_minutes: option.duration_minutes ?? 0,
          url_key: urlKey,
          passing_percentage: 40,
          shuffle_questions: 1,
          shuffle_options: 1,
          negative_marking_enabled: 0,
          negative_mark_percentage: 0,
          auto_submit_on_violation: 0,
          instructions: configInstructions || "",
          exam_date: null,
          exam_start_time: null,
          exam_end_time: null,
          is_active: 1,
          is_archived: 0
        };
        newlyMapped.push(localPaper);
      }
    }

    if (newlyMapped.length > 0) {
      setFormData((prev) => ({
        ...prev,
        papers: [...newlyMapped, ...(prev.papers || [])]
      }));

      // Automatically select the newly mapped paper
      setSelectedPaperId(newlyMapped[0].paper_id);
    }

    setSelectedPaperIds([]);
  };

  const handleDeleteClick = (paperId) => {
    setFormData((prev) => {
      const currentPapers = prev.papers || [];
      const filtered = currentPapers.filter((p) => p.paper_id !== paperId);
      return { ...prev, papers: filtered };
    });

    if (selectedPaperId === paperId) {
      setSelectedPaperId(null);
    }
  };

  const updateSelectedPaperField = (fieldName, value) => {
    if (!selectedPaperId) return;

    let finalValue = value;
    if (fieldName === "instructions") {
      const isHtmlEmpty = !value || value.trim() === "" || value === "<p><br></p>" || value === "<p></p>" || value === "<br>";
      if (isHtmlEmpty) {
        finalValue = configInstructions;
      }
    }

    setFormData((prev) => {
      const currentPapers = prev.papers || [];
      const updated = currentPapers.map((p) => {
        if (p.paper_id === selectedPaperId) {
          const updatedPaper = { ...p, [fieldName]: finalValue };
          // If negative marking is disabled, set negative mark percentage to 0
          if (fieldName === "negative_marking_enabled" && Number(value) === 0) {
            updatedPaper.negative_mark_percentage = 0;
          }
          return updatedPaper;
        }
        return p;
      });
      return { ...prev, papers: updated };
    });
  };



  const handleCopyUrl = (key) => {
    const baseUrl = import.meta.env.VITE_FRONTEND_URL || window.location.origin;
    const fullUrl = `${baseUrl}/drive/exam/${key}`;
    const performCopy = copyToClipboard ? copyToClipboard(fullUrl) : navigator.clipboard.writeText(fullUrl);
    Promise.resolve(performCopy).then(() => {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }).catch(() => { });
  };

  const selectedPaper = mappedPapers.find((p) => p.paper_id === selectedPaperId);

  // Filter out already mapped papers from dropdown options
  const availableOptions = paperOptions.filter(
    (opt) => !mappedPapers.some((mp) => String(mp.paper_id) === String(opt.value))
  );

  return (
    <div className={isLayer ? "flex-grow flex flex-col min-h-0" : "space-y-4 pt-6"}>
      <div className={isLayer ? "flex-1 overflow-hidden px-1 flex flex-col lg:flex-row gap-6 min-h-0 pb-6" : "grid grid-cols-1 lg:grid-cols-12 gap-6 pb-6"}>

        {/* Left Section: Question Paper Selection & Mappings */}
        <div className={isLayer ? "w-full lg:w-[380px] lg:flex-shrink-0 flex flex-col min-h-0 border border-gray-200 rounded-lg p-5 bg-gray-50/50" : "lg:col-span-5 flex flex-col min-h-0 border border-gray-200 rounded-lg p-5 bg-gray-50/50"}>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4">
            Map Question Papers
          </h3>

          <div className="flex gap-2 items-start mb-4 flex-shrink-0">
            <div className="flex-1 min-w-0">
              <MultiSelectDropdown
                name="papers_to_map"
                options={availableOptions}
                selected={selectedPaperIds}
                onChange={(name, vals) => setSelectedPaperIds(vals)}
                placeholder="Select Question Papers"
                showSearch={true}
                dropdownWidthClass="w-full lg:w-[150%]"
              />
            </div>
            <button
              type="button"
              onClick={handleMapClick}
              disabled={selectedPaperIds.length === 0}
              className="h-[38px] px-4 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center shadow-sm"
            >
              Map
            </button>
          </div>

          <div className="flex-1 overflow-y-auto min-h-[150px] space-y-2 pr-1">
            <span className="text-xs font-semibold text-gray-400 block mb-1">
              Mapped Papers ({mappedPapers.length})
            </span>

            {mappedPapers.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 border border-dashed border-gray-300 rounded-lg bg-white/50 text-center">
                <span className="text-sm text-gray-400">No question papers mapped yet.</span>
                <span className="text-xs text-gray-400 mt-1">Select approved papers above and click Map.</span>
              </div>
            ) : (
              mappedPapers.map((paper) => {
                const hasPaperError = Object.keys(formErrors).some(
                  (errKey) => errKey.startsWith(`papers_${paper.paper_id}_`)
                );
                const pStatus = getDynamicStatus(paper);
                return (
                  <div
                    key={paper.paper_id}
                    onClick={() => setSelectedPaperId(paper.paper_id)}
                    className={`group flex items-center justify-between p-3 rounded-lg border transition-all cursor-pointer ${selectedPaperId === paper.paper_id
                      ? "border-orange-500 bg-orange-50/30 shadow-sm"
                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/50"
                      }`}
                  >
                    <div className="flex flex-col min-w-0 mr-2">
                      <div className="flex items-center min-w-0">
                        {hasPaperError && (
                          <AlertCircle className="h-4 w-4 text-red-500 mr-2 flex-shrink-0" />
                        )}
                        <span className="text-sm font-medium text-gray-700 truncate" title={paper.title}>
                          {paper.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-gray-500 font-normal">
                        <span>{paper.total_marks ?? 0} Marks</span>
                        <span className="text-gray-300">•</span>
                        <span>{paper.duration_minutes ?? 0} Mins</span>
                        {Number(paper.is_active) === 0 && (
                          <span className="ml-1 text-[10px] font-semibold text-rose-600">
                            (Inactive)
                          </span>
                        )}
                        {Number(paper.is_archived) === 1 && (
                          <span className="ml-1 text-[10px] font-semibold text-rose-600">
                            (Archived)
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-xs font-semibold ${pStatus === 'Inactive' ? 'text-rose-600' : 'text-gray-700'}`}>
                        {pStatus}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(paper.paper_id);
                        }}
                        className="text-red-500 hover:text-red-700 p-1.5 rounded-md hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Section: Configuration Settings */}
        <div className={isLayer ? "flex-1 min-w-0 flex flex-col min-h-0 border border-gray-200 rounded-lg bg-white shadow-sm" : "lg:col-span-7 flex flex-col min-h-0 border border-gray-200 rounded-lg bg-white shadow-sm"}>
          {selectedPaper ? (
            <div className="flex flex-col min-h-0 flex-1">
              <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 bg-gray-50/50 rounded-t-lg flex-shrink-0">
                <div>
                  <h3 className="text-sm font-semibold text-gray-800 truncate max-w-md">
                    {selectedPaper.title} <span className="text-xs text-gray-450 font-normal">({selectedPaper.total_marks ?? 0} Marks, {selectedPaper.duration_minutes ?? 0} Mins)</span>
                  </h3>
                  <span className="text-xs text-gray-500">Configure paper test settings</span>
                </div>
                  <span className={`text-xs font-semibold ${getDynamicStatus(selectedPaper) === 'Inactive' ? 'text-rose-600' : 'text-gray-700'}`}>
                    {getDynamicStatus(selectedPaper)}
                  </span>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5 min-h-0">

                {/* URL Key Generation */}
                <Field
                  label="URL Key"
                  required
                >
                  <div className="flex items-start gap-2">
                    <TextInput
                      name="url_key"
                      value={selectedPaper.url_key || ""}
                      readOnly
                      placeholder="Will be generated automatically"
                      className="flex-1 font-mono uppercase bg-gray-50"
                    />
                    {selectedPaper.url_key && (
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(selectedPaper.url_key)}
                        title="Copy Exam URL"
                        className="flex items-center justify-center p-2.5 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-500 hover:text-gray-700 bg-white transition-colors h-[38px] w-[38px] flex-shrink-0"
                      >
                        {copiedKey ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                      </button>
                    )}
                  </div>
                  {formErrors[`papers_${selectedPaperId}_url_key`] && (
                    <p className="mt-1 text-xs text-red-500">{formErrors[`papers_${selectedPaperId}_url_key`]}</p>
                  )}
                  {selectedPaper.url_key && (
                    <span className="text-[11px] text-gray-400 mt-1 block break-all font-mono">
                      URL: {import.meta.env.VITE_FRONTEND_URL || window.location.origin}/drive/exam/{selectedPaper.url_key}
                    </span>
                  )}
                </Field>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <Field label="Passing %">
                    <TextInput
                      type="number"
                      name="passing_percentage"
                      value={selectedPaper.passing_percentage ?? 40}
                      onChange={(e) => updateSelectedPaperField("passing_percentage", e.target.value)}
                      min="0"
                      max="100"
                      disabled={Number(selectedPaper.is_archived) === 1}
                      error={formErrors[`papers_${selectedPaperId}_passing_percentage`]}
                    />
                  </Field>



                  <Field label="Shuffle Questions">
                    <SelectInput
                      name="shuffle_questions"
                      value={selectedPaper.shuffle_questions != null ? String(selectedPaper.shuffle_questions) : "1"}
                      onChange={(e) => updateSelectedPaperField("shuffle_questions", Number(e.target.value))}
                      options={yesNoOptions}
                      showAll={false}
                      disabled={Number(selectedPaper.is_archived) === 1}
                    />
                  </Field>

                  <Field label="Shuffle Options">
                    <SelectInput
                      name="shuffle_options"
                      value={selectedPaper.shuffle_options != null ? String(selectedPaper.shuffle_options) : "1"}
                      onChange={(e) => updateSelectedPaperField("shuffle_options", Number(e.target.value))}
                      options={yesNoOptions}
                      showAll={false}
                      disabled={Number(selectedPaper.is_archived) === 1}
                    />
                  </Field>

                  <Field label="Negative Marking Enabled">
                    <SelectInput
                      name="negative_marking_enabled"
                      value={selectedPaper.negative_marking_enabled != null ? String(selectedPaper.negative_marking_enabled) : "0"}
                      onChange={(e) => updateSelectedPaperField("negative_marking_enabled", Number(e.target.value))}
                      options={yesNoOptions}
                      showAll={false}
                      disabled={Number(selectedPaper.is_archived) === 1}
                    />
                  </Field>

                  <Field label="Negative Mark %">
                    <TextInput
                      type="number"
                      name="negative_mark_percentage"
                      value={selectedPaper.negative_mark_percentage ?? 0}
                      onChange={(e) => updateSelectedPaperField("negative_mark_percentage", e.target.value)}
                      disabled={Number(selectedPaper.negative_marking_enabled) === 0 || Number(selectedPaper.is_archived) === 1}
                      className={Number(selectedPaper.negative_marking_enabled) === 0 || Number(selectedPaper.is_archived) === 1 ? "bg-gray-100" : ""}
                      min="0"
                      max="100"
                      error={formErrors[`papers_${selectedPaperId}_negative_mark_percentage`]}
                    />
                  </Field>

                  <Field label="Auto Submit on Violation">
                    <SelectInput
                      name="auto_submit_on_violation"
                      value={selectedPaper.auto_submit_on_violation != null ? String(selectedPaper.auto_submit_on_violation) : "0"}
                      onChange={(e) => updateSelectedPaperField("auto_submit_on_violation", Number(e.target.value))}
                      options={yesNoOptions}
                      showAll={false}
                      disabled={Number(selectedPaper.is_archived) === 1}
                    />
                  </Field>

                </div>

                <Field label="Active Status">
                  <SelectInput
                    name="is_active"
                    value={selectedPaper.is_active != null ? String(selectedPaper.is_active) : "1"}
                    onChange={(e) => updateSelectedPaperField("is_active", Number(e.target.value))}
                    options={yesNoOptions}
                    showAll={false}
                    disabled={Number(selectedPaper.is_archived) === 1}
                  />
                </Field>

                <div className="border-t border-gray-100 pt-5">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4">Exam Schedule</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <Field label="Exam Date" required>
                      <TextInput
                        type="date"
                        name="exam_date"
                        value={selectedPaper.exam_date || ""}
                        onChange={(e) => updateSelectedPaperField("exam_date", e.target.value)}
                        disabled={Number(selectedPaper.is_archived) === 1}
                        error={formErrors[`papers_${selectedPaperId}_exam_date`]}
                      />
                    </Field>

                    <Field label="Start Time" required>
                      <SelectInput
                        name="exam_start_time"
                        value={selectedPaper.exam_start_time || ""}
                        onChange={(e) => updateSelectedPaperField("exam_start_time", e.target.value)}
                        options={timeOptions}
                        showAll={false}
                        placeholder="Select Start Time"
                        autoSelectFirst={false}
                        disabled={Number(selectedPaper.is_archived) === 1}
                        error={formErrors[`papers_${selectedPaperId}_exam_start_time`]}
                      />
                    </Field>

                    <Field label="End Time" required>
                      <SelectInput
                        name="exam_end_time"
                        value={selectedPaper.exam_end_time || ""}
                        onChange={(e) => updateSelectedPaperField("exam_end_time", e.target.value)}
                        options={timeOptions.map(opt => ({
                          ...opt,
                          disabled: selectedPaper.exam_start_time ? opt.value <= selectedPaper.exam_start_time : false
                        }))}
                        showAll={false}
                        placeholder="Select End Time"
                        autoSelectFirst={false}
                        disabled={Number(selectedPaper.is_archived) === 1}
                        error={formErrors[`papers_${selectedPaperId}_exam_end_time`]}
                      />
                    </Field>
                  </div>
                </div>

                <Field label="Instructions">
                  <RichTextEditor
                    name="instructions"
                    value={selectedPaper.instructions || configInstructions}
                    onChange={(e) => updateSelectedPaperField("instructions", e.target.value)}
                    placeholder="Enter specific paper exam instructions..."
                    disabled={Number(selectedPaper.is_archived) === 1}
                  />
                </Field>



              </div>
            </div>
          ) : (
            <div className="flex-grow flex flex-col items-center justify-center p-12 text-center bg-gray-50/30 rounded-lg">
              <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center text-orange-500 mb-4">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h4 className="text-sm font-semibold text-gray-800">No Paper Selected</h4>
              <p className="text-xs text-gray-500 max-w-sm mt-1">
                Select one of the mapped question papers in the left panel to configure its details.
              </p>
            </div>
          )}
        </div>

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


