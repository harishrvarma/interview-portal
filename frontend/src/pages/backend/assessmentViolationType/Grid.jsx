import { useEffect } from "react";
import { useAssessmentViolationType } from "@/hooks/backend/assessmentViolationType/useAssessmentViolationType";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import AssessmentViolationTypeForm from "@/components/backend/assessmentViolationType/Form";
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
    case "allow_exam_entry":
      return val === 1 ? "Yes" : "No";
    case "services":
      return Array.isArray(val) && val.length > 0
        ? val.map(s => s.service_name || s.service_code).join(", ")
        : "—";
    default:
      return val ?? "—";
  }
}

function AssessmentViolationTypeGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useAssessmentViolationType({
    defaultSortBy: defaultSort?.field || "violation_type_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Assessment Violation Types"}
      actionLabel="+ Add Assessment Violation Type"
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

      onDeleteRow={(row) => col.handleDelete(row.violation_type_id)}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete Assessment Violation Type"
      deleteModalMessage="Are you sure you want to delete this record? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={AssessmentViolationTypeForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.violation_type_id))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function AssessmentViolationTypeGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AssessmentViolationTypeGridInner />;
}

export default function AssessmentViolationTypeGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_violation_type">
      <AssessmentViolationTypeGridLoader />
    </EntityConfigProvider>
  );
}
