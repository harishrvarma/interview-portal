import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useEntity } from "@/hooks/backend/entity/useEntity";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import Button from "@/components/backend/core/Button";
import { encryptValue } from "@/utils/crypto";
import EntityForm from "@/components/backend/entity/Form";

function EntityGridInner() {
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
    updateStatus,
    doFetch,
    baseUrl
  } = useEntity({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  useEffect(() => { fetchInitialData(); }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName}
      actionLabel="+ Add Entity"
      actionTo="/admin/entities/create"
      fetchUrl={baseUrl}

      FormComponent={EntityForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.entity_id))}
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

      getEditTo={(row) => `/admin/entities/edit/${encryptValue(String(row.entity_id))}`}
      onDeleteRow={(row) => handleDelete(row.entity_id)}

      renderCell={(columnCode, row) => {
        if (columnCode === "id") return row.entity_id ?? "—";
        if (columnCode === "groups_count") {
          return (
            <Link
              to={`/admin/column-groups?entity_id=${row.entity_id}`}
              className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal"
            >
              {row.groups_count ?? 0} Group(s)
            </Link>
          );
        }
        if (columnCode === "status") {
          return (
            <Button
              variant={row.status === 1 ? "primary" : "danger"}
              size="sm"
              onClick={() => updateStatus(row.entity_id, row.status)}
              className="rounded-md"
            >
              {row.status === 1 ? "Active" : "Inactive"}
            </Button>
          );
        }
        return row[columnCode] ?? "—";
      }}

      showDeleteModal={showDeleteModal}
      deleteModalTitle="Delete Entity"
      deleteModalMessage="Are you sure you want to delete this entity? This action cannot be undone."
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={handleCancelDelete}

      onMassActionSuccess={() => { 
        fetchInitialData();
        showFlash("success", "Mass action applied successfully."); 
      }}
      onMassActionError={(msg) => showFlash("error", msg)}
    />
  );
}

function EntityGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <EntityGridInner />;
}

export default function EntityGrid() {
  return (
    <EntityConfigProvider entityCode="entity">
      <EntityGridLoader />
    </EntityConfigProvider>
  );
}
