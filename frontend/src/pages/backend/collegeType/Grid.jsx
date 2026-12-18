import { useEffect } from "react";
import { useCollegeType } from "@/hooks/backend/collegeType/useCollegeType";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import CollegeTypeForm from "@/components/backend/collegeType/Form";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  return row[columnCode] ?? "—";
}

function CollegeTypeGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const col = useCollegeType({
    defaultSortBy: defaultSort?.field || "college_type_id",
    defaultSortDir: defaultSort?.direction || "ASC"
  });

  useEffect(() => {
    col.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "College Types"}
      actionLabel="+ Add College Type"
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

      onDeleteRow={(row) => col.handleDelete(row.college_type_id)}

      renderCell={renderCell}

      showDeleteModal={col.showDeleteModal}
      deleteModalTitle="Delete College Type"
      deleteModalMessage="Are you sure you want to delete this college type? This action cannot be undone."
      onConfirmDelete={col.handleConfirmDelete}
      onCancelDelete={col.handleCancelDelete}

      onMassActionSuccess={() => {
        col.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      FormComponent={CollegeTypeForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.college_type_id))}
      onFormSaveSuccess={col.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function CollegeTypeGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <CollegeTypeGridInner />;
}

export default function CollegeTypeGrid() {
  return (
    <EntityConfigProvider entityCode="college_type">
      <CollegeTypeGridLoader />
    </EntityConfigProvider>
  );
}
