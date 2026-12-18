import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAssessment, copyToClipboard } from "@/hooks/backend/assessment.js";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { FlashProvider, useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import AssessmentForm from "@/components/backend/assessment/Form";
import { encryptValue } from "@/utils/crypto";
import { Copy, Check, Calendar, Clock, UserPlus, Users, FileText } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Tooltip from "@/components/backend/core/Tooltip";
import Alert from "@/components/backend/core/Alert";
import AlertModal from "@/components/backend/core/AlertModal";
import { callApi, ApiError } from "@/lib/api";
import Layer from "@/components/backend/core/Layer";
import AssessmentPapersTab from "@/components/backend/assessment/Form/PapersTab";
import CandidateMappingLayer from "@/components/backend/assessment/candidate";

function LayerFlashAlert() {
  const { flash, clearFlash } = useFlash();
  if (!flash) return null;
  return (
    <div className="mb-4">
      <Alert
        key={flash.timestamp}
        type={flash.type}
        message={flash.message}
        onClose={clearFlash}
      />
    </div>
  );
}

function CopyUrlKeyCell({ urlKey }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e) => {
    e.stopPropagation();
    if (!urlKey) return;
    const fullUrl = `${import.meta.env.VITE_FRONTEND_URL}/drive/reg/${urlKey}`;
    copyToClipboard(fullUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!urlKey) return "—";

  return (
    <div className="flex items-center gap-1.5">
      <span className="truncate max-w-[120px]" title={urlKey}>{urlKey}</span>
      <button
        type="button"
        onClick={handleCopy}
        title="Copy full registration URL"
        className="inline-flex items-center justify-center p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-green-500" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}

function AssessmentGridInner() {
  const navigate = useNavigate();
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const [editRecordId, setEditRecordId] = useState(null);
  const [duplicateRecordId, setDuplicateRecordId] = useState(null);

  // States for in-grid assigned papers management layer
  const [papersRecord, setPapersRecord] = useState(null);
  const [candidateMappingRecord, setCandidateMappingRecord] = useState(null);

  const asm = useAssessment({
    defaultSortBy: defaultSort?.field || "assessment_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    asm.fetchInitialData();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("action") === "edit" && params.has("id")) {
      const idVal = params.get("id");
      setEditRecordId(idVal);
      const newUrl = window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    }
  }, []);

  const renderCell = (columnCode, row) => {
    switch (columnCode) {
      case "template_id":
        return row.template || "—";
      case "assessment_type_id":
        return row.assessment_type || "—";
      case "created_by_id":
        return row.created_by || "—";
      case "approved_by_id":
        return row.approved_by || "—";
      case "assessment_status_id": {
        const val = row.assessment_status || row[columnCode];
        if (!val || val === "—") return "—";
        const bgcolor = row.assessment_status_bgcolor;
        const description = row.assessment_status_description;
        return (
          <span
            style={bgcolor ? { color: bgcolor } : undefined}
            title={description || val}
            className={`font-normal cursor-help ${!bgcolor ? 'text-gray-700' : ''}`}
          >
            {val}
          </span>
        );
      }
      case "registration_required":
        return row.registration_required === 1 ? "Yes" : "No";
      case "registration_start_at":
        if (row.registration_start_at) {
          const date = new Date(row.registration_start_at);
          if (!isNaN(date.getTime())) {
            const formattedDate = date.toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric"
            });
            const formattedTime = date.toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true
            });
            return (
              <div className="flex flex-col gap-1.5 py-0.5">
                <div className="flex items-center gap-1.5 text-xs text-gray-700 font-normal">
                  <Icon icon={Calendar} className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
                  <span>{formattedDate}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-normal">
                  <Icon icon={Clock} className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                  <span>{formattedTime}</span>
                </div>
              </div>
            );
          }
        }
        return "—";
      case "registration_end_at":
        if (row.registration_end_at) {
          const date = new Date(row.registration_end_at);
          if (!isNaN(date.getTime())) {
            const formattedDate = date.toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric"
            });
            const formattedTime = date.toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true
            });
            return (
              <div className="flex flex-col gap-1.5 py-0.5">
                <div className="flex items-center gap-1.5 text-xs text-gray-700 font-normal">
                  <Icon icon={Calendar} className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
                  <span>{formattedDate}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-normal">
                  <Icon icon={Clock} className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                  <span>{formattedTime}</span>
                </div>
              </div>
            );
          }
        }
        return "—";
      case "registration_url_key":
        return <CopyUrlKeyCell urlKey={row.registration_url_key} />;
      case "college":
        return row.college || "—";
      case "assigned_papers":
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setPapersRecord(row);
            }}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none text-left"
          >
            {row[columnCode] ?? 0}
          </button>
        );
      case "candidates":
      case "registered_candidates":
      case "draft_candidates":
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCandidateMappingRecord(row);
            }}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none text-left"
          >
            {row[columnCode] ?? row.candidates ?? 0}
          </button>
        );
      case "drive_status_rule": {
        const val = row.drive_status_rule;
        if (!val || val === "—") return "—";
        const bgcolor = row.drive_status_rule_bgcolor;
        const description = row.drive_status_rule_description;
        return (
          <span
            style={bgcolor ? { color: bgcolor } : undefined}
            title={description || val}
            className={`font-normal cursor-help ${!bgcolor ? 'text-gray-700' : ''}`}
          >
            {val}
          </span>
        );
      }
      default:
        return row[columnCode] ?? "—";
    }
  };

  const allColumns = config?.columns || [];

  return (
    <>
      <Grid
        title={entityName || "Drive"}
        actionLabel="+ Add Drive"
        fetchUrl={asm.baseUrl}

        rows={asm.collection?.data || []}
        allColumns={allColumns}
        visibleColumns={visibleColumns}
        defaultColumns={defaultColumns}
        massactions={massactions}
        setVisibleColumns={setVisibleColumns}

        orderBy={asm.orderBy}
        sortOrder={asm.sortOrder}
        onSort={asm.handleSort}

        currentPage={asm.currentPage}
        totalPages={asm.totalPages}
        totalRecords={asm.totalRecords}
        itemsPerPage={asm.itemsPerPage}
        onPageChange={asm.handlePageChange}
        onLimitChange={asm.handleLimitChange}

        loading={asm.loading}
        tableLoading={asm.tableLoading}

        filterValues={asm.filterValues}
        filterOpen={asm.filterOpen}
        filterActive={asm.filterActive}
        setFilterOpen={asm.setFilterOpen}
        onSearch={asm.handleSearch}
        onReset={asm.handleReset}


        renderCell={renderCell}

        rowActionVariant="boxed-orange"
        renderRowActions={(row) => (
          <>
            <Tooltip label="View Participants">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/admin/assessments/candidates?assessment_id=${row.assessment_id}`);
                }}
                className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
              >
                <Icon icon={Users} size={14} className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
            <Tooltip label="View Papers">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/admin/assessment-papers?assessment_id=${row.assessment_id}`);
                }}
                className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
              >
                <Icon icon={FileText} size={14} className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
            <Tooltip label="Duplicate Drive">
              <button
                type="button"
                onClick={() => {
                  const encId = encryptValue(String(row.assessment_id));
                  setDuplicateRecordId(encId);
                }}
                className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
              >
                <Icon icon={Copy} size={14} className="w-3.5 h-3.5" />
              </button>
            </Tooltip>
          </>
        )}


        onMassActionSuccess={(msg) => {
          asm.fetchInitialData();
          showFlash("success", msg || "Mass action applied successfully.");
        }}
        onMassActionError={(msg) => showFlash("error", msg)}

        // Slide-over Form Configurations
        FormComponent={AssessmentForm}
        showFormInLayer={true}
        getRecordId={(row) => encryptValue(String(row.assessment_id))}
        onFormSaveSuccess={asm.fetchInitialData}
        layerWidthClass="max-w-4xl"
        editRecordId={editRecordId}
        onEditRecordIdClose={() => setEditRecordId(null)}
        duplicateRecordId={duplicateRecordId}
        onDuplicateRecordIdClose={() => setDuplicateRecordId(null)}
        isEditDisabled={(row) => row.is_editable !== 1}
        isDeleteDisabled={(row) => row.is_deletable !== 1}
      />

      <AssignedPapersLayer
        papersRecord={papersRecord}
        onClose={() => setPapersRecord(null)}
        onSaveSuccess={asm.fetchInitialData}
      />

      <CandidateMappingLayer
        assessmentRecord={candidateMappingRecord}
        onClose={() => setCandidateMappingRecord(null)}
        onSaveSuccess={asm.fetchInitialData}
      />
    </>
  );
}

function AssessmentGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AssessmentGridInner />;
}

function AssignedPapersLayer({ papersRecord, onClose, onSaveSuccess }) {
  if (!papersRecord) return null;
  return (
    <FlashProvider>
      <AssignedPapersLayerInner
        papersRecord={papersRecord}
        onClose={onClose}
        onSaveSuccess={onSaveSuccess}
      />
    </FlashProvider>
  );
}

function AssignedPapersLayerInner({ papersRecord, onClose, onSaveSuccess }) {
  console.log("AssignedPapersLayerInner - papersRecord:", papersRecord);
  const { showFlash } = useFlash();
  const papersRecordId = encryptValue(String(papersRecord.assessment_id));
  const [papersFormData, setPapersFormData] = useState({ papers: [] });
  const [paperOptions, setPaperOptions] = useState([]);
  const [papersLoaded, setPapersLoaded] = useState(false);
  const [loadingPapers, setLoadingPapers] = useState(false);
  const [alertModalConfig, setAlertModalConfig] = useState(null);

  const asm = useAssessment({
    defaultSortBy: "assessment_id",
    defaultSortDir: "DESC"
  });

  useEffect(() => {
    let active = true;
    async function loadPapersData() {
      setLoadingPapers(true);
      try {
        const data = await asm.fetchTabDetails(papersRecordId, "papers");
        if (!active) return;
        if (data) {
          const { mapped_papers = [], paper_options = [] } = data;
          setPapersFormData({ papers: mapped_papers });
          setPaperOptions(paper_options);
          setPapersLoaded(true);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoadingPapers(false);
      }
    }
    loadPapersData();
    return () => {
      active = false;
    };
  }, [papersRecordId]);

  const handlePapersSave = async (saveMode) => {
    const regEnd = papersRecord?.registration_end_at || null;

    // ── Step 1: Run all pre-save validations and show ONE combined AlertModal ──
    const dateOnlyOpts = { year: "numeric", month: "short", day: "numeric" };
    const timeOnlyOpts  = { hour: "2-digit", minute: "2-digit" };

    // Normalise reg-end date string (MySQL returns "YYYY-MM-DD HH:MM:SS")
    const cleanRegEnd = regEnd
      ? (String(regEnd).includes(" ") ? String(regEnd).replace(" ", "T") : regEnd)
      : null;
    const regEndDate = cleanRegEnd ? new Date(cleanRegEnd) : null;

    // Build per-paper issue map
    const paperIssues = papersFormData.papers.reduce((acc, paper) => {
      const issues = { scheduleConflict: false, durationTooShort: false, scheduledMins: null, requiredMins: paper.duration_minutes || 0 };

      // Scheduling conflict
      if (regEndDate && paper.exam_date && paper.exam_start_time) {
        const examStart = new Date(`${paper.exam_date}T${paper.exam_start_time}`);
        if (examStart <= regEndDate) issues.scheduleConflict = true;
      }

      // Duration mismatch
      if (paper.exam_start_time && paper.exam_end_time) {
        const [sH, sM] = paper.exam_start_time.split(':').map(Number);
        const [eH, eM] = paper.exam_end_time.split(':').map(Number);
        issues.scheduledMins = (eH * 60 + eM) - (sH * 60 + sM);
        if (issues.scheduledMins > 0 && issues.requiredMins > 0 && issues.scheduledMins < issues.requiredMins) {
          issues.durationTooShort = true;
        }
      }

      if (issues.scheduleConflict || issues.durationTooShort) acc[paper.paper_id] = issues;
      return acc;
    }, {});

    const hasAnyIssue = Object.keys(paperIssues).length > 0;

    if (hasAnyIssue) {
      // Mark inline field errors
      const errorFields = {};
      Object.entries(paperIssues).forEach(([pid, iss]) => {
        if (iss.scheduleConflict) {
          errorFields[`papers_${pid}_exam_date`]       = "Exam start must be after the drive's registration close time.";
          errorFields[`papers_${pid}_exam_start_time`] = "Exam start must be after the drive's registration close time.";
        }
        if (iss.durationTooShort) {
          errorFields[`papers_${pid}_exam_end_time`] = `Scheduled duration (${iss.scheduledMins} mins) must be ≥ paper duration (${iss.requiredMins} mins).`;
        }
      });
      asm.setFormErrors(prev => ({ ...prev, ...errorFields }));

      const hasConflict  = Object.values(paperIssues).some(i => i.scheduleConflict);
      const hasDuration  = Object.values(paperIssues).some(i => i.durationTooShort);
      const modalTitle   = hasConflict && hasDuration
        ? "Exam Schedule & Duration Issues Detected"
        : hasConflict
          ? "Exam Schedule Conflicts Detected"
          : "Paper Duration Mismatch Detected";

      const combinedMessageJsx = (
        <div className="space-y-4">
          {/* Registration close time — only shown when there are schedule conflicts */}
          {hasConflict && regEndDate && (
            <div className="flex items-center gap-3 rounded-md bg-amber-50 border border-amber-200 px-4 py-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 shrink-0">Drive Registration Close Time</span>
              <span className="text-amber-900 font-bold text-sm">
                {regEndDate.toLocaleDateString("en-US", dateOnlyOpts)},&nbsp;{regEndDate.toLocaleTimeString("en-US", timeOnlyOpts)}
              </span>
            </div>
          )}

          {/* Unified papers table */}
          <div className="rounded-lg border border-gray-200 overflow-hidden">
            <table className="min-w-full text-xs border-collapse">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 border-b border-r border-gray-200">Question Paper</th>
                  <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 border-b border-r border-gray-200">Active Status</th>
                  {hasConflict && (
                    <>
                      <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 border-b border-r border-gray-200">Exam Date</th>
                      <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 border-b border-r border-gray-200">Start Time</th>
                    </>
                  )}
                  {hasDuration && (
                    <>
                      <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 border-b border-r border-gray-200">Paper Duration</th>
                      <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 border-b border-gray-200">Scheduled Duration</th>
                    </>
                  )}
                  {!hasDuration && hasConflict && (
                    <th scope="col" className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-gray-500 border-b border-gray-200 sr-only"></th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {papersFormData.papers.map(paper => {
                  const iss = paperIssues[paper.paper_id] || null;
                  const hasIss = !!iss;
                  const examStartObj = paper.exam_date && paper.exam_start_time
                    ? new Date(`${paper.exam_date}T${paper.exam_start_time}`) : null;
                  const examDateStr = examStartObj ? examStartObj.toLocaleDateString("en-US", dateOnlyOpts) : "—";
                  const examTimeStr = examStartObj ? examStartObj.toLocaleTimeString("en-US", timeOnlyOpts) : "—";

                  return (
                    <tr key={paper.paper_id} className={hasIss ? "bg-red-50" : ""}>
                      {/* Paper name + badges */}
                      <td className="px-4 py-2.5 font-medium text-gray-900 break-words border-r border-gray-200 align-top">
                        <span>{paper.title}</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {iss?.scheduleConflict  && <span className="inline-block text-[10px] font-semibold text-orange-700 bg-orange-100 rounded px-1.5 py-0.5">Schedule Conflict</span>}
                          {iss?.durationTooShort  && <span className="inline-block text-[10px] font-semibold text-red-600   bg-red-100   rounded px-1.5 py-0.5">Duration Too Short</span>}
                        </div>
                      </td>

                      {/* Active Status */}
                      <td className="px-4 py-2.5 border-r border-gray-200 align-middle font-medium text-gray-700">
                        {Number(paper.is_active) === 1 ? "Yes" : "No"}
                      </td>

                      {/* Exam date — only when schedule conflict column is active */}
                      {hasConflict && (
                        <td className={`px-4 py-2.5 border-r border-gray-200 align-middle font-medium ${iss?.scheduleConflict ? "text-red-700" : "text-gray-600"}`}>
                          {examDateStr}
                        </td>
                      )}

                      {/* Start time — only when schedule conflict column is active */}
                      {hasConflict && (
                        <td className={`px-4 py-2.5 border-r border-gray-200 align-middle font-medium ${iss?.scheduleConflict ? "text-red-700" : "text-gray-600"}`}>
                          {examTimeStr}
                        </td>
                      )}

                      {/* Paper (required) duration — only when duration column is active */}
                      {hasDuration && (
                        <td className="px-4 py-2.5 border-r border-gray-200 align-middle font-medium text-gray-700">
                          {(paper.duration_minutes || 0) > 0 ? `${paper.duration_minutes} mins` : "—"}
                        </td>
                      )}

                      {/* Scheduled duration with start→end subtitle */}
                      {hasDuration && (
                        <td className={`px-4 py-2.5 align-top font-medium ${iss?.durationTooShort ? "text-red-700" : "text-gray-700"}`}>
                          {iss?.scheduledMins != null && iss.scheduledMins > 0 ? (
                            <div className="flex flex-col gap-1">
                              <span>{iss.scheduledMins} mins</span>
                              {paper.exam_start_time && paper.exam_end_time && (
                                <span className={`flex items-center gap-1 text-[11px] font-normal ${iss?.durationTooShort ? "text-red-400" : "text-gray-400"}`}>
                                  <Clock className="h-3 w-3 flex-shrink-0" />
                                  {paper.exam_start_time.slice(0, 5)} → {paper.exam_end_time.slice(0, 5)}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      );

      setAlertModalConfig({ title: modalTitle, message: combinedMessageJsx });
      return;
    }

    // ── Step 3: Run standard field validation ──
    if (!asm.validateTab("papers", papersFormData, false, papersLoaded, regEnd)) return;

    const payload = {
      papers: papersFormData.papers
    };

    try {
      asm.setFormErrors({});
      await asm.updateAssessmentTab(papersRecordId, "papers", payload, () => {
        showFlash("success", "Drive papers saved successfully.");
        onSaveSuccess?.();
        if (saveMode === "save") {
          onClose();
        }
      });
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        asm.setFormErrors(err.errors);
        showFlash("error", "Please fix validation errors before saving.");
      } else {
        showFlash("error", err.message || "An error occurred while saving.");
      }
    }
  };

  return (
    <>
      <Layer
        open={true}
        onClose={onClose}
        title="Manage Assigned Papers"
        widthClass="max-w-5xl"
        loading={loadingPapers}
        scrollable={false}
      >
        {papersLoaded && (
          <div className="h-full flex flex-col p-6 min-h-0 bg-white">
            <LayerFlashAlert />
            <AssessmentPapersTab
              formData={papersFormData}
              formErrors={asm.formErrors}
              isCreate={false}
              onChange={() => {}}
              paperOptions={paperOptions}
              onSave={() => handlePapersSave("save")}
              onSaveAndContinue={() => handlePapersSave("saveAndContinue")}
              submitting={asm.apiLoading}
              onCancel={onClose}
              generatePaperUrlKey={asm.generatePaperUrlKey}
              setFormData={setPapersFormData}
              copyToClipboard={copyToClipboard}
              mapPaper={asm.mapPaper}
              unmapPaper={asm.unmapPaper}
              assessmentIdEncrypted={papersRecordId}
              isLayer={true}
              showActions={true}
            />
          </div>
        )}
      </Layer>
      <AlertModal
        show={!!alertModalConfig}
        title={alertModalConfig?.title}
        message={alertModalConfig?.message}
        onClose={() => setAlertModalConfig(null)}
        maxWidth="max-w-3xl"
      />
    </>
  );
}

export default function AssessmentGrid() {
  return (
    <EntityConfigProvider entityCode="assessment">
      <AssessmentGridLoader />
    </EntityConfigProvider>
  );
}
