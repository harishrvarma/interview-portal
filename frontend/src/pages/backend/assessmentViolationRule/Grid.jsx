import { useEffect } from "react";
import { useAssessmentViolationRule } from "@/hooks/backend/assessmentViolationRule/useAssessmentViolationRule";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import AssessmentViolationRuleForm from "@/components/backend/assessmentViolationRule/Form";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  const val = row[columnCode];
  switch (columnCode) {
    case "assessment_id":
      return row.assessment ? (row.assessment.title || row.assessment.assessment_code) : "Global / All Assessments";
    case "violation_type_id":
      return row.violationType ? (row.violationType.violation_name || row.violationType.violation_code) : "—";
    case "violation_code":
      return row.violationType ? row.violationType.violation_code : "—";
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
    default:
      return val ?? "—";
  }
}

function AssessmentViolationRuleGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useAssessmentViolationRule({
    defaultSortBy: defaultSort?.field || "violation_rule_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Assessment Violation Rules"}
      actionLabel="+ Add Assessment Violation Rule"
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

      onDeleteRow={(row) => col.handleDelete(row.violation_rule_id)}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete Assessment Violation Rule"
      deleteModalMessage="Are you sure you want to delete this record? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={AssessmentViolationRuleForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.violation_rule_id))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function AssessmentViolationRuleGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AssessmentViolationRuleGridInner />;
}

export default function AssessmentViolationRuleGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_violation_rule">
      <AssessmentViolationRuleGridLoader />
    </EntityConfigProvider>
  );
}
