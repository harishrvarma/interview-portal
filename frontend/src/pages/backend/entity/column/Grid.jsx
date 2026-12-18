import { useEffect, useState } from "react";
import { useColumn } from "@/hooks/backend/entity/column/useColumn";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import { encryptValue } from "@/utils/crypto";
import { GitFork } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import DependencyModal from "@/components/backend/entity/column/DependencyModal";
import Tooltip from "@/components/backend/core/Tooltip";
import ColumnForm from "@/components/backend/entity/column/Form";

function ColumnGridInner() {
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
  } = useColumn({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  const [selectedColumnIds, setSelectedColumnIds] = useState([]);
  const [showDependencyModal, setShowDependencyModal] = useState(false);

  useEffect(() => { fetchInitialData(); }, []);

  const allColumns = config?.columns || [];

  return (
    <>
      <Grid
        title={entityName}
        actionLabel="+ Add Column"
        actionTo="/admin/columns/create"
        fetchUrl={baseUrl}

        FormComponent={ColumnForm}
        showFormInLayer={true}
        getRecordId={(row) => encryptValue(String(row.column_id))}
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

      getEditTo={(row) => `/admin/columns/edit?cid=${encryptValue(String(row.column_id))}`}
      onDeleteRow={(row) => handleDelete(row.column_id)}
      showRowActions={true}
      renderRowActions={(row) => (
        <Tooltip label="Manage Dependencies">
          <button
            type="button"
            onClick={() => {
              setSelectedColumnIds([row.column_id]);
              setShowDependencyModal(true);
            }}
            className="p-1 rounded border border-gray-300 bg-white text-gray-600 hover:bg-orange-500 hover:text-white hover:border-white transition-all duration-150 flex items-center justify-center"
          >
            <Icon icon={GitFork} size={14} />
          </button>
        </Tooltip>
      )}

      showDeleteModal={showDeleteModal}
      deleteModalTitle="Delete Column"
      deleteModalMessage="Are you sure you want to delete this column? This action cannot be undone."
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={handleCancelDelete}

      renderCell={(columnCode, row) => {
        if (columnCode === "column_id")          return row.column_id ?? "—";
        if (columnCode === "is_default_checked") return row.is_default_checked ? "Yes" : "No";
        if (columnCode === "is_enabled")         return row.is_enabled         ? "Yes" : "No";
        if (columnCode === "is_static")          return row.is_static          ? "Yes" : "No";
        if (columnCode === "is_sortable")        return row.is_sortable        ? "Yes" : "No";
        if (columnCode === "is_filtrable")       return row.is_filtrable       ? "Yes" : "No";
        if (columnCode === "position")         return row.position ?? 0;
        if (columnCode === "group_name")         return row.group_name  || "—";
        if (columnCode === "entity_name")        return row.entity_name || "—";
        return row[columnCode] ?? "—";
      }}

      onMassActionSuccess={() => {
        fetchInitialData(); showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}
      />

      <DependencyModal
        show={showDependencyModal}
        selectedIds={selectedColumnIds}
        onClose={() => setShowDependencyModal(false)}
        onSuccess={() => {
          setShowDependencyModal(false);
          fetchInitialData();
          showFlash("success", "Column dependency mappings updated successfully.");
        }}
      />
    </>
  );
}

function ColumnGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <ColumnGridInner />;
}

export default function ColumnGrid() {
  return (
    <EntityConfigProvider entityCode="column">
      <ColumnGridLoader />
    </EntityConfigProvider>
  );
}
