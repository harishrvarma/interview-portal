import { useEffect } from "react";
import { useCourse } from "@/hooks/backend/college/course/useCourse";
import { EntityConfigProvider, useEntityConfig } from "@/context/EntityConfigContext";
import { useFlash } from "@/context/FlashContext";
import Grid from "@/components/backend/core/grid/Grid";
import Spinner from "@/components/backend/core/Spinner";
import CourseForm from "@/components/backend/college/course/Form.jsx";
import { encryptValue } from "@/utils/crypto";

function renderCell(columnCode, row) {
  switch (columnCode) {
    case "is_postgraduate":
      return row.is_postgraduate === 1 ? "Yes" : "No";
    case "is_active":
      return row.is_active === 1 ? "Active" : "Inactive";
    default:
      return row[columnCode] ?? "—";
  }
}

function CourseGridInner() {
  const { config, defaultColumns, defaultSort, visibleColumns, setVisibleColumns, massactions, entityName } = useEntityConfig();
  const { showFlash } = useFlash();

  const cor = useCourse({
    defaultSortBy: defaultSort?.field || "course_id",
    defaultSortDir: defaultSort?.direction || "DESC"
  });

  useEffect(() => {
    cor.fetchInitialData();
  }, []);

  const allColumns = config?.columns || [];

  return (
    <Grid
      title={entityName || "Courses"}
      actionLabel="+ Add Course"
      fetchUrl={cor.baseUrl}
      showSpinner={cor.showSpinner}

      rows={cor.collection?.data || []}
      allColumns={allColumns}
      visibleColumns={visibleColumns}
      defaultColumns={defaultColumns}
      massactions={massactions}
      setVisibleColumns={setVisibleColumns}

      orderBy={cor.orderBy}
      sortOrder={cor.sortOrder}
      onSort={cor.handleSort}

      currentPage={cor.currentPage}
      totalPages={cor.totalPages}
      totalRecords={cor.totalRecords}
      itemsPerPage={cor.itemsPerPage}
      onPageChange={cor.handlePageChange}
      onLimitChange={cor.handleLimitChange}

      loading={cor.loading}
      tableLoading={cor.tableLoading}

      filterValues={cor.filterValues}
      filterOpen={cor.filterOpen}
      filterActive={cor.filterActive}
      setFilterOpen={cor.setFilterOpen}
      onSearch={cor.handleSearch}
      onReset={cor.handleReset}

      onDeleteRow={(row) => cor.handleDelete(row.course_id)}

      renderCell={renderCell}

      showDeleteModal={cor.showDeleteModal}
      deleteModalTitle="Delete Course"
      deleteModalMessage="Are you sure you want to delete this course? This action cannot be undone."
      onConfirmDelete={cor.handleConfirmDelete}
      onCancelDelete={cor.handleCancelDelete}

      onMassActionSuccess={() => {
        cor.fetchInitialData();
        showFlash("success", "Mass action applied successfully.");
      }}
      onMassActionError={(msg) => showFlash("error", msg)}

      // Slide-over Form Configurations
      FormComponent={CourseForm}
      showFormInLayer={true}
      getRecordId={(row) => encryptValue(String(row.course_id))}
      onFormSaveSuccess={cor.fetchInitialData}
      layerWidthClass="max-w-xl"
    />
  );
}

function CourseGridLoader() {
  const { loading: configLoading } = useEntityConfig();
  if (configLoading) return <Spinner />;
  return <CourseGridInner />;
}

export default function CourseGrid() {
  return (
    <EntityConfigProvider entityCode="college_course">
      <CourseGridLoader />
    </EntityConfigProvider>
  );
}
