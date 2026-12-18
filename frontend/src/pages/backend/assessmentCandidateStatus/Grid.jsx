import { useEffect } from "react";
import { useAssessmentCandidateStatus } from "@/hooks/backend/assessmentCandidateStatus/useAssessmentCandidateStatus";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import AssessmentCandidateStatusForm from "@/components/backend/assessmentCandidateStatus/Form";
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
    case "is_deletable":
    case "allow_exam_entry":
      return val === 1 ? "Yes" : "No";
    case "display_label": {
      if (!val || val === "—") return "—";
      const bgcolor = row.bgcolor;
      const description = row.description;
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
    case "next_status_ids":
      if (Array.isArray(val) && val.length > 0) {
        return (
          <div className="flex flex-col divide-y divide-gray-100 -mx-1.5 -my-2">
            {val.map((lbl, idx) => (
              <div key={idx} className="px-1.5 py-2 whitespace-normal">
                {lbl}
              </div>
            ))}
          </div>
        );
      }
      return "—";
    case "bgcolor":
      if (val) {
        return (
          <div className="flex items-center gap-1.5">
            <span className="w-4 h-4 rounded border border-gray-300 inline-block shrink-0 shadow-sm" style={{ backgroundColor: val }} />
            <span className="font-mono text-xs uppercase text-gray-500">{val}</span>
          </div>
        );
      }
      return "—";
    default:
      return val ?? "—";
  }
}

function AssessmentCandidateStatusGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useAssessmentCandidateStatus({
    defaultSortBy: defaultSort?.field || "status_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Assessment Candidate Statuss"}
      actionLabel="+ Add Assessment Candidate Status"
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

      onDeleteRow={(row) => col.handleDelete(row.status_id)}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete Assessment Candidate Status"
      deleteModalMessage="Are you sure you want to delete this record? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={AssessmentCandidateStatusForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.status_id))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function AssessmentCandidateStatusGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AssessmentCandidateStatusGridInner />;
}

export default function AssessmentCandidateStatusGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_candidate_status">
      <AssessmentCandidateStatusGridLoader />
    </EntityConfigProvider>
  );
}
