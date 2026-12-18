import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAssessmentCandidateViolationSummary } from "@/hooks/backend/assessmentCandidateViolationSummary/useAssessmentCandidateViolationSummary";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import Layer from "@/components/backend/core/Layer";
import { callApi } from "@/lib/api";
import { encryptValue } from "@/utils/crypto";


function AssessmentCandidateViolationSummaryGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const [logsOpen, setLogsOpen] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [violationLogs, setViolationLogs] = useState([]);
  const [selectedRowInfo, setSelectedRowInfo] = useState(null);

  const col = useAssessmentCandidateViolationSummary({
    defaultSortBy: defaultSort?.field || "candidate_violation_summary_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const handleTotalCountClick = async (row) => {
    setSelectedRowInfo(row);
    setLogsOpen(true);
    setLogsLoading(true);
    try {
      const res = await callApi(`/assessment-candidate-violation-summaries/logs?candidate_paper_id=${row.candidate_paper_id}&violation_type_id=${row.violation_type_id}`);
      setViolationLogs(res.data || []);
    } catch (err) {
      showFlash("error", err.message || "Failed to load violation logs.");
    } finally {
      setLogsLoading(false);
    }
  };

  const renderCell = (columnCode, row, showArchivedRecords) => {
    const val = row[columnCode];
    switch (columnCode) {
      case "assessment_id":
        return row.assessment_id && (Number(row.assessment_is_archived) !== 1 || Number(showArchivedRecords) === 1) ? (
          <Link
            to={`/admin/assessments?assessment_id=${row.assessment_id}`}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
          >
            {row.assessment || "—"}
          </Link>
        ) : (row.assessment || "—");

      case "paper_id":
        return row.paper_id && (Number(row.paper_is_archived) !== 1 || Number(showArchivedRecords) === 1) ? (
          <Link
            to={`/admin/papers?paper_id=${row.paper_id}`}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
          >
            {row.paper || "—"}
          </Link>
        ) : (row.paper || "—");

      case "candidate_name":
        return row.assessment_candidate_id && (Number(row.candidate_is_archived) !== 1 || Number(showArchivedRecords) === 1) ? (
          <Link
            to={`/admin/assessments/candidates?assessment_candidate_id=${row.assessment_candidate_id}`}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
          >
            {row.candidate_name || "—"}
          </Link>
        ) : (row.candidate_name || "—");

      case "violation_type_id":
        return row.violation_type_id ? (
          <Link
            to={`/admin/assessment-violation-types?violation_type_id=${row.violation_type_id}`}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none"
          >
            {row.violation_code || "—"}
          </Link>
        ) : (row.violation_code || "—");

      case "total_count":
        return (
          <button
            onClick={() => handleTotalCountClick(row)}
            className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal focus:outline-none cursor-pointer"
          >
            {val ?? 0}
          </button>
        );

      case "first_violation_at":
      case "last_violation_at":
        if (!val) return "—";
        return new Date(val).toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit"
        });

      default:
        return val ?? "—";
    }
  };

  const allColumns = config?.columns || [];

  return (
    <>
      <Grid
        title={entityName || "Participant Violation Summaries"}
        fetchUrl={col.baseUrl}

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

        onDeleteRow={(row) => col.handleDelete(row.candidate_violation_summary_id)}

        renderCell={(columnCode, row) => renderCell(columnCode, row, col.collection?.show_archived_records)}

        showDeleteModal={col.showDeleteModal}
        deleteModalTitle="Delete Violation Summary"
        deleteModalMessage="Are you sure you want to delete this summary record? This action cannot be undone."
        onConfirmDelete={col.handleConfirmDelete}
        onCancelDelete={col.handleCancelDelete}

        onMassActionSuccess={() => {
          col.fetchInitialData();
          showFlash("success", "Mass action applied successfully.");
        }}
        onMassActionError={(msg) => showFlash("error", msg)}
      />


      <Layer
        isOpen={logsOpen}
        onClose={() => setLogsOpen(false)}
        title="Candidate Violation Logs Details"
        widthClass="max-w-4xl"
      >
        <div className="p-6 space-y-6">
          {selectedRowInfo && (
            <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Context Information</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-semibold text-gray-700">
                <div>Candidate: <span className="font-extrabold text-gray-900">{selectedRowInfo.candidate_name}</span></div>
                <div>Assessment: <span className="font-extrabold text-gray-900">{selectedRowInfo.assessment}</span></div>
                <div>Violation Type: <span className="font-extrabold text-gray-900">{selectedRowInfo.violation_code}</span></div>
              </div>
            </div>
          )}

          {logsLoading ? (
            <div className="py-12 flex justify-center"><Spinner /></div>
          ) : violationLogs.length === 0 ? (
            <div className="text-center py-12 text-gray-500 font-semibold text-xs bg-white rounded-lg border border-dashed border-gray-200">
              No detailed violation logs found for this combination.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 text-gray-500 font-bold border-b border-gray-200">
                    <th className="p-3.5">Log ID</th>
                    <th className="p-3.5">Timestamp</th>
                    <th className="p-3.5">Violation Name</th>
                    <th className="p-3.5">Log Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {violationLogs.map((log) => (
                    <tr key={log.candidate_violation_id} className="hover:bg-gray-50/50">
                      <td className="p-3.5 font-bold text-gray-750">{log.candidate_violation_id}</td>
                      <td className="p-3.5 text-gray-600 font-medium">
                        {new Date(log.created_at).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit"
                        })}
                      </td>
                      <td className="p-3.5 font-semibold text-slate-800">{log.violationType?.violation_name || log.violationType?.violation_code || "—"}</td>
                      <td className="p-3.5 font-mono text-[10px] text-gray-500 max-w-xs truncate" title={JSON.stringify(log.violation_data, null, 2)}>
                        {log.violation_data ? JSON.stringify(log.violation_data) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Layer>
    </>
  );
}

function AssessmentCandidateViolationSummaryGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AssessmentCandidateViolationSummaryGridInner />;
}

export default function AssessmentCandidateViolationSummaryGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_candidate_violation_summary">
      <AssessmentCandidateViolationSummaryGridLoader />
    </EntityConfigProvider>
  );
}
