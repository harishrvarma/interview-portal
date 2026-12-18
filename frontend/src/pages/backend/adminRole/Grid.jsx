import { useEffect } from "react";
import { useAdminRole } from "@/hooks/backend/adminRole/useAdminRole";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import { encryptValue } from "@/utils/crypto";
import AdminRoleForm from "@/components/backend/adminRole/Form";

function renderCell(columnCode, row) {
  switch (columnCode) {
    default: return row[columnCode] ?? "—";
  }
}

function AdminRoleGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const {
    collection, loading, tableLoading,
    currentPage, totalPages, totalRecords, itemsPerPage,
    orderBy, sortOrder,
    filterValues, filterOpen, setFilterOpen, filterActive,
    handleSearch, handleReset, handlePageChange, handleSort, handleLimitChange,
    showDeleteModal, fetchInitialData,
    handleDelete, handleConfirmDelete, handleCancelDelete,
    baseUrl
  } = useAdminRole({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  useEffect(() => { fetchInitialData(); }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName}
      fetchUrl={baseUrl}
      actionLabel="+ Add Role"
      FormComponent={AdminRoleForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.id))}
      onFormSaveSuccess={fetchInitialData}

      rows={collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      orderBy={orderBy}
      sortOrder={sortOrder}
      onSort={handleSort}

      currentPage={currentPage}
      totalPages={totalPages}
      totalRecords={totalRecords}
      itemsPerPage={itemsPerPage}
      onPageChange={handlePageChange}
      onLimitChange={handleLimitChange}

      loading={loading}
      tableLoading={tableLoading}

      filterValues={filterValues}
      filterOpen={filterOpen}
      filterActive={filterActive}
      setFilterOpen={setFilterOpen}
      onSearch={handleSearch}
      onReset={handleReset}

      getEditTo={(row) => `/admin/roles/edit/${encryptValue(String(row.id))}`}
      onDeleteRow={(row) => handleDelete(row.id)}

      renderCell={renderCell}

      showDeleteModal={showDeleteModal}
      deleteModalTitle="Delete Role"
      deleteModalMessage="Are you sure you want to delete this role? This action cannot be undone."
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={handleCancelDelete}

      onMassActionSuccess={() => { fetchInitialData(); showFlash("success", "Mass action applied successfully."); }}
      onMassActionError={(msg) => showFlash("error", msg)}
    />
  );
}

function AdminRoleGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AdminRoleGridInner />;
}

export default function AdminRoleGrid() {
  return (
    <EntityConfigProvider entityCode="admin_role">
      <AdminRoleGridLoader />
    </EntityConfigProvider>
  );
}
