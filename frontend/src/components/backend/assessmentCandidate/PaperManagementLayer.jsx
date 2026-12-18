import { useEffect, useState, useCallback } from "react";
import { callApi } from "@/lib/api";
import Layer from "@/components/backend/core/Layer";
import Spinner from "@/components/backend/core/Spinner";
import Alert from "@/components/backend/core/Alert";
import Icon from "@/components/backend/core/Icon";
import { CheckCircle2, XCircle, FileText, Check, Minus } from "lucide-react";

export default function PaperManagementLayer({ id, open, onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [candidateInfo, setCandidateInfo] = useState(null);
  const [papers, setPapers] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [alert, setAlert] = useState(null);

  const fetchCandidatePapers = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setAlert(null);
    try {
      const res = await callApi(`/assessment-candidates/${id}/papers`);
      if (res?.data) {
        setCandidateInfo(res.data.candidate || null);
        setPapers(res.data.papers || []);
      }
    } catch (err) {
      console.error("Failed to fetch candidate papers:", err);
      setAlert({ type: "danger", message: err.message || "Failed to load candidate papers." });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (open && id) {
      setSelectedIds([]);
      fetchCandidatePapers();
    } else {
      setCandidateInfo(null);
      setPapers([]);
      setSelectedIds([]);
      setAlert(null);
    }
  }, [open, id, fetchCandidatePapers]);

  const toggleSelectPaper = (paperId) => {
    setSelectedIds((prev) =>
      prev.includes(paperId) ? prev.filter((p) => p !== paperId) : [...prev, paperId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === papers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(papers.map((p) => p.paper_id));
    }
  };

  const handlePaperAction = async (actionType) => {
    if (selectedIds.length === 0) {
      setAlert({ type: "warning", message: "Please select at least one paper to perform mass action." });
      return;
    }

    setActionLoading(true);
    setAlert(null);
    try {
      const res = await callApi(`/assessment-candidates/${id}/manage-papers`, {
        method: "POST",
        body: {
          action: actionType,
          paper_ids: selectedIds,
        },
      });

      const msg = res?.message || `Selected paper(s) ${actionType === "assign" ? "assigned" : "unassigned"} successfully.`;
      setAlert({ type: "success", message: msg });
      setSelectedIds([]);
      await fetchCandidatePapers();
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(`Failed to ${actionType} papers:`, err);
      setAlert({ type: "danger", message: err.message || `Failed to ${actionType} papers.` });
    } finally {
      setActionLoading(false);
    }
  };

  const isAllSelected = papers.length > 0 && selectedIds.length === papers.length;
  const isSomeSelected = selectedIds.length > 0 && selectedIds.length < papers.length;

  return (
    <Layer
      open={open}
      onClose={onClose}
      title={candidateInfo ? `Manage Papers — ${candidateInfo.name} (${candidateInfo.assessment_title})` : "Manage Candidate Papers"}
    >
      <div className="flex flex-col h-full bg-slate-50/40 p-4 space-y-4">

        {/* Inline Feedback Alert */}
        {alert && (
          <Alert
            type={alert.type}
            message={alert.message}
            onClose={() => setAlert(null)}
          />
        )}

        {/* Action Toolbar */}
        <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2.5 shadow-sm">
          <div className="text-xs font-medium text-slate-600">
            {selectedIds.length > 0 ? (
              <span className="font-semibold text-slate-800">{selectedIds.length} paper(s) selected</span>
            ) : (
              <span>Select papers to Assign or Unassign</span>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              disabled={actionLoading || selectedIds.length === 0}
              onClick={() => handlePaperAction("assign")}
              className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-sm ${
                actionLoading || selectedIds.length === 0
                  ? "bg-emerald-100 text-emerald-300 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95"
              }`}
            >
              <Icon icon={CheckCircle2} size={14} />
              <span>Assign</span>
            </button>
            <button
              type="button"
              disabled={actionLoading || selectedIds.length === 0}
              onClick={() => handlePaperAction("unassign")}
              className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-sm ${
                actionLoading || selectedIds.length === 0
                  ? "bg-rose-100 text-rose-300 cursor-not-allowed"
                  : "bg-rose-600 hover:bg-rose-700 text-white active:scale-95"
              }`}
            >
              <Icon icon={XCircle} size={14} />
              <span>Unassign</span>
            </button>
          </div>
        </div>

        {/* Question Papers Table */}
        <div className="flex-1 overflow-auto bg-white rounded-lg border border-slate-200 shadow-sm">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-48 space-y-2">
              <Spinner />
              <p className="text-xs text-slate-500">Loading drive question papers...</p>
            </div>
          ) : papers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 space-y-2 text-slate-400">
              <Icon icon={FileText} size={32} />
              <p className="text-sm font-medium">No question papers found in this drive.</p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100/80 border-b border-slate-200 text-sm font-semibold text-slate-800">
                  <th className="px-1.5 py-2.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(input) => {
                        if (input) input.indeterminate = isSomeSelected;
                      }}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                  </th>
                  <th className="px-1.5 py-2.5">Question Paper</th>
                  <th className="px-1.5 py-2.5 text-center">Minutes</th>
                  <th className="px-1.5 py-2.5 text-center">Difficulty Level</th>
                  <th className="px-1.5 py-2.5 text-center">Total Marks</th>
                  <th className="px-1.5 py-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {papers.map((paper) => {
                  const isChecked = selectedIds.includes(paper.paper_id);
                  const isAssigned = paper.is_assigned;

                  return (
                    <tr
                      key={paper.paper_id}
                      onClick={() => toggleSelectPaper(paper.paper_id)}
                      className={`cursor-pointer transition-colors duration-150 ${
                        isAssigned
                          ? "bg-emerald-50/80 hover:bg-emerald-100/70 border-b border-emerald-100/80"
                          : "hover:bg-slate-50/90"
                      }`}
                    >
                      <td className="px-1.5 py-2 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleSelectPaper(paper.paper_id)}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                        />
                      </td>
                      <td className="px-1.5 py-2 text-slate-700 font-normal">
                        <div className="flex items-center space-x-1.5">
                          <Icon icon={FileText} size={14} className={isAssigned ? "text-emerald-600" : "text-slate-400"} />
                          <span>{paper.title}</span>
                        </div>
                      </td>
                      <td className="px-1.5 py-2 text-center text-slate-700 font-normal">
                        {paper.duration_minutes ? `${paper.duration_minutes} mins` : "—"}
                      </td>
                      <td className="px-1.5 py-2 text-center text-slate-700 font-normal">
                        {paper.difficulty_label ? (
                          <span
                            className={`font-normal ${!paper.difficulty_bgcolor ? 'text-slate-700' : ''}`}
                            style={paper.difficulty_bgcolor ? { color: paper.difficulty_bgcolor } : undefined}
                          >
                            {paper.difficulty_label}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-1.5 py-2 text-center text-slate-700 font-normal">{paper.total_marks || "—"}</td>
                      <td className="px-1.5 py-2 text-center">
                        {isAssigned ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-normal bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <Icon icon={Check} size={12} className="mr-1" />
                            Assigned
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-normal bg-slate-100 text-slate-600 border border-slate-200">
                            <Icon icon={Minus} size={12} className="mr-1 text-slate-400" />
                            Unassigned
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </Layer>
  );
}
