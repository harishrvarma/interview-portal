import { useEffect } from "react";
import { useDistrict } from "@/hooks/backend/district/useDistrict";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import DistrictForm from "@/components/backend/district/Form";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  return row[columnCode] ?? "—";
}

function DistrictGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useDistrict({
    defaultSortBy: defaultSort?.field || "district_id",
    defaultSortDir: defaultSort?.direction || "ASC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Districts"}
      actionLabel="+ Add District"
      fetchUrl={col.baseUrl}
      showSpinner={col.showSpinner}

      rows={col.collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      orderBy={col.orderBy}
      sortOrder={col.sortOrder}
      onSort={col.handleSort}

      currentPage={col.currentPage}
      totalPages={col.totalPages}
      totalRecords={col.totalRecords}
      itemsPerPage={col.itemsPerPage}
      onPageChange={col.handlePageChange}
      onLimitChange={col.handleLimitChange}

      loading={col.loading}
      tableLoading={col.tableLoading}

      filterValues={col.filterValues}
      filterOpen={col.filterOpen}
      filterActive={col.filterActive}
      setFilterOpen={col.setFilterOpen}
      onSearch={col.handleSearch}
      onReset={col.handleReset}

      onDeleteRow={(row) => col.handleDelete(row.district_id)}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete District"
      deleteModalMessage="Are you sure you want to delete this district? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      FormComponent={DistrictForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.district_id))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function DistrictGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <DistrictGridInner />;
}

export default function DistrictGrid() {
  return (
    <EntityConfigProvider entityCode="district">
      <DistrictGridLoader />
    </EntityConfigProvider>
  );
}
