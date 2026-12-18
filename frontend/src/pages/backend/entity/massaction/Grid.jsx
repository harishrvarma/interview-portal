import { useEffect } from 'react';
import { useMassaction } from '@/hooks/backend/entity/massaction/useMassaction';
import { EntityConfigProvider, useEntityConfig } from '@/context/EntityConfigContext';
import Grid from '@/components/backend/core/grid/Grid';
import Button from '@/components/backend/core/Button';
import { encryptValue } from '@/utils/crypto';
import MassactionForm from '@/components/backend/entity/massaction/Form';

const MASSACTION_SPAN_COLS = [
  'massaction_id',
  'entity_name',
  'action_code',
  'label',
  'api_endpoint',
  'method',
  'selection_type',
  'on_success',
  'position',
  'is_active'
];

const FIELD_SPAN_COLS = [
  'field_id',
  'field_name',
  'field_label',
  'field_type',
  'placeholder',
  'is_required',
  'source_type',
  'options_source',
  'option_api',
  'options_api',
  'field_position'
];

function MassactionGridInner({ showFormInLayer = true }) {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();

  const {
    collection, loading, tableLoading,
    currentPage, totalPages, totalRecords, itemsPerPage,
    orderBy, sortOrder,
    filterValues, filterOpen, setFilterOpen, filterActive,
    handleSearch, handleReset, handlePageChange, handleSort, handleLimitChange,
    showDeleteModal, fetchInitialData,
    handleDelete, handleConfirmDelete, handleCancelDelete,
    baseUrl
  } = useMassaction({ defaultSortBy: defaultSort?.field || 'massaction_id', defaultSortDir: defaultSort?.direction || 'DESC' });

  useEffect(() => { fetchInitialData(); }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Mass Actions"}
      actionLabel="+ Add Mass Action"
      actionTo={showFormInLayer ? undefined : "/admin/massactions/create"}
      fetchUrl={baseUrl}

      FormComponent={MassactionForm}
      showFormInLayer={showFormInLayer}
      getRecordId={(row) => encryptValue(String(row.massaction_id))}
      onFormSaveSuccess={fetchInitialData}

      rows={collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      groupBy="massaction_id"
      groupSpanColumns={MASSACTION_SPAN_COLS}
      subGroupBy="field_id"
      subGroupSpanColumns={FIELD_SPAN_COLS}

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

      getEditTo={(row) => `/admin/massactions/edit/${encryptValue(String(row.massaction_id))}`}
      onDeleteRow={(row) => handleDelete(row.massaction_id)}

      renderCell={(columnCode, row) => {
        if (columnCode === "is_active") {
          return (
            <Button variant={row.is_active === 1 ? "primary" : "danger"} size="sm" className="rounded-md">
              {row.is_active === 1 ? "Active" : "Inactive"}
            </Button>
          );
        }
        if (columnCode === "is_required") {
          return row.is_required != null ? (row.is_required ? "Yes" : "No") : "—";
        }
        return row[columnCode] ?? "—";
      }}

      showDeleteModal={showDeleteModal}
      deleteModalTitle="Delete Mass Action"
      deleteModalMessage="Are you sure you want to delete this mass action? This action cannot be undone."
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={handleCancelDelete}
    />
  );
}

export default function MassactionGrid({ showFormInLayer = true }) {
  return (
    <EntityConfigProvider entityCode="massaction">
      <MassactionGridInner showFormInLayer={showFormInLayer} />
    </EntityConfigProvider>
  );
}
