import { useEffect } from 'react';
import { useEntityView } from '@/hooks/backend/entity/view/useEntityView';
import { EntityConfigProvider, useEntityConfig } from '@/context/EntityConfigContext';
import { useFlash } from '@/context/FlashContext';
import Grid    from '@/components/backend/core/grid/Grid';
import Spinner from '@/components/backend/core/Spinner';
import Button  from '@/components/backend/core/Button';
import { callApi } from '@/lib/api';
import { encryptValue } from '@/utils/crypto';
import EntityViewForm from '@/components/backend/entity/view/Form';

// Columns that belong to the parent view row — these span all tab rows
const SPAN_COLS = ['view_id', 'entity_name', 'view_code', 'label', 'render_mode', 'is_active'];

function EntityViewGridInner() {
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
    updateIsActive, doFetch,
    baseUrl
  } = useEntityView({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  useEffect(() => { fetchInitialData(); }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName}
      actionLabel="+ Add Entity View"
      actionTo="/admin/entity-views/create"
      fetchUrl={baseUrl}

      FormComponent={EntityViewForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.view_id))}
      onFormSaveSuccess={fetchInitialData}

      rows={collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      // Grouped rows: group by view_id, span parent columns across tab rows
      groupBy="view_id"
      groupSpanColumns={SPAN_COLS}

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

      getEditTo={(row) => `/admin/entity-views/edit/${encryptValue(String(row.view_id))}`}
      onDeleteRow={(row) => handleDelete(row.view_id)}

      renderCell={(columnCode, row) => {
        switch (columnCode) {
          case 'is_active':
            return (
              <Button
                variant={row.is_active ? 'primary' : 'danger'}
                size="sm"
                onClick={() => updateIsActive(row.view_id, row.is_active)}
                className="rounded-md"
              >
                {row.is_active ? 'Active' : 'Inactive'}
              </Button>
            );
          case 'tab_is_active':
            return row.tab_is_active != null ? (
              <Button
                variant={row.tab_is_active ? 'primary' : 'danger'}
                size="sm"
                onClick={() => {
                  callApi(`/entity-views/${encryptValue(String(row.view_id))}`, {
                    method: 'PUT',
                    body: { tabs: [{ tab_id: row.tab_id, is_active: row.tab_is_active ? 0 : 1 }] },
                  })
                    .then(res => {
                      showFlash('success', res?.message || 'Tab status updated.');
                      doFetch({ page: currentPage, perPage: itemsPerPage, sortBy: orderBy, sortDir: sortOrder, filters: filterValues }, true);
                    })
                    .catch(err => showFlash('error', err.message));
                }}
                className="rounded-md"
              >
                {row.tab_is_active ? 'Active' : 'Inactive'}
              </Button>
            ) : '—';
          case 'is_default':
            return row.is_default != null ? (row.is_default ? 'Yes' : 'No') : '—';
          default:
            return row[columnCode] ?? '—';
        }
      }}

      showDeleteModal={showDeleteModal}
      deleteModalTitle="Delete Entity View"
      deleteModalMessage="Are you sure you want to delete this entity view? All tabs will also be deleted."
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={handleCancelDelete}

      onMassActionSuccess={() => { fetchInitialData(); showFlash('success', 'Mass action applied successfully.'); }}
      onMassActionError={(msg) => showFlash('error', msg)}
    />
  );
}

function EntityViewGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <EntityViewGridInner />;
}

export default function EntityViewGrid() {
  return (
    <EntityConfigProvider entityCode="entity_view">
      <EntityViewGridLoader />
    </EntityConfigProvider>
  );
}
