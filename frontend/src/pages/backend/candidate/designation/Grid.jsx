import { useEffect } from "react";
import { useDesignation } from "@/hooks/backend/candidate/designation/useDesignation";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import DesignationForm from "@/components/backend/candidate/designation/Form";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "is_technical":
      return row.is_technical === 1 ? "Yes" : "No";
    default:
      return row[columnCode] ?? "—";
  }
}

function DesignationGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useDesignation({
    defaultSortBy: defaultSort?.field || "designation_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Designations"}
      actionLabel="+ Add Designation"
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

      onDeleteRow={(row) => col.handleDelete(row.designation_id)}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete Designation"
      deleteModalMessage="Are you sure you want to delete this designation? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={DesignationForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.designation_id))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function DesignationGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <DesignationGridInner />;
}

export default function DesignationGrid() {
  return (
    <EntityConfigProvider entityCode="designation">
      <DesignationGridLoader />
    </EntityConfigProvider>
  );
}
