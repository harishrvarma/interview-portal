import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useColumnGroup } from "@/hooks/backend/entity/columnGroup/useColumnGroup";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import { encryptValue } from "@/utils/crypto";
import ColumnGroupForm from "@/components/backend/entity/columnGroup/Form";
import Layer from "@/components/backend/core/Layer";
import Button from "@/components/backend/core/Button";
import FormActions from "@/components/backend/core/FormActions";
import { callApi } from "@/lib/api";
import { Columns } from "lucide-react";

function ColumnGroupGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const [mappingGroup, setMappingGroup] = useState(null);

  const {
    collection, loading, tableLoading,
    currentPage, totalPages, totalRecords, itemsPerPage,
    orderBy, sortOrder,
    filterValues, filterOpen, setFilterOpen, filterActive,
    handleSearch, handleReset, handlePageChange, handleSort, handleLimitChange,
    showDeleteModal, fetchInitialData,
    handleDelete, handleConfirmDelete, handleCancelDelete,
    baseUrl
  } = useColumnGroup({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  useEffect(() => { fetchInitialData(); }, []);

  const allColumns = config?.columns || [];

  return (
    <>
      <Grid
      title={entityName}
      actionLabel="+ Add Column Group"
      actionTo="/admin/column-groups/create"
      fetchUrl={baseUrl}

      FormComponent={ColumnGroupForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.group_id))}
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

      getEditTo={(row) => `/admin/column-groups/edit?gid=${encryptValue(String(row.group_id))}`}
      onDeleteRow={(row) => handleDelete(row.group_id)}
      isDeleteDisabled={(row) => row.group_code === "general"}
      deleteDisabledTooltip="The default General group cannot be deleted."
      showRowActions={true}

      renderCell={(columnCode, row) => {
        if (columnCode === "group_id") return row.group_id ?? "—";
        if (columnCode === "columns_count") {
          return (
            <div className="flex items-center gap-2">
              <Link
                to={`/admin/columns?entity_id=${row.entity_id}&group_id=${row.group_id}`}
                className="text-sky-600 hover:text-sky-800 underline decoration-dashed underline-offset-4 font-normal"
              >
                {row.columns_count ?? 0} Column(s)
              </Link>
              <button
                type="button"
                onClick={() => setMappingGroup({ group_id: row.group_id, entity_id: row.entity_id, group_name: row.group_name })}
                className="p-1 text-gray-400 hover:text-indigo-600 hover:bg-gray-100 rounded transition-colors"
                title="Map Columns"
              >
                <Columns className="h-4 w-4" />
              </button>
            </div>
          );
        }
        if (columnCode === "position") return row.position ?? 0;
        return row[columnCode] ?? "—";
      }}

      showDeleteModal={showDeleteModal}
      deleteModalTitle="Delete Column Group"
      deleteModalMessage="Are you sure you want to delete this column group? This action cannot be undone."
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={handleCancelDelete}

      onMassActionSuccess={() => {
        fetchInitialData(); showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}
    />
    
    <ColumnMappingLayer
      group={mappingGroup}
      onClose={() => setMappingGroup(null)}
      onSuccess={fetchInitialData}
    />
    </>
  );
}

function ColumnGroupGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <ColumnGroupGridInner />;
}

export default function ColumnGroupGrid() {
  return (
    <EntityConfigProvider entityCode="column_group">
      <ColumnGroupGridLoader />
    </EntityConfigProvider>
  );
}

function ColumnMappingLayer({ group, onClose, onSuccess }) {
  const [columns, setColumns] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { showFlash } = useFlash();

  useEffect(() => {
    if (!group) return;
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const eid = encryptValue(String(group.entity_id));
        const res = await callApi(`/columns/list?page=1&limit=1000&eid=${eid}&sort_by=position&sort_dir=ASC`, { method: 'POST' });
        if (!active) return;
        const list = res.data?.grid_rows || [];
        setColumns(list);
        
        const initialSelected = list
          .filter(col => col.group_id === group.group_id)
          .map(col => col.column_id);
        setSelectedIds(initialSelected);
      } catch (err) {
        showFlash("error", err.message || "Failed to load columns.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [group, showFlash]);

  const handleToggle = (colId) => {
    setSelectedIds(prev =>
      prev.includes(colId) ? prev.filter(id => id !== colId) : [...prev, colId]
    );
  };

  const handleSave = async (closeOnSave = true) => {
    try {
      setSaving(true);
      await callApi('/column-groups/map-columns', {
        method: 'POST',
        body: {
          group_id: group.group_id,
          entity_id: group.entity_id,
          column_ids: selectedIds
        }
      });
      showFlash("success", "Columns mapped successfully.");
      onSuccess();
      if (closeOnSave) {
        onClose();
      }
    } catch (err) {
      showFlash("error", err.message || "Failed to map columns.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layer
      open={!!group}
      onClose={onClose}
      title={`Map Columns to Group: ${group?.group_name}`}
      widthClass="max-w-2xl"
      scrollable={false}
    >
      <div className="h-full flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto px-1 min-h-0 py-2">
          {loading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : (
            <div>
              <p className="mb-4 text-xs text-gray-500">
                Select the columns to group under <strong>{group?.group_name}</strong>. Deselected columns will be unmapped.
              </p>
              <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-500 font-semibold border-b border-gray-200 text-xs uppercase tracking-wider">
                      <th className="py-3 px-4 w-12 text-center">Select</th>
                      <th className="py-3 px-4">Column Name</th>
                      <th className="py-3 px-4">Current Group</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {columns.length === 0 ? (
                      <tr>
                        <td colSpan="3" className="py-8 text-center text-gray-400 text-xs">No columns available for this entity.</td>
                      </tr>
                    ) : (
                      columns.map((col) => {
                        const isCurrentGroup = col.group_id === group?.group_id;
                        return (
                          <tr key={col.column_id} className="hover:bg-gray-50/50 transition-colors">
                            <td className="py-3 px-4 text-center">
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(col.column_id)}
                                onChange={() => handleToggle(col.column_id)}
                                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                              />
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-gray-700">{col.name}</div>
                              <div className="text-xs text-gray-400 font-mono mt-0.5">{col.code}</div>
                            </td>
                            <td className="py-3 px-4">
                              {col.group_id ? (
                                <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${isCurrentGroup ? 'bg-indigo-50 text-indigo-700' : 'bg-gray-100 text-gray-700'}`}>
                                  {col.group_name}
                                </span>
                              ) : (
                                <span className="text-xs text-gray-300 font-medium">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
        <FormActions
          className="mt-auto px-6 py-4 bg-gray-50 border-t flex-shrink-0 -mx-6 -mb-6 rounded-b-lg"
          submitting={saving}
          onSave={() => handleSave(true)}
          onCancel={onClose}
          showSaveAndContinue={false}
        />
      </div>
    </Layer>
  );
}
