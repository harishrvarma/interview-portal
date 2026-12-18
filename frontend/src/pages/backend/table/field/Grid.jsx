import { useEffect } from "react";
import { useTableField } from "@/hooks/backend/table/field/useTableField";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import { encryptValue } from "@/utils/crypto";
import TableFieldForm from "@/components/backend/table/field/Form";

function TableFieldGridInner() {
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
  } = useTableField({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  useEffect(() => { fetchInitialData(); }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName}
      actionLabel="+ Add Table Field"
      actionTo="/admin/table-fields/create"
      fetchUrl={baseUrl}

      FormComponent={TableFieldForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.field_id))}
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

      getEditTo={(row) => `/admin/table-fields/edit?fid=${encryptValue(String(row.field_id))}`}
      onDeleteRow={(row) => handleDelete(row.field_id)}
      showRowActions={true}

      showDeleteModal={showDeleteModal}
      deleteModalTitle="Delete Table Field"
      deleteModalMessage="Are you sure you want to delete this table field? This action cannot be undone."
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={handleCancelDelete}

      renderCell={(columnCode, row) => {
        if (columnCode === "field_id")         return row.field_id ?? "—";
        if (columnCode === "is_configurable") return row.is_configurable ? "Yes" : "No";
        if (columnCode === "is_active")       return row.is_active       ? "Yes" : "No";
        return row[columnCode] ?? "—";
      }}

      onMassActionSuccess={() => {
        fetchInitialData(); showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}
    />
  );
}

function TableFieldGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <TableFieldGridInner />;
}

export default function TableFieldGrid() {
  return (
    <EntityConfigProvider entityCode="table_field">
      <TableFieldGridLoader />
    </EntityConfigProvider>
  );
}
