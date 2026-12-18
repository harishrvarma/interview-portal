import { useEffect } from "react";
import { useTag } from "@/hooks/backend/tag/useTag";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import TagForm from "@/components/backend/tag/Form";
import { encryptValue } from "@/utils/crypto";

function TagGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const tagHook = useTag({
    defaultSortBy: defaultSort?.field || "position",
    defaultSortDir: defaultSort?.direction || "ASC"
  });

  useEffect(() => {
    tagHook.fetchInitialData();
  }, []);

  const renderCell = (columnCode, row) => {
    switch (columnCode) {
      case "is_active":
        return Number(row.is_active) === 1 ? "Active" : "Inactive";
      case "position":
        return row.position != null ? Number(row.position).toFixed(2) : "0.00";
      default:
        return row[columnCode] ?? "—";
    }
  };

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Tags"}
      actionLabel="+ Add Tag"
      fetchUrl={tagHook.baseUrl}
      showSpinner={tagHook.showSpinner}

      rows={tagHook.collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      orderBy={tagHook.orderBy}
      sortOrder={tagHook.sortOrder}
      onSort={tagHook.handleSort}

      currentPage={tagHook.currentPage}
      totalPages={tagHook.totalPages}
      totalRecords={tagHook.totalRecords}
      itemsPerPage={tagHook.itemsPerPage}
      onPageChange={tagHook.handlePageChange}
      onLimitChange={tagHook.handleLimitChange}

      loading={tagHook.loading}
      tableLoading={tagHook.tableLoading}

      filterValues={tagHook.filterValues}
      filterOpen={tagHook.filterOpen}
      filterActive={tagHook.filterActive}
      setFilterOpen={tagHook.setFilterOpen}
      onSearch={tagHook.handleSearch}
      onReset={tagHook.handleReset}

      onDeleteRow={(row) => tagHook.handleDelete(row.tag_id)}

      renderCell={renderCell}

      showDeleteModal={tagHook.showDeleteModal}
      deleteModalTitle="Delete Tag"
      deleteModalMessage="Are you sure you want to delete this tag? This action cannot be undone."
      onConfirmDelete={tagHook.handleConfirmDelete}
      onCancelDelete={tagHook.handleCancelDelete}

      onMassActionSuccess={() => {
        tagHook.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Component & Props
      FormComponent={TagForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.tag_id))}
      onFormSaveSuccess={tagHook.fetchInitialData}
      layerWidthClass="max-w-md"
    />
  );
}

function TagGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <TagGridInner />;
}

export default function TagGrid() {
  return (
    <EntityConfigProvider entityCode="tag">
      <TagGridLoader />
    </EntityConfigProvider>
  );
}
