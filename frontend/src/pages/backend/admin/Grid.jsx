import { useEffect } from "react";
import { useAdmin } from "@/hooks/backend/admin/useAdmin";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import Button from "@/components/backend/core/Button";
import { Calendar, Clock } from "lucide-react";
import Icon from "@/components/backend/core/Icon";
import { encryptValue } from "@/utils/crypto";
import AdminForm from "@/components/backend/admin/Form";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "role_id": return row.role?.name || "—";
    case "last_login_date":
      if (row.last_login_date) {
        const date = new Date(row.last_login_date);
        if (!isNaN(date.getTime())) {
          const formattedDate = date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
          });
          const formattedTime = date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
          });
          return (
            <div className="flex flex-col gap-1.5 py-0.5">
              <div className="flex items-center gap-1.5 text-xs text-gray-700 font-normal">
                <Icon icon={Calendar} className="h-3.5 w-3.5 text-indigo-500 flex-shrink-0" />
                <span>{formattedDate}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-gray-500 font-normal">
                <Icon icon={Clock} className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                <span>{formattedTime}</span>
              </div>
            </div>
          );
        }
      }
      return "—";
    default: return row[columnCode] ?? "—";
  }
}

function AdminGridInner() {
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
  } = useAdmin({ defaultSortBy: defaultSort.field, defaultSortDir: defaultSort.direction });

  useEffect(() => { fetchInitialData(); }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName}
      actionLabel="+ Add Admin"
      actionTo="/admin/admins/create"
      fetchUrl={baseUrl}

      FormComponent={AdminForm}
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

      getEditTo={(row) => `/admin/admins/edit/${encryptValue(String(row.id))}`}
      onDeleteRow={(row) => handleDelete(row.id)}

      renderCell={(columnCode, row) => {
        if (columnCode === "status") {
          return (
            <Button
              variant={row.status === 1 ? "primary" : "danger"}
              size="sm"
              onClick={() => updateStatus(row.id, row.status)}
              className="rounded-md"
            >
              {row.status === 1 ? "Active" : "Inactive"}
            </Button>
          );
        }
        return renderCell(columnCode, row);
      }}

      showDeleteModal={showDeleteModal}
      deleteModalTitle="Delete Admin"
      deleteModalMessage="Are you sure you want to delete this admin? This action cannot be undone."
      onConfirmDelete={handleConfirmDelete}
      onCancelDelete={handleCancelDelete}

      onMassActionSuccess={() => { fetchInitialData(); showFlash("success", "Mass action applied successfully."); }}
      onMassActionError={(msg) => showFlash("error", msg)}
    />
  );
}

function AdminGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <AdminGridInner />;
}

export default function AdminGrid() {
  return (
    <EntityConfigProvider entityCode="admin">
      <AdminGridLoader />
    </EntityConfigProvider>
  );
}
