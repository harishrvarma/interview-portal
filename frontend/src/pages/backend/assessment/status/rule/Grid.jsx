import { useEffect } from "react";
import { useAssessmentStatusRule } from "@/hooks/backend/assessment/status/rule";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import AssessmentStatusRuleForm from "@/components/backend/assessment/status/rule/Form";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  const val = row[columnCode];
  switch (columnCode) {
    case "assessment_status_id":
      return row.assessment_status ?? "—";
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
    case "configured_type":
    case "assessment_timeframe":
    case "paper_timeframe":
      return val ?? "—";
    case "bgcolor":
      if (val) {
        return (
          <div className="flex items-center gap-1.5 justify-center">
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

function AssessmentStatusRuleGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useAssessmentStatusRule({
    defaultSortBy: defaultSort?.field || "status_id",
    defaultSortDir: defaultSort?.direction || "ASC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Drive Status Rules"}
      actionLabel="+ Add Rule"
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
      deleteModalTitle="Delete Drive Status Rule"
      deleteModalMessage="Are you sure you want to delete this record? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={AssessmentStatusRuleForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.status_id))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function AssessmentStatusRuleGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AssessmentStatusRuleGridInner />;
}

export default function AssessmentStatusRuleGrid() {
  return (
    <EntityConfigProvider entityCode="assessment_status_rule">
      <AssessmentStatusRuleGridLoader />
    </EntityConfigProvider>
  );
}
