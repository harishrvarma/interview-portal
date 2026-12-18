import { useEffect } from "react";
import { useBranch } from "@/hooks/backend/college/course/branch/useBranch";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import BranchForm from "@/components/backend/college/course/branch/Form.jsx";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "is_core_tech":
      return row.is_core_tech === 1 ? "Yes" : "No";
    case "is_active":
      return row.is_active === 1 ? "Active" : "Inactive";
    default:
      return row[columnCode] ?? "—";
  }
}

function BranchGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const br = useBranch({
    defaultSortBy: defaultSort?.field || "branch_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    br.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Branches"}
      actionLabel="+ Add Branch"
      fetchUrl={br.baseUrl}
      showSpinner={br.showSpinner}

      rows={br.collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      orderBy={br.orderBy}
      sortOrder={br.sortOrder}
      onSort={br.handleSort}

      currentPage={br.currentPage}
      totalPages={br.totalPages}
      totalRecords={br.totalRecords}
      itemsPerPage={br.itemsPerPage}
      onPageChange={br.handlePageChange}
      onLimitChange={br.handleLimitChange}

      loading={br.loading}
      tableLoading={br.tableLoading}

      filterValues={br.filterValues}
      filterOpen={br.filterOpen}
      filterActive={br.filterActive}
      setFilterOpen={br.setFilterOpen}
      onSearch={br.handleSearch}
      onReset={br.handleReset}

      onDeleteRow={(row) => br.handleDelete(row.branch_id)}

      renderCell={renderCell}

      showDeleteModal={br.showDeleteModal}
      deleteModalTitle="Delete Branch"
      deleteModalMessage="Are you sure you want to delete this branch? This action cannot be undone."
      onConfirmDelete={br.handleConfirmDelete}
      onCancelDelete={br.handleCancelDelete}

      onMassActionSuccess={() => {
        br.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={BranchForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.branch_id))}
      onFormSaveSuccess={br.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function BranchGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <BranchGridInner />;
}

export default function BranchGrid() {
  return (
    <EntityConfigProvider entityCode="college_course_branch">
      <BranchGridLoader />
    </EntityConfigProvider>
  );
}
