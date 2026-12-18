import { useEffect } from "react";
import { useStatus } from "@/hooks/backend/difficulty/status/useStatus";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import DifficultyStatusForm from "@/components/backend/difficulty/status/Form";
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
    default:
      return val ?? "—";
  }
}

function DifficultyStatusGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useStatus({
    defaultSortBy: defaultSort?.field || "difficulty_status_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Difficulty Statuses"}
      actionLabel="+ Add Difficulty Status"
      fetchUrl={col.baseUrl}
      showSpinner={col.showSpinner}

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

      onDeleteRow={(row) => col.handleDelete(row.difficulty_status_id)}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete Difficulty Status"
      deleteModalMessage="Are you sure you want to delete this record? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={DifficultyStatusForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.difficulty_status_id))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function DifficultyStatusGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <DifficultyStatusGridInner />;
}

export default function DifficultyStatusGrid() {
  return (
    <EntityConfigProvider entityCode="difficulty_status">
      <DifficultyStatusGridLoader />
    </EntityConfigProvider>
  );
}
