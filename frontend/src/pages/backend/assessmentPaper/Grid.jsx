import { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAssessmentPaper } from "@/hooks/backend/assessmentPaper/useAssessmentPaper";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import Layer from "@/components/backend/core/Layer";
import Button from "@/components/backend/core/Button";
import TextInput from "@/components/backend/core/form-elements/TextInput";
import MultiSelectDropdown from "@/components/backend/core/form-elements/MultiSelectDropdown";
import SelectInput from "@/components/backend/core/form-elements/SelectInput";
import { callApi } from "@/lib/api";
import { Table, TableHeader, TableBody, TableRow, TableCell } from "@/components/backend/core/grid/Table";
import SortIcon from "@/components/backend/core/grid/SortIcon";
import Alert from "@/components/backend/core/Alert";
import { Calculator, Calendar, Clock, HelpCircle, CheckCircle2, XCircle, AlertTriangle, Copy, Award, Eye } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import Tooltip from "@/components/backend/core/Tooltip";
import { useFlash } from "@/context/FlashContext";
import { getTimeOptions } from "@/hooks/backend/assessment.js";
import { connectSocket, disconnectSocket } from "@/lib/socket";

function AssignedCandidatesLayer({ open, onClose, assessmentId, assessmentName, paperId, onUpdateSuccess, zIndex }) {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [totalRecords, setTotalRecords] = useState(0);

  const [selectedCandidateIds, setSelectedCandidateIds] = useState([]);
  const [paperOptions, setPaperOptions] = useState([]);
  const [selectedPaperId, setSelectedPaperId] = useState("");

  const [alert, setAlert] = useState(null);

  const [filters, setFilters] = useState({ name: "", email: "", designations: [], assigned: "" });
  const [filterDraft, setFilterDraft] = useState({ name: "", email: "", designations: [], assigned: "" });
  const [designationOptions, setDesignationOptions] = useState([]);

  const [sort, setSort] = useState({ field: "", direction: "" });

  const fetchPapers = async () => {
    if (!assessmentId) return;
    try {
      const res = await callApi(`/assessment-papers/assessment/${assessmentId}/papers`);
      if (res && res.success) {
        const opts = (res.data || []).map(p => ({
          label: p.title,
          value: p.paper_id
        }));
        setPaperOptions(opts);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCandidates = async () => {
    if (!assessmentId) return;
    try {
      setLoading(true);
      const res = await callApi(
        `/assessment-papers/assessment/${assessmentId}/candidates?sort_by=${sort.field}&sort_dir=${sort.direction}`,
        {
          method: "POST",
          body: {
            ...filters,
            paper_id: selectedPaperId
          }
        }
      );
      if (res && res.success) {
        setCandidates(res.data.grid_rows || []);
        setTotalRecords(res.data.pagination?.total_items || 0);

        const opts = (res.data.designations || []).map(d => ({ label: d, value: d }));
        setDesignationOptions(opts);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && assessmentId) {
      fetchPapers();
    }
  }, [open, assessmentId]);

  useEffect(() => {
    if (open) {
      fetchCandidates();
    }
  }, [open, assessmentId, sort, filters, selectedPaperId]);

  useEffect(() => {
    if (open) {
      if (paperId) {
        setSelectedPaperId(String(paperId));
      }
    } else {
      setSelectedCandidateIds([]);
      setSelectedPaperId("");
      setSort({ field: "", direction: "" });
      setFilterDraft({ name: "", email: "", designations: [], assigned: "" });
      setFilters({ name: "", email: "", designations: [], assigned: "" });
      setAlert(null);
    }
  }, [open, paperId]);

  const handleSearch = () => {
    const trimmedDraft = {
      ...filterDraft,
      name: (filterDraft.name || "").trim(),
      email: (filterDraft.email || "").trim(),
    };
    setFilterDraft(trimmedDraft);
    setFilters(trimmedDraft);
  };

  const handleReset = () => {
    setFilterDraft({ name: "", email: "", designations: [], assigned: "" });
    setFilters({ name: "", email: "", designations: [], assigned: "" });
  };

  const handleSort = (field) => {
    setSort(prev => ({
      field,
      direction: prev.field === field && prev.direction === "ASC" ? "DESC" : "ASC"
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFilterDraft(prev => ({ ...prev, [name]: value }));
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleAction = async (actionType) => {
    if (!selectedPaperId) {
      setAlert({ type: "error", message: "Please select a paper first." });
      return;
    }
    if (selectedCandidateIds.length === 0) {
      setAlert({ type: "error", message: "Please select at least one participant." });
      return;
    }
    try {
      setUpdating(true);
      setAlert(null);
      const res = await callApi(`/assessment-papers/assessment/${assessmentId}/${actionType}`, {
        method: "POST",
        body: {
          paper_id: selectedPaperId,
          candidate_ids: selectedCandidateIds
        }
      });
      if (res && res.success) {
        setAlert({
          type: "success",
          message: actionType === "assign"
            ? "Paper assigned successfully."
            : "Paper unassigned successfully."
        });
        setSelectedCandidateIds([]);
        onUpdateSuccess?.();
        fetchCandidates();
      }
    } catch (e) {
      console.error(e);
      setAlert({ type: "error", message: e.message || `Failed to ${actionType} paper.` });
    } finally {
      setUpdating(false);
    }
  };

  const allPageIds = candidates.map(c => c.id);
  const allPageSelected = allPageIds.length > 0 && allPageIds.every(id => selectedCandidateIds.includes(id));

  const selectedCandidates = candidates.filter(c => selectedCandidateIds.includes(c.id));
  const selectedPaperIdNum = selectedPaperId ? parseInt(selectedPaperId) : null;

  const selectedHavePaper = selectedCandidates.filter(c =>
    selectedPaperIdNum && (c.assigned_paper_ids || []).includes(selectedPaperIdNum)
  );
  const allSelectedHavePaper = selectedCandidates.length > 0 && selectedHavePaper.length === selectedCandidates.length;
  const noneSelectedHavePaper = selectedHavePaper.length === 0;

  const assignDisabled = updating || loading || !selectedPaperId || selectedCandidateIds.length === 0 || allSelectedHavePaper;
  const unassignDisabled = updating || loading || !selectedPaperId || selectedCandidateIds.length === 0 || noneSelectedHavePaper;

  const handleSelectAllPage = (e) => {
    const checked = e.target.checked;
    setSelectedCandidateIds(prev => {
      if (checked) {
        const toAdd = allPageIds.filter(id => !prev.includes(id));
        return [...prev, ...toAdd];
      } else {
        return prev.filter(id => !allPageIds.includes(id));
      }
    });
  };

  return (
    <Layer
      open={open}
      onClose={onClose}
      title="Assigned Participants"
      widthClass="max-w-4xl"
      scrollable={false}
      minWidth={600}
      zIndex={zIndex}
    >
      <div className="space-y-4 h-full flex flex-col min-h-0">
        {alert && (
          <div className="p-1 mx-1.5 my-1.5 mb-2">
            <Alert
              type={alert.type}
              message={alert.message}
              onClose={() => setAlert(null)}
            />
          </div>
        )}

        {/* Assessment Name Display */}
        <div className="flex-shrink-0 bg-indigo-50 border border-indigo-100 rounded-lg p-3 mx-1">
          <h2 className="text-sm font-semibold text-indigo-900">
            Drive: <span className="font-bold">{assessmentName || "—"}</span>
          </h2>
        </div>

        {/* Filters Panel - Compact Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-gray-50 p-3 border border-gray-200 rounded-lg flex-shrink-0 mx-1">
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1 uppercase">Name</label>
            <TextInput
              name="name"
              value={filterDraft.name}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Filter by name..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1 uppercase">Email</label>
            <TextInput
              name="email"
              value={filterDraft.email}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Filter by email..."
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1 uppercase">Designations</label>
            <MultiSelectDropdown
              name="designations"
              options={designationOptions}
              selected={filterDraft.designations || []}
              placeholder="Select designations..."
              onChange={(name, selected) => {
                setFilterDraft(prev => ({ ...prev, [name]: selected }));
              }}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-gray-500 mb-1 uppercase">Assigned</label>
            <SelectInput
              name="assigned"
              value={filterDraft.assigned}
              options={[
                { label: "Yes", value: "yes" },
                { label: "No", value: "no" }
              ]}
              placeholder="All"
              showSearch={false}
              autoSelectFirst={false}
              onChange={(e) => {
                const { name, value } = e.target;
                setFilterDraft(prev => ({ ...prev, [name]: value }));
              }}
            />
          </div>
        </div>

        {/* Action Row containing Search/Reset and Count/Assign */}
        <div className="flex flex-wrap justify-between items-center gap-3 bg-gray-50 p-3 border border-gray-200 rounded-lg flex-shrink-0 mx-1">
          <div className="flex gap-2">
            <Button variant="primary" size="sm" onClick={handleSearch}>
              Search
            </Button>
            <Button variant="ghost" size="sm" onClick={handleReset}>
              Reset
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <span className="text-xs text-gray-500 font-medium mr-2">
              {selectedCandidateIds.length} selected / {totalRecords} total
            </span>
            <div className="w-48">
              <SelectInput
                name="paper_id"
                value={selectedPaperId}
                options={paperOptions}
                placeholder="Select Paper..."
                showAll={false}
                showSearch={true}
                autoSelectFirst={false}
                onChange={(e) => setSelectedPaperId(e.target.value)}
              />
            </div>
            <Button variant="success" size="sm" onClick={() => handleAction("assign")} disabled={assignDisabled}>
              Assign
            </Button>
            <Button variant="danger" size="sm" onClick={() => handleAction("unassign")} disabled={unassignDisabled}>
              Unassign
            </Button>
          </div>
        </div>

        {/* Table representation */}
        <div className="relative flex-1 overflow-auto rounded-lg border border-gray-200 bg-white shadow-sm min-h-0 mx-1">
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-transparent backdrop-blur-[1px]">
              <Spinner />
            </div>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableCell isHeader className="w-10">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    onChange={handleSelectAllPage}
                    className="h-3.5 w-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-400"
                  />
                </TableCell>
                <TableCell isHeader className="cursor-pointer select-none whitespace-nowrap hover:text-indigo-600" onClick={() => handleSort("assessment_candidate_id")}>
                  ID
                  <SortIcon column="assessment_candidate_id" orderBy={sort.field} sortOrder={sort.direction} />
                </TableCell>
                <TableCell isHeader>Name</TableCell>
                <TableCell isHeader>Email</TableCell>
                <TableCell isHeader>Designation</TableCell>
                <TableCell isHeader>Assigned Paper</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {candidates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-gray-400">
                    No records found.
                  </TableCell>
                </TableRow>
              ) : (
                candidates.map((c) => (
                  <TableRow
                    key={c.id}
                    className={`${c.is_assigned ? "bg-green-50 hover:bg-green-100/50" : "hover:bg-gray-50"} cursor-pointer transition-colors`}
                    onClick={() => {
                      setSelectedCandidateIds(prev =>
                        prev.includes(c.id)
                          ? prev.filter(id => id !== c.id)
                          : [...prev, c.id]
                      );
                    }}
                  >
                    <TableCell>
                      <input
                        type="checkbox"
                        checked={selectedCandidateIds.includes(c.id)}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setSelectedCandidateIds(prev =>
                            checked ? [...prev, c.id] : prev.filter(id => id !== c.id)
                          );
                        }}
                        className="h-3.5 w-3.5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-400"
                      />
                    </TableCell>
                    <TableCell>{c.id}</TableCell>
                    <TableCell>{c.name}</TableCell>
                    <TableCell>{c.email}</TableCell>
                    <TableCell>{c.designation}</TableCell>
                    <TableCell>{c.assigned_papers}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layer>
  );
}

function EditScheduleLayer({ open, onClose, assessmentPaper, onUpdateSuccess }) {
  const [formData, setFormData] = useState({
    exam_date: "",
    exam_start_time: "",
    exam_end_time: "",
    extra_time_minutes: "0",
    is_active: "1"
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const timeOptions = getTimeOptions();

  useEffect(() => {
    if (open && assessmentPaper) {
      setFormData({
        exam_date: assessmentPaper.exam_date || "",
        exam_start_time: assessmentPaper.exam_start_time || "",
        exam_end_time: assessmentPaper.exam_end_time || "",
        extra_time_minutes: assessmentPaper.extra_time_minutes != null ? String(assessmentPaper.extra_time_minutes) : "0",
        is_active: assessmentPaper.is_active != null ? String(assessmentPaper.is_active) : "1"
      });
      setError("");
    }
  }, [open, assessmentPaper]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    if (!assessmentPaper) return;
    setError("");
    setLoading(true);
    try {
      if (formData.exam_start_time && formData.exam_end_time) {
        if (formData.exam_start_time >= formData.exam_end_time) {
          throw new Error("End Time must be after Start Time.");
        }
        const [startH, startM] = formData.exam_start_time.split(':').map(Number);
        const [endH, endM] = formData.exam_end_time.split(':').map(Number);
        const duration = (endH * 60 + endM) - (startH * 60 + startM);
        const paperDuration = assessmentPaper.paper_duration_minutes || 0;
        if (duration < paperDuration) {
          throw new Error(`Assessment paper timing duration (${duration} minutes) must be greater than or equal to the question paper total duration (${paperDuration} minutes).`);
        }
      }

      const res = await callApi(`/assessment-papers/${assessmentPaper.assessment_paper_id}`, {
        method: "PUT",
        body: {
          exam_date: formData.exam_date,
          exam_start_time: formData.exam_start_time,
          exam_end_time: formData.exam_end_time,
          extra_time_minutes: formData.extra_time_minutes,
          is_active: formData.is_active
        }
      });

      if (res && res.success) {
        onUpdateSuccess?.();
        onClose();
      } else {
        setError(res.message || "Failed to update assessment paper.");
      }
    } catch (e) {
      console.error(e);
      setError(e.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layer open={open} onClose={onClose} title="Edit Paper Status & Schedule" widthClass="max-w-md" minWidth={400}>
      <div className="space-y-4 p-1">
        {error && <Alert type="error" message={error} onClose={() => setError("")} />}

        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Current Status</label>
          <div className="py-2 px-3 bg-gray-50 border border-gray-200 rounded-md text-sm font-medium text-gray-700">
            {assessmentPaper?.status || "Not scheduled"}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Exam Date</label>
          <TextInput
            type="date"
            name="exam_date"
            value={formData.exam_date}
            onChange={handleChange}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Start Time</label>
            <SelectInput
              name="exam_start_time"
              value={formData.exam_start_time || ""}
              onChange={handleChange}
              options={timeOptions}
              showAll={false}
              placeholder="Select Start Time"
              autoSelectFirst={false}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">End Time</label>
            <SelectInput
              name="exam_end_time"
              value={formData.exam_end_time || ""}
              onChange={handleChange}
              options={timeOptions.map(opt => ({
                ...opt,
                disabled: formData.exam_start_time ? opt.value <= formData.exam_start_time : false
              }))}
              showAll={false}
              placeholder="Select End Time"
              autoSelectFirst={false}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Extra Time (Minutes)</label>
          <TextInput
            type="number"
            min="0"
            name="extra_time_minutes"
            value={formData.extra_time_minutes}
            onChange={handleChange}
            placeholder="0"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Is Active</label>
          <SelectInput
            name="is_active"
            value={formData.is_active}
            onChange={handleChange}
            options={[
              { label: "Yes", value: "1" },
              { label: "No", value: "0" }
            ]}
            showAll={false}
            showSearch={false}
          />
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
    </Layer>
  );
}

function ExtendExamTimeLayer({ open, onClose, row, onUpdateSuccess }) {
  const [extendMinutes, setExtendMinutes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const extendTimeOptions = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60].map(m => ({
    value: String(m),
    label: `${m} minutes`
  }));

  useEffect(() => {
    if (open) {
      setExtendMinutes("");
      setError("");
      setSuccess("");
    }
  }, [open]);

  const handleSave = async () => {
    if (!row || !extendMinutes) return;
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const res = await callApi(`/assessment-papers/${row.assessment_paper_id}/extend-time`, {
        method: "POST",
        body: { extra_minutes: parseInt(extendMinutes) }
      });
      if (res && res.success) {
        setSuccess(`✓ ${extendMinutes} extra minute(s) granted globally to all participants.`);
        onUpdateSuccess?.();
        setExtendMinutes("");
      } else {
        setError(res?.message || "Failed to extend time.");
      }
    } catch (e) {
      setError(e.message || "An error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layer open={open} onClose={onClose} title="⏱ Extend Drive Paper Exam Time" widthClass="max-w-md" minWidth={400} scrollable={false}>
      <div className="h-full flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto px-1 min-h-0 py-2 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 text-green-700 text-xs rounded-md">
              {success}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase">Drive & Paper</label>
            <div className="py-2 px-3 bg-gray-55 border border-gray-200 rounded-md text-sm font-medium text-gray-700">
              {row?.paper || "—"} ({row?.assessment || "—"})
            </div>
          </div>

          {row?.extra_time_minutes > 0 && (
            <div className="text-xs text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-md px-3 py-2">
              Currently extended globally by <strong>{row.extra_time_minutes} min(s)</strong>.
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-gray-500 uppercase">Select Extra Minutes to Add</label>
            <SelectInput
              name="extend_minutes"
              value={extendMinutes}
              onChange={(e) => setExtendMinutes(e.target.value)}
              options={extendTimeOptions}
              showAll={true}
              allLabel="Select extra minutes"
              placeholder="Select extra minutes"
              autoSelectFirst={false}
            />
          </div>

          {row && (
            <div className="bg-gray-55 rounded-lg p-3.5 border border-gray-200 text-xs space-y-2.5 mt-2">
              <h4 className="font-semibold text-gray-750 border-b border-gray-200 pb-1.5 flex justify-between items-center">
                <span>Time Calculation Preview</span>
                <span className="text-[10px] uppercase font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">Global Projection</span>
              </h4>

              <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-gray-600">
                <div>
                  <span className="block text-[10px] text-gray-400 font-semibold uppercase">Base Paper Minutes</span>
                  <span className="font-medium text-gray-800">{row.paper_duration_minutes || 60} minutes</span>
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-semibold uppercase">Total Participants</span>
                  <span className="font-medium text-gray-800">{row.total_count || 0} participants</span>
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-semibold uppercase">Current DB Extra Time</span>
                  <span className="font-medium text-gray-800">{row.extra_time_minutes || 0} minutes</span>
                </div>
                <div>
                  <span className="block text-[10px] text-gray-400 font-semibold uppercase">New DB Extra Total</span>
                  <span className="font-semibold text-indigo-600">
                    {(row.extra_time_minutes || 0) + (Number(extendMinutes) || 0)} minutes
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-dashed border-gray-200 mt-2 text-gray-600 text-xs leading-relaxed">
                ✓ Applying extra minutes will globally extend time for all {row.total_count || 0} linked candidates and send live updates to active examinees.
              </div>
            </div>
          )}
        </div>

        <div className="mt-auto px-6 py-4 bg-gray-50 border-t flex justify-end gap-2 flex-shrink-0 -mx-6 -mb-6 rounded-b-lg">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={loading}>
            Close
          </Button>
          <Button variant="primary" size="sm" onClick={handleSave} disabled={loading || !extendMinutes}>
            {loading ? "Applying..." : "Apply Extension"}
          </Button>
        </div>
      </div>
    </Layer>
  );
}

function VisibilityDiagnosticsLayer({ open, onClose, assessmentPaper, onUpdateSuccess, onOpenAssignCandidates }) {
  const { showFlash } = useFlash();
  const [localPaper, setLocalPaper] = useState(null);
  const [loadingAction, setLoadingAction] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  const [driveStatusOptions, setDriveStatusOptions] = useState([]);

  useEffect(() => {
    const fetchStatusOptions = async () => {
      try {
        const res = await callApi("/assessment-statuses/options");
        if (res && res.success && Array.isArray(res.data)) {
          setDriveStatusOptions(res.data.map(o => ({
            label: o.label,
            value: Number(o.value),
            code: o.code
          })));
        }
      } catch (err) {
        console.error("Failed to load assessment status options:", err);
      }
    };
    if (open) {
      fetchStatusOptions();
    }
  }, [open]);
  const [timingForm, setTimingForm] = useState({
    exam_date: "",
    exam_start_time: "",
    exam_end_time: ""
  });
  const [layerMessage, setLayerMessage] = useState(null);
  const layerContentRef = useRef(null);

  useEffect(() => {
    if (layerMessage && layerContentRef.current) {
      const scrollableParent = layerContentRef.current.parentElement;
      if (scrollableParent) {
        scrollableParent.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  }, [layerMessage]);

  const timeOptions = getTimeOptions();

  useEffect(() => {
    if (assessmentPaper) {
      setLocalPaper(assessmentPaper);
      setTimingForm({
        exam_date: assessmentPaper.exam_date || "",
        exam_start_time: assessmentPaper.exam_start_time || "",
        exam_end_time: assessmentPaper.exam_end_time || ""
      });
      setLayerMessage(null);
    }
  }, [assessmentPaper]);

  useEffect(() => {
    if (!open) {
      setLayerMessage(null);
    }
  }, [open]);

  if (!open || !localPaper) return null;

  const isActive = localPaper.is_active === 1;
  const hasUrlKey = !!localPaper.url_key;
  const totalMappedCandidates = localPaper.total_count ?? 0;

  // Drive/Assessment Status check
  const assessmentDetail = localPaper.assessment_detail || {};
  const driveStatus = assessmentDetail.status?.status_code || "UNKNOWN";
  const driveStatusLabel = assessmentDetail.status?.display_label || "Unknown";
  const isDriveVisible = ["PUBLISHED", "ACTIVE", "PAUSED", "COMPLETED"].includes(driveStatus);

  // Timeframe calculation
  const getDynamicStatusText = () => {
    if (!localPaper.exam_date || !localPaper.exam_start_time || !localPaper.exam_end_time) {
      return { code: "NOT_SCHEDULED", label: "Not Scheduled", desc: "No date or timing has been set for this paper.", type: "warning" };
    }
    const now = new Date();
    const start = new Date(`${localPaper.exam_date}T${localPaper.exam_start_time}`);
    const end = new Date(`${localPaper.exam_date}T${localPaper.exam_end_time}`);
    if (start > now) {
      return { code: "SCHEDULED", label: "Scheduled (Future)", desc: "The exam starts in the future. Participants cannot enter until the scheduled start time.", type: "info" };
    } else if (end < now) {
      return { code: "CLOSED", label: "Closed (Past)", desc: "The exam timeframe has passed. No participants can access or submit answers.", type: "error" };
    } else {
      return { code: "LIVE", label: "Live Active", desc: "The exam is currently live and running. Eligible participants can enter.", type: "success" };
    }
  };

  const timeStatus = getDynamicStatusText();

  // Handlers for quick fixes
  const handleCopyUrl = (key) => {
    const baseUrl = import.meta.env.VITE_FRONTEND_URL || window.location.origin;
    const fullUrl = `${baseUrl}/drive/exam/${key}`;

    const copyToClipboard = (text) => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        return new Promise((resolve, reject) => {
          if (document.execCommand('copy')) {
            resolve();
          } else {
            reject(new Error("document.execCommand('copy') failed"));
          }
          document.body.removeChild(textArea);
        });
      }
    };

    copyToClipboard(fullUrl).then(() => {
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
      showFlash("success", "Exam link copied to clipboard.");
    }).catch((e) => {
      console.error("Copy failed:", e);
      showFlash("error", "Failed to copy link.");
    });
  };

  const handleUpdateActive = async (newVal) => {
    setLayerMessage(null);
    if (loadingAction) return;
    setLoadingAction(true);
    try {
      const res = await callApi(`/assessment-papers/${localPaper.assessment_paper_id}`, {
        method: "PUT",
        body: { is_active: newVal ? "1" : "0" }
      });
      if (res && res.success) {
        setLayerMessage({ type: "success", text: `Paper ${newVal ? 'activated' : 'deactivated'} successfully.` });
        setLocalPaper(prev => ({ ...prev, is_active: newVal ? 1 : 0 }));
        onUpdateSuccess?.();
      } else {
        setLayerMessage({ type: "error", text: res.message || "Failed to update active status." });
      }
    } catch (e) {
      setLayerMessage({ type: "error", text: e.message || "An error occurred." });
    } finally {
      setLoadingAction(false);
    }
  };

  const handleUpdateDriveStatus = async (statusId) => {
    setLayerMessage(null);
    if (loadingAction) return;
    setLoadingAction(true);
    try {
      const res = await callApi(`/assessments/${localPaper.assessment_id}/status`, {
        method: "PUT",
        body: { assessment_status_id: statusId }
      });
      if (res && res.success) {
        setLayerMessage({ type: "success", text: "Drive status updated successfully." });
        const matchedOpt = driveStatusOptions.find(o => Number(o.value) === Number(statusId));
        setLocalPaper(prev => ({
          ...prev,
          assessment_detail: {
            ...prev.assessment_detail,
            assessment_status_id: statusId,
            status: {
              ...(prev.assessment_detail?.status || {}),
              status_id: statusId,
              status_code: matchedOpt ? matchedOpt.code : "",
              display_label: matchedOpt ? matchedOpt.label : ""
            }
          }
        }));
        onUpdateSuccess?.();
      } else {
        setLayerMessage({ type: "error", text: res.message || "Failed to update drive status." });
      }
    } catch (e) {
      setLayerMessage({ type: "error", text: e.message || "An error occurred." });
    } finally {
      setLoadingAction(false);
    }
  };

  const updateTiming = async (payload) => {
    setLayerMessage(null);
    if (!payload.exam_date || !payload.exam_start_time || !payload.exam_end_time) {
      setLayerMessage({ type: "error", text: "Exam date, start time, and end time are required." });
      return;
    }
    if (payload.exam_start_time >= payload.exam_end_time) {
      setLayerMessage({ type: "error", text: "End Time must be after Start Time." });
      return;
    }
    const [startH, startM] = payload.exam_start_time.split(':').map(Number);
    const [endH, endM] = payload.exam_end_time.split(':').map(Number);
    const duration = (endH * 60 + endM) - (startH * 60 + startM);
    const paperDuration = localPaper.paper_duration_minutes || 0;
    if (duration < paperDuration) {
      setLayerMessage({ type: "error", text: `Assessment paper timing duration (${duration} minutes) must be greater than or equal to the question paper total duration (${paperDuration} minutes).` });
      return;
    }

    if (loadingAction) return;
    setLoadingAction(true);
    try {
      const res = await callApi(`/assessment-papers/${localPaper.assessment_paper_id}`, {
        method: "PUT",
        body: payload
      });
      if (res && res.success) {
        setLayerMessage({ type: "success", text: "Paper timing updated successfully." });
        setLocalPaper(prev => ({
          ...prev,
          ...payload
        }));
        onUpdateSuccess?.();
      } else {
        setLayerMessage({ type: "error", text: res.message || "Failed to update paper timing." });
      }
    } catch (e) {
      setLayerMessage({ type: "error", text: e.message || "An error occurred." });
    } finally {
      setLoadingAction(false);
    }
  };

  // Diagnostics check list grouped by category
  const diagnosticGroups = [
    {
      category: "Drive Status (Overall Visibility)",
      items: [
        {
          title: "Drive Status",
          checked: isDriveVisible,
          successMsg: `Drive status is '${driveStatusLabel}' (Visible).`,
          errorMsg: `Drive status is '${driveStatusLabel}' (Hidden). Participants cannot view it.`,
          severity: isDriveVisible ? "success" : (driveStatus === "DRAFT" ? "warning" : "error"),
          action: (
            <div className="w-64">
              <SelectInput
                name="assessment_status"
                value={String(assessmentDetail.assessment_status_id || "")}
                disabled={loadingAction}
                onChange={(e) => handleUpdateDriveStatus(Number(e.target.value))}
                options={driveStatusOptions.map(o => ({ label: o.label, value: String(o.value) }))}
                showAll={false}
                showSearch={false}
                autoSelectFirst={false}
              />
            </div>
          )
        }
      ]
    },
    {
      category: "Drive Paper Configuration & Scheduling",
      items: [
        {
          title: "Drive Paper Active Status",
          checked: isActive,
          successMsg: "Paper is active in database (is_active = 1).",
          errorMsg: "Paper is inactive. Participants will see an 'Invalid/Expired URL key' error.",
          severity: isActive ? "success" : "error",
          action: (
            <button
              type="button"
              disabled={loadingAction}
              onClick={() => handleUpdateActive(!isActive)}
              className="text-xs font-bold px-2.5 py-1 bg-white hover:bg-gray-50 disabled:opacity-50 border border-gray-300 rounded text-gray-700 shadow-sm transition-colors cursor-pointer"
            >
              {isActive ? "Deactivate" : "Activate"}
            </button>
          )
        },
        {
          title: "Exam URL Key",
          checked: hasUrlKey,
          successMsg: `URL Key configured: ${localPaper.url_key}`,
          errorMsg: "No URL key is set for this paper. It cannot be launched.",
          severity: hasUrlKey ? "success" : "error",
          action: hasUrlKey ? (
            <button
              type="button"
              onClick={() => handleCopyUrl(localPaper.url_key)}
              title="Copy Exam URL"
              className="text-xs font-bold px-2.5 py-1.5 bg-white hover:bg-gray-50 disabled:opacity-50 border border-gray-300 rounded text-gray-700 shadow-sm transition-colors cursor-pointer flex items-center gap-1.5"
            >
              {copiedKey ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-gray-500" />
                  <span>Copy URL</span>
                </>
              )}
            </button>
          ) : null
        },
        {
          title: "Exam Schedule & Timing",
          checked: timeStatus.code === "LIVE",
          successMsg: `Live: Participants are currently allowed to start or resume testing.`,
          errorMsg: `${timeStatus.label}: ${timeStatus.desc}`,
          severity: timeStatus.type,
          action: (
            <div className="flex flex-col gap-2 p-2 bg-gray-50 border border-gray-200 rounded-md w-64 text-left">
              <div>
                <label className="block text-[9px] font-bold text-gray-400 uppercase mb-0.5">Date</label>
                <TextInput
                  type="date"
                  name="exam_date"
                  value={timingForm.exam_date}
                  onChange={(e) => setTimingForm(prev => ({ ...prev, exam_date: e.target.value }))}
                  className="w-full text-xs py-1"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[9px] font-bold text-gray-400 uppercase mb-0.5">Start</label>
                  <SelectInput
                    name="exam_start_time"
                    value={timingForm.exam_start_time || ""}
                    onChange={(e) => setTimingForm(prev => ({ ...prev, exam_start_time: e.target.value }))}
                    options={timeOptions}
                    showAll={false}
                    showSearch={false}
                    placeholder="Start"
                    autoSelectFirst={false}
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-gray-400 uppercase mb-0.5">End</label>
                  <SelectInput
                    name="exam_end_time"
                    value={timingForm.exam_end_time || ""}
                    onChange={(e) => setTimingForm(prev => ({ ...prev, exam_end_time: e.target.value }))}
                    options={timeOptions.map(opt => ({
                      ...opt,
                      disabled: timingForm.exam_start_time ? opt.value <= timingForm.exam_start_time : false
                    }))}
                    showAll={false}
                    showSearch={false}
                    placeholder="End"
                    autoSelectFirst={false}
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={loadingAction}
                onClick={() => updateTiming(timingForm)}
                className="text-xs font-bold py-1 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded text-center transition-colors cursor-pointer w-full mt-1 shadow-sm"
              >
                {loadingAction ? "Saving..." : "Save Timing"}
              </button>
            </div>
          )
        }
      ]
    },
    {
      category: "Drive Participants Mapping",
      items: [
        {
          title: "Assigned Participants",
          checked: totalMappedCandidates > 0,
          successMsg: `${totalMappedCandidates} participant${totalMappedCandidates === 1 ? "" : "s"} ${totalMappedCandidates === 1 ? "is" : "are"} mapped to this paper.`,
          errorMsg: "No participants are mapped. Mapped participants are required for taking the exam.",
          severity: totalMappedCandidates > 0 ? "success" : "warning",
          action: (
            <button
              type="button"
              onClick={() => {
                onOpenAssignCandidates?.(localPaper);
              }}
              className="text-xs font-bold px-2.5 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              Map Participants
            </button>
          )
        }
      ]
    }
  ];

  // Summary Verdict
  const getVerdict = () => {
    if (!isActive || !hasUrlKey || !isDriveVisible || totalMappedCandidates === 0 || timeStatus.code !== "LIVE") {
      return {
        title: "Paper is INACTIVE or BLOCKED on Frontend",
        desc: "Participants will not be able to view, enter, or write this paper because one or more diagnostic criteria are not satisfied.",
        colorClass: "bg-red-50 text-red-900 border-red-200",
        icon: XCircle,
        iconColor: "text-red-500",
      };
    }
    return {
      title: "Paper is LIVE and ACCESSIBLE",
      desc: "All visibility checks passed! Eligible participants can log in, see this drive on their dashboard, and access the paper.",
      colorClass: "bg-green-50 text-green-900 border-green-200",
      icon: CheckCircle2,
      iconColor: "text-green-500",
    };
  };

  const verdict = getVerdict();

  const getSeverityStyles = (severity) => {
    switch (severity) {
      case "success":
        return {
          icon: CheckCircle2,
          iconColor: "text-green-500",
          textClass: "text-green-800",
          bgClass: "bg-green-50 border-green-100",
        };
      case "warning":
        return {
          icon: AlertTriangle,
          iconColor: "text-amber-500",
          textClass: "text-amber-800",
          bgClass: "bg-amber-50 border-amber-100",
        };
      case "error":
      default:
        return {
          icon: XCircle,
          iconColor: "text-red-500",
          textClass: "text-red-800",
          bgClass: "bg-red-50 border-red-100",
        };
    }
  };

  return (
    <Layer open={open} onClose={onClose} title="Exam Visibility Diagnostics" widthClass="max-w-xl" minWidth={450}>
      <div ref={layerContentRef} className="space-y-5 p-1">
        {layerMessage && (
          <Alert
            type={layerMessage.type}
            message={layerMessage.text}
            onClose={() => setLayerMessage(null)}
          />
        )}
        {/* Header / Info */}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <table className="text-sm w-full">
            <tbody>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px] w-28">Paper</td>
                <td className="text-gray-900 font-medium pb-2 truncate max-w-xs">{localPaper.paper}</td>
              </tr>
              <tr>
                <td className="font-semibold text-gray-500 pr-4 pb-2 uppercase text-[11px]">Drive</td>
                <td className="text-gray-900 font-medium pb-2 truncate max-w-xs">{localPaper.assessment}</td>
              </tr>

            </tbody>
          </table>
        </div>

        {/* Summary Verdict Alert */}
        <div className={`border rounded-lg p-4 flex gap-3 items-start ${verdict.colorClass}`}>
          <Icon icon={verdict.icon} className={`h-5 w-5 flex-shrink-0 mt-0.5 ${verdict.iconColor}`} />
          <div>
            <h4 className="text-sm font-bold">{verdict.title}</h4>
            <p className="text-xs mt-1 leading-relaxed opacity-90">{verdict.desc}</p>
          </div>
        </div>

        {/* Detailed Checks */}
        <div className="space-y-5">
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Visibility Diagnostics Checklist</label>
          <div className="space-y-5">
            {diagnosticGroups.map((group, groupIdx) => (
              <div key={groupIdx} className="space-y-2.5">
                {/* Section Header with Separator Line */}
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-bold text-indigo-700 tracking-wider uppercase whitespace-nowrap bg-indigo-50/70 border border-indigo-100 px-2 py-0.5 rounded-md">
                    {group.category}
                  </span>
                  <div className="h-[1px] bg-gray-200 flex-1" />
                </div>

                {/* Section Items */}
                <div className="space-y-3">
                  {group.items.map((diag, index) => {
                    const styles = getSeverityStyles(diag.severity);
                    return (
                      <div key={index} className={`flex items-start justify-between gap-3 p-3 rounded-lg border ${styles.bgClass}`}>
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <Icon icon={styles.icon} className={`h-4.5 w-4.5 flex-shrink-0 mt-0.5 ${styles.iconColor}`} />
                          <div className="flex-1 min-w-0">
                            <h5 className="text-xs font-bold text-gray-800">{diag.title}</h5>
                            <p className={`text-xs mt-1 leading-relaxed font-medium ${styles.textClass}`}>
                              {diag.checked ? diag.successMsg : diag.errorMsg}
                            </p>
                          </div>
                        </div>
                        {diag.action && (
                          <div className="flex-shrink-0 self-center pl-2">
                            {diag.action}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Helper Note */}
        <div className="text-[11px] leading-relaxed text-gray-400 border-t border-gray-100 pt-4 flex gap-2">
          <Icon icon={HelpCircle} className="h-4 w-4 flex-shrink-0 text-gray-300" />
          <span>
            Note: Visibility checks confirm whether the paper exists, is active, is scheduled properly, and belongs to an active drive. Specific participant authorization checks (like registration status, and timeframe rules configuration) are calculated dynamically per participant session at entry time.
          </span>
        </div>

        {/* Footer */}
        <div className="flex justify-end pt-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Layer>
  );
}

function CalculateResultProgressLayer({ open, onClose, assessmentPaperId, initData, onCompleteSuccess }) {
  const [candidates, setCandidates] = useState([]);
  const [questionTypes, setQuestionTypes] = useState([]);
  const [currentPhase, setCurrentPhase] = useState("");
  const [candidateProgress, setCandidateProgress] = useState({});
  const [isFinished, setIsFinished] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!open || !initData) return;

    setCandidates(initData.candidates || []);
    setQuestionTypes(initData.questionTypes || []);
    setIsFinished(false);
    setCurrentPhase("");

    // Initialize progress map
    const initialProgress = {};
    (initData.candidates || []).forEach(c => {
      initialProgress[c.candidate_paper_id] = {};
      (initData.questionTypes || []).forEach(qt => {
        initialProgress[c.candidate_paper_id][qt] = 'pending';
      });
      initialProgress[c.candidate_paper_id]['SUMMARY'] = 'pending';
    });
    setCandidateProgress(initialProgress);

    disconnectSocket();
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token') || sessionStorage.getItem('token');
    const socket = connectSocket('admin', token);

    const handleConnect = () => {
      console.log('[Socket] Admin connected, emitting admin_join...');
      socket.emit('admin_join', {}, async (res) => {
        if (res && res.success) {
          console.log('[Socket] Admin joined monitoring room successfully.');
          try {
            await callApi(`/assessment-papers/${assessmentPaperId}/start-calculate`, {
              method: "POST"
            });
          } catch (err) {
            console.error("Failed to start calculation:", err);
          }
        } else {
          console.warn('[Socket] Admin failed to join monitoring room:', res?.message);
        }
      });
    };

    socket.on('connect', handleConnect);
    if (socket.connected) {
      handleConnect();
    }

    socket.on('calculate_progress', (data) => {
      if (Number(data.assessment_paper_id) !== Number(assessmentPaperId)) return;

      if (data.type === 'phase_start') {
        setCurrentPhase(data.phase);
      } else if (data.type === 'candidate_start') {
        setCandidateProgress(prev => ({
          ...prev,
          [data.candidate_paper_id]: {
            ...prev[data.candidate_paper_id],
            [data.phase]: 'processing'
          }
        }));
      } else if (data.type === 'candidate_complete') {
        setCandidateProgress(prev => ({
          ...prev,
          [data.candidate_paper_id]: {
            ...prev[data.candidate_paper_id],
            [data.phase]: data.skipped ? 'skipped' : 'completed'
          }
        }));
      } else if (data.type === 'phase_complete' && data.phase === 'FINISHED') {
        setIsFinished(true);
        setCurrentPhase("FINISHED");
        if (onCompleteSuccess) {
          onCompleteSuccess();
        }
      }
    });

    return () => {
      if (socket) {
        socket.off('connect', handleConnect);
        socket.off('calculate_progress');
      }
      disconnectSocket();
    };
  }, [open, initData, assessmentPaperId]);

  if (!open) return null;

  const filteredCandidates = candidates.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Status icon/text helper
  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <Icon icon={CheckCircle2} className="w-4 h-4 text-emerald-500" />;
      case 'skipped':
        return <Icon icon={CheckCircle2} className="w-4 h-4 text-slate-400" />;
      case 'processing':
        return <Spinner className="w-4 h-4 text-amber-500" />;
      case 'pending':
      default:
        return <Icon icon={Clock} className="w-4 h-4 text-gray-300" />;
    }
  };

  const getPhaseText = () => {
    switch (currentPhase) {
      case 'MCQ_SINGLE':
        return 'Processing MCQ Single Choice questions...';
      case 'MCQ_MULTI':
        return 'Processing MCQ Multi Choice questions...';
      case 'CODING':
        return 'Evaluating Coding questions via Sandbox... (takes more time)';
      case 'SQL_QUERY':
        return 'Evaluating SQL questions via Sandbox... (takes more time)';
      case 'SUMMARY':
        return 'Finalizing scores & percentiles...';
      case 'FINISHED':
        return 'All evaluations calculated successfully!';
      default:
        return 'Starting result calculation...';
    }
  };

  return (
    <Layer
      open={open}
      onClose={onClose}
      title="Live Result Calculation Progress"
      widthClass="max-w-4xl"
    >
      <div className="flex flex-col flex-1 p-5 space-y-4 overflow-hidden">
        {/* Status Alert */}
        <div className={`p-4 rounded-xl border flex items-center justify-between shadow-sm transition-all duration-300 ${isFinished
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : 'bg-indigo-50 border-indigo-100 text-indigo-900'
          }`}>
          <div className="flex items-center gap-3">
            {!isFinished && <Spinner className="w-5 h-5 text-indigo-650" />}
            {isFinished && <Icon icon={CheckCircle2} className="w-6 h-6 text-emerald-600" />}
            <div>
              <h3 className="font-extrabold text-sm leading-none uppercase tracking-wide">
                {isFinished ? 'Calculation Completed' : 'Calculation In Progress'}
              </h3>
              <p className="text-xs font-semibold mt-1 opacity-90">{getPhaseText()}</p>
            </div>
          </div>
          {isFinished && (
            <Button
              onClick={onClose}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              Done
            </Button>
          )}
        </div>

        {/* Search */}
        <div className="flex items-center gap-3">
          <TextInput
            placeholder="Search candidates by name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1"
          />
        </div>

        {/* Live progress table */}
        <div className="flex-1 overflow-y-auto border border-gray-200 rounded-xl shadow-sm bg-white min-h-[300px]">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50 border-b border-gray-200 text-slate-600 font-bold uppercase text-[10px]">
                <TableCell className="px-4 py-3">Candidate</TableCell>
                {questionTypes.map(qt => (
                  <TableCell key={qt} className="px-4 py-3 text-center">{qt}</TableCell>
                ))}
                <TableCell className="px-4 py-3 text-center">Summary</TableCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCandidates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={questionTypes.length + 2} className="px-4 py-8 text-center text-gray-400 font-semibold">
                    No candidates found.
                  </TableCell>
                </TableRow>
              ) : (
                filteredCandidates.map(c => {
                  const prog = candidateProgress[c.candidate_paper_id] || {};
                  return (
                    <TableRow key={c.candidate_paper_id} className="hover:bg-slate-50/50 font-medium">
                      <TableCell className="px-4 py-3.5">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-gray-805 leading-tight">{c.name}</span>
                          <span className="text-xs text-gray-500 mt-0.5">{c.email}</span>
                        </div>
                      </TableCell>
                      {questionTypes.map(qt => {
                        const status = prog[qt] || 'pending';
                        return (
                          <TableCell key={qt} className="px-4 py-3.5 text-center">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold capitalize">
                              {getStatusIcon(status)}
                              <span className={`text-[10px] uppercase font-bold ${status === 'completed' ? 'text-emerald-700' :
                                status === 'skipped' ? 'text-slate-500 font-medium' :
                                  status === 'processing' ? 'text-amber-700' : 'text-gray-400'
                                }`}>{status === 'skipped' ? 'evaluated' : status}</span>
                            </div>
                          </TableCell>
                        );
                      })}
                      <TableCell className="px-4 py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold capitalize">
                          {getStatusIcon(prog['SUMMARY'] || 'pending')}
                          <span className={`text-[10px] uppercase font-bold ${prog['SUMMARY'] === 'completed' ? 'text-emerald-700' :
                            prog['SUMMARY'] === 'processing' ? 'text-amber-700' : 'text-gray-400'
                            }`}>{prog['SUMMARY'] || 'pending'}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layer>
  );
}

function AssessmentPaperGridInner() {
  const navigate = useNavigate();
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, entityName } = useEntityConfig();

  const [selectedRow, setSelectedRow] = useState(null);
  const [layerOpen, setLayerOpen] = useState(false);
  const [calculatingPaperId, setCalculatingPaperId] = useState(null);
  const { showFlash } = useFlash();

  const [editRow, setEditRow] = useState(null);
  const [editLayerOpen, setEditLayerOpen] = useState(false);
  const [diagnosticsRow, setDiagnosticsRow] = useState(null);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);

  const [extendingRow, setExtendingRow] = useState(null);
  const [extendLayerOpen, setExtendLayerOpen] = useState(false);

  const [progressOpen, setProgressOpen] = useState(false);
  const [progressInitData, setProgressInitData] = useState(null);
  const [activeAssessmentPaperId, setActiveAssessmentPaperId] = useState(null);

  const col = useAssessmentPaper({
    defaultSortBy: defaultSort?.field || "assessment_paper_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  const isExamOver = (row) => {
    if (row.status === "Closed") return true;
    if (!row.exam_date || !row.exam_end_time) return false;
    const now = new Date();
    const end = new Date(`${row.exam_date}T${row.exam_end_time}`);
    return end < now;
  };

  const handleCalculateResult = async (row) => {
    try {
      setCalculatingPaperId(row.assessment_paper_id);
      const res = await callApi(`/assessment-papers/${row.assessment_paper_id}/calculate-result`, {
        method: "POST"
      });
      if (res && res.success && res.data) {
        if (res.data.async) {
          setActiveAssessmentPaperId(row.assessment_paper_id);
          setProgressInitData(res.data);
          setProgressOpen(true);
        } else {
          showFlash("success", "Candidate results calculated successfully.");
          col.fetchInitialData();
        }
      } else {
        showFlash("error", res.message || "Failed to calculate results.");
      }
    } catch (e) {
      console.error(e);
      showFlash("error", e.message || "An error occurred while calculating results.");
    } finally {
      setCalculatingPaperId(null);
    }
  };

  const renderLink = (columnCode, row) => {
    const val = row[columnCode] ?? 0;
    const isEvaluated = row.evaluated_at && row.evaluated_at !== "—";

    // Live tracking status column links -> /admin/assessment-candidate-paper
    const liveTrackingStatusMap = {
      not_started_count: "1",
      in_progress_count: "2",
      submitted_count: "3",
      absent_count: "5",
      disqualified_count: "6"
    };

    if (liveTrackingStatusMap[columnCode] !== undefined) {
      if (val > 0) {
        const statusId = liveTrackingStatusMap[columnCode];
        const url = `/admin/assessment-candidate-paper?assessment_id=${row.assessment_id}&paper_id=${row.paper_id}&candidate_paper_status_id=${statusId}`;
        return (
          <Link
            to={url}
            className="text-indigo-600 hover:text-indigo-900 hover:underline font-medium focus:outline-none"
          >
            {val}
          </Link>
        );
      }
      return val;
    }

    // Results status column links -> /admin/assessment-results
    if (val > 0) {
      let filterParam = "";
      if (columnCode === "passed_count") filterParam = "final_result=1";
      else if (columnCode === "failed_count") filterParam = "final_result=2";

      const url = `/admin/assessment-results?assessment_id=${row.assessment_id}&paper_id=${row.paper_id}&${filterParam}`;

      return (
        <Link
          to={url}
          className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
        >
          {val}
        </Link>
      );
    }

    return val;
  };

  function renderCell(columnCode, row, showArchivedRecords) {
    const val = row[columnCode];
    switch (columnCode) {
      case "assessment_id":
        return Number(row.assessment_is_archived) === 1 && Number(showArchivedRecords) !== 1 ? (
          <span>{row.assessment || "—"}</span>
        ) : (
          <Link
            to={`/admin/assessments?assessment_id=${row.assessment_id}`}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
          >
            {row.assessment || "—"}
          </Link>
        );
      case "paper_id":
        return Number(row.paper_is_archived) === 1 && Number(showArchivedRecords) !== 1 ? (
          <span>{row.paper || "—"}</span>
        ) : (
          <Link
            to={`/admin/papers?paper_id=${row.paper_id}`}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
          >
            {row.paper || "—"}
          </Link>
        );
      case "paper_duration_minutes": {
        const mins = Number(val) || 0;
        return mins > 0 ? `${mins} mins` : "—";
      }
      case "paper_total_marks": {
        if (val === undefined || val === null || val === "—") return "—";
        return String(val);
      }
      case "status": {
        const bgcolor = row.status_bgcolor;
        const description = row.status_description;
        return (
          <button
            onClick={() => {
              setEditRow(row);
              setEditLayerOpen(true);
            }}
            className="focus:outline-none text-left"
            type="button"
          >
            <span
              style={bgcolor ? { color: bgcolor } : undefined}
              title={description || val}
              className={`font-normal cursor-help ${!bgcolor ? 'text-gray-700' : ''}`}
            >
              {val || "Not scheduled"}
            </span>
          </button>
        );
      }
      case "schedule": {
        if (!row.exam_date || !row.exam_start_time || !row.exam_end_time) {
          return "—";
        }

        const formatDateStr = (dateStr) => {
          const date = new Date(dateStr);
          if (isNaN(date.getTime())) return dateStr;
          return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
          });
        };

        const formatTimeStr = (timeStr) => {
          const parts = timeStr.split(":");
          if (parts.length < 2) return timeStr;
          let hours = parseInt(parts[0], 10);
          const minutes = parts[1];
          const ampm = hours >= 12 ? "PM" : "AM";
          hours = hours % 12;
          hours = hours ? hours : 12;
          return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
        };

        return (
          <button
            onClick={() => {
              setEditRow(row);
              setEditLayerOpen(true);
            }}
            className="focus:outline-none text-left hover:opacity-80 transition-opacity"
            type="button"
          >
            <div className="flex flex-col gap-1.5 py-0.5">
              <div className="flex items-center gap-1.5 text-xs text-gray-700 font-normal hover:text-sky-600 transition-colors">
                <Icon icon={Calendar} className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
                <span>{formatDateStr(row.exam_date)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-normal hover:text-sky-600 transition-colors">
                <Icon icon={Clock} className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <span>{formatTimeStr(row.exam_start_time)} - {formatTimeStr(row.exam_end_time)}</span>
              </div>
            </div>
          </button>
        );
      }
      case "is_active": {
        return (
          <button
            onClick={() => {
              setEditRow(row);
              setEditLayerOpen(true);
            }}
            className="focus:outline-none text-left font-normal text-gray-700"
            type="button"
          >
            {row.is_active === 1 ? "Yes" : "No"}
          </button>
        );
      }
      case "total_count":
        return (
          <button
            onClick={() => {
              setSelectedRow(row);
              setLayerOpen(true);
            }}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
            type="button"
          >
            {val ?? 0}
          </button>
        );
      case "not_started_count":
      case "in_progress_count":
      case "submitted_count":
      case "absent_count":
      case "disqualified_count":
      case "passed_count":
      case "failed_count":
        return renderLink(columnCode, row);
      case "evaluated_at":
        if (val && val !== "—") {
          const date = new Date(val);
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
                  <Icon icon={Calendar} className="h-3.5 w-3.5 text-gray-500 flex-shrink-0" />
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
      case "extra_time_minutes": {
        const minutes = parseInt(val) || 0;
        return (
          <div
            className="cursor-pointer hover:bg-gray-100/80 px-2 py-1 rounded inline-flex items-center gap-1 select-none"
            onClick={(e) => {
              e.stopPropagation();
              setExtendingRow(row);
              setExtendLayerOpen(true);
            }}
          >
            {minutes > 0 ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-150">
                +{minutes} min(s)
              </span>
            ) : (
              <span className="text-gray-400 hover:text-indigo-600 transition-colors">+ Add time</span>
            )}
          </div>
        );
      }
      default:
        return val ?? "—";
    }
  }

  return (
    <>
      <Grid
        title={entityName || "Assessment Papers"}
        fetchUrl={col.baseUrl}
        showRowActions={true}

        rows={col.collection?.data || []}
        allColumns={allColumns}
        visibleColumns={visibleColumns}
        defaultColumns={defaultColumns}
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

        renderCell={(columnCode, row) => renderCell(columnCode, row, col.collection?.show_archived_records)}

        renderRowActions={(row) => {
          const enabled = isExamOver(row);
          const isCalculating = calculatingPaperId === row.assessment_paper_id;
          const hasCalculatedResults = (row.evaluated_at && row.evaluated_at !== "—") || (Number(row.passed_count) || 0) + (Number(row.failed_count) || 0) > 0;

          return (
            <div className="flex items-center gap-1">
              <Tooltip label="Check Visibility Diagnostics">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setDiagnosticsRow(row);
                    setDiagnosticsOpen(true);
                  }}
                  className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
                  type="button"
                >
                  <Icon icon={HelpCircle} size={14} />
                </button>
              </Tooltip>

              <Tooltip label={enabled ? (isCalculating ? "Calculating..." : "Calculate Result") : "Exam is not over yet"}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCalculateResult(row);
                  }}
                  disabled={!enabled || calculatingPaperId !== null}
                  className={`p-1 rounded border transition-all duration-150 flex items-center justify-center ${enabled && calculatingPaperId === null
                      ? "border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white cursor-pointer"
                      : "border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed"
                    }`}
                  type="button"
                >
                  {isCalculating ? (
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" />
                  ) : (
                    <Icon icon={Calculator} size={14} />
                  )}
                </button>
              </Tooltip>

              <Tooltip label={hasCalculatedResults ? "View Results" : "Results not calculated yet"}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (hasCalculatedResults) {
                      navigate(`/admin/assessment-results?assessment_id=${row.assessment_id}&paper_id=${row.paper_id}`);
                    }
                  }}
                  disabled={!hasCalculatedResults}
                  className={`p-1 rounded border transition-all duration-150 flex items-center justify-center ${hasCalculatedResults
                      ? "border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white cursor-pointer"
                      : "border-gray-200 bg-gray-50 text-gray-300 cursor-not-allowed"
                    }`}
                >
                  <Icon icon={Eye} size={14} />
                </button>
              </Tooltip>
            </div>
          );
        }}
      />
      <AssignedCandidatesLayer
        open={layerOpen}
        onClose={() => {
          setLayerOpen(false);
          setSelectedRow(null);
        }}
        assessmentId={selectedRow?.assessment_id}
        assessmentName={selectedRow?.assessment}
        paperId={selectedRow?.paper_id}
        onUpdateSuccess={() => {
          col.fetchInitialData();
        }}
        zIndex="z-[60]"
      />
      <EditScheduleLayer
        open={editLayerOpen}
        onClose={() => {
          setEditLayerOpen(false);
          setEditRow(null);
        }}
        assessmentPaper={editRow}
        onUpdateSuccess={() => {
          showFlash("success", "Schedule updated successfully.");
          col.fetchInitialData();
        }}
      />
      <ExtendExamTimeLayer
        open={extendLayerOpen}
        onClose={() => {
          setExtendLayerOpen(false);
          setExtendingRow(null);
        }}
        row={extendingRow}
        onUpdateSuccess={() => {
          col.fetchInitialData();
        }}
      />
      <VisibilityDiagnosticsLayer
        open={diagnosticsOpen}
        onClose={() => {
          setDiagnosticsOpen(false);
          setDiagnosticsRow(null);
        }}
        assessmentPaper={diagnosticsRow}
        onUpdateSuccess={() => {
          col.fetchInitialData();
        }}
        onOpenAssignCandidates={(paper) => {
          setSelectedRow(paper);
          setLayerOpen(true);
        }}
      />
      <CalculateResultProgressLayer
        open={progressOpen}
        onClose={() => {
          setProgressOpen(false);
          setProgressInitData(null);
          col.fetchInitialData();
        }}
        assessmentPaperId={activeAssessmentPaperId}
        initData={progressInitData}
        onCompleteSuccess={() => {
          col.fetchInitialData();
        }}
      />
    </>
  );
}

function AssessmentPaperGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AssessmentPaperGridInner />;
}

export default function AssessmentPaperGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_paper">
      <AssessmentPaperGridLoader />
    </EntityConfigProvider>
  );
}
