import { useEffect } from "react";
import { useCollegeBranchSeat } from "@/hooks/backend/collegeBranchSeat/useCollegeBranchSeat";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import CollegeBranchSeatForm from "@/components/backend/collegeBranchSeat/Form";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "is_aicte_approved":
      return row.is_aicte_approved === 1 ? "Yes" : "No";
    case "college_name":
      return row.college?.name ?? row.college_name ?? "—";
    case "branch_name":
      return row.branch?.branch_name ?? row.branch_name ?? "—";
    default:
      return row[columnCode] ?? "—";
  }
}

function CollegeBranchSeatGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useCollegeBranchSeat({
    defaultSortBy: defaultSort?.field || "branch_seat_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Branch Seats"}
      actionLabel="+ Add Branch Seat"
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

      onDeleteRow={(row) => col.handleDelete(row.branch_seat_id)}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete Branch Seat"
      deleteModalMessage="Are you sure you want to delete this branch seat record? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      FormComponent={CollegeBranchSeatForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.branch_seat_id))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-3xl"
    />
  );
}

function CollegeBranchSeatGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <CollegeBranchSeatGridInner />;
}

export default function CollegeBranchSeatGrid() {
  return (
    <EntityConfigProvider entityCode="college_branch_seat">
      <CollegeBranchSeatGridLoader />
    </EntityConfigProvider>
  );
}
